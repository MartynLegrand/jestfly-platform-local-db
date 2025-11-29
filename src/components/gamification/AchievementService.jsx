/**
 * AchievementService - Gerencia conquistas e desbloqueios
 */

import { base44 } from "@/api/base44Client";

class AchievementServiceClass {
  
  // Verificar e desbloquear conquistas
  async checkAndUnlockAchievements(userId) {
    if (!userId) return [];

    const unlockedAchievements = [];

    try {
      // Buscar conquistas ativas
      const achievements = await base44.entities.Achievement.filter({ is_active: true });
      
      // Buscar conquistas já desbloqueadas pelo usuário
      const userAchievements = await base44.entities.UserAchievement.filter({ user_id: userId });
      const unlockedIds = new Set(userAchievements.map(ua => ua.achievement_id));

      // Buscar dados do usuário para verificar requisitos
      const userLevel = await this._getUserLevel(userId);
      const userStats = await this._getUserStats(userId);

      for (const achievement of achievements) {
        // Pular se já desbloqueado
        if (unlockedIds.has(achievement.id)) continue;

        // Verificar se atende aos requisitos
        const meetsRequirements = await this._checkRequirements(achievement, userId, userLevel, userStats);

        if (meetsRequirements) {
          // Desbloquear
          const unlocked = await this.unlockAchievement(userId, achievement);
          if (unlocked) {
            unlockedAchievements.push(achievement);
          }
        }
      }

    } catch (error) {
      console.error('Erro ao verificar achievements:', error);
    }

    return unlockedAchievements;
  }

  // Desbloquear uma conquista específica
  async unlockAchievement(userId, achievement) {
    try {
      // Verificar se já existe
      const existing = await base44.entities.UserAchievement.filter({
        user_id: userId,
        achievement_id: achievement.id
      });

      if (existing.length > 0) return null;

      // Criar registro
      const userAchievement = await base44.entities.UserAchievement.create({
        user_id: userId,
        achievement_id: achievement.id,
        achievement_name: achievement.name,
        achievement_icon: achievement.icon,
        achievement_rarity: achievement.rarity,
        unlocked_at: new Date().toISOString(),
        xp_rewarded: achievement.xp_reward || 0,
        jestcoin_rewarded: achievement.jestcoin_reward || 0
      });

      // Dar recompensas
      if (achievement.xp_reward > 0) {
        await this._awardXP(userId, achievement.xp_reward);
      }

      if (achievement.jestcoin_reward > 0) {
        await this._awardJestCoin(userId, achievement.jestcoin_reward, `Conquista: ${achievement.name}`);
      }

      // Criar notificação
      await base44.entities.Notification.create({
        user_id: userId,
        type: 'achievement',
        title: '🏆 Nova Conquista!',
        message: `Você desbloqueou "${achievement.name}"!`,
        icon: 'Trophy',
        color: 'amber',
        action_url: '/achievements',
        priority: 'high',
        metadata: {
          achievement_id: achievement.id,
          xp_reward: achievement.xp_reward,
          jestcoin_reward: achievement.jestcoin_reward
        }
      });

      return userAchievement;

    } catch (error) {
      console.error('Erro ao desbloquear achievement:', error);
      return null;
    }
  }

  // Verificar requisitos de uma conquista
  async _checkRequirements(achievement, userId, userLevel, userStats) {
    const { requirement_type, requirement_value } = achievement;

    switch (requirement_type) {
      case 'level':
        return userLevel?.current_level >= requirement_value;

      case 'xp_total':
        return userLevel?.total_xp >= requirement_value;

      case 'nfts_owned':
        return userStats.nftsOwned >= requirement_value;

      case 'nft_rarity':
        // Verificar se possui NFT de determinada raridade
        return userStats.nftsByRarity?.[achievement.metadata?.rarity] >= requirement_value;

      case 'posts_count':
        return userStats.postsCount >= requirement_value;

      case 'followers_count':
        return userStats.followersCount >= requirement_value;

      case 'referrals_count':
        return userStats.referralsCount >= requirement_value;

      case 'transactions_count':
        return userStats.transactionsCount >= requirement_value;

      case 'streak_days':
        return userLevel?.login_streak >= requirement_value;

      case 'bookings_completed':
        return userStats.bookingsCompleted >= requirement_value;

      case 'challenges_completed':
        return userStats.challengesCompleted >= requirement_value;

      case 'flow_count':
        return userStats.flowsCreated >= requirement_value;

      case 'manual':
        // Requer atribuição manual
        return false;

      default:
        return false;
    }
  }

  // Buscar nível do usuário
  async _getUserLevel(userId) {
    try {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      return levels[0] || { current_level: 1, total_xp: 0, streak_count: 0 };
    } catch {
      return { current_level: 1, total_xp: 0, streak_count: 0 };
    }
  }

