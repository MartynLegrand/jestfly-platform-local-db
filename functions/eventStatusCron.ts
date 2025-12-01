import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Cron Job: Atualizar status de eventos sazonais
 * Inicia e encerra eventos automaticamente
 * Executa 1x por dia
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date();
    const nowISO = now.toISOString();

    let started = 0;
    let ended = 0;

    // Buscar eventos agendados que devem iniciar
    const scheduledEvents = await base44.asServiceRole.entities.SeasonalEvent.filter({
      status: 'scheduled',
    });

    for (const event of scheduledEvents) {
      if (event.start_date && event.start_date <= nowISO) {
        // Iniciar evento
        await base44.asServiceRole.entities.SeasonalEvent.update(event.id, {
          status: 'active',
        });

        // Notificar usuários (sample de 100)
        const profiles = await base44.asServiceRole.entities.Profile.list('-updated_date', 100);
        
        for (const profile of profiles.slice(0, 50)) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: profile.created_by,
            type: 'event',
            title: `🎊 ${event.name} Começou!`,
            message: event.description || 'Um novo evento sazonal está ativo!',
            icon: 'PartyPopper',
            color: 'purple',
            priority: 'high',
          });
        }

        started++;
      }
    }

    // Buscar eventos ativos que devem encerrar
    const activeEvents = await base44.asServiceRole.entities.SeasonalEvent.filter({
      status: 'active',
    });

    for (const event of activeEvents) {
      if (event.end_date && event.end_date <= nowISO) {
        // Distribuir recompensas finais
        const profiles = await base44.asServiceRole.entities.Profile.list();

        let rewardsDistributed = 0;

        for (const profile of profiles) {
          const progress = profile.event_progress?.[event.id];
          if (!progress) continue;

          // Dar recompensa de participação
          const participationReward = Math.floor((progress.points_earned || 0) * 0.5);
          
          if (participationReward > 0) {
            const wallets = await base44.asServiceRole.entities.Wallet.filter({
              user_id: profile.created_by,
            });

            if (wallets[0]) {
              await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
                jestcoin_balance: (wallets[0].jestcoin_balance || 0) + participationReward,
                total_earned: (wallets[0].total_earned || 0) + participationReward,
              });

              await base44.asServiceRole.entities.Transaction.create({
                user_id: profile.created_by,
                type: 'earn',
                amount: participationReward,
                source: 'seasonal_event',
                description: `Evento finalizado: ${event.name}`,
                status: 'completed',
              });

              rewardsDistributed++;
            }

            // Notificar
            await base44.asServiceRole.entities.Notification.create({
              user_id: profile.created_by,
              type: 'event',
              title: '🎁 Evento Finalizado!',
              message: `${event.name} encerrou. Você ganhou ${participationReward} JC!`,
              icon: 'Gift',
              color: 'emerald',
            });
          }
        }

        // Encerrar evento
        await base44.asServiceRole.entities.SeasonalEvent.update(event.id, {
          status: 'ended',
          end_date: nowISO,
          completions_count: rewardsDistributed,
        });

        ended++;
      }
    }

    return Response.json({
      success: true,
      started,
      ended,
      timestamp: nowISO,
    });

  } catch (error) {
    console.error('Event status cron error:', error);
    return Response.json({ 
      error: error.message,
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});