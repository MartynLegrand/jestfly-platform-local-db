import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Staking Rewards Cron - Distribui rewards de staking
 * Roda diariamente para calcular e distribuir rewards pendentes
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const stakes = await base44.asServiceRole.entities.NFTStake.filter({ status: 'active' });

    let totalDistributed = 0;
    let stakesupdated = 0;

    for (const stake of stakes) {
      const startDate = new Date(stake.last_claim_at || stake.started_at);
      const now = new Date();
      const daysElapsed = (now - startDate) / (1000 * 60 * 60 * 24);
      
      if (daysElapsed < 1) continue;

      const pendingRewards = Math.floor(daysElapsed * stake.effective_daily_rate);

      if (pendingRewards <= 0) continue;

      const wallets = await base44.asServiceRole.entities.Wallet.filter({ user_id: stake.user_id });
      if (wallets[0]) {
        await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + pendingRewards,
          total_earned: (wallets[0].total_earned || 0) + pendingRewards,
        });

        await base44.asServiceRole.entities.Transaction.create({
          user_id: stake.user_id,
          type: 'earn',
          amount: pendingRewards,
          source: 'staking_reward',
          description: `Staking diário: ${stake.nft_name}`,
          status: 'completed',
        });
      }

      await base44.asServiceRole.entities.NFTStake.update(stake.id, {
        total_earned: (stake.total_earned || 0) + pendingRewards,
        last_claim_at: now.toISOString(),
      });

      const currentStaking = wallets[0]?.staking_info || {};
      await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
        staking_info: {
          ...currentStaking,
          total_earned: (currentStaking.total_earned || 0) + pendingRewards,
          pending_rewards: 0,
        },
      });

      totalDistributed += pendingRewards;
      stakesUpdated++;
    }

    return Response.json({
      success: true,
      stakesProcessed: stakes.length,
      stakesUpdated,
      totalDistributed,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Staking rewards cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});