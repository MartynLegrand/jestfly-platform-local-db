/**
 * FanClubService - Clubes de fãs exclusivos
 * Tiers, membros, conteúdo exclusivo
 */

import { base44 } from "@/api/base44Client";
import { walletService } from '@/components/wallet/WalletService';
import { NotificationService } from '@/components/notifications/NotificationService';

class FanClubServiceClass {
  // ============== CLUB MANAGEMENT ==============

  async createClub(artistId, data) {
    const { name, description, image_url, tier, monthly_price, benefits, max_members } = data;

    // Get artist profile
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const artistProfile = profiles[0];

    // Check if artist already has a club at this tier
    const existingClubs = await base44.entities.FanClub.filter({
      artist_id: artistId,
      tier,
    });

    if (existingClubs.length > 0) {
      return { success: false, error: 'Você já tem um clube neste tier' };
    }

    const club = await base44.entities.FanClub.create({
      artist_id: artistId,
      artist_name: artistProfile?.display_name || 'Artista',
      name,
      description,
      image_url,
      tier: tier || 'free',
      monthly_price: monthly_price || 0,
      benefits: benefits || [],
      max_members,
      member_count: 0,
      is_active: true,
      exclusive_content_count: 0,
    });

    return { success: true, club };
  }

  async updateClub(clubId, artistId, data) {
    const clubs = await base44.entities.FanClub.filter({ id: clubId });
    const club = clubs[0];

    if (!club || club.artist_id !== artistId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.FanClub.update(clubId, data);

    return { success: true };
  }

  async getArtistClubs(artistId) {
    return base44.entities.FanClub.filter({ artist_id: artistId, is_active: true });
  }

  async getClubDetails(clubId) {
    const clubs = await base44.entities.FanClub.filter({ id: clubId });
    return clubs[0] || null;
  }

  // ============== MEMBERSHIP ==============

  async joinClub(userId, clubId) {
    const clubs = await base44.entities.FanClub.filter({ id: clubId });
    const club = clubs[0];

    if (!club || !club.is_active) {
      return { success: false, error: 'Clube não disponível' };
    }

    // Check if already member
    const existingMembership = await base44.entities.FanClubMember.filter({
      club_id: clubId,
      user_id: userId,
      status: 'active',
    });

    if (existingMembership.length > 0) {
      return { success: false, error: 'Você já é membro deste clube' };
    }

    // Check member limit
    if (club.max_members && club.member_count >= club.max_members) {
      return { success: false, error: 'Clube lotado' };
    }

    // Check requirements
    if (club.requirements) {
      const meetsReqs = await this._checkRequirements(userId, club.requirements);
      if (!meetsReqs.success) {
        return { success: false, error: meetsReqs.error };
      }
    }

    // Get user profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const userProfile = profiles[0];

    // Process payment for paid tiers
    if (club.monthly_price > 0) {
      const wallet = await walletService.getOrCreateWallet(userId);
      if ((wallet.jestcoin_balance || 0) < club.monthly_price) {
        return { success: false, error: 'Saldo insuficiente' };
      }

      await walletService.deductBalance(userId, club.monthly_price, 'fanclub', `Assinatura: ${club.name}`);
      await walletService.addBalance(club.artist_id, club.monthly_price * 0.9, 'fanclub', `Assinatura: ${club.name}`);
    }

    const expiresAt = club.monthly_price > 0 
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const membership = await base44.entities.FanClubMember.create({
      club_id: clubId,
      user_id: userId,
      user_name: userProfile?.display_name || 'Usuário',
      user_avatar: userProfile?.avatar_url,
      tier: club.tier,
      status: 'active',
      joined_at: new Date().toISOString(),
      expires_at: expiresAt,
      auto_renew: club.monthly_price > 0,
      total_paid: club.monthly_price,
      months_subscribed: 1,
    });

    // Update member count
    await base44.entities.FanClub.update(clubId, {
      member_count: (club.member_count || 0) + 1,
    });

    // Notify artist
    await NotificationService.create(club.artist_id, {
      type: 'follow',
      title: 'Novo Membro!',
      message: `${userProfile?.display_name || 'Alguém'} entrou no ${club.name}`,
      icon: 'UserPlus',
      color: 'purple',
    });

    return { success: true, membership };
  }

  async leaveClub(userId, clubId) {
    const memberships = await base44.entities.FanClubMember.filter({
      club_id: clubId,
      user_id: userId,
      status: 'active',
    });

    const membership = memberships[0];
    if (!membership) {
      return { success: false, error: 'Você não é membro deste clube' };
    }

    await base44.entities.FanClubMember.update(membership.id, {
      status: 'cancelled',
      auto_renew: false,
    });

    // Update member count
    const clubs = await base44.entities.FanClub.filter({ id: clubId });
    if (clubs[0]) {
      await base44.entities.FanClub.update(clubId, {
        member_count: Math.max(0, (clubs[0].member_count || 0) - 1),
      });
    }

    return { success: true };
  }

  async getUserMemberships(userId) {
    return base44.entities.FanClubMember.filter({ user_id: userId, status: 'active' });
  }

  async getClubMembers(clubId, limit = 50) {
    return base44.entities.FanClubMember.filter({ club_id: clubId, status: 'active' }, '-joined_at', limit);
  }

  async isMember(userId, clubId) {
    const memberships = await base44.entities.FanClubMember.filter({
      club_id: clubId,
      user_id: userId,
      status: 'active',
    });
    return memberships.length > 0;
  }

  // ============== EXCLUSIVE CONTENT ==============

  async createExclusiveContent(artistId, data) {
    const { club_id, title, description, content_type, media_url, thumbnail_url, required_tier, unlock_price } = data;

    // Verify ownership
    const clubs = await base44.entities.FanClub.filter({ id: club_id });
    const club = clubs[0];

    if (!club || club.artist_id !== artistId) {
      return { success: false, error: 'Sem permissão' };
    }

    // Get artist profile
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });

