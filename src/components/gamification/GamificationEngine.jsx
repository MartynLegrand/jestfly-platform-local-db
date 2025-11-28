import { base44 } from '@/api/base44Client';

/**
 * GamificationEngine - Motor central de gamificação
 * Gerencia XP, níveis, achievements, challenges, streaks e leaderboards
 */
class GamificationEngine {
  // ============== XP & LEVEL SYSTEM ==============

  // XP required for each level (exponential curve)
  getLevelXPRequirement(level) {
    return Math.floor(100 * Math.pow(1.5, level - 1));
  }

  // Get level from total XP
  getLevelFromXP(totalXP) {
    let level = 1;
    let xpNeeded = 0;
    while (xpNeeded + this.getLevelXPRequirement(level) <= totalXP) {
      xpNeeded += this.getLevelXPRequirement(level);
      level++;
    }
    return {
      level,
      currentXP: totalXP - xpNeeded,
      xpToNext: this.getLevelXPRequirement(level),
      progress: ((totalXP - xpNeeded) / this.getLevelXPRequirement(level)) * 100,
    };
  }

  // Get rank title based on level
  getRankTitle(level) {
    const ranks = [
      { min: 1, title: 'Novato', tier: 'bronze' },
      { min: 5, title: 'Iniciante', tier: 'bronze' },
      { min: 10, title: 'Aprendiz', tier: 'silver' },
      { min: 15, title: 'Explorador', tier: 'silver' },
      { min: 20, title: 'Aventureiro', tier: 'gold' },
      { min: 30, title: 'Veterano', tier: 'gold' },
      { min: 40, title: 'Expert', tier: 'platinum' },
      { min: 50, title: 'Mestre', tier: 'platinum' },
      { min: 75, title: 'Lenda', tier: 'diamond' },
      { min: 100, title: 'Mítico', tier: 'master' },
      { min: 150, title: 'Transcendente', tier: 'legend' },
    ];
    const rank = [...ranks].reverse().find(r => level >= r.min) || ranks[0];
    return rank;
  }

  // Get or create user level data
  async getUserLevel(userId) {
    const levels = await base44.entities.UserLevel.filter({ user_id: userId });
    if (levels.length > 0) return levels[0];

    // Create new level record
    const newLevel = await base44.entities.UserLevel.create({
      user_id: userId,
      current_level: 1,
      current_xp: 0,
      total_xp: 0,
      xp_to_next_level: 100,
      level_progress_percentage: 0,
      rank_title: 'Novato',
      rank_tier: 'bronze',
      weekly_xp: 0,
      monthly_xp: 0,
      xp_multiplier: 1,
      level_up_history: [],
    });
    return newLevel;
  }

  // Award XP to user
  async awardXP(userId, amount, source, description = '') {
    const userLevel = await this.getUserLevel(userId);
    const multiplier = this.getActiveMultiplier(userLevel);
    const finalAmount = Math.floor(amount * multiplier);

    const newTotalXP = (userLevel.total_xp || 0) + finalAmount;
    const levelInfo = this.getLevelFromXP(newTotalXP);
    const rankInfo = this.getRankTitle(levelInfo.level);
    const leveledUp = levelInfo.level > userLevel.current_level;

    const levelUpHistory = userLevel.level_up_history || [];
    if (leveledUp) {
      levelUpHistory.push({
        level: levelInfo.level,
        reached_at: new Date().toISOString(),
      });
    }

    await base44.entities.UserLevel.update(userLevel.id, {
      current_level: levelInfo.level,
      current_xp: levelInfo.currentXP,
      total_xp: newTotalXP,
      xp_to_next_level: levelInfo.xpToNext,
      level_progress_percentage: levelInfo.progress,
      rank_title: rankInfo.title,
      rank_tier: rankInfo.tier,
      weekly_xp: (userLevel.weekly_xp || 0) + finalAmount,
      monthly_xp: (userLevel.monthly_xp || 0) + finalAmount,
      last_xp_gain: new Date().toISOString(),
      level_up_history: levelUpHistory,
    });

    // Update leaderboard
    await this.updateLeaderboard(userId, 'xp', finalAmount);

    return {
      awarded: finalAmount,
      multiplier,
      leveledUp,
      newLevel: levelInfo.level,
      newRank: rankInfo,
      totalXP: newTotalXP,
    };
  }

  getActiveMultiplier(userLevel) {
    if (!userLevel.multiplier_expires_at) return userLevel.xp_multiplier || 1;
    if (new Date(userLevel.multiplier_expires_at) > new Date()) {
      return userLevel.xp_multiplier || 1;
    }
    return 1;
  }

