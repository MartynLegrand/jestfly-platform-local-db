/**
 * Cron job para distribuir rewards de staking
 * Executa diariamente
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    // Get all active stakes
    const stakes = await base44.asServiceRole.entities.NFTStake.filter({
      status: 'active',
    });
    
    const results = [];
    let totalDistributed = 0;
    
    for (const stake of stakes) {
      try {
        // Calculate daily reward
        const dailyReward = stake.effective_daily_rate || stake.base_daily_rate || 1;
        
        // Add to pending rewards
        const newPending = (stake.pending_rewards || 0) + dailyReward;
        const newTotalEarned = (stake.total_earned || 0) + dailyReward;
        
        await base44.asServiceRole.entities.NFTStake.update(stake.id, {
          pending_rewards: newPending,
          total_earned: newTotalEarned,
        });
        
        totalDistributed += dailyReward;
        
        // Auto-compound if enabled
        if (stake.auto_compound) {
          // Get user wallet
          const wallets = await base44.asServiceRole.entities.Wallet.filter({
            user_id: stake.user_id,
          });
          
          if (wallets[0]) {
            // Add to staked balance
            await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
              staked_balance: (wallets[0].staked_balance || 0) + dailyReward,
              total_earned: (wallets[0].total_earned || 0) + dailyReward,
            });
            
            // Create transaction
            await base44.asServiceRole.entities.Transaction.create({
              user_id: stake.user_id,
              type: 'earn',
              amount: dailyReward,
              source: 'staking_reward',
              description: `Staking: ${stake.nft_name || 'NFT'}`,
              status: 'completed',
            });
            
            // Reset pending
            await base44.asServiceRole.entities.NFTStake.update(stake.id, {
              pending_rewards: 0,
              last_claim_at: now.toISOString(),
              total_claims: (stake.total_claims || 0) + 1,
            });
          }
        }
        
        results.push({
          stake_id: stake.id,
          user_id: stake.user_id,
          reward: dailyReward,
          success: true,
        });
      } catch (error) {
        results.push({
          stake_id: stake.id,
          success: false,
          error: error.message,
        });
      }
    }
    
    // Update staking pool stats
    const pools = await base44.asServiceRole.entities.StakingPool.filter({
      status: 'active',
    });
    
    for (const pool of pools) {
      const poolStakes = stakes.filter(s => s.collection_id === pool.collection_id || !pool.collection_id);
      const poolDistributed = poolStakes.reduce((sum, s) => sum + (s.effective_daily_rate || 1), 0);
      
      await base44.asServiceRole.entities.StakingPool.update(pool.id, {
        total_distributed: (pool.total_distributed || 0) + poolDistributed,
        reward_pool: Math.max(0, (pool.reward_pool || 0) - poolDistributed),
      });
    }
    
    return Response.json({
      success: true,
      date: today,
      stakes_processed: stakes.length,
      total_distributed: totalDistributed,
      results_sample: results.slice(0, 10),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});