  // Buscar estatísticas do usuário
  async _getUserStats(userId) {
    const stats = {
      nftsOwned: 0,
      nftsByRarity: {},
      postsCount: 0,
      followersCount: 0,
      followingCount: 0,
      referralsCount: 0,
      transactionsCount: 0,
      bookingsCompleted: 0,
      challengesCompleted: 0,
      flowsCreated: 0,
      missionsCompleted: 0,
      totalJCEarned: 0,
      totalJCSpent: 0,
      likesReceived: 0,
      commentsReceived: 0,
    };

    try {
      // NFTs owned with rarity breakdown
      const nfts = await base44.entities.JestToken.filter({ owner_id: userId });
      stats.nftsOwned = nfts.length;
      stats.nftsByRarity = nfts.reduce((acc, nft) => {
        acc[nft.rarity] = (acc[nft.rarity] || 0) + 1;
        return acc;
      }, {});

      // Posts
      const posts = await base44.entities.CommunityPost.filter({ author_id: userId });
      stats.postsCount = posts.length;
      stats.likesReceived = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);
      stats.commentsReceived = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);

      // Followers / Following
      const followers = await base44.entities.UserFollow.filter({ following_id: userId });
      stats.followersCount = followers.length;
      const following = await base44.entities.UserFollow.filter({ follower_id: userId });
      stats.followingCount = following.length;

      // Referrals
      const referrals = await base44.entities.Referral.filter({ referrer_id: userId, status: 'rewarded' });
      stats.referralsCount = referrals.length;

      // Transactions with totals
      const transactions = await base44.entities.Transaction.filter({ user_id: userId });
      stats.transactionsCount = transactions.length;
      stats.totalJCEarned = transactions
        .filter(t => t.type === 'earn')
        .reduce((sum, t) => sum + (t.amount || 0), 0);
      stats.totalJCSpent = transactions
        .filter(t => t.type === 'spend')
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      // Bookings completed (as fan and artist)
      const bookingsFan = await base44.entities.Booking.filter({ requester_id: userId, status: 'completed' });
      const bookingsArtist = await base44.entities.Booking.filter({ artist_id: userId, status: 'completed' });
      stats.bookingsCompleted = bookingsFan.length + bookingsArtist.length;

      // Challenges completed
      const challenges = await base44.entities.ChallengeProgress.filter({ user_id: userId, status: 'completed' });
      stats.challengesCompleted = challenges.length;

      // Flows created
      const flows = await base44.entities.PlannerFlow.filter({ created_by: userId });
      stats.flowsCreated = flows.length;

      // Missions completed
      const missions = await base44.entities.UserMissionProgress.filter({ user_id: userId, completed: true });
      stats.missionsCompleted = missions.length;

    } catch (error) {
      console.error('Erro ao buscar stats:', error);
    }

    return stats;
  }

  // Award XP (simplified)
  async _awardXP(userId, amount) {
    try {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (levels.length > 0) {
        const level = levels[0];
        await base44.entities.UserLevel.update(level.id, {
          current_xp: (level.current_xp || 0) + amount,
          total_xp: (level.total_xp || 0) + amount,
          last_xp_gain: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Erro ao dar XP:', error);
    }
  }

  // Award JestCoin (simplified)
  async _awardJestCoin(userId, amount, description) {
    try {
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets.length > 0) {
        const wallet = wallets[0];
        await base44.entities.Wallet.update(wallet.id, {
          jestcoin_balance: (wallet.jestcoin_balance || 0) + amount,
          total_earned: (wallet.total_earned || 0) + amount
        });

        // Create transaction record
        await base44.entities.Transaction.create({
          user_id: userId,
          type: 'earn',
          amount: amount,
          source: 'achievement',
          description: description,
          status: 'completed'
        });
      }
    } catch (error) {
      console.error('Erro ao dar JestCoin:', error);
    }
  }

  // Listar conquistas do usuário
  async getUserAchievements(userId) {
    try {
      return await base44.entities.UserAchievement.filter({ user_id: userId }, '-unlocked_at');
    } catch (error) {
      console.error('Erro ao listar achievements:', error);
      return [];
    }
  }

  // Listar todas as conquistas disponíveis
  async getAllAchievements() {
    try {
      return await base44.entities.Achievement.filter({ is_active: true });
    } catch (error) {
      console.error('Erro ao listar todos achievements:', error);
      return [];
    }
  }

  // Obter progresso do usuário em conquistas
  async getAchievementProgress(userId) {
    const allAchievements = await this.getAllAchievements();
    const userAchievements = await this.getUserAchievements(userId);
    const unlockedIds = new Set(userAchievements.map(ua => ua.achievement_id));

    return {
      total: allAchievements.length,
      unlocked: userAchievements.length,
      percentage: allAchievements.length > 0 
        ? Math.round((userAchievements.length / allAchievements.length) * 100)
        : 0,
      achievements: allAchievements.map(a => ({
        ...a,
        unlocked: unlockedIds.has(a.id)
      }))
    };
  }
}

export const AchievementService = new AchievementServiceClass();
export default AchievementService;