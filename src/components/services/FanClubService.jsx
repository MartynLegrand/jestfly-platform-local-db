/**
 * FanClubService - Sistema de clubes de fãs
 * Memberships, conteúdo exclusivo, renovações
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { walletService } from "@/components/wallet/WalletService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class FanClubServiceClass {
  
  async createFanClub(artistId, data) {
    const {
      name,
      description,
      coverImage,
      tiers,
      benefits,
    } = data;

    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const profile = profiles[0];

    const fanClub = await base44.entities.FanClub.create({
      artist_id: artistId,
      artist_name: profile?.display_name || artistId.split('@')[0],
      artist_avatar: profile?.avatar_url,
      name,
      description,
      cover_image: coverImage,
      tiers: tiers || [
        { name: 'Bronze', price: 50, duration_days: 30, benefits: ['Acesso ao chat exclusivo'] },
        { name: 'Silver', price: 100, duration_days: 30, benefits: ['Chat exclusivo', 'Badge especial'] },
        { name: 'Gold', price: 200, duration_days: 30, benefits: ['Chat', 'Badge', 'NFT exclusivo mensal'] },
      ],
      benefits: benefits || [],
      members_count: 0,
      status: 'active',
    });

    return fanClub;
  }

  async joinFanClub(fanClubId, userId, tierId) {
    const fanClub = await base44.entities.FanClub.get(fanClubId);
    
    if (!fanClub) throw new Error('Fan Club não encontrado');
    if (fanClub.status !== 'active') throw new Error('Fan Club não está ativo');

    const tier = fanClub.tiers?.find(t => t.id === tierId || t.name === tierId);
    if (!tier) throw new Error('Tier não encontrado');

    const existing = await base44.entities.FanClubMember.filter({
      fanclub_id: fanClubId,
      user_id: userId,
      status: 'active',
    });

    if (existing.length > 0) {
      throw new Error('Você já é membro deste Fan Club');
    }

    await walletService.deductBalance(
      userId,
      tier.price,
      'fanclub_membership',
      `Fan Club: ${fanClub.name} (${tier.name})`
    );

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    const expiresAt = new Date(Date.now() + tier.duration_days * 24 * 60 * 60 * 1000);

    const member = await base44.entities.FanClubMember.create({
      fanclub_id: fanClubId,
      fanclub_name: fanClub.name,
      artist_id: fanClub.artist_id,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      tier: tier.name,
      tier_price: tier.price,
      joined_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
      status: 'active',
      auto_renew: true,
    });

    await base44.entities.FanClub.update(fanClubId, {
      members_count: (fanClub.members_count || 0) + 1,
    });

    await this.grantMemberBenefits(userId, fanClub, tier);

    await NotificationService.create(userId, {
      type: 'fanclub',
      title: '🎉 Bem-vindo ao Fan Club!',
      message: `Você é agora membro ${tier.name} de ${fanClub.name}`,
      icon: 'Users',
      priority: 'high',
    });

    await NotificationService.create(fanClub.artist_id, {
      type: 'fanclub',
      title: '👥 Novo Membro!',
      message: `${profile?.display_name || 'Alguém'} entrou no seu Fan Club (${tier.name})`,
      icon: 'UserPlus',
      priority: 'normal',
    });

    return member;
  }

  async renewMembership(memberId, userId) {
    const member = await base44.entities.FanClubMember.get(memberId);
    
    if (!member || member.user_id !== userId) {
      throw new Error('Membership não encontrada');
    }

    const fanClub = await base44.entities.FanClub.get(member.fanclub_id);
    const tier = fanClub.tiers?.find(t => t.name === member.tier);

    if (!tier) throw new Error('Tier não encontrado');

    await walletService.deductBalance(
      userId,
      tier.price,
      'fanclub_renewal',
      `Renovação: ${fanClub.name}`
    );

    const newExpiresAt = new Date(
      Math.max(new Date(member.expires_at), new Date()).getTime() + 
      tier.duration_days * 24 * 60 * 60 * 1000
    );

    await base44.entities.FanClubMember.update(memberId, {
      expires_at: newExpiresAt.toISOString(),
      last_renewal: new Date().toISOString(),
      status: 'active',
    });

    return { success: true, expiresAt: newExpiresAt };
  }

  async cancelMembership(memberId, userId) {
    const member = await base44.entities.FanClubMember.get(memberId);
    
    if (!member || member.user_id !== userId) {
      throw new Error('Membership não encontrada');
    }

    await base44.entities.FanClubMember.update(memberId, {
      auto_renew: false,
      status: 'cancelled',
    });

    return { success: true };
  }

  async getUserProgress(battlePassId, userId) {
    const progress = await base44.entities.BattlePassProgress.filter({
      battlepass_id: battlePassId,
      user_id: userId,
    });

    return progress[0] || null;
  }

  async grantMemberBenefits(userId, fanClub, tier) {
    if (tier.badge_id) {
      const badges = await base44.entities.Badge.filter({ id: tier.badge_id });
      if (badges[0]) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: tier.badge_id,
          badge_name: badges[0].name,
          badge_icon: badges[0].icon,
          badge_rarity: badges[0].rarity,
        });
      }
    }

    if (tier.welcome_jestcoin) {
      await walletService.addBalance(
        userId,
        tier.welcome_jestcoin,
        'fanclub_bonus',
        `Bônus Fan Club: ${fanClub.name}`
      );
    }

    if (tier.xp_bonus) {
      await gamificationEngine.awardXP(
        userId,
        tier.xp_bonus,
        'fanclub',
        `Fan Club: ${fanClub.name}`
      );
    }
  }

  async processExpiredMemberships() {
    const now = new Date().toISOString();
    
    const members = await base44.entities.FanClubMember.filter({
      status: 'active',
    });

    const expired = members.filter(m => m.expires_at <= now);

    for (const member of expired) {
      if (member.auto_renew) {
        try {
          await this.renewMembership(member.id, member.user_id);
        } catch (error) {
          await base44.entities.FanClubMember.update(member.id, {
            status: 'expired',
          });

          await NotificationService.create(member.user_id, {
            type: 'fanclub',
            title: '⏰ Membership Expirado',
            message: `Sua membership em ${member.fanclub_name} expirou. Saldo insuficiente para renovar.`,
            icon: 'AlertCircle',
            priority: 'high',
          });
        }
      } else {
        await base44.entities.FanClubMember.update(member.id, {
          status: 'expired',
        });

        await NotificationService.create(member.user_id, {
          type: 'fanclub',
          title: '⏰ Membership Expirado',
          message: `Sua membership em ${member.fanclub_name} expirou.`,
          icon: 'Clock',
          priority: 'normal',
        });
      }
    }

    return { processed: expired.length };
  }

  async getArtistFanClub(artistId) {
    const clubs = await base44.entities.FanClub.filter({ artist_id: artistId });
    return clubs[0] || null;
  }

  async getFanClubMembers(fanClubId, options = {}) {
    const { status, tier, limit = 100 } = options;

    let query = { fanclub_id: fanClubId };
    if (status) query.status = status;
    if (tier) query.tier = tier;

    return base44.entities.FanClubMember.filter(query, '-joined_at', limit);
  }

  async getUserMemberships(userId) {
    return base44.entities.FanClubMember.filter(
      { user_id: userId },
      '-joined_at'
    );
  }

  async isMember(fanClubId, userId) {
    const members = await base44.entities.FanClubMember.filter({
      fanclub_id: fanClubId,
      user_id: userId,
      status: 'active',
    });

    if (members.length === 0) return false;

    const member = members[0];
    if (new Date(member.expires_at) < new Date()) {
      return false;
    }

    return true;
  }

  async getFanClubStats(fanClubId) {
    const members = await base44.entities.FanClubMember.filter({
      fanclub_id: fanClubId,
    });

    const tierCounts = {};
    members.forEach(m => {
      tierCounts[m.tier] = (tierCounts[m.tier] || 0) + 1;
    });

    const totalRevenue = members
      .filter(m => m.status === 'active')
      .reduce((sum, m) => sum + (m.tier_price || 0), 0);

    return {
      totalMembers: members.filter(m => m.status === 'active').length,
      expiredMembers: members.filter(m => m.status === 'expired').length,
      tierDistribution: tierCounts,
      totalRevenue,
      avgMembershipValue: members.length > 0 
        ? totalRevenue / members.filter(m => m.status === 'active').length 
        : 0,
    };
  }
}

export const fanClubService = new FanClubServiceClass();
export default fanClubService;