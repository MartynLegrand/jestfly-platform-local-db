/**
 * StakingPoolService - Gestão de pools de staking
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/services/NotificationService";

class StakingPoolServiceClass {
  // ============== POOL CRUD ==============

  async createPool(data) {
    const {
      name,
      description,
      poolType, // 'jestcoin', 'nft', 'mixed'
      apy,
      minStake,
      maxStake,
      lockPeriodDays,
      totalCap,
      rewards,
      requirements,
    } = data;

    const pool = await base44.entities.StakingPool.create({
      name,
      description,
      pool_type: poolType || 'jestcoin',
      apy: apy || 0,
      min_stake: minStake || 0,
      max_stake: maxStake || null,
      lock_period_days: lockPeriodDays || 0,
      total_cap: totalCap || null,
      current_staked: 0,
      total_stakers: 0,
      total_distributed: 0,
      rewards: rewards || { type: 'jestcoin', multiplier: 1 },
      requirements: requirements || {},
      status: 'active',
    });

    return pool;
  }

  async updatePool(poolId, data) {
    return base44.entities.StakingPool.update(poolId, data);
  }

  async closePool(poolId) {
    const pool = await base44.entities.StakingPool.get(poolId);
    if (!pool) throw new Error('Pool não encontrado');

    // Buscar todos os stakes ativos
    const stakes = await base44.entities.NFTStake.filter({
      pool_id: poolId,
      status: 'active',
    });

    // Notificar todos os stakers
    const uniqueUsers = new Set(stakes.map(s => s.user_id));
    for (const userId of uniqueUsers) {
      await NotificationService.create(userId, {
        type: 'staking',
        title: '⚠️ Pool Encerrado',
        message: `O pool "${pool.name}" foi encerrado. Seus stakes foram mantidos.`,
        icon: 'AlertCircle',
        priority: 'high',
      });
    }

    await base44.entities.StakingPool.update(poolId, {
      status: 'closed',
      closed_at: new Date().toISOString(),
    });

    return { success: true };
  }

  // ============== STAKING OPERATIONS ==============

  async stakeInPool(userId, poolId, amount, assetType = 'jestcoin', assetId = null) {
    const pool = await base44.entities.StakingPool.get(poolId);
    if (!pool) throw new Error('Pool não encontrado');

    if (pool.status !== 'active') {
      throw new Error('Pool não está ativo');
    }

    // Validar valor mínimo/máximo
    if (amount < pool.min_stake) {
      throw new Error(`Stake mínimo: ${pool.min_stake}`);
    }

    if (pool.max_stake && amount > pool.max_stake) {
      throw new Error(`Stake máximo: ${pool.max_stake}`);
    }

    // Validar cap do pool
    if (pool.total_cap && (pool.current_staked + amount) > pool.total_cap) {
      throw new Error('Pool atingiu capacidade máxima');
    }

    // Processar stake baseado no tipo
    let stakeRecord;

    if (assetType === 'jestcoin') {
      // Stake de JestCoins
      await walletService.addToStakingBalance(userId, amount);

      stakeRecord = await base44.entities.NFTStake.create({
        user_id: userId,
        pool_id: poolId,
        stake_type: 'jestcoin',
        amount: amount,
        status: 'active',
        started_at: new Date().toISOString(),
        unlock_at: pool.lock_period_days > 0 
          ? new Date(Date.now() + pool.lock_period_days * 24 * 60 * 60 * 1000).toISOString()
          : null,
        effective_daily_rate: this.calculateDailyRate(amount, pool.apy),
        total_earned: 0,
      });
    } else if (assetType === 'nft' && assetId) {
      // Stake de NFT
      const nfts = await base44.entities.JestToken.filter({ id: assetId });
      const nft = nfts[0];

      if (!nft) throw new Error('NFT não encontrado');
      if (nft.owner_id !== userId) throw new Error('Você não é dono deste NFT');
      if (nft.is_staked) throw new Error('NFT já está em stake');
      if (nft.is_listed) throw new Error('NFT está listado');

      await base44.entities.JestToken.update(assetId, { is_staked: true });

      const rarityMultiplier = {
        common: 1,
        uncommon: 1.25,
        rare: 1.5,
        epic: 2,
        legendary: 3,
        mythic: 5,
      }[nft.rarity] || 1;

      stakeRecord = await base44.entities.NFTStake.create({
        user_id: userId,
        pool_id: poolId,
        nft_id: assetId,
        nft_name: nft.name,
        nft_image: nft.image_url,
        nft_rarity: nft.rarity,
        stake_type: 'nft',
        status: 'active',
        started_at: new Date().toISOString(),
        unlock_at: pool.lock_period_days > 0 
          ? new Date(Date.now() + pool.lock_period_days * 24 * 60 * 60 * 1000).toISOString()
          : null,
        rarity_multiplier: rarityMultiplier,
        effective_daily_rate: 1 * rarityMultiplier * (pool.apy / 100),
        total_earned: 0,
      });
    }

    // Atualizar pool
    await base44.entities.StakingPool.update(poolId, {
      current_staked: (pool.current_staked || 0) + amount,
      total_stakers: (pool.total_stakers || 0) + 1,
    });

    return { success: true, stakeRecord };
  }

  async unstakeFromPool(userId, stakeId) {
    const stake = await base44.entities.NFTStake.get(stakeId);
    if (!stake) throw new Error('Stake não encontrado');
    if (stake.user_id !== userId) throw new Error('Sem permissão');

    // Verificar lock
    if (stake.unlock_at && new Date(stake.unlock_at) > new Date()) {
      throw new Error(`Stake bloqueado até ${new Date(stake.unlock_at).toLocaleDateString()}`);
    }

    // Calcular e distribuir rewards
    const pendingRewards = await this.calculatePendingRewards(stake);
    if (pendingRewards > 0) {
      await walletService.addBalance(userId, pendingRewards, 'staking_reward', 'Recompensa de staking');
    }

    // Liberar assets
    if (stake.stake_type === 'jestcoin') {
      await walletService.withdrawFromStaking(userId, stake.amount);
    } else if (stake.stake_type === 'nft' && stake.nft_id) {
      await base44.entities.JestToken.update(stake.nft_id, { is_staked: false });
    }

    // Atualizar stake
    await base44.entities.NFTStake.update(stakeId, {
      status: 'completed',
      ended_at: new Date().toISOString(),
      total_earned: (stake.total_earned || 0) + pendingRewards,
    });

    // Atualizar pool
    if (stake.pool_id) {
      const pool = await base44.entities.StakingPool.get(stake.pool_id);
      if (pool) {
        await base44.entities.StakingPool.update(stake.pool_id, {
          current_staked: Math.max(0, (pool.current_staked || 0) - (stake.amount || 1)),
          total_stakers: Math.max(0, (pool.total_stakers || 0) - 1),
          total_distributed: (pool.total_distributed || 0) + pendingRewards,
        });
      }
    }

    return { success: true, rewardsClaimed: pendingRewards };
  }

  // ============== REWARDS ==============

  async calculatePendingRewards(stake) {
    if (stake.status !== 'active') return 0;

    const startDate = new Date(stake.last_claim_at || stake.started_at);
    const now = new Date();
    const daysElapsed = (now - startDate) / (1000 * 60 * 60 * 24);

    return Math.floor(daysElapsed * (stake.effective_daily_rate || 0));
  }

  async claimPoolRewards(userId, stakeId) {
    const stake = await base44.entities.NFTStake.get(stakeId);
    if (!stake) throw new Error('Stake não encontrado');
    if (stake.user_id !== userId) throw new Error('Sem permissão');
    if (stake.status !== 'active') throw new Error('Stake não está ativo');

    const pendingRewards = await this.calculatePendingRewards(stake);
    if (pendingRewards <= 0) {
      return { success: true, amount: 0, message: 'Sem recompensas pendentes' };
    }

    // Creditar rewards
    await walletService.addBalance(userId, pendingRewards, 'staking_reward', `Pool: ${stake.pool_id}`);

    // Atualizar stake
    await base44.entities.NFTStake.update(stakeId, {
      total_earned: (stake.total_earned || 0) + pendingRewards,
      pending_rewards: 0,
      last_claim_at: new Date().toISOString(),
      total_claims: (stake.total_claims || 0) + 1,
    });

    // Atualizar pool
    if (stake.pool_id) {
      const pool = await base44.entities.StakingPool.get(stake.pool_id);
      if (pool) {
        await base44.entities.StakingPool.update(stake.pool_id, {
          total_distributed: (pool.total_distributed || 0) + pendingRewards,
        });
      }
    }

    return { success: true, amount: pendingRewards };
  }

  calculateDailyRate(amount, apy) {
    // APY para daily rate
    return (amount * (apy / 100)) / 365;
  }

  // ============== QUERIES ==============

  async getPools(options = {}) {
    const { poolType, status = 'active', limit = 50 } = options;

    let query = {};
    if (status) query.status = status;
    if (poolType) query.pool_type = poolType;

    return base44.entities.StakingPool.filter(query, '-apy', limit);
  }

  async getPoolDetails(poolId) {
    const pool = await base44.entities.StakingPool.get(poolId);
    if (!pool) return null;

    const stats = await this.getPoolStats(poolId);

    return { ...pool, stats };
  }

  async getPoolStats(poolId) {
    const stakes = await base44.entities.NFTStake.filter({ pool_id: poolId });

    const active = stakes.filter(s => s.status === 'active');
    const totalEarned = stakes.reduce((sum, s) => sum + (s.total_earned || 0), 0);

    return {
      activeStakes: active.length,
      totalStakes: stakes.length,
      totalEarned,
      uniqueStakers: new Set(stakes.map(s => s.user_id)).size,
    };
  }

  async getUserPoolStakes(userId, poolId) {
    return base44.entities.NFTStake.filter({
      user_id: userId,
      pool_id: poolId,
    });
  }
}

export const stakingPoolService = new StakingPoolServiceClass();
export default stakingPoolService;