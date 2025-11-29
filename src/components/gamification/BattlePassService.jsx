/**
 * BattlePassService - Sistema de passe de temporada
 */

import { base44 } from "@/api/base44Client";
import { walletService } from '@/components/wallet/WalletService';
import { gamificationEngine } from './GamificationEngine';
import { NotificationService } from '@/components/notifications/NotificationService';

class BattlePassServiceClass {
  // ============== BATTLE PASS MANAGEMENT ==============

  async createBattlePass(data) {
    const pass = await base44.entities.BattlePass.create({
      name: data.name,
      description: data.description,
      season: data.season,
      image_url: data.image_url,
      starts_at: data.starts_at,
      ends_at: data.ends_at,
      status: 'upcoming',
      free_rewards: data.free_rewards || [],
      premium_rewards: data.premium_rewards || [],
      max_level: data.max_level || 100,
      xp_per_level: data.xp_per_level || 1000,
      premium_price: data.premium_price || 500,
      total_participants: 0,
      premium_participants: 0,
    });

    return { success: true, pass };
  }

  async getActiveBattlePass() {
    const passes = await base44.entities.BattlePass.filter({ status: 'active' });
    return passes[0] || null;
  }

  async getBattlePassDetails(passId) {
    const passes = await base44.entities.BattlePass.filter({ id: passId });
    return passes[0] || null;
  }

  // ============== USER PROGRESS ==============

  async getUserProgress(userId, passId = null) {
    let battlePassId = passId;
    
    if (!battlePassId) {
      const activePass = await this.getActiveBattlePass();
      if (!activePass) return null;
      battlePassId = activePass.id;
    }

    const progress = await base44.entities.BattlePassProgress.filter({
      user_id: userId,
      battle_pass_id: battlePassId,
    });

    if (progress[0]) {
      return progress[0];
    }

    // Auto-create progress
    const newProgress = await base44.entities.BattlePassProgress.create({
      user_id: userId,
      battle_pass_id: battlePassId,
      is_premium: false,
      current_level: 1,
      current_xp: 0,
      total_xp: 0,
      claimed_free_rewards: [],
      claimed_premium_rewards: [],
    });

    // Update participant count
    const passes = await base44.entities.BattlePass.filter({ id: battlePassId });
    if (passes[0]) {
      await base44.entities.BattlePass.update(battlePassId, {
        total_participants: (passes[0].total_participants || 0) + 1,
      });
    }

    return newProgress;
  }

  async purchasePremiumPass(userId, passId = null) {
    let battlePassId = passId;
    
    if (!battlePassId) {
      const activePass = await this.getActiveBattlePass();
      if (!activePass) {
        return { success: false, error: 'Nenhum passe ativo' };
      }
      battlePassId = activePass.id;
    }

    const pass = await this.getBattlePassDetails(battlePassId);
    if (!pass) {
      return { success: false, error: 'Passe não encontrado' };
    }

    const progress = await this.getUserProgress(userId, battlePassId);
    
    if (progress.is_premium) {
      return { success: false, error: 'Você já tem o passe premium' };
    }

    // Check balance
    const wallet = await walletService.getOrCreateWallet(userId);
    if ((wallet.jestcoin_balance || 0) < pass.premium_price) {
      return { success: false, error: 'Saldo insuficiente' };
    }

    // Process payment
    await walletService.deductBalance(userId, pass.premium_price, 'battle_pass', `Passe Premium: ${pass.name}`);

    // Update progress
    await base44.entities.BattlePassProgress.update(progress.id, {
      is_premium: true,
      purchased_at: new Date().toISOString(),
    });

    // Update pass stats
    await base44.entities.BattlePass.update(battlePassId, {
      premium_participants: (pass.premium_participants || 0) + 1,
    });

    await NotificationService.create(userId, {
      type: 'achievement',
      title: '🎖️ Passe Premium Ativado!',
      message: `Você agora tem acesso a todas as recompensas do ${pass.name}`,
      icon: 'Crown',
      color: 'amber',
    });

    return { success: true };
  }

  // ============== XP & LEVELING ==============

