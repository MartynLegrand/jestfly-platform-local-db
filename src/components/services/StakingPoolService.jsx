/**
 * StakingPoolService - Pools de staking com configurações customizadas
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/services/NotificationService";

class StakingPoolServiceClass {
  
  async createPool(data) {
    const {
      name,
      description,
      poolType,
      minStakeAmount,
      maxStakeAmount,
      lockDays,
      apy,
      rewardToken,
      startDate,
      endDate,
      maxParticipants,
    } = data;

    const pool = await base44.entities.StakingPool.create({
      name,
      description,
      pool_type: poolType || 'jestcoin',
      min_stake_amount: minStakeAmount || 100,
      max_stake_amount: maxStakeAmount,
      lock_period_days: lockDays || 30,
      apy: apy || 10,
      reward_token: rewardToken || 'jestcoin',
      starts_at: startDate || new Date().toISOString(),
      ends_at: endDate,
      max_participants: maxParticipants,
      participants_count: 0,
      total_staked: 0,
      total_distributed: 0,
      status: 'active',
    });

    return pool;
  }

  async stakeInPool(poolId, userId, amount) {
    const pool = await base44.entities.StakingPool.get(poolId);
    
    if (!pool) throw new Error('Pool não encontrado');
    if (pool.status !== 'active') throw new Error('Pool não está ativo');

    if (amount < pool.min_stake_amount) {
      throw new Error(`Stake mínimo: ${pool.min_stake_amount} JC`);
    }

    if (pool.max_stake_amount && amount > pool.max_stake_amount) {
      throw new Error(`Stake máximo: ${pool.max_stake_amount} JC`);
    }

    if (pool.max_participants && pool.participants_count >= pool.max_participants) {
      throw new Error('Pool está cheio');
    }

    const wallet = await walletService.getOrCreateWallet(userId);
    if ((wallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) - amount,
      staking_balance: (wallet.staking_balance || 0) + amount,
    });

    await base44.entities.Transaction.create({
      user_id: userId,
      type: 'stake',
      amount,
      source: 'pool_stake',
      description: `Stake em pool: ${pool.name}`,
      metadata: { pool_id: poolId },
      status: 'completed',
    });

    const unlockAt = new Date(Date.now() + pool.lock_period_days * 24 * 60 * 60 * 1000);
    const dailyReward = (amount * pool.apy / 100) / 365;

    const existing = await base44.entities.NFTStake.filter({
      user_id: userId,
      pool_id: poolId,
      status: 'active',
    });

    if (existing.length > 0) {
      const stake = existing[0];
      await base44.entities.NFTStake.update(stake.id, {
        stake_amount: (stake.stake_amount || 0) + amount,
        effective_daily_rate: (stake.effective_daily_rate || 0) + dailyReward,
      });
    } else {
      await base44.entities.NFTStake.create({
        user_id: userId,
        pool_id: poolId,
        pool_name: pool.name,
        stake_amount: amount,
        status: 'active',
        stake_type: `locked_${pool.lock_period_days}`,
        started_at: new Date().toISOString(),
        unlock_at: unlockAt.toISOString(),
        base_daily_rate: dailyReward,
        rarity_multiplier: 1,
        lock_multiplier: 1,
        effective_daily_rate: dailyReward,
        total_earned: 0,
        pending_rewards: 0,
      });

      await base44.entities.StakingPool.update(poolId, {
        participants_count: (pool.participants_count || 0) + 1,
      });
    }

    await base44.entities.StakingPool.update(poolId, {
      total_staked: (pool.total_staked || 0) + amount,
    });

    await NotificationService.create(userId, {
      type: 'staking',
      title: '✅ Stake Realizado!',
      message: `Você fez stake de ${amount} JC em ${pool.name}`,
      icon: 'Lock',
      priority: 'normal',
    });

    return { success: true, unlockAt };
  }

  async unstakeFromPool(stakeId, userId) {
    const stake = await base44.entities.NFTStake.get(stakeId);
    
    if (!stake || stake.user_id !== userId) {
      throw new Error('Stake não encontrado');
    }

    if (stake.status !== 'active') {
      throw new Error('Stake não está ativo');
    }

    if (stake.unlock_at && new Date(stake.unlock_at) > new Date()) {
      throw new Error(`Stake bloqueado até ${new Date(stake.unlock_at).toLocaleDateString()}`);
    }

    const startDate = new Date(stake.last_claim_at || stake.started_at);
    const now = new Date();
    const daysElapsed = (now - startDate) / (1000 * 60 * 60 * 24);
    const pendingRewards = Math.floor(daysElapsed * stake.effective_daily_rate);

    if (pendingRewards > 0) {
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets[0]) {
        await base44.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + pendingRewards,
        });

        await base44.entities.Transaction.create({
          user_id: userId,
          type: 'earn',
          amount: pendingRewards,
          source: 'staking_reward',
          description: `Rewards finais: ${stake.pool_name}`,
          status: 'completed',
        });
      }
    }

    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    if (wallets[0]) {
      await base44.entities.Wallet.update(wallets[0].id, {
        staking_balance: Math.max(0, (wallets[0].staking_balance || 0) - (stake.stake_amount || 0)),
        jestcoin_balance: (wallets[0].jestcoin_balance || 0) + (stake.stake_amount || 0),
      });

      await base44.entities.Transaction.create({
        user_id: userId,
        type: 'unstake',
        amount: stake.stake_amount || 0,
        source: 'pool_unstake',
        description: `Unstake: ${stake.pool_name}`,
        status: 'completed',
      });
    }

    await base44.entities.NFTStake.update(stakeId, {
      status: 'completed',
      ended_at: now.toISOString(),
      total_earned: (stake.total_earned || 0) + pendingRewards,
    });

    if (stake.pool_id) {
      const pool = await base44.entities.StakingPool.get(stake.pool_id);
      if (pool) {
        await base44.entities.StakingPool.update(stake.pool_id, {
          total_staked: Math.max(0, (pool.total_staked || 0) - (stake.stake_amount || 0)),
          total_distributed: (pool.total_distributed || 0) + pendingRewards,
        });
      }
    }

    return { success: true, rewardsClaimed: pendingRewards, amountUnstaked: stake.stake_amount };
  }

  async getActivePools(options = {}) {
    const { poolType, limit = 50 } = options;

    let query = { status: 'active' };
    if (poolType) query.pool_type = poolType;

    return base44.entities.StakingPool.filter(query, '-apy', limit);
  }

  async getPoolDetails(poolId) {
    const pool = await base44.entities.StakingPool.get(poolId);
    if (!pool) return null;

    const stakes = await base44.entities.NFTStake.filter({
      pool_id: poolId,
      status: 'active',
    });

    return {
      ...pool,
      activeStakes: stakes.length,
      avgStakeAmount: stakes.length > 0
        ? stakes.reduce((sum, s) => sum + (s.stake_amount || 0), 0) / stakes.length
        : 0,
    };
  }

  async getUserPoolStakes(userId) {
    return base44.entities.NFTStake.filter({
      user_id: userId,
      status: 'active',
    });
  }
}

export const stakingPoolService = new StakingPoolServiceClass();
export default stakingPoolService;