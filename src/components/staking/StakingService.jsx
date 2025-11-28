import { base44 } from '@/api/base44Client';
import { WalletService } from '@/components/wallet/WalletService';
import { NotificationService } from '@/components/notifications/NotificationService';
import { ActivityService } from '@/components/activity/ActivityService';
import { gamificationEngine } from '@/components/gamification/GamificationEngine';

// Rarity multipliers (default)
const DEFAULT_RARITY_MULTIPLIERS = {
  common: 1,
  uncommon: 1.25,
  rare: 1.5,
  epic: 2,
  legendary: 3,
  mythic: 5,
};

// Lock period multipliers (default)
const DEFAULT_LOCK_MULTIPLIERS = {
  flexible: 1,
  locked_30: 1.25,
  locked_90: 1.5,
  locked_180: 2,
  locked_365: 3,
};

// Lock period in days
const LOCK_DAYS = {
  flexible: 0,
  locked_30: 30,
  locked_90: 90,
  locked_180: 180,
  locked_365: 365,
};

// Base daily rate
const BASE_DAILY_RATE = 1; // 1 JestCoin per day base

class StakingServiceClass {
  // ============== STAKING ==============

  async stakeNFT(userId, nftId, stakeType = 'flexible', poolId = null) {
    // Get NFT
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

    // Get pool config (if specified)
    let pool = null;
    let rarityMultipliers = DEFAULT_RARITY_MULTIPLIERS;
    let lockMultipliers = DEFAULT_LOCK_MULTIPLIERS;

    if (poolId) {
      const pools = await base44.entities.StakingPool.filter({ id: poolId });
      pool = pools[0];
      if (pool) {
        rarityMultipliers = pool.rarity_multipliers || DEFAULT_RARITY_MULTIPLIERS;
        lockMultipliers = pool.lock_multipliers || DEFAULT_LOCK_MULTIPLIERS;
      }
    }

    // Calculate multipliers
    const rarityMultiplier = rarityMultipliers[nft.rarity] || 1;
    const lockMultiplier = lockMultipliers[stakeType] || 1;
    const effectiveDailyRate = BASE_DAILY_RATE * rarityMultiplier * lockMultiplier;

    // Calculate unlock date
    const lockDays = LOCK_DAYS[stakeType] || 0;
    const unlockAt = lockDays > 0 
      ? new Date(Date.now() + lockDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    // Create stake record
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
      rarity_multiplier: rarityMultiplier,
      lock_multiplier: lockMultiplier,
      bonus_multiplier: 1,
      effective_daily_rate: effectiveDailyRate,
      total_earned: 0,
      pending_rewards: 0,
      last_claim_at: new Date().toISOString(),
      total_claims: 0,
    });

    // Update NFT status
    await base44.entities.JestToken.update(nftId, { is_staked: true });

    // Update pool stats
    if (pool) {
      await base44.entities.StakingPool.update(pool.id, {
        total_staked: (pool.total_staked || 0) + 1,
      });
    }

    // Update wallet staking info
    await this.updateWalletStakingInfo(userId);

    // Log activity
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    await ActivityService.log(userId, 'nft_stake', {
      userProfile: profiles[0],
      targetType: 'nft',
      targetId: nftId,
      targetName: nft.name,
      targetImage: nft.image_url,
      metadata: { rarity: nft.rarity, stakeType, dailyRate: effectiveDailyRate },
    });

    // Award XP
    await gamificationEngine.awardXP(userId, 25, 'stake_nft', 'Fez stake de NFT');

    // Notify
    await NotificationService.create({
      userId,
      type: 'nft',
      title: 'NFT em Stake!',
      message: `${nft.name} está gerando ${effectiveDailyRate.toFixed(2)} JestCoins/dia`,
      icon: 'Lock',
      color: 'purple',
      actionUrl: '/NFTStaking',
    });

