/**
 * BattlePassService - Sistema de Battle Pass (passe de temporada)
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";
import { NotificationService } from "@/components/services/NotificationService";

class BattlePassServiceClass {
  // ============== BATTLE PASS CRUD ==============

  async createBattlePass(data) {
    const {
      season,
      name,
      description,
      startDate,
      endDate,
      maxLevel,
      freeTiers,
      premiumTiers,
      premiumPrice,
      xpPerLevel,
    } = data;

    const battlePass = await base44.entities.BattlePass.create({
      season: season || 1,
      name,
      description,
      start_date: startDate,
      end_date: endDate,
      max_level: maxLevel || 100,
      free_tiers: freeTiers || this.generateDefaultFreeTiers(maxLevel),
      premium_tiers: premiumTiers || this.generateDefaultPremiumTiers(maxLevel),
      premium_price: premiumPrice || 500,
      xp_per_level: xpPerLevel || 100,
      total_owners: 0,
      total_completions: 0,
      status: 'active',
    });

    return battlePass;
  }

  async updateBattlePass(passId, data) {
    return base44.entities.BattlePass.update(passId, data);
  }

  async closeBattlePass(passId) {
    await base44.entities.BattlePass.update(passId, {
      status: 'ended',
      end_date: new Date().toISOString(),
    });

    return { success: true };
  }

  // ============== USER PROGRESSION ==============

  async getUserProgress(userId, passId) {
    const progress = await base44.entities.BattlePassProgress.filter({
      user_id: userId,
      battle_pass_id: passId,
    });
    return progress[0] || null;
  }

  async initializeUserProgress(userId, passId) {
    // Verificar se já tem progresso
    const existing = await this.getUserProgress(userId, passId);
    if (existing) return existing;

    const battlePass = await base44.entities.BattlePass.get(passId);
    if (!battlePass) throw new Error('Battle Pass não encontrado');

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    const progress = await base44.entities.BattlePassProgress.create({
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      battle_pass_id: passId,
      season: battlePass.season,
      current_level: 1,
      current_xp: 0,
      total_xp: 0,
      is_premium: false,
      claimed_tiers: [],
    });

    return progress;
  }

  async purchasePremium(userId, passId) {
    const battlePass = await base44.entities.BattlePass.get(passId);
    if (!battlePass) throw new Error('Battle Pass não encontrado');

    const progress = await this.getUserProgress(userId, passId);
    if (!progress) {
      throw new Error('Você precisa iniciar o Battle Pass primeiro');
    }

    if (progress.is_premium) {
      throw new Error('Você já possui o premium');
    }

    // Processar pagamento
    await walletService.deductBalance(
      userId,
      battlePass.premium_price,
      'battlepass_premium',
      `Battle Pass Premium S${battlePass.season}`
    );

    // Ativar premium
    await base44.entities.BattlePassProgress.update(progress.id, {
      is_premium: true,
      premium_purchased_at: new Date().toISOString(),
    });

    // Atualizar contagem
    await base44.entities.BattlePass.update(passId, {
      total_owners: (battlePass.total_owners || 0) + 1,
    });

    // Notificar
    await NotificationService.create(userId, {
      type: 'battlepass',
      title: '⭐ Premium Ativado!',
      message: `Você desbloqueou o Battle Pass Premium! Colete recompensas exclusivas.`,
      icon: 'Crown',
      priority: 'high',
    });

    return { success: true };
  }

  async awardXP(userId, passId, amount, source = 'action') {
    let progress = await this.getUserProgress(userId, passId);
    
    if (!progress) {
      progress = await this.initializeUserProgress(userId, passId);
    }

    const battlePass = await base44.entities.BattlePass.get(passId);
    if (!battlePass) throw new Error('Battle Pass não encontrado');

    // Calcular novos valores
    const newTotalXP = (progress.total_xp || 0) + amount;
    const newLevel = Math.min(
      battlePass.max_level,
      Math.floor(newTotalXP / battlePass.xp_per_level) + 1
    );
    const currentXP = newTotalXP % battlePass.xp_per_level;

    const leveledUp = newLevel > progress.current_level;

    // Atualizar
    await base44.entities.BattlePassProgress.update(progress.id, {
      current_level: newLevel,
      current_xp: currentXP,
      total_xp: newTotalXP,
    });

    // Auto-claim tiers ao subir de nível
    if (leveledUp) {
      for (let lvl = progress.current_level + 1; lvl <= newLevel; lvl++) {
        await this.autoClaimTier(userId, passId, lvl);
      }
    }

    return { success: true, newLevel, leveledUp, xpAwarded: amount };
  }

  async autoClaimTier(userId, passId, level) {
    const progress = await this.getUserProgress(userId, passId);
    if (!progress) return;

    const battlePass = await base44.entities.BattlePass.get(passId);
    if (!battlePass) return;

    const tierKey = `tier_${level}`;
    if (progress.claimed_tiers?.includes(tierKey)) {
      return; // Já claimed
    }

    // Buscar recompensas do tier
    const freeTier = (battlePass.free_tiers || []).find(t => t.level === level);
    const premiumTier = progress.is_premium 
      ? (battlePass.premium_tiers || []).find(t => t.level === level)
      : null;

    const allRewards = [...(freeTier?.rewards || []), ...(premiumTier?.rewards || [])];

    // Distribuir recompensas
    for (const reward of allRewards) {
      if (reward.type === 'jestcoin' && reward.amount) {
        await walletService.addBalance(userId, reward.amount, 'battlepass', `Level ${level} reward`);
      }
      if (reward.type === 'xp' && reward.amount) {
        await gamificationEngine.awardXP(userId, reward.amount, 'battlepass', `Level ${level}`);
      }
      if (reward.type === 'badge' && reward.badge_id) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: reward.badge_id,
          earned_source: 'battlepass',
          earned_context: `Season ${battlePass.season} Level ${level}`,
        });
      }
      if (reward.type === 'nft' && reward.nft_template_id) {
        // Mint NFT reward (simplificado)
        // TODO: integrar com NFTService.mintNFT
      }
    }

    // Marcar tier como claimed
    const claimedTiers = progress.claimed_tiers || [];
    claimedTiers.push(tierKey);

    await base44.entities.BattlePassProgress.update(progress.id, {
      claimed_tiers: claimedTiers,
    });

    // Notificar se for marco importante
    if (level % 10 === 0 || level === battlePass.max_level) {
      await NotificationService.create(userId, {
        type: 'battlepass',
        title: `🏆 Nível ${level} Alcançado!`,
        message: `Parabéns! Você alcançou o nível ${level} no Battle Pass`,
        icon: 'Trophy',
        priority: 'high',
      });
    }

    // Se completou tudo
    if (level === battlePass.max_level) {
      await this.completeBattlePass(userId, passId);
    }

    return { success: true, rewards: allRewards };
  }

  async completeBattlePass(userId, passId) {
    const progress = await this.getUserProgress(userId, passId);
    if (!progress || progress.is_completed) return;

    await base44.entities.BattlePassProgress.update(progress.id, {
      is_completed: true,
      completed_at: new Date().toISOString(),
    });

    // Atualizar contagem
    const battlePass = await base44.entities.BattlePass.get(passId);
    if (battlePass) {
      await base44.entities.BattlePass.update(passId, {
        total_completions: (battlePass.total_completions || 0) + 1,
      });
    }

    // Notificar
    await NotificationService.create(userId, {
      type: 'battlepass',
      title: '🎉 Battle Pass Completado!',
      message: `Você completou o Battle Pass Season ${battlePass?.season || '1'}!`,
      icon: 'Award',
      priority: 'critical',
    });

    // Award bônus de conclusão
    await walletService.addBalance(userId, 1000, 'battlepass', 'Bônus de conclusão do Battle Pass');
    await gamificationEngine.awardXP(userId, 500, 'battlepass', 'Completou Battle Pass');

    return { success: true };
  }

  // ============== QUERIES ==============

  async getActiveBattlePass() {
    const passes = await base44.entities.BattlePass.filter({ status: 'active' });
    return passes[0] || null;
  }

  async getUserBattlePasses(userId) {
    return base44.entities.BattlePassProgress.filter(
      { user_id: userId },
      '-created_date'
    );
  }

  async getLeaderboard(passId, limit = 20) {
    const allProgress = await base44.entities.BattlePassProgress.filter({
      battle_pass_id: passId,
    });

    const sorted = allProgress
      .sort((a, b) => {
        // Completados primeiro
        if (a.is_completed && !b.is_completed) return -1;
        if (!a.is_completed && b.is_completed) return 1;
        
        // Ordenar por level e XP
        if (a.current_level !== b.current_level) {
          return b.current_level - a.current_level;
        }
        return b.total_xp - a.total_xp;
      })
      .slice(0, limit);

    return sorted.map((p, idx) => ({
      rank: idx + 1,
      userId: p.user_id,
      userName: p.user_name,
      level: p.current_level,
      totalXP: p.total_xp,
      isPremium: p.is_premium,
      isCompleted: p.is_completed,
    }));
  }

  // ============== DEFAULT TIERS ==============

  generateDefaultFreeTiers(maxLevel) {
    const tiers = [];
    for (let i = 1; i <= maxLevel; i++) {
      if (i % 5 === 0) { // Reward a cada 5 níveis
        tiers.push({
          level: i,
          rewards: [
            { type: 'jestcoin', amount: i * 10 },
            { type: 'xp', amount: i * 5 },
          ],
        });
      }
    }
    return tiers;
  }

  generateDefaultPremiumTiers(maxLevel) {
    const tiers = [];
    for (let i = 1; i <= maxLevel; i++) {
      if (i % 3 === 0) { // Reward a cada 3 níveis
        tiers.push({
          level: i,
          rewards: [
            { type: 'jestcoin', amount: i * 20 },
            { type: 'xp', amount: i * 10 },
          ],
        });
      }
      
      // Marcos especiais
      if ([10, 25, 50, 75, 100].includes(i)) {
        tiers.push({
          level: i,
          rewards: [
            { type: 'jestcoin', amount: i * 50 },
            { type: 'badge', badge_id: `battlepass_s1_lv${i}` },
          ],
        });
      }
    }
    return tiers;
  }

  async getBattlePassStats(passId) {
    const battlePass = await base44.entities.BattlePass.get(passId);
    const allProgress = await base44.entities.BattlePassProgress.filter({
      battle_pass_id: passId,
    });

    const premium = allProgress.filter(p => p.is_premium).length;
    const completed = allProgress.filter(p => p.is_completed).length;
    const avgLevel = allProgress.length > 0
      ? allProgress.reduce((sum, p) => sum + p.current_level, 0) / allProgress.length
      : 0;

    return {
      totalPlayers: allProgress.length,
      premiumOwners: premium,
      completions: completed,
      avgLevel: Math.round(avgLevel),
      conversionRate: allProgress.length > 0 ? (premium / allProgress.length) * 100 : 0,
    };
  }
}

export const battlePassService = new BattlePassServiceClass();
export default battlePassService;