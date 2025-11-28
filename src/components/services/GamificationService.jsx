import { base44 } from '@/api/base44Client';

// Configuração de XP por ação
const XP_REWARDS = {
  login: 5,
  daily_login_streak: 10, // bônus por streak
  post_create: 15,
  post_like: 2,
  post_comment: 5,
  follow_user: 3,
  purchase: 25,
  purchase_nft: 50,
  mint_nft: 100,
  stake_nft: 30,
  complete_challenge: 0, // definido pelo challenge
  complete_daily_mission: 0, // definido pela mission
  referral_signup: 50,
  referral_purchase: 100,
  complete_profile: 25,
  first_purchase: 50,
  attend_event: 30,
};

// Configuração de níveis
const LEVEL_CONFIG = {
  baseXP: 100, // XP para level 2
  multiplier: 1.5, // Cada nível precisa 1.5x mais XP
  maxLevel: 100,
  rankTitles: {
    1: { title: 'Novato', tier: 'bronze' },
    5: { title: 'Iniciante', tier: 'bronze' },
    10: { title: 'Aprendiz', tier: 'silver' },
    15: { title: 'Aventureiro', tier: 'silver' },
    20: { title: 'Explorador', tier: 'gold' },
    30: { title: 'Veterano', tier: 'gold' },
    40: { title: 'Expert', tier: 'platinum' },
    50: { title: 'Mestre', tier: 'platinum' },
    60: { title: 'Grão-Mestre', tier: 'diamond' },
    75: { title: 'Lenda', tier: 'diamond' },
    90: { title: 'Mito', tier: 'master' },
    100: { title: 'Imortal', tier: 'legend' },
  }
};

class GamificationService {
  // ============== XP & LEVELS ==============
  
  // Calcular XP necessário para um nível
  getXPForLevel(level) {
    if (level <= 1) return 0;
    return Math.floor(LEVEL_CONFIG.baseXP * Math.pow(LEVEL_CONFIG.multiplier, level - 2));
  }

  // Calcular nível baseado no XP total
  getLevelFromXP(totalXP) {
    let level = 1;
    let xpNeeded = 0;
    
    while (level < LEVEL_CONFIG.maxLevel) {
      xpNeeded = this.getXPForLevel(level + 1);
      if (totalXP < xpNeeded) break;
      totalXP -= xpNeeded;
      level++;
    }
    
    return {
      level,
      currentXP: totalXP,
      xpToNextLevel: this.getXPForLevel(level + 1),
      progress: (totalXP / this.getXPForLevel(level + 1)) * 100
    };
  }

  // Obter título e tier do rank
  getRankInfo(level) {
    let rankInfo = { title: 'Novato', tier: 'bronze' };
    const levels = Object.keys(LEVEL_CONFIG.rankTitles).map(Number).sort((a, b) => b - a);
    
    for (const lvl of levels) {
      if (level >= lvl) {
        rankInfo = LEVEL_CONFIG.rankTitles[lvl];
        break;
      }
    }
    
    return rankInfo;
  }

  // Conceder XP ao usuário
  async awardXP(userId, action, customAmount = null, metadata = {}) {
    const amount = customAmount ?? XP_REWARDS[action] ?? 0;
    if (amount <= 0) return null;

    // Buscar ou criar UserLevel
    let userLevels = await base44.entities.UserLevel.filter({ user_id: userId });
    let userLevel = userLevels[0];

    if (!userLevel) {
      userLevel = await base44.entities.UserLevel.create({
        user_id: userId,
        current_level: 1,
        current_xp: 0,
        total_xp: 0,
        xp_to_next_level: this.getXPForLevel(2),
      });
    }

    // Aplicar multiplicador se ativo
    let finalAmount = amount;
    if (userLevel.xp_multiplier > 1 && userLevel.multiplier_expires_at) {
      if (new Date(userLevel.multiplier_expires_at) > new Date()) {
        finalAmount = Math.floor(amount * userLevel.xp_multiplier);
      }
    }

    // Atualizar XP
    const newTotalXP = (userLevel.total_xp || 0) + finalAmount;
    const levelInfo = this.getLevelFromXP(newTotalXP);
    const rankInfo = this.getRankInfo(levelInfo.level);

    const leveledUp = levelInfo.level > userLevel.current_level;
    
    // Preparar histórico de level up
    let levelUpHistory = userLevel.level_up_history || [];
    if (leveledUp) {
      levelUpHistory.push({
        level: levelInfo.level,
        reached_at: new Date().toISOString()
      });
    }

    await base44.entities.UserLevel.update(userLevel.id, {
      current_level: levelInfo.level,
      current_xp: levelInfo.currentXP,
      total_xp: newTotalXP,
      xp_to_next_level: levelInfo.xpToNextLevel,
      level_progress_percentage: levelInfo.progress,
      rank_title: rankInfo.title,
      rank_tier: rankInfo.tier,
      weekly_xp: (userLevel.weekly_xp || 0) + finalAmount,
      monthly_xp: (userLevel.monthly_xp || 0) + finalAmount,
      last_xp_gain: new Date().toISOString(),
      level_up_history: levelUpHistory,
    });

    // Registrar no audit log
    await this.logAction(userId, 'xp_earned', {
      action,
      amount: finalAmount,
      new_total: newTotalXP,
      leveled_up: leveledUp,
      new_level: levelInfo.level,
      ...metadata
    });

    return {
      xpAwarded: finalAmount,
      newTotalXP,
      levelInfo,
      rankInfo,
      leveledUp
    };
  }

