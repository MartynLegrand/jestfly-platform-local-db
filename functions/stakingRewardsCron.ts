import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Cron Job: Distribuir rewards de staking automaticamente
 * Executa 1x por dia
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Buscar todos os stakes ativos
    const activeStakes = await base44.asServiceRole.entities.NFTStake.filter({
      status: 'active',
    });

    let totalDistributed = 0;
    let stakesProcessed = 0;

    for (const stake of activeStakes) {
      try {
        // Calcular rewards pendentes
        const startDate = new Date(stake.last_claim_at || stake.started_at);
        const now = new Date();
        const daysElapsed = (now - startDate) / (1000 * 60 * 60 * 24);
        
        const pendingRewards = Math.floor(daysElapsed * (stake.effective_daily_rate || 0));

        if (pendingRewards > 0) {
          // Creditar na wallet
          const wallets = await base44.asServiceRole.entities.Wallet.filter({
            user_id: stake.user_id,
          });

          if (wallets[0]) {
            await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
              jestcoin_balance: (wallets[0].jestcoin_balance || 0) + pendingRewards,
              total_earned: (wallets[0].total_earned || 0) + pendingRewards,
            });

            // Criar transação
            await base44.asServiceRole.entities.Transaction.create({
              user_id: stake.user_id,
              type: 'earn',
              amount: pendingRewards,
              source: 'staking_reward',
              description: stake.nft_name 
                ? `Staking diário: ${stake.nft_name}` 
                : 'Staking diário de JestCoins',
              status: 'completed',
            });

            // Atualizar stake
            await base44.asServiceRole.entities.NFTStake.update(stake.id, {
              total_earned: (stake.total_earned || 0) + pendingRewards,
              last_claim_at: now.toISOString(),
            });

            // Atualizar pool se houver
            if (stake.pool_id) {
              const pool = await base44.asServiceRole.entities.StakingPool.get(stake.pool_id);
              if (pool) {
                await base44.asServiceRole.entities.StakingPool.update(stake.pool_id, {
                  total_distributed: (pool.total_distributed || 0) + pendingRewards,
                });
              }
            }

            // Atualizar wallet staking info
            const currentStaking = wallets[0].staking_info || {};
            await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
              staking_info: {
                ...currentStaking,
                total_earned: (currentStaking.total_earned || 0) + pendingRewards,
                pending_rewards: 0,
              },
            });

            totalDistributed += pendingRewards;
            stakesProcessed++;
          }
        }
      } catch (stakeError) {
        console.error(`Erro ao processar stake ${stake.id}:`, stakeError);
      }
    }

    return Response.json({
      success: true,
      stakesProcessed,
      totalDistributed,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Staking rewards cron error:', error);
    return Response.json({ 
      error: error.message,
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});