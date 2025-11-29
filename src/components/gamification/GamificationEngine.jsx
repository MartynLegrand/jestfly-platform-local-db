/**
 * GamificationEngine - Motor de gamificação completo
 * XP, níveis, streaks, achievements, missões diárias
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

// Configuração de níveis
const LEVEL_CONFIG = {
  baseXP: 100,
  multiplier: 1.5, // XP necessário aumenta 50% por nível
  maxLevel: 100,
};

// Tiers de rank
const RANK_TIERS = {
  1: { tier: 'bronze', title: 'JestFlyer Iniciante' },
  5: { tier: 'bronze', title: 'JestFlyer Bronze' },
  10: { tier: 'silver', title: 'JestFlyer Prata' },
  20: { tier: 'gold', title: 'JestFlyer Ouro' },
  35: { tier: 'platinum', title: 'JestFlyer Platina' },
  50: { tier: 'diamond', title: 'JestFlyer Diamante' },
  75: { tier: 'master', title: 'JestFlyer Mestre' },
  100: { tier: 'legend', title: 'JestFlyer Lenda' },
};

// XP por ação
const XP_ACTIONS = {
  login: 5,
  daily_bonus: 10,
  post: 15,
  comment: 5,
  like: 2,
  follow: 3,
  nft_mint: 50,
  nft_purchase: 30,
  nft_sale: 40,
  nft_stake: 20,
  airdrop_claim: 25,
  booking_complete: 50,
  referral: 100,
  achievement: 0, // Definido pelo achievement
  store_purchase: 15,
  profile_complete: 50,
};

class GamificationEngineClass {

  // Calcular XP necessário para um nível
  getXPForLevel(level) {
    return Math.floor(LEVEL_CONFIG.baseXP * Math.pow(LEVEL_CONFIG.multiplier, level - 1));
  }

  // Calcular nível a partir do XP total
  getLevelFromTotalXP(totalXP) {
    let level = 1;
    let xpAccumulated = 0;
    
    while (level < LEVEL_CONFIG.maxLevel) {
      const xpNeeded = this.getXPForLevel(level);
      if (xpAccumulated + xpNeeded > totalXP) break;
      xpAccumulated += xpNeeded;
      level++;
    }
    
    return {
      level,
      currentXP: totalXP - xpAccumulated,
      xpToNext: this.getXPForLevel(level),
    };
  }

  // Obter rank tier para um nível
  getRankForLevel(level) {
    let rank = RANK_TIERS[1];
    
    Object.entries(RANK_TIERS)
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .forEach(([lvl, info]) => {
        if (level >= parseInt(lvl)) rank = info;
      });
    
    return rank;
  }

  // Buscar ou criar UserLevel
  async getUserLevel(userId) {
    let levels = await base44.entities.UserLevel.filter({ user_id: userId });
    
    if (levels.length === 0) {
      // Criar novo registro
      const newLevel = await base44.entities.UserLevel.create({
        user_id: userId,
        current_level: 1,
        current_xp: 0,
        total_xp: 0,
        xp_to_next_level: this.getXPForLevel(1),
        rank_tier: 'bronze',
        rank_title: 'JestFlyer Iniciante',
        xp_multiplier: 1,
        login_streak: 0,
        max_streak: 0,
        weekly_xp: 0,
        monthly_xp: 0,
      });
      return newLevel;
    }
    
    return levels[0];
  }

  // Dar XP ao usuário
  async awardXP(userId, amount, action, description = '') {
    const userLevel = await this.getUserLevel(userId);
    
    // Aplicar multiplicador
    const finalAmount = Math.floor(amount * (userLevel.xp_multiplier || 1));
    
    // Calcular novos valores
    const newTotalXP = (userLevel.total_xp || 0) + finalAmount;
    const levelInfo = this.getLevelFromTotalXP(newTotalXP);
    const rank = this.getRankForLevel(levelInfo.level);
    
    const leveledUp = levelInfo.level > userLevel.current_level;
    
    // Atualizar
    await base44.entities.UserLevel.update(userLevel.id, {
      current_level: levelInfo.level,
      current_xp: levelInfo.currentXP,
      total_xp: newTotalXP,
      xp_to_next_level: levelInfo.xpToNext,
      rank_tier: rank.tier,
      rank_title: rank.title,
      weekly_xp: (userLevel.weekly_xp || 0) + finalAmount,
      monthly_xp: (userLevel.monthly_xp || 0) + finalAmount,
    });

    // Notificar level up
    if (leveledUp) {
      await this._handleLevelUp(userId, levelInfo.level, rank);
    }

    return {
      xpAwarded: finalAmount,
      newLevel: levelInfo.level,
      leveledUp,
      totalXP: newTotalXP,
    };
  }

  // Processar login diário
  async processLogin(userId) {
    const userLevel = await this.getUserLevel(userId);
    const today = new Date().toISOString().split('T')[0];
    
    // Verificar se já logou hoje
    if (userLevel.last_login_date === today) {
      return { already_logged: true, streak: userLevel.login_streak };
    }

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    let newStreak = 1;
    if (userLevel.last_login_date === yesterday) {
      // Continua streak
      newStreak = (userLevel.login_streak || 0) + 1;
    }

    // Calcular bônus de streak
    const streakBonus = Math.min(newStreak * 2, 20); // Máximo 20 XP bônus
    const totalXP = XP_ACTIONS.login + XP_ACTIONS.daily_bonus + streakBonus;

    // Atualizar
    await base44.entities.UserLevel.update(userLevel.id, {
      login_streak: newStreak,
      last_login_date: today,
      max_streak: Math.max(userLevel.max_streak || 0, newStreak),
    });

    // Dar XP
    await this.awardXP(userId, totalXP, 'login', 'Login diário');

    return {
      streak: newStreak,
      xp_earned: totalXP,
      streak_bonus: streakBonus,
    };
  }

  // Rastrear ação para missões
  async trackAction(userId, action, count = 1) {
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar missões do dia que requerem essa ação
    const dailyMissions = await base44.entities.DailyMission.filter({
      action,
      is_active: true,
    });

    for (const mission of dailyMissions) {
      // Buscar ou criar progresso
      let progress = await base44.entities.UserMissionProgress.filter({
        user_id: userId,
        mission_id: mission.id,
        date: today,
      });

      if (progress.length === 0) {
        // Criar progresso
        progress = [await base44.entities.UserMissionProgress.create({
          user_id: userId,
          mission_id: mission.id,
          date: today,
          current_count: 0,
          completed: false,
          claimed: false,
        })];
      }

      const currentProgress = progress[0];
      
      if (currentProgress.completed) continue;

      // Atualizar progresso
      const newCount = (currentProgress.current_count || 0) + count;
      const completed = newCount >= mission.target_count;

      await base44.entities.UserMissionProgress.update(currentProgress.id, {
        current_count: newCount,
        completed,
        completed_at: completed ? new Date().toISOString() : null,
      });

      // Notificar se completou
      if (completed) {
        await NotificationService.create(userId, {
          type: 'achievement',
          title: '✅ Missão Completada!',
          message: `Você completou "${mission.title}"`,
          icon: 'Target',
          color: 'emerald',
        });
      }
    }
  }

  // Claim de rewards de missão
  async claimMissionRewards(userId, missionId) {
    const today = new Date().toISOString().split('T')[0];
    
    // Buscar progresso
    const progress = await base44.entities.UserMissionProgress.filter({
      user_id: userId,
      mission_id: missionId,
      date: today,
    });

    if (progress.length === 0) {
      throw new Error('Missão não encontrada');
    }

    const missionProgress = progress[0];
    
    if (!missionProgress.completed) {
      throw new Error('Missão não completada');
    }
    
    if (missionProgress.claimed) {
      throw new Error('Rewards já resgatados');
    }

    // Buscar missão
    const missions = await base44.entities.DailyMission.filter({ id: missionId });
    const mission = missions[0];
    
    if (!mission) throw new Error('Missão não encontrada');

    // Dar rewards
    const rewards = mission.rewards || {};
    
    if (rewards.xp > 0) {
      await this.awardXP(userId, rewards.xp, 'mission', mission.title);
    }

    if (rewards.jestcoin > 0) {
      // Atualizar wallet
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets[0]) {
        await base44.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + rewards.jestcoin,
        });
      }
    }

    if (rewards.seal_points > 0) {
      // Atualizar profile
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (profiles[0]) {
        await base44.entities.Profile.update(profiles[0].id, {
          seal_points: (profiles[0].seal_points || 0) + rewards.seal_points,
        });
      }
    }

    // Marcar como claimed
    await base44.entities.UserMissionProgress.update(missionProgress.id, {
      claimed: true,
      claimed_at: new Date().toISOString(),
    });

    return { success: true, rewards };
  }

  // Verificar e dar achievement
  async checkAchievement(userId, achievementId) {
    // Verificar se já tem
    const existing = await base44.entities.UserAchievement.filter({
      user_id: userId,
      achievement_id: achievementId,
    });

    if (existing.length > 0) return null;

    // Buscar achievement
    const achievements = await base44.entities.Achievement.filter({ id: achievementId });
    const achievement = achievements[0];
    
    if (!achievement) return null;

    // Criar UserAchievement
    await base44.entities.UserAchievement.create({
      user_id: userId,
      achievement_id: achievement.id,
      achievement_name: achievement.name,
      achievement_icon: achievement.icon,
      achievement_rarity: achievement.rarity,
      unlocked_at: new Date().toISOString(),
      xp_rewarded: achievement.xp_reward || 0,
      jestcoin_rewarded: achievement.jestcoin_reward || 0,
    });

    // Dar rewards
    if (achievement.xp_reward > 0) {
      await this.awardXP(userId, achievement.xp_reward, 'achievement', achievement.name);
    }

    if (achievement.jestcoin_reward > 0) {
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets[0]) {
        await base44.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + achievement.jestcoin_reward,
        });
      }
    }

    // Notificar
    await NotificationService.notifyAchievement(userId, achievement);

    return achievement;
  }

  // Handle level up
  async _handleLevelUp(userId, newLevel, rank) {
    // Rewards por level up
    const jcReward = newLevel * 10; // 10 JC por nível

    // Atualizar wallet
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    if (wallets[0]) {
      await base44.entities.Wallet.update(wallets[0].id, {
        jestcoin_balance: (wallets[0].jestcoin_balance || 0) + jcReward,
      });
    }

    // Notificar
    await NotificationService.notifyLevelUp(userId, newLevel, {
      jestcoin: jcReward,
      rank: rank.title,
    });

    // Verificar achievements de nível
    await this._checkLevelAchievements(userId, newLevel);
  }

  async _checkLevelAchievements(userId, level) {
    // Buscar achievements de nível
    const levelAchievements = await base44.entities.Achievement.filter({
      requirement_type: 'level',
      is_active: true,
    });

    for (const achievement of levelAchievements) {
      if (level >= (achievement.requirement_value || 0)) {
        await this.checkAchievement(userId, achievement.id);
      }
    }
  }

  // Obter leaderboard
  async getLeaderboard(type = 'xp', limit = 50) {
    const levels = await base44.entities.UserLevel.list('-total_xp', limit);
    
    // Enriquecer com dados do perfil
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return levels.map((level, idx) => ({
      rank: idx + 1,
      userId: level.user_id,
      name: profileMap[level.user_id]?.display_name || level.user_id.split('@')[0],
      avatar: profileMap[level.user_id]?.avatar_url,
      level: level.current_level,
      totalXP: level.total_xp,
      rankTier: level.rank_tier,
      rankTitle: level.rank_title,
    }));
  }

  // Ativar multiplicador de XP
  async activateXPMultiplier(userId, multiplier, durationHours) {
    const userLevel = await this.getUserLevel(userId);
    
    await base44.entities.UserLevel.update(userLevel.id, {
      xp_multiplier: multiplier,
      multiplier_expires_at: new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString(),
    });

    return { success: true };
  }
}

export const gamificationEngine = new GamificationEngineClass();
export default gamificationEngine;