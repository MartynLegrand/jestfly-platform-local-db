/**
 * LevelUpRewardsService - Recompensas ao subir de nível
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

// Configuração de rewards por nível
const LEVEL_REWARDS = {
  5: { jestcoin: 100, badge_id: 'level_5_badge', title: 'Primeiro Marco' },
  10: { jestcoin: 250, badge_id: 'level_10_badge', title: 'Dedicado' },
  15: { jestcoin: 400, badge_id: null, title: null },
  20: { jestcoin: 600, badge_id: 'level_20_badge', title: 'Veterano' },
  25: { jestcoin: 800, badge_id: null, title: null },
  30: { jestcoin: 1000, badge_id: 'level_30_badge', title: 'Experiente' },
  40: { jestcoin: 1500, badge_id: null, title: null },
  50: { jestcoin: 2500, badge_id: 'level_50_badge', title: 'Mestre' },
  75: { jestcoin: 5000, badge_id: 'level_75_badge', title: 'Lenda' },
  100: { jestcoin: 10000, badge_id: 'level_100_badge', title: 'Ascendido' },
};

// Rewards padrão por nível
const DEFAULT_REWARD_PER_LEVEL = {
  jestcoin: 10, // JC base por nível
  xp_multiplier_boost: 0, // Nenhum boost por padrão
};

class LevelUpRewardsServiceClass {
  // Processar level up e dar rewards
  async processLevelUp(userId, oldLevel, newLevel) {
    const rewards = [];

    for (let level = oldLevel + 1; level <= newLevel; level++) {
      const levelReward = await this._getRewardForLevel(level);
      if (levelReward) {
        rewards.push({
          level,
          ...levelReward,
        });
      }
    }

    // Aplicar todos os rewards
    let totalJestcoin = 0;
    const badges = [];
    const titles = [];

    for (const reward of rewards) {
      if (reward.jestcoin > 0) {
        totalJestcoin += reward.jestcoin;
      }
      if (reward.badge_id) {
        badges.push(reward.badge_id);
      }
      if (reward.title) {
        titles.push(reward.title);
      }
    }

    // Creditar JestCoin
    if (totalJestcoin > 0) {
      await this._creditJestcoin(userId, totalJestcoin, `Recompensa de subir para nível ${newLevel}`);
    }

    // Dar badges
    for (const badgeId of badges) {
      await this._awardBadge(userId, badgeId);
    }

    // Atualizar título do perfil
    if (titles.length > 0) {
      await this._updateTitle(userId, titles[titles.length - 1]);
    }

    // Verificar milestones especiais
    await this._checkMilestoneRewards(userId, newLevel);

    return {
      rewards,
      totalJestcoin,
      badges,
      titles,
    };
  }

  // Obter reward específico para um nível
  async _getRewardForLevel(level) {
    // Verificar se há reward especial configurado
    if (LEVEL_REWARDS[level]) {
      return {
        ...DEFAULT_REWARD_PER_LEVEL,
        ...LEVEL_REWARDS[level],
      };
    }

    // Reward padrão
    return {
      jestcoin: DEFAULT_REWARD_PER_LEVEL.jestcoin * level,
      badge_id: null,
      title: null,
    };
  }

  // Creditar JestCoin
  async _creditJestcoin(userId, amount, description) {
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    
    if (wallets[0]) {
      await base44.entities.Wallet.update(wallets[0].id, {
        jestcoin_balance: (wallets[0].jestcoin_balance || 0) + amount,
        total_earned: (wallets[0].total_earned || 0) + amount,
      });

      await base44.entities.Transaction.create({
        user_id: userId,
        type: 'earn',
        amount,
        source: 'level_up_reward',
        description,
        status: 'completed',
      });
    }
  }

  // Dar badge
  async _awardBadge(userId, badgeId) {
    // Verificar se badge existe
    const badges = await base44.entities.Badge.filter({ badge_key: badgeId });
    if (badges.length === 0) return;

    const badge = badges[0];

    // Verificar se já possui
    const existing = await base44.entities.UserBadge.filter({
      user_id: userId,
      badge_id: badge.id,
    });

    if (existing.length > 0) return;

    // Dar badge
    await base44.entities.UserBadge.create({
      user_id: userId,
      badge_id: badge.id,
      badge_name: badge.name,
      badge_icon: badge.icon,
      badge_color: badge.color,
      earned_at: new Date().toISOString(),
    });

    // Notificar
    await NotificationService.create(userId, {
      type: 'badge',
      title: '🎖️ Nova Badge!',
      message: `Você ganhou a badge "${badge.name}"`,
      icon: badge.icon || 'Award',
      color: badge.color || 'amber',
    });
  }

  // Atualizar título
  async _updateTitle(userId, title) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        title,
        available_titles: [...(profiles[0].available_titles || []), title],
      });
    }
  }

  // Verificar milestones especiais
  async _checkMilestoneRewards(userId, level) {
    // A cada 10 níveis, dar bônus especial
    if (level % 10 === 0) {
      const bonus = level * 50; // 500 JC no nível 10, 1000 no 20, etc.
      await this._creditJestcoin(userId, bonus, `Bônus de milestone - Nível ${level}`);

      // Ativar multiplicador temporário de XP
      const userLevels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (userLevels[0]) {
        const boostHours = Math.min(24, level / 10 * 4); // 4h no nível 10, 8h no 20, etc.
        await base44.entities.UserLevel.update(userLevels[0].id, {
          xp_multiplier: 2,
          multiplier_expires_at: new Date(Date.now() + boostHours * 60 * 60 * 1000).toISOString(),
        });

        await NotificationService.create(userId, {
          type: 'boost',
          title: '⚡ XP Boost Ativado!',
          message: `2x XP por ${boostHours}h como bônus de milestone!`,
          icon: 'Zap',
          color: 'purple',
          priority: 'high',
        });
      }
    }
  }

  // Obter preview de rewards para próximos níveis
  async getUpcomingRewards(currentLevel, count = 5) {
    const upcoming = [];
    let level = currentLevel + 1;

    while (upcoming.length < count && level <= 100) {
      const reward = await this._getRewardForLevel(level);
      if (reward && (reward.jestcoin > 0 || reward.badge_id || reward.title)) {
        upcoming.push({
          level,
          ...reward,
        });
      }
      level++;
    }

    return upcoming;
  }

  // Obter histórico de rewards recebidos
  async getRewardHistory(userId) {
    const transactions = await base44.entities.Transaction.filter({
      user_id: userId,
      source: 'level_up_reward',
    });

    return transactions.sort((a, b) => 
      new Date(b.created_date) - new Date(a.created_date)
    );
  }
}

export const levelUpRewardsService = new LevelUpRewardsServiceClass();
export default levelUpRewardsService;