  // Set temporary XP multiplier
  async setMultiplier(userId, multiplier, hours) {
    const userLevel = await this.getUserLevel(userId);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + hours);

    await base44.entities.UserLevel.update(userLevel.id, {
      xp_multiplier: multiplier,
      multiplier_expires_at: expiresAt.toISOString(),
    });

    return { multiplier, expiresAt };
  }

  // ============== DAILY MISSIONS ==============

  async getDailyMissions(userId) {
    const today = new Date().toISOString().split('T')[0];
    const progress = await base44.entities.UserMissionProgress.filter({
      user_id: userId,
      date: today,
    });

    if (progress.length > 0) return progress[0];

    // Generate new daily missions
    const allMissions = await base44.entities.DailyMission.filter({ is_active: true });
    const selectedMissions = this.selectRandomMissions(allMissions, 3);

    const newProgress = await base44.entities.UserMissionProgress.create({
      user_id: userId,
      date: today,
      missions: selectedMissions.map(m => ({
        mission_id: m.id,
        title: m.title,
        action: m.action,
        target_count: m.target_count,
        current_count: 0,
        status: 'pending',
        rewards: m.rewards,
      })),
      total_completed: 0,
      total_claimed: 0,
      bonus_claimed: false,
    });

    return newProgress;
  }

  selectRandomMissions(missions, count) {
    const weighted = missions.flatMap(m => Array(m.weight || 1).fill(m));
    const shuffled = weighted.sort(() => Math.random() - 0.5);
    const selected = [];
    const usedIds = new Set();

    for (const m of shuffled) {
      if (!usedIds.has(m.id) && selected.length < count) {
        selected.push(m);
        usedIds.add(m.id);
      }
    }
    return selected;
  }

  // Update mission progress
  async updateMissionProgress(userId, action, increment = 1) {
    const progress = await this.getDailyMissions(userId);
    let updated = false;

    const missions = progress.missions.map(m => {
      if (m.action === action && m.status === 'pending') {
        const newCount = Math.min(m.current_count + increment, m.target_count);
        const completed = newCount >= m.target_count;
        updated = true;
        return {
          ...m,
          current_count: newCount,
          status: completed ? 'completed' : 'pending',
          completed_at: completed ? new Date().toISOString() : null,
        };
      }
      return m;
    });

    if (updated) {
      const totalCompleted = missions.filter(m => m.status !== 'pending').length;
      await base44.entities.UserMissionProgress.update(progress.id, {
        missions,
        total_completed: totalCompleted,
      });
    }

    return { updated, missions };
  }

  // Claim mission reward
  async claimMissionReward(userId, missionId) {
    const progress = await this.getDailyMissions(userId);
    const mission = progress.missions.find(m => m.mission_id === missionId);

    if (!mission || mission.status !== 'completed') {
      throw new Error('Missão não completada');
    }

    const rewards = mission.rewards || {};

    // Award rewards
    if (rewards.xp > 0) {
      await this.awardXP(userId, rewards.xp, 'daily_mission', mission.title);
    }
    if (rewards.jestcoin > 0) {
      const { walletService } = await import('@/components/wallet/WalletService');
      await walletService.addBalance(userId, rewards.jestcoin, 'daily_mission', mission.title);
    }
    if (rewards.seal_points > 0) {
      await this.addSealPoints(userId, rewards.seal_points, 'daily_mission');
    }

    // Update mission status
    const missions = progress.missions.map(m =>
      m.mission_id === missionId
        ? { ...m, status: 'claimed', claimed_at: new Date().toISOString() }
        : m
    );

    await base44.entities.UserMissionProgress.update(progress.id, {
      missions,
      total_claimed: missions.filter(m => m.status === 'claimed').length,
    });

    return { rewards };
  }

  // ============== CHALLENGES ==============

  async getChallengeProgress(userId, challengeId) {
    const progress = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      challenge_id: challengeId,
    });
    return progress[0] || null;
  }

  async startChallenge(userId, challengeId) {
    const challenge = await base44.entities.Challenge.filter({ id: challengeId });
    if (!challenge[0]) throw new Error('Desafio não encontrado');

    const existing = await this.getChallengeProgress(userId, challengeId);
    if (existing) return existing;

    const progress = await base44.entities.ChallengeProgress.create({
      user_id: userId,
      challenge_id: challengeId,
      status: 'in_progress',
      current_progress: 0,
      target_progress: challenge[0].requirements?.target_count || 1,
      progress_percentage: 0,
      started_at: new Date().toISOString(),
      expires_at: challenge[0].end_date,
    });

    return progress;
  }

  async updateChallengeProgress(userId, action, increment = 1, metadata = {}) {
    // Find active challenges matching this action
    const allProgress = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      status: 'in_progress',
    });

    for (const progress of allProgress) {
      const challenges = await base44.entities.Challenge.filter({ id: progress.challenge_id });
      const challenge = challenges[0];
      if (!challenge || challenge.requirements?.action !== action) continue;

      const newProgress = progress.current_progress + increment;
      const target = progress.target_progress;
      const completed = newProgress >= target;

      await base44.entities.ChallengeProgress.update(progress.id, {
        current_progress: Math.min(newProgress, target),
        progress_percentage: Math.min((newProgress / target) * 100, 100),
        status: completed ? 'completed' : 'in_progress',
        completed_at: completed ? new Date().toISOString() : null,
      });

      // Award rewards if completed
      if (completed) {
        await this.awardChallengeRewards(userId, challenge);
      }
    }
  }

  async awardChallengeRewards(userId, challenge) {
    const rewards = challenge.rewards || {};

    if (rewards.xp > 0) {
      await this.awardXP(userId, rewards.xp, 'challenge', challenge.title);
    }
    if (rewards.jestcoin > 0) {
      const { walletService } = await import('@/components/wallet/WalletService');
      await walletService.addBalance(userId, rewards.jestcoin, 'challenge', challenge.title);
    }
    if (rewards.seal_points > 0) {
      await this.addSealPoints(userId, rewards.seal_points, 'challenge');
    }

    // Update challenge completion count
    await base44.entities.Challenge.update(challenge.id, {
      current_completions: (challenge.current_completions || 0) + 1,
    });
  }

  // ============== ACHIEVEMENTS ==============

  async checkAchievement(userId, code, currentValue) {
    const achievements = await base44.entities.Achievement.filter({ code, is_active: true });
    const achievement = achievements[0];
    if (!achievement) return null;

    const existing = await base44.entities.UserAchievement.filter({
      user_id: userId,
      achievement_code: code,
    });

    if (existing.length > 0 && existing[0].is_unlocked) return existing[0];

    const target = achievement.requirements?.target || 1;
    const unlocked = currentValue >= target;

    if (existing.length > 0) {
      await base44.entities.UserAchievement.update(existing[0].id, {
        progress: currentValue,
        is_unlocked: unlocked,
        unlocked_at: unlocked ? new Date().toISOString() : null,
      });
    } else {
      await base44.entities.UserAchievement.create({
        user_id: userId,
        achievement_id: achievement.id,
        achievement_code: code,
        progress: currentValue,
        target,
        is_unlocked: unlocked,
        unlocked_at: unlocked ? new Date().toISOString() : null,
      });
    }

    if (unlocked) {
      await base44.entities.Achievement.update(achievement.id, {
        unlock_count: (achievement.unlock_count || 0) + 1,
      });
    }

    return { unlocked, achievement };
  }

  // ============== SEAL SYSTEM ==============

  async addSealPoints(userId, points, source) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (!profiles[0]) return;

    const profile = profiles[0];
    const newPoints = (profile.seal_points || 0) + points;
    const newLevel = this.getSealLevel(newPoints);
    const newType = this.getSealType(newLevel);

    await base44.entities.Profile.update(profile.id, {
      seal_points: newPoints,
      seal_level: newLevel,
      seal_type: newType,
    });

    return { newPoints, newLevel, newType };
  }

  getSealLevel(points) {
    const thresholds = [0, 100, 300, 600, 1000, 1500, 2500, 4000, 6000, 10000];
    return thresholds.findIndex((t, i) => points < (thresholds[i + 1] || Infinity)) + 1;
  }

  getSealType(level) {
    const types = [
      'newcomer', 'newcomer', 'active', 'active',
      'engaged', 'engaged', 'contributor', 'contributor',
      'influencer', 'ambassador', 'legend'
    ];
    return types[level - 1] || 'newcomer';
  }

  // ============== STREAKS ==============

  async updateLoginStreak(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (!profiles[0]) return;

    const profile = profiles[0];
    const today = new Date().toISOString().split('T')[0];
    const lastLogin = profile.last_daily_login?.split('T')[0];

    if (lastLogin === today) return { streak: profile.login_streak, isNew: false };

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const newStreak = lastLogin === yesterdayStr ? (profile.login_streak || 0) + 1 : 1;

    await base44.entities.Profile.update(profile.id, {
      last_daily_login: new Date().toISOString(),
      login_streak: newStreak,
    });

    // Award XP for streak
    const bonusXP = Math.min(newStreak * 5, 50); // Max 50 XP bonus
    await this.awardXP(userId, 10 + bonusXP, 'daily_login', `Login diário (${newStreak} dias)`);

    // Update streak leaderboard
    await this.updateLeaderboard(userId, 'streak', newStreak, true);

    // Check streak achievements
    await this.checkAchievement(userId, 'STREAK_7', newStreak);
    await this.checkAchievement(userId, 'STREAK_30', newStreak);
    await this.checkAchievement(userId, 'STREAK_100', newStreak);

    return { streak: newStreak, isNew: true, bonusXP };
  }

  // ============== LEADERBOARD ==============

  async updateLeaderboard(userId, type, value, isAbsolute = false) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];
    const userName = profile?.display_name || userId.split('@')[0];
    const userAvatar = profile?.avatar_url;

    // Update weekly leaderboard
    const weeklyKey = this.getWeekKey();
    await this.updateLeaderboardEntry(userId, type, 'weekly', weeklyKey, value, isAbsolute, userName, userAvatar);

    // Update monthly leaderboard
    const monthlyKey = this.getMonthKey();
    await this.updateLeaderboardEntry(userId, type, 'monthly', monthlyKey, value, isAbsolute, userName, userAvatar);

    // Update all-time leaderboard
    await this.updateLeaderboardEntry(userId, type, 'all_time', 'all_time', value, isAbsolute, userName, userAvatar);
  }

  async updateLeaderboardEntry(userId, type, period, periodKey, value, isAbsolute, userName, userAvatar) {
    const boards = await base44.entities.Leaderboard.filter({
      type,
      period,
    });

    let board = boards[0];
    if (!board) {
      board = await base44.entities.Leaderboard.create({
        type,
        period,
        entries: [],
        total_participants: 0,
        is_active: true,
        last_updated: new Date().toISOString(),
      });
    }

    const entries = board.entries || [];
    const existingIdx = entries.findIndex(e => e.user_id === userId);

    if (existingIdx >= 0) {
      entries[existingIdx].score = isAbsolute ? value : entries[existingIdx].score + value;
      entries[existingIdx].user_name = userName;
      entries[existingIdx].user_avatar = userAvatar;
    } else {
      entries.push({
        user_id: userId,
        user_name: userName,
        user_avatar: userAvatar,
        score: value,
        change: 0,
      });
    }

    // Sort and rank
    entries.sort((a, b) => b.score - a.score);
    entries.forEach((e, i) => {
      const oldRank = e.rank || i + 1;
      e.rank = i + 1;
      e.change = oldRank - e.rank;
    });

    await base44.entities.Leaderboard.update(board.id, {
      entries: entries.slice(0, 100), // Keep top 100
      total_participants: entries.length,
      last_updated: new Date().toISOString(),
    });
  }

  getWeekKey() {
    const now = new Date();
    const year = now.getFullYear();
    const weekNum = Math.ceil((now.getDate() + new Date(year, now.getMonth(), 1).getDay()) / 7);
    return `${year}-W${weekNum.toString().padStart(2, '0')}`;
  }

  getMonthKey() {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
  }

  // ============== ACTION TRACKING ==============

  // Call this when user performs an action
  async trackAction(userId, action, metadata = {}) {
    // Update daily missions
    await this.updateMissionProgress(userId, action);

    // Update challenge progress
    await this.updateChallengeProgress(userId, action, 1, metadata);

    // Action-specific XP
    const actionXP = {
      login: 10,
      post: 15,
      like: 2,
      comment: 5,
      share: 10,
      purchase: 25,
      visit_page: 1,
      watch_content: 5,
      interact_nft: 10,
      refer_friend: 50,
    };

    if (actionXP[action]) {
      await this.awardXP(userId, actionXP[action], action, `Ação: ${action}`);
    }

    // Update leaderboards based on action
    if (action === 'purchase' && metadata.amount) {
      await this.updateLeaderboard(userId, 'jestcoin', metadata.amount);
    }
    if (action === 'refer_friend') {
      await this.updateLeaderboard(userId, 'referrals', 1);
    }
  }
}

export const gamificationEngine = new GamificationEngine();
export default gamificationEngine;