    const content = await base44.entities.ExclusiveContent.create({
      artist_id: artistId,
      artist_name: profiles[0]?.display_name || 'Artista',
      club_id,
      title,
      description,
      content_type: content_type || 'video',
      media_url,
      thumbnail_url,
      required_tier: required_tier || 'basic',
      unlock_price: unlock_price || 0,
      views_count: 0,
      likes_count: 0,
      published_at: new Date().toISOString(),
    });

    // Update content count
    await base44.entities.FanClub.update(club_id, {
      exclusive_content_count: (club.exclusive_content_count || 0) + 1,
    });

    // Notify members
    const members = await base44.entities.FanClubMember.filter({ club_id, status: 'active' });
    for (const member of members.slice(0, 100)) {
      await NotificationService.create(member.user_id, {
        type: 'nft',
        title: 'Novo Conteúdo Exclusivo!',
        message: `${profiles[0]?.display_name || 'Artista'} postou: ${title}`,
        icon: 'Star',
        color: 'purple',
      });
    }

    return { success: true, content };
  }

  async getExclusiveContent(userId, clubId, requiredTier = null) {
    // Check membership
    const membership = await this._getUserMembershipForClub(userId, clubId);
    
    let content = await base44.entities.ExclusiveContent.filter({ club_id: clubId }, '-published_at', 50);

    // Filter by tier access
    const tierOrder = ['free', 'basic', 'premium', 'vip'];
    const userTierIndex = membership ? tierOrder.indexOf(membership.tier) : -1;

    if (requiredTier) {
      content = content.filter(c => c.required_tier === requiredTier);
    }

    // Add access info
    content = content.map(c => {
      const contentTierIndex = tierOrder.indexOf(c.required_tier);
      return {
        ...c,
        has_access: userTierIndex >= contentTierIndex,
        can_unlock: c.unlock_price > 0,
      };
    });

    return content;
  }

  async unlockContent(userId, contentId) {
    const contents = await base44.entities.ExclusiveContent.filter({ id: contentId });
    const content = contents[0];

    if (!content || !content.unlock_price) {
      return { success: false, error: 'Conteúdo não pode ser desbloqueado' };
    }

    // Check balance
    const wallet = await walletService.getOrCreateWallet(userId);
    if ((wallet.jestcoin_balance || 0) < content.unlock_price) {
      return { success: false, error: 'Saldo insuficiente' };
    }

    // Process payment
    await walletService.deductBalance(userId, content.unlock_price, 'exclusive_content', `Desbloqueio: ${content.title}`);
    await walletService.addBalance(content.artist_id, content.unlock_price * 0.9, 'exclusive_content', `Venda: ${content.title}`);

    // Record unlock (could create an entity for this)
    // For now, just return success
    return { success: true, content };
  }

  // ============== RENEWALS ==============

  async processRenewals() {
    const now = new Date();
    const memberships = await base44.entities.FanClubMember.filter({
      status: 'active',
      auto_renew: true,
    });

    const dueRenewals = memberships.filter(m => 
      m.expires_at && new Date(m.expires_at) <= now
    );

    const results = [];

    for (const membership of dueRenewals) {
      const result = await this._renewMembership(membership);
      results.push(result);
    }

    return {
      processed: results.length,
      success: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
    };
  }

  async _renewMembership(membership) {
    const clubs = await base44.entities.FanClub.filter({ id: membership.club_id });
    const club = clubs[0];

    if (!club || !club.is_active) {
      await base44.entities.FanClubMember.update(membership.id, { status: 'expired' });
      return { success: false, error: 'Club inactive' };
    }

    // Check balance
    const wallet = await walletService.getOrCreateWallet(membership.user_id);
    if ((wallet.jestcoin_balance || 0) < club.monthly_price) {
      await base44.entities.FanClubMember.update(membership.id, { status: 'expired' });
      
      await NotificationService.create(membership.user_id, {
        type: 'transaction',
        title: 'Assinatura Expirada',
        message: `Sua assinatura do ${club.name} expirou por saldo insuficiente`,
        icon: 'AlertCircle',
        color: 'red',
      });

      return { success: false, error: 'Insufficient balance' };
    }

    // Process payment
    await walletService.deductBalance(membership.user_id, club.monthly_price, 'fanclub', `Renovação: ${club.name}`);
    await walletService.addBalance(club.artist_id, club.monthly_price * 0.9, 'fanclub', `Renovação: ${club.name}`);

    const newExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await base44.entities.FanClubMember.update(membership.id, {
      expires_at: newExpiresAt,
      total_paid: (membership.total_paid || 0) + club.monthly_price,
      months_subscribed: (membership.months_subscribed || 0) + 1,
    });

    return { success: true };
  }

  // ============== HELPERS ==============

  async _getUserMembershipForClub(userId, clubId) {
    const memberships = await base44.entities.FanClubMember.filter({
      club_id: clubId,
      user_id: userId,
      status: 'active',
    });
    return memberships[0] || null;
  }

  async _checkRequirements(userId, requirements) {
    // Check level requirement
    if (requirements.min_level) {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (!levels[0] || levels[0].current_level < requirements.min_level) {
        return { success: false, error: `Nível mínimo: ${requirements.min_level}` };
      }
    }

    // Check NFT requirement
    if (requirements.required_nft_id) {
      const nfts = await base44.entities.JestToken.filter({
        id: requirements.required_nft_id,
        owner_id: userId,
      });
      if (nfts.length === 0) {
        return { success: false, error: 'NFT obrigatório não encontrado' };
      }
    }

    // Check badge requirement
    if (requirements.required_badge_id) {
      const badges = await base44.entities.UserBadge.filter({
        user_id: userId,
        badge_id: requirements.required_badge_id,
      });
      if (badges.length === 0) {
        return { success: false, error: 'Badge obrigatória não encontrada' };
      }
    }

    return { success: true };
  }
}

export const fanClubService = new FanClubServiceClass();
export default fanClubService;