import { base44 } from "@/api/base44Client";
import { NotificationService } from "./NotificationService";
import { AuditService } from "./AuditService";

// XP and Leveling Service
// Handles user progression, seal levels, and gamification

// XP values for different actions
const XP_VALUES = {
  // Basic actions
  daily_login: 10,
  profile_complete: 50,
  complete_profile: 50,
  first_purchase: 100,
  
  // Community
  create_post: 15,
  receive_like: 5,
  receive_comment: 10,
  follow_artist: 5,
  be_followed: 10,
  comment: 10,
  like_post: 3,
  
  // Store
  purchase_item: 25,
  purchase_nft: 50,
  
  // Airdrops
  claim_airdrop: 30,
  
  // NFTs
  mint_nft: 100,
  sell_nft: 75,
  stake_nft: 40,
  unstake_nft: 10,
  transfer_nft: 15,
  
  // Referrals
  referral_signup: 100,
  
  // Achievements
  achievement_unlocked: 25,
  challenge_complete: 50,
  daily_mission_complete: 20,
  
  // Streaks
  streak_bonus_3: 25,
  streak_bonus_7: 50,
  streak_bonus_30: 200,
  
  // Resources & Exploration
  download_resource: 5,
  explore_feature: 5,
  
  // Demo & Content
  submit_demo: 50,
  demo_accepted: 200,
  
  // Marketplace
  list_nft: 10,
  make_offer: 5,
  accept_offer: 30,
};

// Level thresholds
const LEVEL_THRESHOLDS = [
  0,      // Level 1
  100,    // Level 2
  300,    // Level 3
  600,    // Level 4
  1000,   // Level 5
  1500,   // Level 6
  2100,   // Level 7
  2800,   // Level 8
  3600,   // Level 9
  4500,   // Level 10
  5500,   // Level 11
  6600,   // Level 12
  7800,   // Level 13
  9100,   // Level 14
  10500,  // Level 15
  12000,  // Level 16
  13600,  // Level 17
  15300,  // Level 18
  17100,  // Level 19
  19000,  // Level 20
];

// Seal types based on level
const SEAL_TYPES = {
  1: 'newcomer',
  3: 'active',
  5: 'engaged',
  8: 'contributor',
  12: 'influencer',
  16: 'ambassador',
  20: 'legend',
};

class XPServiceClass {
  
  // Get XP value for an action
  getXPValue(action) {
    return XP_VALUES[action] || 0;
  }