  // ============== CHALLENGES ==============
  
  // Iniciar progresso em um desafio
  async startChallenge(userId, challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge || !challenge.is_active) return null;

    // Verificar se já existe progresso
    const existing = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      challenge_id: challengeId
    });

    if (existing.length > 0) return existing[0];

    // Calcular expiração
    let expiresAt = null;
    if (challenge.requirements?.time_limit_hours) {
      expiresAt = new Date(Date.now() + challenge.requirements.time_limit_hours * 3600000).toISOString();
    } else if (challenge.end_date) {
      expiresAt = challenge.end_date;
    }

    const progress = await base44.entities.ChallengeProgress.create({
      user_id: userId,
      challenge_id: challengeId,
      status: 'in_progress',
      current_progress: 0,
      target_progress: challenge.requirements?.target_count || 1,
      progress_percentage: 0,
      started_at: new Date().toISOString(),
      expires_at: expiresAt,
    });

    return progress;
  }

  // Atualizar progresso de desafio
  async updateChallengeProgress(userId, action, amount = 1, metadata = {}) {
    // Buscar desafios ativos do usuário que correspondem à ação
    const userProgress = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      status: 'in_progress'
    });

    const results = [];

    for (const progress of userProgress) {
      const challenge = await base44.entities.Challenge.get(progress.challenge_id);
      if (!challenge || challenge.requirements?.action !== action) continue;

      // Verificar expiração
      if (progress.expires_at && new Date(progress.expires_at) < new Date()) {
        await base44.entities.ChallengeProgress.update(progress.id, { status: 'expired' });
        continue;
      }

      // Atualizar progresso
      const newProgress = Math.min(progress.current_progress + amount, progress.target_progress);
      const percentage = (newProgress / progress.target_progress) * 100;
      const completed = newProgress >= progress.target_progress;

      await base44.entities.ChallengeProgress.update(progress.id, {
        current_progress: newProgress,
        progress_percentage: percentage,
        status: completed ? 'completed' : 'in_progress',
        completed_at: completed ? new Date().toISOString() : null,
        last_action_date: new Date().toISOString().split('T')[0],
      });

      if (completed) {
        // Incrementar contador do challenge
        await base44.entities.Challenge.update(challenge.id, {
          current_completions: (challenge.current_completions || 0) + 1
        });
      }

      results.push({
        challengeId: challenge.id,
        challengeTitle: challenge.title,
        newProgress,
        completed
      });
    }

    return results;
  }

  // Resgatar recompensa de desafio
  async claimChallengeReward(userId, progressId) {
    const progress = await base44.entities.ChallengeProgress.get(progressId);
    if (!progress || progress.user_id !== userId || progress.status !== 'completed') {
      return { success: false, error: 'Desafio não elegível para resgate' };
    }

    const challenge = await base44.entities.Challenge.get(progress.challenge_id);
    const rewards = challenge.rewards || {};
    const granted = {};

    // Conceder recompensas
    if (rewards.xp > 0) {
      await this.awardXP(userId, 'complete_challenge', rewards.xp);
      granted.xp = rewards.xp;
    }

    if (rewards.jestcoin > 0) {
      // Atualizar saldo do Profile
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (profiles[0]) {
        await base44.entities.Profile.update(profiles[0].id, {
          jestcoin_balance: (profiles[0].jestcoin_balance || 0) + rewards.jestcoin
        });
      }
      granted.jestcoin = rewards.jestcoin;
    }

    if (rewards.seal_points > 0) {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (profiles[0]) {
        await base44.entities.Profile.update(profiles[0].id, {
          seal_points: (profiles[0].seal_points || 0) + rewards.seal_points
        });
      }
      granted.seal_points = rewards.seal_points;
    }

    if (rewards.badge_id) {
      await base44.entities.UserBadge.create({
        user_id: userId,
        badge_id: rewards.badge_id,
        earned_at: new Date().toISOString()
      });
      granted.badge_id = rewards.badge_id;
    }

    // Atualizar progresso para claimed
    await base44.entities.ChallengeProgress.update(progressId, {
      status: 'claimed',
      claimed_at: new Date().toISOString(),
      rewards_granted: granted
    });

    return { success: true, rewards: granted };
  }

  // ============== DAILY MISSIONS ==============
  
  // Gerar missões diárias para usuário
  async generateDailyMissions(userId, personaType = 'fan') {
    const today = new Date().toISOString().split('T')[0];

    // Verificar se já tem missões hoje
    const existing = await base44.entities.UserMissionProgress.filter({
      user_id: userId,
      date: today
    });

    if (existing.length > 0) return existing[0];

    // Buscar missões ativas
    const allMissions = await base44.entities.DailyMission.filter({ is_active: true });
    const eligibleMissions = allMissions.filter(m => 
      m.persona_type === 'all' || m.persona_type === personaType
    );

    // Selecionar 3 missões aleatórias (weighted)
    const selectedMissions = this.weightedRandomSelect(eligibleMissions, 3);

    const missions = selectedMissions.map(m => ({
      mission_id: m.id,
      title: m.title,
      action: m.action,
      target_count: m.target_count || 1,
      current_count: 0,
      status: 'pending',
      rewards: m.rewards || { xp: 10 }
    }));

    const progress = await base44.entities.UserMissionProgress.create({
      user_id: userId,
      date: today,
      missions,
      total_completed: 0,
      total_claimed: 0,
      bonus_claimed: false
    });

    return progress;
  }

  // Seleção aleatória com peso
  weightedRandomSelect(items, count) {
    if (items.length <= count) return items;

    const totalWeight = items.reduce((sum, item) => sum + (item.weight || 1), 0);
    const selected = [];

    while (selected.length < count && items.length > 0) {
      let random = Math.random() * totalWeight;
      
      for (let i = 0; i < items.length; i++) {
        random -= items[i].weight || 1;
        if (random <= 0) {
          selected.push(items[i]);
          items = items.filter((_, idx) => idx !== i);
          break;
        }
      }
    }

    return selected;
  }

  // Atualizar progresso de missão diária
  async updateMissionProgress(userId, action, amount = 1) {
    const today = new Date().toISOString().split('T')[0];
    
    const progressList = await base44.entities.UserMissionProgress.filter({
      user_id: userId,
      date: today
    });

    if (progressList.length === 0) return null;

    const progress = progressList[0];
    let updated = false;
    let completedMissions = [];

    const updatedMissions = progress.missions.map(mission => {
      if (mission.action === action && mission.status === 'pending') {
        const newCount = Math.min(mission.current_count + amount, mission.target_count);
        const completed = newCount >= mission.target_count;

        if (completed) {
          completedMissions.push(mission);
        }

        updated = true;
        return {
          ...mission,
          current_count: newCount,
          status: completed ? 'completed' : 'pending',
          completed_at: completed ? new Date().toISOString() : null
        };
      }
      return mission;
    });

    if (updated) {
      const totalCompleted = updatedMissions.filter(m => 
        m.status === 'completed' || m.status === 'claimed'
      ).length;

      await base44.entities.UserMissionProgress.update(progress.id, {
        missions: updatedMissions,
        total_completed: totalCompleted
      });
    }

    return { updated, completedMissions };
  }

  // ============== ACHIEVEMENTS ==============
  
  // Verificar e desbloquear achievements
  async checkAchievements(userId, action, value = 1, metadata = {}) {
    const achievements = await base44.entities.Achievement.filter({ is_active: true });
    const userAchievements = await base44.entities.UserAchievement.filter({ user_id: userId });
    
    const unlockedIds = new Set(
      userAchievements.filter(ua => ua.is_unlocked).map(ua => ua.achievement_id)
    );

    const newUnlocks = [];

    for (const achievement of achievements) {
      if (unlockedIds.has(achievement.id)) continue;

      const req = achievement.requirements;
      if (!req || req.action !== action) continue;

      // Buscar ou criar progresso
      let userAch = userAchievements.find(ua => ua.achievement_id === achievement.id);
      
      if (!userAch) {
        userAch = await base44.entities.UserAchievement.create({
          user_id: userId,
          achievement_id: achievement.id,
          achievement_code: achievement.code,
          progress: 0,
          target: req.target || 1,
          is_unlocked: false,
          is_claimed: false
        });
      }

      // Atualizar progresso
      const newProgress = (userAch.progress || 0) + value;
      const unlocked = newProgress >= (req.target || 1);

      await base44.entities.UserAchievement.update(userAch.id, {
        progress: newProgress,
        is_unlocked: unlocked,
        unlocked_at: unlocked ? new Date().toISOString() : null
      });

      if (unlocked) {
        // Atualizar contador global
        await base44.entities.Achievement.update(achievement.id, {
          unlock_count: (achievement.unlock_count || 0) + 1
        });

        newUnlocks.push({
          achievement,
          userAchievement: { ...userAch, is_unlocked: true }
        });
      }
    }

    return newUnlocks;
  }

  // ============== LEADERBOARD ==============
  
  // Atualizar rankings
  async updateLeaderboard(type, period) {
    const periodDates = this.getPeriodDates(period);
    
    // Buscar dados baseado no tipo
    let entries = [];

    if (type === 'xp') {
      const userLevels = await base44.entities.UserLevel.list('-total_xp', 100);
      
      for (let i = 0; i < userLevels.length; i++) {
        const ul = userLevels[i];
        const profiles = await base44.entities.Profile.filter({ created_by: ul.user_id });
        const profile = profiles[0];
        
        entries.push({
          rank: i + 1,
          user_id: ul.user_id,
          user_name: profile?.display_name || 'Anônimo',
          user_avatar: profile?.avatar_url,
          score: period === 'weekly' ? ul.weekly_xp : 
                 period === 'monthly' ? ul.monthly_xp : ul.total_xp,
          is_artist: profile?.persona_type === 'artist'
        });
      }
    }

    // Buscar ou criar leaderboard
    const existing = await base44.entities.Leaderboard.filter({
      type,
      period,
      period_start: periodDates.start
    });

    if (existing.length > 0) {
      await base44.entities.Leaderboard.update(existing[0].id, {
        entries,
        total_participants: entries.length,
        last_updated: new Date().toISOString()
      });
    } else {
      await base44.entities.Leaderboard.create({
        type,
        period,
        period_start: periodDates.start,
        period_end: periodDates.end,
        entries,
        total_participants: entries.length,
        last_updated: new Date().toISOString(),
        is_active: true
      });
    }

    return entries;
  }

  getPeriodDates(period) {
    const now = new Date();
    let start, end;

    switch (period) {
      case 'daily':
        start = new Date(now.setHours(0, 0, 0, 0)).toISOString().split('T')[0];
        end = new Date(now.setHours(23, 59, 59, 999)).toISOString().split('T')[0];
        break;
      case 'weekly':
        const dayOfWeek = now.getDay();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - dayOfWeek);
        start = startOfWeek.toISOString().split('T')[0];
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        end = endOfWeek.toISOString().split('T')[0];
        break;
      case 'monthly':
        start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
        break;
      default:
        start = '2020-01-01';
        end = '2099-12-31';
    }

    return { start, end };
  }

  // ============== LOGGING ==============
  
  async logAction(userId, action, details = {}) {
    try {
      await base44.entities.AuditLog.create({
        user_id: userId,
        action,
        entity_type: 'gamification',
        details,
        persona: 'system'
      });
    } catch (e) {
      console.warn('Audit log failed:', e);
    }
  }
}

export const gamificationService = new GamificationService();
export default gamificationService;