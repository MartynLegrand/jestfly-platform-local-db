/**
 * StakingService - Gerencia staking de NFTs e JestCoins
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";

// Multipliers por raridade
const RARITY_MULTIPLIERS = {
  common: 1,
  uncommon: 1.25,
  rare: 1.5,
  epic: 2,
  legendary: 3,
  mythic: 5,
};

// Multipliers por tempo de lock
const LOCK_MULTIPLIERS = {
  flexible: 1,
  locked_30: 1.25,
  locked_90: 1.5,
  locked_180: 2,
  locked_365: 3,
};

// Base daily rate
const BASE_DAILY_RATE = 1; // JC per day per NFT

class StakingServiceClass {
  // ============== NFT STAKING ==============

  // Fazer stake de NFT
  async stakeNFT(userId, nftId, stakeType = 'flexible') {
    // Buscar NFT
    const nft = await base44.entities.JestToken.get(nftId);
    if (!nft) throw new Error('NFT não encontrado');
    if (nft.owner_id !== userId) throw new Error('Você não é o dono deste NFT');
    if (nft.is_staked) throw new Error('NFT já está em stake');
    if (nft.is_listed) throw new Error('NFT está listado para venda');

    // Calcular rates
    const rarityMultiplier = RARITY_MULTIPLIERS[nft.rarity] || 1;
    const lockMultiplier = LOCK_MULTIPLIERS[stakeType] || 1;
    const effectiveDailyRate = BASE_DAILY_RATE * rarityMultiplier * lockMultiplier;

    // Calcular unlock date
    let unlockAt = null;
    const now = new Date();
    if (stakeType.startsWith('locked_')) {
      const days = parseInt(stakeType.split('_')[1]);
      unlockAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
    }

    // Criar stake record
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
      started_at: now.toISOString(),
      unlock_at: unlockAt,
      base_daily_rate: BASE_DAILY_RATE,
      rarity_multiplier: rarityMultiplier,
      lock_multiplier: lockMultiplier,
      effective_daily_rate: effectiveDailyRate,
      total_earned: 0,
      pending_rewards: 0,
    });

    // Marcar NFT como staked
    await base44.entities.JestToken.update(nftId, {
      is_staked: true,
    });

    // Atualizar staking info na wallet
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    if (wallets[0]) {
      const currentStaking = wallets[0].staking_info || {};
      await base44.entities.Wallet.update(wallets[0].id, {
        staking_info: {
          ...currentStaking,
          total_staked: (currentStaking.total_staked || 0) + 1,
          daily_yield: (currentStaking.daily_yield || 0) + effectiveDailyRate,
        },
      });
    }

    return stake;
  }

  // Unstake NFT
  async unstakeNFT(userId, stakeId) {
    const stake = await base44.entities.NFTStake.get(stakeId);
    if (!stake) throw new Error('Stake não encontrado');
    if (stake.user_id !== userId) throw new Error('Stake não pertence a você');
    if (stake.status !== 'active') throw new Error('Stake não está ativo');

    // Verificar lock period
    if (stake.unlock_at && new Date(stake.unlock_at) > new Date()) {
      throw new Error(`NFT bloqueado até ${new Date(stake.unlock_at).toLocaleDateString()}`);
    }

    // Calcular rewards pendentes
    const pendingRewards = await this.calculatePendingRewards(stake);
    const totalEarned = (stake.total_earned || 0) + pendingRewards;

    // Claim rewards automaticamente
    if (pendingRewards > 0) {
      await this._creditRewards(userId, pendingRewards, `Unstake: ${stake.nft_name}`);
    }

    // Atualizar stake
    await base44.entities.NFTStake.update(stakeId, {
      status: 'completed',
      ended_at: new Date().toISOString(),
      total_earned: totalEarned,
      pending_rewards: 0,
    });

    // Liberar NFT
    await base44.entities.JestToken.update(stake.nft_id, {
      is_staked: false,
    });

    // Atualizar wallet staking info
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    if (wallets[0]) {
      const currentStaking = wallets[0].staking_info || {};
      await base44.entities.Wallet.update(wallets[0].id, {
        staking_info: {
          ...currentStaking,
          total_staked: Math.max(0, (currentStaking.total_staked || 0) - 1),
          daily_yield: Math.max(0, (currentStaking.daily_yield || 0) - stake.effective_daily_rate),
          total_earned: (currentStaking.total_earned || 0) + pendingRewards,
        },
      });
    }

    return { success: true, rewardsClaimed: pendingRewards, totalEarned };
  }

  // Calcular rewards pendentes
  async calculatePendingRewards(stake) {
    if (stake.status !== 'active') return 0;

    const startDate = new Date(stake.last_claim_at || stake.started_at);
    const now = new Date();
    const daysElapsed = (now - startDate) / (1000 * 60 * 60 * 24);
    
    return Math.floor(daysElapsed * stake.effective_daily_rate);
  }

  // Claim rewards
  async claimRewards(userId, stakeId) {
    const stake = await base44.entities.NFTStake.get(stakeId);
    if (!stake) throw new Error('Stake não encontrado');
    if (stake.user_id !== userId) throw new Error('Stake não pertence a você');
    if (stake.status !== 'active') throw new Error('Stake não está ativo');

    const pendingRewards = await this.calculatePendingRewards(stake);
    if (pendingRewards <= 0) {
      return { success: true, amount: 0, message: 'Sem rewards pendentes' };
    }

    // Credit rewards
    await this._creditRewards(userId, pendingRewards, `Staking: ${stake.nft_name}`);

    // Update stake
    await base44.entities.NFTStake.update(stakeId, {
      total_earned: (stake.total_earned || 0) + pendingRewards,
      pending_rewards: 0,
      last_claim_at: new Date().toISOString(),
      total_claims: (stake.total_claims || 0) + 1,
    });

    // Update wallet staking info
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    if (wallets[0]) {
      const currentStaking = wallets[0].staking_info || {};
      await base44.entities.Wallet.update(wallets[0].id, {
        staking_info: {
          ...currentStaking,
          total_earned: (currentStaking.total_earned || 0) + pendingRewards,
          pending_rewards: Math.max(0, (currentStaking.pending_rewards || 0) - pendingRewards),
        },
      });
    }

    return { success: true, amount: pendingRewards };
  }

  // Creditar rewards
  async _creditRewards(userId, amount, description) {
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
        source: 'staking_reward',
        description,
        status: 'completed',
      });
    }
  }

  // ============== QUERIES ==============

  // Buscar stakes do usuário
  async getUserStakes(userId) {
    const stakes = await base44.entities.NFTStake.filter(
      { user_id: userId, status: 'active' },
      '-started_at'
    );

    // Calcular pending rewards para cada
    const enriched = await Promise.all(stakes.map(async stake => ({
      ...stake,
      pendingRewards: await this.calculatePendingRewards(stake),
    })));

    return enriched;
  }

  // Buscar histórico de stakes
  async getStakeHistory(userId) {
    return base44.entities.NFTStake.filter(
      { user_id: userId },
      '-started_at'
    );
  }

  // Buscar pools de staking
  async getStakingPools() {
    return base44.entities.StakingPool.filter({ status: 'active' });
  }

  // Estatísticas de staking do usuário
  async getUserStakingStats(userId) {
    const stakes = await base44.entities.NFTStake.filter({ user_id: userId });
    
    const activeStakes = stakes.filter(s => s.status === 'active');
    const totalEarned = stakes.reduce((sum, s) => sum + (s.total_earned || 0), 0);
    const dailyYield = activeStakes.reduce((sum, s) => sum + (s.effective_daily_rate || 0), 0);
    
    let pendingRewards = 0;
    for (const stake of activeStakes) {
      pendingRewards += await this.calculatePendingRewards(stake);
    }

    return {
      activeStakes: activeStakes.length,
      totalStaked: activeStakes.length,
      totalEarned,
      dailyYield: Math.round(dailyYield * 100) / 100,
      pendingRewards,
      completedStakes: stakes.filter(s => s.status === 'completed').length,
    };
  }

  // Estatísticas globais
  async getGlobalStats() {
    const stakes = await base44.entities.NFTStake.filter({ status: 'active' });
    const pools = await base44.entities.StakingPool.filter({ status: 'active' });

    return {
      totalNFTsStaked: stakes.length,
      totalStakers: new Set(stakes.map(s => s.user_id)).size,
      activePools: pools.length,
      totalDistributed: pools.reduce((sum, p) => sum + (p.total_distributed || 0), 0),
    };
  }
}

export const stakingService = new StakingServiceClass();
export default stakingService;