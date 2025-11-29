/**
 * LevelUpRewardsService - Recompensas ao subir de nível
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from '@/components/notifications/NotificationService';

// Configuração de recompensas por nível
const LEVEL_REWARDS = {
  5: { jestcoin: 50, badge_id: null, title: 'Iniciante' },
  10: { jestcoin: 100, badge_id: 'level_10', title: 'Explorador' },
  15: { jestcoin: 150, badge_id: null, title: null },
  20: { jestcoin: 200, badge_id: 'level_20', title: 'Veterano' },
  25: { jestcoin: 300, badge_id: null, title: null },
  30: { jestcoin: 400, badge_id: 'level_30', title: 'Mestre' },
  40: { jestcoin: 500, badge_id: 'level_40', title: 'Lenda' },
  50: { jestcoin: 1000, badge_id: 'level_50', title: 'Ícone', special_nft: true },
  75: { jestcoin: 2000, badge_id: 'level_75', title: 'Divindade' },
  100: { jestcoin: 5000, badge_id: 'level_100', title: 'Transcendente', special_nft: true },
};

// Bônus para níveis específicos
const MILESTONE_BONUSES = {
  10: { xp_multiplier: 1.05, duration_days: 7 },
  25: { xp_multiplier: 1.10, duration_days: 7 },
  50: { xp_multiplier: 1.15, duration_days: 14 },
  100: { xp_multiplier: 1.25, duration_days: 30 },
};

class LevelUpRewardsServiceClass {
  // Processar level up e distribuir recompensas
  async processLevelUp(userId, newLevel, oldLevel) {
    const rewards = [];

    // Verificar cada nível entre old e new
    for (let level = oldLevel + 1; level <= newLevel; level++) {
      const levelReward = LEVEL_REWARDS[level];
      if (levelReward) {
        const awarded = await this._awardLevelReward(userId, level, levelReward);
        rewards.push({ level, ...awarded });
      }

      const milestone = MILESTONE_BONUSES[level];
      if (milestone) {
        await this._applyMilestoneBonus(userId, level, milestone);
      }
    }

    // Notificação especial para níveis importantes
    if (LEVEL_REWARDS[newLevel]) {
      await NotificationService.create(userId, {
        type: 'level_up',
        title: `🎉 Nível ${newLevel}!`,
        message: `Parabéns! Você alcançou o nível ${newLevel} e ganhou recompensas especiais!`,
        icon: 'Star',
        color: 'amber',
        priority: 'high',
      });
    }

    return { success: true, rewards };
  }

  // Award level reward
  async _awardLevelReward(userId, level, reward) {
    const awarded = { level };

    // JestCoin
    if (reward.jestcoin) {
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets[0]) {
        await base44.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + reward.jestcoin,
          total_earned: (wallets[0].total_earned || 0) + reward.jestcoin,
        });

        await base44.entities.Transaction.create({
          user_id: userId,
          type: 'earn',
          amount: reward.jestcoin,
          source: 'level_up',
          description: `Recompensa nível ${level}`,
          status: 'completed',
        });

        awarded.jestcoin = reward.jestcoin;
      }
    }

    // Badge
    if (reward.badge_id) {
      const existingBadge = await base44.entities.UserBadge.filter({
        user_id: userId,
        badge_id: reward.badge_id,
      });

      if (existingBadge.length === 0) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: reward.badge_id,
          earned_at: new Date().toISOString(),
          source: 'level_up',
        });
        awarded.badge_id = reward.badge_id;
      }
    }

    // Title
    if (reward.title) {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (profiles[0]) {
        const availableTitles = profiles[0].available_titles || [];
        if (!availableTitles.includes(reward.title)) {
          await base44.entities.Profile.update(profiles[0].id, {
            available_titles: [...availableTitles, reward.title],
          });
          awarded.title = reward.title;
        }
      }
    }

    return awarded;
  }

  // Apply milestone bonus
  async _applyMilestoneBonus(userId, level, bonus) {
    const expiresAt = new Date(Date.now() + bonus.duration_days * 24 * 60 * 60 * 1000);

    const levels = await base44.entities.UserLevel.filter({ user_id: userId });
    if (levels[0]) {
      await base44.entities.UserLevel.update(levels[0].id, {
        xp_multiplier: bonus.xp_multiplier,
        multiplier_expires_at: expiresAt.toISOString(),
        multiplier_source: `Nível ${level}`,
      });
    }
  }

  // Verificar recompensas pendentes
  async getPendingRewards(userId) {
    const levels = await base44.entities.UserLevel.filter({ user_id: userId });
    const currentLevel = levels[0]?.current_level || 1;

    const pending = [];

    for (const [level, reward] of Object.entries(LEVEL_REWARDS)) {
      if (parseInt(level) <= currentLevel) {
        // Verificar se já recebeu
        if (reward.badge_id) {
          const hasBadge = await base44.entities.UserBadge.filter({
            user_id: userId,
            badge_id: reward.badge_id,
          });
          if (hasBadge.length === 0) {
            pending.push({ level: parseInt(level), ...reward });
          }
        }
      }
    }

    return pending;
  }

  // Obter próxima recompensa
  getNextReward(currentLevel) {
    const levels = Object.keys(LEVEL_REWARDS).map(Number).sort((a, b) => a - b);
    const nextLevel = levels.find(l => l > currentLevel);
    
    if (nextLevel) {
      return {
        level: nextLevel,
        reward: LEVEL_REWARDS[nextLevel],
        levelsAway: nextLevel - currentLevel,
      };
    }
    
    return null;
  }

  // Listar todas as recompensas de nível
  getAllLevelRewards() {
    return Object.entries(LEVEL_REWARDS).map(([level, reward]) => ({
      level: parseInt(level),
      ...reward,
    }));
  }
}

export const levelUpRewardsService = new LevelUpRewardsServiceClass();
export default levelUpRewardsService;