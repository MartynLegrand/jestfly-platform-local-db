import { base44 } from '@/api/base44Client';

// Action display configurations
const ACTION_CONFIG = {
  signup: { 
    verb: 'entrou na plataforma', 
    icon: 'UserPlus', 
    color: 'emerald',
    xpBase: 50 
  },
  login: { 
    verb: 'fez check-in', 
    icon: 'LogIn', 
    color: 'blue',
    xpBase: 5 
  },
  profile_update: { 
    verb: 'atualizou o perfil', 
    icon: 'User', 
    color: 'purple',
    xpBase: 10 
  },
  follow: { 
    verb: 'começou a seguir', 
    icon: 'UserPlus', 
    color: 'pink',
    xpBase: 5 
  },
  unfollow: { 
    verb: 'deixou de seguir', 
    icon: 'UserMinus', 
    color: 'gray',
    xpBase: 0 
  },
  post_create: { 
    verb: 'publicou', 
    icon: 'PenSquare', 
    color: 'blue',
    xpBase: 15 
  },
  post_like: { 
    verb: 'curtiu uma publicação de', 
    icon: 'Heart', 
    color: 'red',
    xpBase: 2 
  },
  post_comment: { 
    verb: 'comentou na publicação de', 
    icon: 'MessageCircle', 
    color: 'blue',
    xpBase: 5 
  },
  nft_mint: { 
    verb: 'criou o NFT', 
    icon: 'Sparkles', 
    color: 'violet',
    xpBase: 100 
  },
  nft_purchase: { 
    verb: 'adquiriu o NFT', 
    icon: 'ShoppingBag', 
    color: 'amber',
    xpBase: 50 
  },
  nft_sale: { 
    verb: 'vendeu o NFT', 
    icon: 'DollarSign', 
    color: 'green',
    xpBase: 30 
  },
  nft_stake: { 
    verb: 'fez stake do NFT', 
    icon: 'Lock', 
    color: 'purple',
    xpBase: 25 
  },
  nft_unstake: { 
    verb: 'retirou stake do NFT', 
    icon: 'Unlock', 
    color: 'gray',
    xpBase: 0 
  },
  store_purchase: { 
    verb: 'comprou', 
    icon: 'ShoppingCart', 
    color: 'amber',
    xpBase: 30 
  },
  airdrop_claim: { 
    verb: 'resgatou airdrop', 
    icon: 'Gift', 
    color: 'cyan',
    xpBase: 20 
  },
  achievement_unlock: { 
    verb: 'desbloqueou a conquista', 
    icon: 'Trophy', 
    color: 'amber',
    xpBase: 0 // XP already given by achievement
  },
  level_up: { 
    verb: 'subiu para o nível', 
    icon: 'TrendingUp', 
    color: 'purple',
    xpBase: 0 
  },
  challenge_complete: { 
    verb: 'completou o desafio', 
    icon: 'Target', 
    color: 'emerald',
    xpBase: 0 
  },
  mission_complete: { 
    verb: 'completou a missão', 
    icon: 'CheckCircle', 
    color: 'emerald',
    xpBase: 0 
  },
  referral_complete: { 
    verb: 'indicou', 
    icon: 'Users', 
    color: 'pink',
    xpBase: 0 
  },
  booking_create: { 
    verb: 'solicitou reserva com', 
    icon: 'Calendar', 
    color: 'orange',
    xpBase: 10 
  },
  booking_accept: { 
    verb: 'aceitou reserva de', 
    icon: 'CalendarCheck', 
    color: 'emerald',
    xpBase: 5 
  },
  live_start: { 
    verb: 'iniciou uma live', 
    icon: 'Radio', 
    color: 'red',
    xpBase: 50 
  },
  live_join: { 
    verb: 'entrou na live de', 
    icon: 'Video', 
    color: 'red',
    xpBase: 5 
  },
};

class ActivityServiceClass {
  // ============== LOG ACTIVITY ==============

  async log(userId, action, options = {}) {
    const config = ACTION_CONFIG[action] || { verb: action, icon: 'Activity', color: 'gray' };

    // Get user profile for name/avatar
    let userProfile = options.userProfile;
    if (!userProfile) {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      userProfile = profiles[0];
    }

    const activity = await base44.entities.ActivityFeed.create({
      user_id: userId,
      user_name: userProfile?.display_name || userId.split('@')[0],
      user_avatar: userProfile?.avatar_url,
      user_persona: userProfile?.persona_type || 'fan',
      action,
      target_type: options.targetType || 'none',
      target_id: options.targetId,
      target_name: options.targetName,
      target_image: options.targetImage,
      target_user_id: options.targetUserId,
      target_user_name: options.targetUserName,
      target_user_avatar: options.targetUserAvatar,
      metadata: {
        ...options.metadata,
        xp_earned: options.xpEarned || config.xpBase,
      },
      visibility: options.visibility || 'public',
      is_featured: options.isFeatured || false,
    });

    return activity;
  }

  // ============== CONVENIENCE METHODS ==============