    return { success: true, stake, dailyRate: effectiveDailyRate };
  }

  async unstakeNFT(userId, stakeId, force = false) {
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

    // Check lock period
    if (stake.unlock_at && new Date(stake.unlock_at) > new Date() && !force) {
      return { 
        success: false, 
        error: 'NFT ainda está bloqueado',
        unlock_at: stake.unlock_at,
      };
    }

    // Claim pending rewards first
    await this.claimRewards(userId, stakeId);

    // Update stake status
    await base44.entities.NFTStake.update(stakeId, {
      status: 'completed',
      ended_at: new Date().toISOString(),
    });

    // Update NFT status
    await base44.entities.JestToken.update(stake.nft_id, { is_staked: false });

    // Update wallet staking info
    await this.updateWalletStakingInfo(userId);

    // Log activity
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    await ActivityService.log(userId, 'nft_unstake', {
      userProfile: profiles[0],
      targetType: 'nft',
      targetId: stake.nft_id,
      targetName: stake.nft_name,
      metadata: { totalEarned: stake.total_earned },
    });

    return { success: true, totalEarned: stake.total_earned };
  }

  // ============== REWARDS ==============

  async calculatePendingRewards(stake) {
    if (stake.status !== 'active') return 0;

    const lastClaim = new Date(stake.last_claim_at || stake.started_at);
    const now = new Date();
    const daysPassed = (now - lastClaim) / (1000 * 60 * 60 * 24);

    return daysPassed * stake.effective_daily_rate;
  }

  async claimRewards(userId, stakeId) {
    const stakes = await base44.entities.NFTStake.filter({ id: stakeId });
    const stake = stakes[0];

    if (!stake || stake.user_id !== userId) {
      return { success: false, error: 'Stake não encontrado' };
    }

    if (stake.status !== 'active') {
      return { success: false, error: 'Stake não está ativo' };
    }

    const pendingRewards = await this.calculatePendingRewards(stake);

    if (pendingRewards < 0.01) {
      return { success: false, error: 'Sem rewards para coletar' };
    }

    const roundedRewards = Math.floor(pendingRewards * 100) / 100;

    // Add to wallet
    await WalletService.addBalance(userId, roundedRewards, 'staking_reward', `Reward de stake: ${stake.nft_name}`);

    // Update stake
    await base44.entities.NFTStake.update(stakeId, {
      total_earned: (stake.total_earned || 0) + roundedRewards,
      pending_rewards: 0,
      last_claim_at: new Date().toISOString(),
      total_claims: (stake.total_claims || 0) + 1,
    });

    // Notify
    await NotificationService.create({
      userId,
      type: 'reward',
      title: 'Rewards Coletados!',
      message: `Você coletou ${roundedRewards.toFixed(2)} JestCoins de ${stake.nft_name}`,
      icon: 'Coins',
      color: 'amber',
    });

    return { success: true, amount: roundedRewards };
  }

  async claimAllRewards(userId) {
    const stakes = await this.getUserStakes(userId);
    const activeStakes = stakes.filter(s => s.status === 'active');

    let totalClaimed = 0;

    for (const stake of activeStakes) {
      const result = await this.claimRewards(userId, stake.id);
      if (result.success) {
        totalClaimed += result.amount;
      }
    }

    return { success: true, totalClaimed };
  }

  // ============== QUERIES ==============

  async getUserStakes(userId, status = null) {
    const filter = { user_id: userId };
    if (status) filter.status = status;

    const stakes = await base44.entities.NFTStake.filter(filter, '-created_date', 100);

    // Calculate pending rewards for each
    return Promise.all(stakes.map(async (stake) => ({
      ...stake,
      pending_rewards: await this.calculatePendingRewards(stake),
    })));
  }

  async getStakingStats(userId) {
    const stakes = await this.getUserStakes(userId);
    const activeStakes = stakes.filter(s => s.status === 'active');

    const totalStaked = activeStakes.length;
    const totalDailyRate = activeStakes.reduce((sum, s) => sum + s.effective_daily_rate, 0);
    const totalPending = activeStakes.reduce((sum, s) => sum + (s.pending_rewards || 0), 0);
    const totalEarned = stakes.reduce((sum, s) => sum + (s.total_earned || 0), 0);

    return {
      totalStaked,
      totalDailyRate,
      totalPending,
      totalEarned,
      monthlyEstimate: totalDailyRate * 30,
      yearlyEstimate: totalDailyRate * 365,
    };
  }

  async getAvailableNFTsForStaking(userId) {
    const nfts = await base44.entities.JestToken.filter({ owner_id: userId });
    return nfts.filter(nft => !nft.is_staked && !nft.is_listed);
  }

  async getPools(status = 'active') {
    return base44.entities.StakingPool.filter({ status }, '-created_date', 50);
  }

  // ============== HELPERS ==============

  async updateWalletStakingInfo(userId) {
    const stats = await this.getStakingStats(userId);
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });

    if (wallets[0]) {
      await base44.entities.Wallet.update(wallets[0].id, {
        staking_info: {
          total_staked: stats.totalStaked,
          staked_nfts: stats.totalStaked,
          daily_yield: stats.totalDailyRate,
          last_claim: new Date().toISOString(),
        },
        pending_rewards: stats.totalPending,
      });
    }
  }

  // Get lock type display info
  getLockTypeInfo(stakeType) {
    const info = {
      flexible: { label: 'Flexível', days: 0, bonus: '1x' },
      locked_30: { label: '30 Dias', days: 30, bonus: '1.25x' },
      locked_90: { label: '90 Dias', days: 90, bonus: '1.5x' },
      locked_180: { label: '180 Dias', days: 180, bonus: '2x' },
      locked_365: { label: '1 Ano', days: 365, bonus: '3x' },
    };
    return info[stakeType] || info.flexible;
  }

  // Get rarity display info
  getRarityInfo(rarity) {
    const info = {
      common: { label: 'Comum', color: 'gray', multiplier: '1x' },
      uncommon: { label: 'Incomum', color: 'green', multiplier: '1.25x' },
      rare: { label: 'Raro', color: 'blue', multiplier: '1.5x' },
      epic: { label: 'Épico', color: 'purple', multiplier: '2x' },
      legendary: { label: 'Lendário', color: 'amber', multiplier: '3x' },
      mythic: { label: 'Mítico', color: 'red', multiplier: '5x' },
    };
    return info[rarity] || info.common;
  }
}

export const StakingService = new StakingServiceClass();
export default StakingService;