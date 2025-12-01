/**
 * BattlePassService - Sistema de Battle Pass
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { walletService } from "@/components/wallet/WalletService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class BattlePassServiceClass {
  
  async createBattlePass(data) {
    const {
      season,
      title,
      description,
      startDate,
      endDate,
      maxLevel,
      freeTierRewards,
      premiumTierRewards,
      premiumPrice,
    } = data;

    const battlePass = await base44.entities.BattlePass.create({
      season: season || `Season ${Date.now()}`,
      title,
      description,
      starts_at: startDate || new Date().toISOString(),
      ends_at: endDate,
      max_level: maxLevel || 100,
      free_tier_rewards: freeTierRewards || [],
      premium_tier_rewards: premiumTierRewards || [],
      premium_price: premiumPrice || 500,
      status: 'active',
      participants_count: 0,
      premium_purchases: 0,
    });

    return battlePass;
  }

  async purchasePremium(battlePassId, userId) {
    const battlePass = await base44.entities.BattlePass.get(battlePassId);
    
    if (!battlePass) throw new Error('Battle Pass não encontrado');
    if (battlePass.status !== 'active') throw new Error('Battle Pass não está ativo');

    const progress = await this.getUserProgress(battlePassId, userId);
    
    if (!progress) {
      throw new Error('Você precisa entrar no Battle Pass primeiro');
    }

    if (progress.is_premium) {
      throw new Error('Você já possui o Premium');
    }

    await walletService.deductBalance(
      userId,
      battlePass.premium_price,
      'battlepass_premium',
      `Battle Pass Premium: ${battlePass.title}`
    );

    await base44.entities.BattlePassProgress.update(progress.id, {
      is_premium: true,
      premium_purchased_at: new Date().toISOString(),
    });

    await base44.entities.BattlePass.update(battlePassId, {
      premium_purchases: (battlePass.premium_purchases || 0) + 1,
    });

    await this.claimUnclaimedPremiumRewards(progress.id, userId, battlePass);

    await NotificationService.create(userId, {
      type: 'battlepass',
      title: '✨ Premium Ativado!',
      message: `Battle Pass Premium ativado! Aproveite as recompensas exclusivas.`,
      icon: 'Sparkles',
      priority: 'high',
    });

    return { success: true };
  }

  async joinBattlePass(battlePassId, userId) {
    const battlePass = await base44.entities.BattlePass.get(battlePassId);
    
    if (!battlePass) throw new Error('Battle Pass não encontrado');
    if (battlePass.status !== 'active') throw new Error('Battle Pass não está ativo');

    const existing = await base44.entities.BattlePassProgress.filter({
      battlepass_id: battlePassId,
      user_id: userId,
    });

    if (existing.length > 0) {
      throw new Error('Você já participa deste Battle Pass');
    }

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    const progress = await base44.entities.BattlePassProgress.create({
      battlepass_id: battlePassId,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      current_level: 0,
      current_xp: 0,
      xp_to_next: 100,
      is_premium: false,
      claimed_free_rewards: [],
      claimed_premium_rewards: [],
    });

    await base44.entities.BattlePass.update(battlePassId, {
      participants_count: (battlePass.participants_count || 0) + 1,
    });

    return progress;
  }

  async awardBattlePassXP(battlePassId, userId, amount, reason) {
    const progress = await this.getUserProgress(battlePassId, userId);
    
    if (!progress) {
      throw new Error('Usuário não está no Battle Pass');
    }

    const newXP = (progress.current_xp || 0) + amount;
    let newLevel = progress.current_level || 0;
    let xpRemaining = newXP;
    let xpToNext = progress.xp_to_next || 100;

    while (xpRemaining >= xpToNext) {
      xpRemaining -= xpToNext;
      newLevel++;
      xpToNext = this.calculateXPForLevel(newLevel + 1);
    }

    const leveledUp = newLevel > (progress.current_level || 0);

    await base44.entities.BattlePassProgress.update(progress.id, {
      current_level: newLevel,
      current_xp: xpRemaining,
      xp_to_next: xpToNext,
    });

    if (leveledUp) {
      await this.checkAndUnlockRewards(progress.id, userId, battlePassId, newLevel);
      
      await NotificationService.create(userId, {
        type: 'battlepass',
        title: '🎉 Battle Pass Level Up!',
        message: `Você alcançou o nível ${newLevel}!`,
        icon: 'TrendingUp',
        priority: 'normal',
      });
    }

    return { success: true, newLevel, leveledUp, xpAdded: amount };
  }

  async getUserProgress(battlePassId, userId) {
    const progress = await base44.entities.BattlePassProgress.filter({
      battlepass_id: battlePassId,
      user_id: userId,
    });

    return progress[0] || null;
  }

  async checkAndUnlockRewards(progressId, userId, battlePassId, level) {
    const battlePass = await base44.entities.BattlePass.get(battlePassId);
    const progress = await base44.entities.BattlePassProgress.get(progressId);

    const freeReward = battlePass.free_tier_rewards?.find(r => r.level === level);
    const premiumReward = battlePass.premium_tier_rewards?.find(r => r.level === level);

    if (freeReward && !progress.claimed_free_rewards?.includes(level)) {
      const claimed = progress.claimed_free_rewards || [];
      claimed.push(level);
      
      await base44.entities.BattlePassProgress.update(progressId, {
        claimed_free_rewards: claimed,
      });
    }

    if (premiumReward && progress.is_premium && !progress.claimed_premium_rewards?.includes(level)) {
      const claimed = progress.claimed_premium_rewards || [];
      claimed.push(level);
      
      await base44.entities.BattlePassProgress.update(progressId, {
        claimed_premium_rewards: claimed,
      });
    }
  }

  async claimReward(progressId, userId, level, tier) {
    const progress = await base44.entities.BattlePassProgress.get(progressId);
    
    if (!progress || progress.user_id !== userId) {
      throw new Error('Progresso não encontrado');
    }

    if (progress.current_level < level) {
      throw new Error('Você ainda não alcançou este nível');
    }

    const battlePass = await base44.entities.BattlePass.get(progress.battlepass_id);
    const rewards = tier === 'free' 
      ? battlePass.free_tier_rewards 
      : battlePass.premium_tier_rewards;

    const reward = rewards?.find(r => r.level === level);
    if (!reward) throw new Error('Recompensa não encontrada');

    const claimedField = tier === 'free' ? 'claimed_free_rewards' : 'claimed_premium_rewards';
    const claimed = progress[claimedField] || [];

    if (claimed.includes(level)) {
      throw new Error('Recompensa já resgatada');
    }

    if (tier === 'premium' && !progress.is_premium) {
      throw new Error('Você precisa do Premium para resgatar esta recompensa');
    }

    claimed.push(level);
    await base44.entities.BattlePassProgress.update(progressId, {
      [claimedField]: claimed,
    });

    await this.distributeReward(userId, reward, battlePass.title);

    return { success: true, reward };
  }

  async distributeReward(userId, reward, battlePassTitle) {
    if (reward.type === 'jestcoin' && reward.amount) {
      await walletService.addBalance(
        userId,
        reward.amount,
        'battlepass',
        `Battle Pass: ${battlePassTitle}`
      );
    }

    if (reward.type === 'xp' && reward.amount) {
      await gamificationEngine.awardXP(
        userId,
        reward.amount,
        'battlepass',
        battlePassTitle
      );
    }

    if (reward.type === 'badge' && reward.badge_id) {
      const badges = await base44.entities.Badge.filter({ id: reward.badge_id });
      if (badges[0]) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: reward.badge_id,
          badge_name: badges[0].name,
          badge_icon: badges[0].icon,
          badge_rarity: badges[0].rarity,
        });
      }
    }

    if (reward.type === 'nft' && reward.nft_template_id) {
      // Mint NFT para o usuário
    }
  }

  async claimUnclaimedPremiumRewards(progressId, userId, battlePass) {
    const progress = await base44.entities.BattlePassProgress.get(progressId);
    const claimedPremium = progress.claimed_premium_rewards || [];

    for (let level = 0; level <= progress.current_level; level++) {
      if (!claimedPremium.includes(level)) {
        const reward = battlePass.premium_tier_rewards?.find(r => r.level === level);
        if (reward) {
          await this.distributeReward(userId, reward, battlePass.title);
          claimedPremium.push(level);
        }
      }
    }

    await base44.entities.BattlePassProgress.update(progressId, {
      claimed_premium_rewards: claimedPremium,
    });
  }

  calculateXPForLevel(level) {
    return Math.floor(100 * Math.pow(1.1, level - 1));
  }

  async getActiveBattlePass() {
    const passes = await base44.entities.BattlePass.filter({ status: 'active' });
    return passes[0] || null;
  }

  async getBattlePassLeaderboard(battlePassId, limit = 50) {
    const allProgress = await base44.entities.BattlePassProgress.filter({
      battlepass_id: battlePassId,
    });

    const sorted = allProgress.sort((a, b) => (b.current_level || 0) - (a.current_level || 0));

    return sorted.slice(0, limit).map((p, idx) => ({
      rank: idx + 1,
      ...p,
    }));
  }
}

export const battlePassService = new BattlePassServiceClass();
export default battlePassService;