  async logFollow(userId, targetUser, userProfile) {
    return this.log(userId, 'follow', {
      userProfile,
      targetType: 'user',
      targetUserId: targetUser.created_by,
      targetUserName: targetUser.display_name,
      targetUserAvatar: targetUser.avatar_url,
    });
  }

  async logNFTPurchase(userId, nft, amount, userProfile) {
    return this.log(userId, 'nft_purchase', {
      userProfile,
      targetType: 'nft',
      targetId: nft.id,
      targetName: nft.name,
      targetImage: nft.image_url,
      metadata: {
        amount,
        rarity: nft.rarity,
        collection: nft.collection,
      },
    });
  }

  async logAchievement(userId, achievement, userProfile) {
    return this.log(userId, 'achievement_unlock', {
      userProfile,
      targetType: 'achievement',
      targetId: achievement.id,
      targetName: achievement.title,
      targetImage: achievement.image_url,
      metadata: {
        tier: achievement.tier,
        category: achievement.category,
      },
      isFeatured: achievement.tier === 'diamond' || achievement.tier === 'platinum',
    });
  }

  async logLevelUp(userId, level, rankTitle, userProfile) {
    return this.log(userId, 'level_up', {
      userProfile,
      targetType: 'none',
      targetName: `${level} - ${rankTitle}`,
      metadata: {
        level,
        rank: rankTitle,
      },
      isFeatured: level % 10 === 0, // Feature every 10 levels
    });
  }

  async logStorePurchase(userId, item, amount, userProfile) {
    return this.log(userId, 'store_purchase', {
      userProfile,
      targetType: 'store_item',
      targetId: item.id,
      targetName: item.title,
      targetImage: item.image_url,
      metadata: {
        amount,
        item_type: item.type,
      },
    });
  }

  async logLiveStart(userId, stream, userProfile) {
    return this.log(userId, 'live_start', {
      userProfile,
      targetType: 'live',
      targetId: stream.id,
      targetName: stream.title,
      targetImage: stream.thumbnail_url,
      isFeatured: true,
    });
  }

  async logReferral(userId, referredUser, userProfile) {
    return this.log(userId, 'referral_complete', {
      userProfile,
      targetType: 'user',
      targetUserId: referredUser.created_by || referredUser.email,
      targetUserName: referredUser.display_name || referredUser.full_name,
      targetUserAvatar: referredUser.avatar_url,
    });
  }

  // ============== FETCH ACTIVITIES ==============

  // Get global public feed
  async getPublicFeed(limit = 50, skip = 0) {
    return base44.entities.ActivityFeed.filter(
      { visibility: 'public' },
      '-created_date',
      limit
    );
  }

  // Get featured activities
  async getFeaturedFeed(limit = 20) {
    return base44.entities.ActivityFeed.filter(
      { visibility: 'public', is_featured: true },
      '-created_date',
      limit
    );
  }

  // Get user's activity feed
  async getUserFeed(userId, limit = 50) {
    return base44.entities.ActivityFeed.filter(
      { user_id: userId },
      '-created_date',
      limit
    );
  }

  // Get activities from followed users
  async getFollowingFeed(userId, limit = 50) {
    // Get list of users this person follows
    const follows = await base44.entities.UserFollow.filter({ follower_id: userId });
    const followingIds = follows.map(f => f.following_id);

    if (followingIds.length === 0) return [];

    // Get activities from those users
    const allActivities = await base44.entities.ActivityFeed.filter(
      { visibility: 'public' },
      '-created_date',
      200
    );

    return allActivities
      .filter(a => followingIds.includes(a.user_id))
      .slice(0, limit);
  }

  // Get activities by action type
  async getByAction(action, limit = 50) {
    return base44.entities.ActivityFeed.filter(
      { action, visibility: 'public' },
      '-created_date',
      limit
    );
  }

  // Get activities targeting a specific entity
  async getByTarget(targetType, targetId, limit = 50) {
    return base44.entities.ActivityFeed.filter(
      { target_type: targetType, target_id: targetId },
      '-created_date',
      limit
    );
  }

  // ============== HELPERS ==============

  getActionConfig(action) {
    return ACTION_CONFIG[action] || { verb: action, icon: 'Activity', color: 'gray' };
  }

  // Format activity text
  formatActivityText(activity) {
    const config = this.getActionConfig(activity.action);
    let text = `${activity.user_name} ${config.verb}`;

    if (activity.target_user_name) {
      text += ` ${activity.target_user_name}`;
    } else if (activity.target_name) {
      text += ` ${activity.target_name}`;
    }

    return text;
  }

  // Get activity stats for user
  async getUserStats(userId) {
    const activities = await base44.entities.ActivityFeed.filter({ user_id: userId });

    const stats = {
      total: activities.length,
      byAction: {},
      totalXP: 0,
      lastActivity: null,
    };

    activities.forEach(a => {
      stats.byAction[a.action] = (stats.byAction[a.action] || 0) + 1;
      stats.totalXP += a.metadata?.xp_earned || 0;
    });

    if (activities.length > 0) {
      stats.lastActivity = activities.sort((a, b) => 
        new Date(b.created_date) - new Date(a.created_date)
      )[0];
    }

    return stats;
  }
}

export const ActivityService = new ActivityServiceClass();
export default ActivityService;