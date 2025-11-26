import { base44 } from "@/api/base44Client";

// XP values for different actions
export const XP_VALUES = {
  post: 15,
  like: 2,
  comment: 5,
  mission_complete: 25,
  stake_nft: 50,
  buy_nft: 30,
  sell_nft: 20,
  daily_login: 10,
  streak_bonus: 5, // per day
  achievement: 100,
  referral: 75,
};

// Level thresholds and perks
export const LEVEL_CONFIG = [
  { level: 1, xp: 0, tier: 'bronze', perks: { max_daily_posts: 5, daily_bonus_multiplier: 1 } },
  { level: 2, xp: 100, tier: 'bronze', perks: { max_daily_posts: 6, daily_bonus_multiplier: 1 } },
  { level: 3, xp: 250, tier: 'bronze', perks: { max_daily_posts: 7, daily_bonus_multiplier: 1.1 } },
  { level: 4, xp: 500, tier: 'bronze', perks: { max_daily_posts: 8, daily_bonus_multiplier: 1.1 } },
  { level: 5, xp: 800, tier: 'silver', perks: { max_daily_posts: 10, daily_bonus_multiplier: 1.15, early_access: true } },
  { level: 6, xp: 1200, tier: 'silver', perks: { max_daily_posts: 10, daily_bonus_multiplier: 1.15, early_access: true } },
  { level: 7, xp: 1700, tier: 'silver', perks: { max_daily_posts: 12, daily_bonus_multiplier: 1.2, early_access: true } },
  { level: 8, xp: 2300, tier: 'silver', perks: { max_daily_posts: 12, daily_bonus_multiplier: 1.2, early_access: true } },
  { level: 9, xp: 3000, tier: 'silver', perks: { max_daily_posts: 15, daily_bonus_multiplier: 1.25, early_access: true } },
  { level: 10, xp: 4000, tier: 'gold', perks: { max_daily_posts: 15, daily_bonus_multiplier: 1.3, early_access: true, exclusive_drops: true } },
  { level: 15, xp: 8000, tier: 'gold', perks: { max_daily_posts: 20, daily_bonus_multiplier: 1.4, early_access: true, exclusive_drops: true, stake_bonus: 10 } },
  { level: 20, xp: 15000, tier: 'platinum', perks: { max_daily_posts: 25, daily_bonus_multiplier: 1.5, early_access: true, exclusive_drops: true, stake_bonus: 20 } },
  { level: 25, xp: 25000, tier: 'platinum', perks: { max_daily_posts: 30, daily_bonus_multiplier: 1.6, early_access: true, exclusive_drops: true, stake_bonus: 25 } },
  { level: 30, xp: 40000, tier: 'diamond', perks: { max_daily_posts: 50, daily_bonus_multiplier: 2, early_access: true, exclusive_drops: true, stake_bonus: 35 } },
  { level: 50, xp: 100000, tier: 'diamond', perks: { max_daily_posts: 100, daily_bonus_multiplier: 2.5, early_access: true, exclusive_drops: true, stake_bonus: 50 } },
];

export function getLevelConfig(level) {
  for (let i = LEVEL_CONFIG.length - 1; i >= 0; i--) {
    if (level >= LEVEL_CONFIG[i].level) {
      return LEVEL_CONFIG[i];
    }
  }
  return LEVEL_CONFIG[0];
}

export function getNextLevelXP(level) {
  for (let i = 0; i < LEVEL_CONFIG.length; i++) {
    if (LEVEL_CONFIG[i].level > level) {
      return LEVEL_CONFIG[i].xp;
    }
  }
  return LEVEL_CONFIG[LEVEL_CONFIG.length - 1].xp * 2;
}

export function calculateLevel(totalXP) {
  for (let i = LEVEL_CONFIG.length - 1; i >= 0; i--) {
    if (totalXP >= LEVEL_CONFIG[i].xp) {
      return LEVEL_CONFIG[i].level;
    }
  }
  return 1;
}

// Add XP to user
export async function addXP(userId, amount, source) {
  const userLevels = await base44.entities.UserLevel.filter({ user_id: userId });
  let userLevel = userLevels[0];
  
  if (!userLevel) {
    userLevel = await base44.entities.UserLevel.create({
      user_id: userId,
      level: 1,
      xp: 0,
      total_xp: 0,
      xp_to_next: 100,
      tier: 'bronze',
      streak_days: 0,
      perks: { max_daily_posts: 5, daily_bonus_multiplier: 1 }
    });
  }

  const newTotalXP = (userLevel.total_xp || 0) + amount;
  const newLevel = calculateLevel(newTotalXP);
  const levelConfig = getLevelConfig(newLevel);
  const nextLevelXP = getNextLevelXP(newLevel);
  const currentLevelXP = levelConfig.xp;
  const xpInCurrentLevel = newTotalXP - currentLevelXP;
  const xpNeededForNext = nextLevelXP - currentLevelXP;

  const leveledUp = newLevel > userLevel.level;

  const updateData = {
    total_xp: newTotalXP,
    level: newLevel,
    xp: xpInCurrentLevel,
    xp_to_next: xpNeededForNext,
    tier: levelConfig.tier,
    perks: levelConfig.perks
  };

  // Update specific counters based on source
  if (source === 'post') updateData.total_posts = (userLevel.total_posts || 0) + 1;
  if (source === 'like') updateData.total_likes_given = (userLevel.total_likes_given || 0) + 1;
  if (source === 'comment') updateData.total_comments = (userLevel.total_comments || 0) + 1;
  if (source === 'mission_complete') updateData.total_missions_completed = (userLevel.total_missions_completed || 0) + 1;

  await base44.entities.UserLevel.update(userLevel.id, updateData);

  // If leveled up, give rewards
  if (leveledUp) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const jcReward = newLevel * 50; // 50 JC per level
      await base44.entities.Profile.update(profiles[0].id, {
        jestcoin_balance: (profiles[0].jestcoin_balance || 0) + jcReward
      });
      
      await base44.entities.Transaction.create({
        user_id: userId,
        amount: jcReward,
        type: 'earn',
        source: 'level_up',
        description: `Level ${newLevel} alcançado!`
      });

      await base44.entities.Notification.create({
        user_id: userId,
        type: 'achievement',
        title: `Level ${newLevel}!`,
        message: `Parabéns! Você alcançou o level ${newLevel} e ganhou ${jcReward} JC!`,
        icon: 'star'
      });
    }

    // Check for level-based achievements
    await checkAchievements(userId);
  }

  return { newLevel, leveledUp, totalXP: newTotalXP };
}