  // Calculate level from XP
  calculateLevel(xp) {
    let level = 1;
    for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
      if (xp >= LEVEL_THRESHOLDS[i]) {
        level = i + 1;
      } else {
        break;
      }
    }
    return Math.min(level, 20);
  }

  // Get XP needed for next level
  getXPForNextLevel(currentXP) {
    const level = this.calculateLevel(currentXP);
    if (level >= 20) return 0;
    return LEVEL_THRESHOLDS[level] - currentXP;
  }

  // Get seal type for level
  getSealType(level) {
    let sealType = 'newcomer';
    for (const [threshold, type] of Object.entries(SEAL_TYPES)) {
      if (level >= parseInt(threshold)) {
        sealType = type;
      }
    }
    return sealType;
  }

  // Award XP to user
  async awardXP(userId, action, multiplier = 1) {
    const xpValue = this.getXPValue(action);
    if (xpValue === 0) return { success: false, reason: 'Unknown action' };

    const xpToAdd = Math.round(xpValue * multiplier);

    try {
      // Get current profile
      const profiles = await base44.entities.Profile.filter({
        created_by: userId
      });
      const profile = profiles[0];
      
      if (!profile) return { success: false, reason: 'Profile not found' };

      const currentXP = profile.seal_points || 0;
      const currentLevel = this.calculateLevel(currentXP);
      
      const newXP = currentXP + xpToAdd;
      const newLevel = this.calculateLevel(newXP);
      const newSealType = this.getSealType(newLevel);

      // Update profile
      await base44.entities.Profile.update(profile.id, {
        seal_points: newXP,
        seal_level: newLevel,
        seal_type: newSealType,
      });

      // Check for level up
      if (newLevel > currentLevel) {
        await this.handleLevelUp(userId, newLevel);
      }

      // Audit log
      await AuditService.log('xp_award', {
        entity_type: 'Profile',
        entity_id: profile.id,
        action,
        xp_awarded: xpToAdd,
        new_total: newXP,
        new_level: newLevel,
      });

      return {
        success: true,
        xpAwarded: xpToAdd,
        totalXP: newXP,
        level: newLevel,
        sealType: newSealType,
        leveledUp: newLevel > currentLevel,
      };
    } catch (error) {
      console.error('Failed to award XP:', error);
      return { success: false, reason: error.message };
    }
  }

  // Handle level up
  async handleLevelUp(userId, newLevel) {
    // Notify user
    await NotificationService.notifyLevelUp(userId, newLevel);

    // Award bonus JestCoins for leveling up
    const levelBonuses = {
      5: 100,
      10: 250,
      15: 500,
      20: 1000,
    };

    const bonus = levelBonuses[newLevel];
    if (bonus) {
      // Import dynamically to avoid circular dependency
      const { TransactionService } = await import('./TransactionService');
      await TransactionService.credit(
        userId,
        bonus,
        'reward',
        `Level ${newLevel} bonus!`
      );
    }

    // Check for level-based achievements
    await this.checkLevelAchievements(userId, newLevel);
  }

  // Check for level-based achievements
  async checkLevelAchievements(userId, level) {
    const levelAchievements = {
      5: 'rising_star',
      10: 'established',
      15: 'veteran',
      20: 'legend',
    };

    const achievementId = levelAchievements[level];
    if (achievementId) {
      // Check if achievement exists and not already earned
      const achievements = await base44.entities.Achievement.filter({
        internal_id: achievementId
      });
      
      if (achievements[0]) {
        const userAchievements = await base44.entities.UserAchievement.filter({
          user_id: userId,
          achievement_id: achievements[0].id
        });

        if (userAchievements.length === 0) {
          // Award achievement
          await base44.entities.UserAchievement.create({
            user_id: userId,
            achievement_id: achievements[0].id,
            unlocked_at: new Date().toISOString(),
          });

          await NotificationService.notifyAchievementUnlocked(
            userId,
            achievements[0].title,
            achievements[0].reward_amount
          );
        }
      }
    }
  }

  // Get user progress
  async getUserProgress(userId) {
    try {
      const profiles = await base44.entities.Profile.filter({
        created_by: userId
      });
      const profile = profiles[0];
      
      if (!profile) return null;

      const currentXP = profile.seal_points || 0;
      const currentLevel = profile.seal_level || 1;
      const nextLevelXP = LEVEL_THRESHOLDS[currentLevel] || LEVEL_THRESHOLDS[19];
      const prevLevelXP = LEVEL_THRESHOLDS[currentLevel - 1] || 0;

      return {
        currentXP,
        currentLevel,
        sealType: profile.seal_type || 'newcomer',
        xpForNextLevel: this.getXPForNextLevel(currentXP),
        progressPercent: Math.round(
          ((currentXP - prevLevelXP) / (nextLevelXP - prevLevelXP)) * 100
        ),
        isMaxLevel: currentLevel >= 20,
      };
    } catch (error) {
      console.error('Failed to get progress:', error);
      return null;
    }
  }

  // Daily login bonus
  async claimDailyLogin(userId) {
    try {
      // Check if already claimed today
      const today = new Date().toISOString().split('T')[0];
      const profiles = await base44.entities.Profile.filter({
        created_by: userId
      });
      const profile = profiles[0];
      
      if (!profile) return { success: false, reason: 'Profile not found' };

      const lastLogin = profile.last_daily_login?.split('T')[0];
      if (lastLogin === today) {
        return { success: false, reason: 'Already claimed today', streak: profile.login_streak || 0 };
      }

      // Check streak
      let streak = profile.login_streak || 0;
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      
      if (lastLogin === yesterday) {
        streak += 1;
      } else {
        streak = 1;
      }

      // Award XP with streak multiplier
      let multiplier = 1;
      if (streak >= 7) multiplier = 2;
      else if (streak >= 3) multiplier = 1.5;

      const result = await this.awardXP(userId, 'daily_login', multiplier);

      // Update login tracking
      await base44.entities.Profile.update(profile.id, {
        last_daily_login: today,
        login_streak: streak,
      });

      // Streak bonuses
      if (streak === 3) {
        await this.awardXP(userId, 'streak_bonus_3');
      } else if (streak === 7) {
        await this.awardXP(userId, 'streak_bonus_7');
      } else if (streak === 30) {
        await this.awardXP(userId, 'streak_bonus_30');
      }

      return {
        success: true,
        ...result,
        streak,
        multiplier,
      };
    } catch (error) {
      console.error('Daily login failed:', error);
      return { success: false, reason: error.message };
    }
  }
}

export const XPService = new XPServiceClass();
export default XPService;