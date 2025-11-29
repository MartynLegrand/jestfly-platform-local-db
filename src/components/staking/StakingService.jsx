/**
 * StakingService - Sistema completo de staking de NFTs
 * Stake, unstake, rewards, pools, multiplicadores
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/notifications/NotificationService";
import { ActivityService } from "@/components/activity/ActivityService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

// Multiplicadores por raridade
const RARITY_MULTIPLIERS = {
  common: 1,
  uncommon: 1.25,
  rare: 1.5,
  epic: 2,
  legendary: 3,
  mythic: 5,
};

// Multiplicadores por período de lock
const LOCK_MULTIPLIERS = {
  flexible: 1,
  locked_30: 1.25,
  locked_90: 1.5,
  locked_180: 2,
  locked_365: 3,
};

// Lock periods em dias
const LOCK_PERIODS = {
  flexible: 0,
  locked_30: 30,
  locked_90: 90,
  locked_180: 180,
  locked_365: 365,
};

// Taxa base diária (JC/dia)
const BASE_DAILY_RATE = 1;

class StakingServiceClass {

  // ============== STAKING ==============

  async stakeNFT(userId, nftId, stakeType = 'flexible') {
    // Buscar NFT
    const nfts = await base44.entities.JestToken.filter({ id: nftId });
    const nft = nfts[0];

    if (!nft) {
      return { success: false, error: 'NFT não encontrado' };
    }

    if (nft.owner_id !== userId) {
      return { success: false, error: 'Você não é dono deste NFT' };
    }

    if (nft.is_staked) {
      return { success: false, error: 'NFT já está em stake' };
    }

    if (nft.is_listed) {
      return { success: false, error: 'NFT está listado. Cancele o listing primeiro.' };
    }

    // Calcular multiplicadores
    const rarityMult = RARITY_MULTIPLIERS[nft.rarity] || 1;
    const lockMult = LOCK_MULTIPLIERS[stakeType] || 1;
    const effectiveDailyRate = BASE_DAILY_RATE * rarityMult * lockMult;

    // Calcular data de unlock
    const lockDays = LOCK_PERIODS[stakeType] || 0;
    const unlockAt = lockDays > 0 
      ? new Date(Date.now() + lockDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    // Criar stake
    const stake = await base44.entities.NFTStake.create({
      user_id: userId,
      nft_id: nftId,
      nft_name: nft.name,
      nft_image: nft.image_url,
      nft_rarity: nft.rarity,
      collection_id: nft.collection_id,
      collection_name: nft.collection,
      status: 'active',
      stake_type: stakeType,
      started_at: new Date().toISOString(),
      unlock_at: unlockAt,
      base_daily_rate: BASE_DAILY_RATE,
      rarity_multiplier: rarityMult,
      lock_multiplier: lockMult,
      bonus_multiplier: 1,
      effective_daily_rate: effectiveDailyRate,
      total_earned: 0,
      pending_rewards: 0,
      total_claims: 0,
      auto_compound: false,
    });

    // Atualizar NFT
    await base44.entities.JestToken.update(nftId, { is_staked: true });

    // Buscar perfil
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Log activity
    await ActivityService.log(userId, 'nft_stake', {
      userProfile: profile,
      targetType: 'nft',
      targetId: nftId,
      targetName: nft.name,
      targetImage: nft.image_url,
      metadata: { stakeType, dailyRate: effectiveDailyRate },
    });

    // Award XP
    await gamificationEngine.awardXP(userId, 20, 'nft_stake', 'Fez stake de NFT');
    await gamificationEngine.trackAction(userId, 'nft_stake');

    // Atualizar wallet staking info
    await this._updateWalletStakingInfo(userId);

    return { 
      success: true, 
      stake, 
      dailyRate: effectiveDailyRate,
    };
  }

  async unstakeNFT(userId, stakeId) {
    // Buscar stake
    const stakes = await base44.entities.NFTStake.filter({ id: stakeId });
    const stake = stakes[0];

    if (!stake) {
      return { success: false, error: 'Stake não encontrado' };
    }

    if (stake.user_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (stake.status !== 'active') {
      return { success: false, error: 'Stake não está ativo' };
    }

    // Verificar período de lock
    if (stake.unlock_at && new Date(stake.unlock_at) > new Date()) {
      return { success: false, error: 'Período de lock ainda não terminou' };
    }

    // Calcular rewards pendentes
    const pendingRewards = await this._calculatePendingRewards(stake);

    // Claim rewards pendentes
    if (pendingRewards > 0) {
      await walletService.addBalance(
        userId,
        pendingRewards,
        'staking_reward',
        `Rewards de stake: ${stake.nft_name}`
      );
    }

    // Atualizar stake
    await base44.entities.NFTStake.update(stakeId, {
      status: 'completed',
      ended_at: new Date().toISOString(),
      total_earned: (stake.total_earned || 0) + pendingRewards,
      pending_rewards: 0,
    });

    // Atualizar NFT
    await base44.entities.JestToken.update(stake.nft_id, { is_staked: false });

    // Atualizar wallet staking info
    await this._updateWalletStakingInfo(userId);

    // Log activity
    await ActivityService.log(userId, 'nft_unstake', {
      targetType: 'nft',
      targetId: stake.nft_id,
      targetName: stake.nft_name,
      metadata: { totalEarned: (stake.total_earned || 0) + pendingRewards },
    });

    return { 
      success: true, 
      totalEarned: (stake.total_earned || 0) + pendingRewards,
    };
  }

  // ============== REWARDS ==============

  async claimRewards(userId, stakeId) {
    const stakes = await base44.entities.NFTStake.filter({ id: stakeId });
    const stake = stakes[0];

    if (!stake || stake.user_id !== userId || stake.status !== 'active') {
      return { success: false, error: 'Stake inválido' };
    }

    const pendingRewards = await this._calculatePendingRewards(stake);

    if (pendingRewards < 0.01) {
      return { success: false, error: 'Nenhum reward pendente' };
    }

    // Adicionar ao saldo
    await walletService.addBalance(
      userId,
      pendingRewards,
      'staking_reward',
      `Staking: ${stake.nft_name}`
    );

    // Atualizar stake
    await base44.entities.NFTStake.update(stakeId, {
      total_earned: (stake.total_earned || 0) + pendingRewards,
      pending_rewards: 0,
      last_claim_at: new Date().toISOString(),
      total_claims: (stake.total_claims || 0) + 1,
    });

    // Atualizar wallet staking info
    await this._updateWalletStakingInfo(userId);

    return { success: true, amount: pendingRewards };
  }

  async claimAllRewards(userId) {
    const stakes = await this.getUserStakes(userId);
    const activeStakes = stakes.filter(s => s.status === 'active');

    let totalClaimed = 0;

    for (const stake of activeStakes) {
      const pendingRewards = await this._calculatePendingRewards(stake);
      
      if (pendingRewards >= 0.01) {
        await walletService.addBalance(
          userId,
          pendingRewards,
          'staking_reward',
          `Staking: ${stake.nft_name}`
        );

        await base44.entities.NFTStake.update(stake.id, {
          total_earned: (stake.total_earned || 0) + pendingRewards,
          pending_rewards: 0,
          last_claim_at: new Date().toISOString(),
          total_claims: (stake.total_claims || 0) + 1,
        });

        totalClaimed += pendingRewards;
      }
    }

    // Atualizar wallet staking info
    await this._updateWalletStakingInfo(userId);

    return { success: true, totalClaimed, claimsCount: activeStakes.length };
  }

  async _calculatePendingRewards(stake) {
    const startDate = stake.last_claim_at ? new Date(stake.last_claim_at) : new Date(stake.started_at);
    const now = new Date();
    const daysElapsed = (now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);

    return daysElapsed * (stake.effective_daily_rate || BASE_DAILY_RATE);
  }

  // ============== QUERIES ==============

  async getUserStakes(userId) {
    const stakes = await base44.entities.NFTStake.filter({ user_id: userId }, '-started_at', 100);

    // Calcular rewards pendentes para cada stake ativo
    for (const stake of stakes) {
      if (stake.status === 'active') {
        stake.pending_rewards = await this._calculatePendingRewards(stake);
      }
    }

    return stakes;
  }

  async getStakingStats(userId) {
    const stakes = await this.getUserStakes(userId);
    const activeStakes = stakes.filter(s => s.status === 'active');

    const totalStaked = activeStakes.length;
    const totalDailyRate = activeStakes.reduce((sum, s) => sum + (s.effective_daily_rate || 0), 0);
    const totalPending = activeStakes.reduce((sum, s) => sum + (s.pending_rewards || 0), 0);
    const totalEarned = stakes.reduce((sum, s) => sum + (s.total_earned || 0), 0) + totalPending;

    return {
      totalStaked,
      totalDailyRate,
      totalPending,
      totalEarned,
    };
  }

  async getAvailableNFTsForStaking(userId) {
    const nfts = await base44.entities.JestToken.filter({
      owner_id: userId,
      is_staked: false,
      is_listed: false,
    });
    return nfts;
  }

  async getPools() {
    return base44.entities.StakingPool.filter({ status: 'active' }, '-created_date', 20);
  }

  // ============== WALLET UPDATE ==============

  async _updateWalletStakingInfo(userId) {
    const stats = await this.getStakingStats(userId);

    await walletService.updateStakingInfo(userId, {
      total_staked: stats.totalStaked,
      daily_yield: stats.totalDailyRate,
      pending_rewards: stats.totalPending,
      total_earned: stats.totalEarned,
    });
  }

  // ============== HELPERS ==============

  getLockTypeInfo(lockType) {
    return {
      label: {
        flexible: 'Flexível',
        locked_30: '30 Dias',
        locked_90: '90 Dias',
        locked_180: '180 Dias',
        locked_365: '1 Ano',
      }[lockType] || lockType,
      multiplier: LOCK_MULTIPLIERS[lockType] || 1,
      days: LOCK_PERIODS[lockType] || 0,
    };
  }

  getRarityInfo(rarity) {
    return {
      label: {
        common: 'Comum',
        uncommon: 'Incomum',
        rare: 'Raro',
        epic: 'Épico',
        legendary: 'Lendário',
        mythic: 'Mítico',
      }[rarity] || rarity,
      multiplier: RARITY_MULTIPLIERS[rarity] || 1,
    };
  }

  calculateDailyRate(rarity, lockType) {
    const rarityMult = RARITY_MULTIPLIERS[rarity] || 1;
    const lockMult = LOCK_MULTIPLIERS[lockType] || 1;
    return BASE_DAILY_RATE * rarityMult * lockMult;
  }
}

export const StakingService = new StakingServiceClass();
export default StakingService;