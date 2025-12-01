/**
 * FanClubService - Sistema de clubes de fãs exclusivos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/services/NotificationService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class FanClubServiceClass {
  // ============== FAN CLUB CRUD ==============

  async createFanClub(artistId, data) {
    const {
      name,
      description,
      tier, // 'basic', 'premium', 'vip'
      monthlyPrice,
      yearlyPrice,
      benefits,
      exclusiveContent,
      maxMembers,
      nftRequired,
    } = data;

    // Buscar perfil do artista
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const artistProfile = profiles[0];

    const fanClub = await base44.entities.FanClub.create({
      artist_id: artistId,
      artist_name: artistProfile?.display_name || artistId.split('@')[0],
      artist_avatar: artistProfile?.avatar_url,
      name,
      description,
      tier: tier || 'basic',
      monthly_price: monthlyPrice || 0,
      yearly_price: yearlyPrice || 0,
      benefits: benefits || [],
      exclusive_content_ids: exclusiveContent || [],
      total_members: 0,
      max_members: maxMembers || null,
      nft_required: nftRequired || null,
      status: 'active',
    });

    return fanClub;
  }

  async updateFanClub(clubId, artistId, data) {
    const club = await base44.entities.FanClub.get(clubId);
    if (!club) throw new Error('Fan Club não encontrado');
    if (club.artist_id !== artistId) throw new Error('Sem permissão');

    return base44.entities.FanClub.update(clubId, data);
  }

  async closeFanClub(clubId, artistId) {
    const club = await base44.entities.FanClub.get(clubId);
    if (!club) throw new Error('Fan Club não encontrado');
    if (club.artist_id !== artistId) throw new Error('Sem permissão');

    // Notificar todos os membros
    const members = await this.getMembers(clubId);
    for (const member of members) {
      await NotificationService.create(member.user_id, {
        type: 'fanclub',
        title: '⚠️ Fan Club Encerrado',
        message: `O fan club "${club.name}" foi encerrado por ${club.artist_name}`,
        icon: 'AlertCircle',
        priority: 'high',
      });
    }

    await base44.entities.FanClub.update(clubId, {
      status: 'closed',
      closed_at: new Date().toISOString(),
    });

    return { success: true };
  }

  // ============== MEMBERSHIP ==============

  async joinFanClub(userId, clubId, paymentType = 'monthly') {
    const club = await base44.entities.FanClub.get(clubId);
    if (!club) throw new Error('Fan Club não encontrado');

    if (club.status !== 'active') {
      throw new Error('Fan Club não está ativo');
    }

    // Verificar se já é membro
    const existing = await base44.entities.FanClubMember.filter({
      user_id: userId,
      fan_club_id: clubId,
      status: 'active',
    });

    if (existing.length > 0) {
      throw new Error('Você já é membro deste fan club');
    }

    // Verificar limite de membros
    if (club.max_members && (club.total_members || 0) >= club.max_members) {
      throw new Error('Fan Club está lotado');
    }

    // Verificar requisito de NFT
    if (club.nft_required) {
      const userNFTs = await base44.entities.JestToken.filter({ owner_id: userId });
      const hasRequiredNFT = userNFTs.some(nft => {
        if (club.nft_required.collection_id && nft.collection_id !== club.nft_required.collection_id) {
          return false;
        }
        if (club.nft_required.token_id && nft.id !== club.nft_required.token_id) {
          return false;
        }
        return true;
      });

      if (!hasRequiredNFT) {
        throw new Error('NFT específico necessário para entrar neste fan club');
      }
    }

    // Processar pagamento
    const price = paymentType === 'yearly' ? club.yearly_price : club.monthly_price;
    
    if (price > 0) {
      await walletService.deductBalance(
        userId,
        price,
        'fanclub_subscription',
        `Assinatura: ${club.name}`
      );

      // Creditar ao artista (90%)
      const artistShare = Math.floor(price * 0.9);
      await walletService.addBalance(
        club.artist_id,
        artistShare,
        'fanclub_subscription',
        `Novo membro: ${club.name}`
      );
    }

    // Buscar perfil do usuário
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Criar membership
    const now = new Date();
    const renewalDate = paymentType === 'yearly'
      ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
      : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const member = await base44.entities.FanClubMember.create({
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      fan_club_id: clubId,
      fan_club_name: club.name,
      artist_id: club.artist_id,
      tier: club.tier,
      payment_type: paymentType,
      monthly_price: club.monthly_price,
      yearly_price: club.yearly_price,
      joined_at: now.toISOString(),
      renewal_date: renewalDate.toISOString(),
      status: 'active',
      auto_renew: true,
    });

    // Atualizar contagem do club
    await base44.entities.FanClub.update(clubId, {
      total_members: (club.total_members || 0) + 1,
    });

    // Notificar artista
    await NotificationService.create(club.artist_id, {
      type: 'fanclub',
      title: '🎉 Novo Membro!',
      message: `${profile?.display_name || 'Alguém'} entrou no seu fan club "${club.name}"`,
      icon: 'Users',
      priority: 'normal',
    });

    // Notificar usuário
    await NotificationService.create(userId, {
      type: 'fanclub',
      title: '✅ Bem-vindo ao Fan Club!',
      message: `Você entrou no fan club "${club.name}"`,
      icon: 'Star',
      priority: 'high',
    });

    // Award XP
    await gamificationEngine.awardXP(userId, 50, 'fanclub_join', `Entrou no fan club ${club.name}`);

    return member;
  }

  async leaveFanClub(userId, clubId) {
    const members = await base44.entities.FanClubMember.filter({
      user_id: userId,
      fan_club_id: clubId,
      status: 'active',
    });

    if (members.length === 0) {
      throw new Error('Você não é membro deste fan club');
    }

    const member = members[0];

    await base44.entities.FanClubMember.update(member.id, {
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
    });

    // Atualizar contagem
    const club = await base44.entities.FanClub.get(clubId);
    if (club) {
      await base44.entities.FanClub.update(clubId, {
        total_members: Math.max(0, (club.total_members || 0) - 1),
      });
    }

    return { success: true };
  }

  async renewMembership(memberId) {
    const member = await base44.entities.FanClubMember.get(memberId);
    if (!member) throw new Error('Membro não encontrado');

    const club = await base44.entities.FanClub.get(member.fan_club_id);
    if (!club) throw new Error('Fan Club não encontrado');

    // Processar pagamento
    const price = member.payment_type === 'yearly' 
      ? member.yearly_price 
      : member.monthly_price;

    if (price > 0) {
      await walletService.deductBalance(
        member.user_id,
        price,
        'fanclub_renewal',
        `Renovação: ${club.name}`
      );

      const artistShare = Math.floor(price * 0.9);
      await walletService.addBalance(
        club.artist_id,
        artistShare,
        'fanclub_renewal',
        `Renovação: ${member.user_name}`
      );
    }

    // Atualizar renewal date
    const renewalPeriod = member.payment_type === 'yearly' ? 365 : 30;
    const newRenewalDate = new Date(Date.now() + renewalPeriod * 24 * 60 * 60 * 1000);

    await base44.entities.FanClubMember.update(memberId, {
      renewal_date: newRenewalDate.toISOString(),
      last_payment_date: new Date().toISOString(),
    });

    return { success: true };
  }

  async toggleAutoRenew(memberId, userId, enabled) {
    const member = await base44.entities.FanClubMember.get(memberId);
    if (!member) throw new Error('Membro não encontrado');
    if (member.user_id !== userId) throw new Error('Sem permissão');

    await base44.entities.FanClubMember.update(memberId, {
      auto_renew: enabled,
    });

    return { success: true };
  }

  // ============== EXCLUSIVE CONTENT ==============

  async addExclusiveContent(artistId, clubId, data) {
    const club = await base44.entities.FanClub.get(clubId);
    if (!club) throw new Error('Fan Club não encontrado');
    if (club.artist_id !== artistId) throw new Error('Sem permissão');

    const {
      title,
      description,
      contentType, // 'music', 'video', 'photo', 'document', 'livestream'
      contentUrl,
      thumbnailUrl,
      tier,
    } = data;

    const content = await base44.entities.ExclusiveContent.create({
      artist_id: artistId,
      fan_club_id: clubId,
      title,
      description,
      content_type: contentType,
      content_url: contentUrl,
      thumbnail_url: thumbnailUrl,
      required_tier: tier || club.tier,
      views_count: 0,
      likes_count: 0,
      status: 'published',
    });

    // Adicionar ao fan club
    const contentIds = club.exclusive_content_ids || [];
    contentIds.push(content.id);
    await base44.entities.FanClub.update(clubId, {
      exclusive_content_ids: contentIds,
    });

    // Notificar membros
    const members = await this.getMembers(clubId);
    for (const member of members.slice(0, 50)) { // Limitar notificações
      await NotificationService.create(member.user_id, {
        type: 'fanclub',
        title: '🎁 Novo Conteúdo Exclusivo!',
        message: `${club.artist_name} publicou "${title}" no fan club`,
        icon: 'Gift',
        priority: 'normal',
      });
    }

    return content;
  }

  async getExclusiveContent(clubId, userId = null) {
    const club = await base44.entities.FanClub.get(clubId);
    if (!club) throw new Error('Fan Club não encontrado');

    // Se userId fornecido, verificar se é membro
    if (userId) {
      const isMember = await this.isMember(userId, clubId);
      if (!isMember) {
        throw new Error('Acesso negado. Apenas membros podem ver este conteúdo.');
      }
    }

    return base44.entities.ExclusiveContent.filter(
      { fan_club_id: clubId, status: 'published' },
      '-created_date'
    );
  }

  // ============== QUERIES ==============

  async getArtistFanClubs(artistId) {
    return base44.entities.FanClub.filter(
      { artist_id: artistId },
      '-created_date'
    );
  }

  async getUserMemberships(userId) {
    return base44.entities.FanClubMember.filter(
      { user_id: userId, status: 'active' },
      '-joined_at'
    );
  }

  async getMembers(clubId) {
    return base44.entities.FanClubMember.filter(
      { fan_club_id: clubId, status: 'active' },
      '-joined_at'
    );
  }

  async isMember(userId, clubId) {
    const members = await base44.entities.FanClubMember.filter({
      user_id: userId,
      fan_club_id: clubId,
      status: 'active',
    });
    return members.length > 0;
  }

  async getMemberDetails(userId, clubId) {
    const members = await base44.entities.FanClubMember.filter({
      user_id: userId,
      fan_club_id: clubId,
    });
    return members[0] || null;
  }

  // ============== RENEWALS ==============

  async processRenewals() {
    // Buscar memberships que expiram hoje
    const today = new Date().toISOString().split('T')[0];
    
    const allMembers = await base44.entities.FanClubMember.filter({
      status: 'active',
    });

    const toRenew = allMembers.filter(m => {
      const renewalDate = m.renewal_date ? m.renewal_date.split('T')[0] : null;
      return renewalDate === today && m.auto_renew;
    });

    let renewed = 0;
    let failed = 0;

    for (const member of toRenew) {
      try {
        await this.renewMembership(member.id);
        renewed++;
      } catch (error) {
        // Falha no pagamento
        await base44.entities.FanClubMember.update(member.id, {
          status: 'payment_failed',
          auto_renew: false,
        });

        await NotificationService.create(member.user_id, {
          type: 'fanclub',
          title: '⚠️ Falha na Renovação',
          message: `Não foi possível renovar sua assinatura do fan club "${member.fan_club_name}". Verifique seu saldo.`,
          icon: 'AlertCircle',
          priority: 'high',
        });

        failed++;
      }
    }

    return { renewed, failed, total: toRenew.length };
  }

  // ============== STATS ==============

  async getFanClubStats(clubId) {
    const club = await base44.entities.FanClub.get(clubId);
    if (!club) throw new Error('Fan Club não encontrado');

    const members = await this.getMembers(clubId);
    const content = await base44.entities.ExclusiveContent.filter({
      fan_club_id: clubId,
    });

    const monthlyRevenue = members
      .filter(m => m.payment_type === 'monthly')
      .reduce((sum, m) => sum + (m.monthly_price || 0), 0);

    const yearlyRevenue = members
      .filter(m => m.payment_type === 'yearly')
      .reduce((sum, m) => sum + (m.yearly_price || 0), 0);

    return {
      totalMembers: members.length,
      monthlyRevenue,
      yearlyRevenue,
      totalContent: content.length,
      avgMemberDuration: this.calculateAvgDuration(members),
      retentionRate: this.calculateRetention(clubId),
    };
  }

  calculateAvgDuration(members) {
    if (members.length === 0) return 0;

    const totalDays = members.reduce((sum, m) => {
      const joined = new Date(m.joined_at);
      const now = new Date();
      const days = (now - joined) / (1000 * 60 * 60 * 24);
      return sum + days;
    }, 0);

    return Math.round(totalDays / members.length);
  }

  async calculateRetention(clubId) {
    const allMembers = await base44.entities.FanClubMember.filter({
      fan_club_id: clubId,
    });

    const active = allMembers.filter(m => m.status === 'active').length;
    const total = allMembers.length;

    return total > 0 ? (active / total) * 100 : 0;
  }

  async getPopularFanClubs(limit = 10) {
    const clubs = await base44.entities.FanClub.filter(
      { status: 'active' },
      '-total_members',
      limit
    );

    return clubs;
  }
}

export const fanClubService = new FanClubServiceClass();
export default fanClubService;