  async addBattlePassXP(userId, amount) {
    const activePass = await this.getActiveBattlePass();
    if (!activePass) return { success: false };

    const progress = await this.getUserProgress(userId, activePass.id);
    if (!progress) return { success: false };

    if (progress.current_level >= activePass.max_level) {
      return { success: true, message: 'Nível máximo atingido' };
    }

    let currentXP = (progress.current_xp || 0) + amount;
    let currentLevel = progress.current_level || 1;
    let totalXP = (progress.total_xp || 0) + amount;
    const levelsGained = [];

    // Level up logic
    while (currentXP >= activePass.xp_per_level && currentLevel < activePass.max_level) {
      currentXP -= activePass.xp_per_level;
      currentLevel++;
      levelsGained.push(currentLevel);
    }

    await base44.entities.BattlePassProgress.update(progress.id, {
      current_xp: currentXP,
      current_level: currentLevel,
      total_xp: totalXP,
    });

    // Notify level ups
    for (const level of levelsGained) {
      await NotificationService.create(userId, {
        type: 'level_up',
        title: `Nível ${level} do Passe!`,
        message: 'Resgate sua recompensa!',
        icon: 'TrendingUp',
        color: 'purple',
      });
    }

    return { 
      success: true, 
      newLevel: currentLevel, 
      levelsGained: levelsGained.length,
      totalXP,
    };
  }

  // ============== REWARDS ==============

  async claimReward(userId, passId, level, isPremium = false) {
    const progress = await this.getUserProgress(userId, passId);
    if (!progress) {
      return { success: false, error: 'Progresso não encontrado' };
    }

    if (progress.current_level < level) {
      return { success: false, error: 'Nível não alcançado' };
    }

    if (isPremium && !progress.is_premium) {
      return { success: false, error: 'Requer passe premium' };
    }

    const claimedList = isPremium ? progress.claimed_premium_rewards : progress.claimed_free_rewards;
    if (claimedList?.includes(level)) {
      return { success: false, error: 'Recompensa já resgatada' };
    }

    // Get pass details
    const pass = await this.getBattlePassDetails(passId);
    const rewards = isPremium ? pass.premium_rewards : pass.free_rewards;
    const reward = rewards.find(r => r.level === level);

    if (!reward) {
      return { success: false, error: 'Recompensa não encontrada' };
    }

    // Grant reward
    await this._grantReward(userId, reward);

    // Update claimed list
    const newClaimedList = [...(claimedList || []), level];
    const updateField = isPremium ? 'claimed_premium_rewards' : 'claimed_free_rewards';
    await base44.entities.BattlePassProgress.update(progress.id, {
      [updateField]: newClaimedList,
    });

    return { success: true, reward };
  }

  async claimAllAvailable(userId, passId) {
    const progress = await this.getUserProgress(userId, passId);
    const pass = await this.getBattlePassDetails(passId);

    if (!progress || !pass) {
      return { success: false, error: 'Não encontrado' };
    }

    const claimed = [];

    // Claim free rewards
    for (const reward of pass.free_rewards) {
      if (reward.level <= progress.current_level && 
          !progress.claimed_free_rewards?.includes(reward.level)) {
        const result = await this.claimReward(userId, passId, reward.level, false);
        if (result.success) claimed.push(reward);
      }
    }

    // Claim premium rewards
    if (progress.is_premium) {
      for (const reward of pass.premium_rewards) {
        if (reward.level <= progress.current_level && 
            !progress.claimed_premium_rewards?.includes(reward.level)) {
          const result = await this.claimReward(userId, passId, reward.level, true);
          if (result.success) claimed.push(reward);
        }
      }
    }

    return { success: true, claimed };
  }

  async _grantReward(userId, reward) {
    switch (reward.reward_type) {
      case 'jestcoin':
        await walletService.addBalance(userId, reward.reward_amount, 'battle_pass', 'Recompensa do Passe');
        break;
      case 'xp':
        await gamificationEngine.awardXP(userId, reward.reward_amount, 'battle_pass', 'Recompensa do Passe');
        break;
      case 'badge':
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: reward.reward_id,
          earned_at: new Date().toISOString(),
          source: 'battle_pass',
        });
        break;
      case 'nft':
        // Would trigger NFT minting
        break;
    }
  }

  // ============== STATUS UPDATES ==============

  async updatePassStatuses() {
    const now = new Date();

    // Start upcoming passes
    const upcoming = await base44.entities.BattlePass.filter({ status: 'upcoming' });
    for (const pass of upcoming) {
      if (pass.starts_at && new Date(pass.starts_at) <= now) {
        await base44.entities.BattlePass.update(pass.id, { status: 'active' });
      }
    }

    // End active passes
    const active = await base44.entities.BattlePass.filter({ status: 'active' });
    for (const pass of active) {
      if (pass.ends_at && new Date(pass.ends_at) <= now) {
        await base44.entities.BattlePass.update(pass.id, { status: 'ended' });
      }
    }

    return { success: true };
  }
}

export const battlePassService = new BattlePassServiceClass();
export default battlePassService;