// Check and unlock achievements
export async function checkAchievements(userId) {
  const [achievements, userAchievements, userLevelData, profiles] = await Promise.all([
    base44.entities.Achievement.filter({ is_active: true }),
    base44.entities.UserAchievement.filter({ user_id: userId }),
    base44.entities.UserLevel.filter({ user_id: userId }),
    base44.entities.Profile.filter({ created_by: userId })
  ]);

  const userLevel = userLevelData[0] || {};
  const profile = profiles[0] || {};
  const earnedCodes = userAchievements.map(ua => ua.achievement_code);

  const newAchievements = [];

  for (const achievement of achievements) {
    if (earnedCodes.includes(achievement.code)) continue;

    let earned = false;
    const value = achievement.requirement_value || 0;

    switch (achievement.requirement_type) {
      case 'level':
        earned = (userLevel.level || 1) >= value;
        break;
      case 'xp':
        earned = (userLevel.total_xp || 0) >= value;
        break;
      case 'posts':
        earned = (userLevel.total_posts || 0) >= value;
        break;
      case 'likes':
        earned = (userLevel.total_likes_given || 0) >= value;
        break;
      case 'comments':
        earned = (userLevel.total_comments || 0) >= value;
        break;
      case 'streak':
        earned = (userLevel.streak_days || 0) >= value;
        break;
      case 'missions':
        earned = (userLevel.total_missions_completed || 0) >= value;
        break;
      case 'nfts_owned':
        earned = (profile.nfts_owned || 0) >= value;
        break;
      case 'jestcoin':
        earned = (profile.jestcoin_balance || 0) >= value;
        break;
      case 'followers':
        earned = (profile.followers_count || 0) >= value;
        break;
    }

    if (earned) {
      await base44.entities.UserAchievement.create({
        user_id: userId,
        achievement_id: achievement.id,
        achievement_code: achievement.code,
        achievement_name: achievement.name,
        earned_at: new Date().toISOString(),
        rewards_claimed: false,
        xp_earned: achievement.xp_reward || 0,
        jestcoin_earned: achievement.jestcoin_reward || 0
      });

      newAchievements.push(achievement);

      // Grant XP reward
      if (achievement.xp_reward) {
        await addXP(userId, achievement.xp_reward, 'achievement');
      }

      // Grant JestCoin reward
      if (achievement.jestcoin_reward && profile.id) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: (profile.jestcoin_balance || 0) + achievement.jestcoin_reward
        });
        
        await base44.entities.Transaction.create({
          user_id: userId,
          amount: achievement.jestcoin_reward,
          type: 'earn',
          source: 'achievement',
          description: `Conquista: ${achievement.name}`
        });
      }

      // Notify user
      await base44.entities.Notification.create({
        user_id: userId,
        type: 'achievement',
        title: 'Nova Conquista!',
        message: `Você desbloqueou "${achievement.name}"`,
        icon: 'trophy'
      });
    }
  }

  return newAchievements;
}

// Update daily streak
export async function updateStreak(userId) {
  const userLevels = await base44.entities.UserLevel.filter({ user_id: userId });
  let userLevel = userLevels[0];
  
  if (!userLevel) {
    userLevel = await base44.entities.UserLevel.create({
      user_id: userId,
      level: 1,
      streak_days: 1,
      last_active_date: new Date().toISOString().split('T')[0]
    });
    return { streak: 1, bonusXP: XP_VALUES.daily_login };
  }

  const today = new Date().toISOString().split('T')[0];
  const lastActive = userLevel.last_active_date;

  if (lastActive === today) {
    return { streak: userLevel.streak_days, bonusXP: 0, alreadyActive: true };
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  let newStreak = 1;
  if (lastActive === yesterdayStr) {
    newStreak = (userLevel.streak_days || 0) + 1;
  }

  const bestStreak = Math.max(userLevel.best_streak || 0, newStreak);
  const streakBonus = newStreak * XP_VALUES.streak_bonus;
  const totalBonus = XP_VALUES.daily_login + streakBonus;

  await base44.entities.UserLevel.update(userLevel.id, {
    streak_days: newStreak,
    best_streak: bestStreak,
    last_active_date: today
  });

  await addXP(userId, totalBonus, 'daily_login');

  return { streak: newStreak, bonusXP: totalBonus };
}