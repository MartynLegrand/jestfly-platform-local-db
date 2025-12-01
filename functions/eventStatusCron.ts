import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Event Status Cron - Atualiza status de eventos sazonais
 * Roda a cada hora
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date();
    const nowISO = now.toISOString();
    
    const events = await base44.asServiceRole.entities.SeasonalEvent.filter({
      status: 'active',
    });

    let ended = 0;
    let started = 0;

    for (const event of events) {
      const endDate = new Date(event.ends_at);
      
      if (endDate < now) {
        await base44.asServiceRole.entities.SeasonalEvent.update(event.id, {
          status: 'ended',
        });
        ended++;

        const participants = event.participants || [];
        for (const userId of participants.slice(0, 50)) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: userId,
            type: 'event',
            title: '🏁 Evento Encerrado',
            message: `O evento "${event.name}" chegou ao fim. Confira suas recompensas!`,
            icon: 'Flag',
            color: 'blue',
            priority: 'normal',
          });
        }
      }
    }

    const scheduledEvents = await base44.asServiceRole.entities.SeasonalEvent.filter({
      status: 'scheduled',
    });

    for (const event of scheduledEvents) {
      const startDate = new Date(event.starts_at);
      
      if (startDate <= now) {
        await base44.asServiceRole.entities.SeasonalEvent.update(event.id, {
          status: 'active',
        });
        started++;

        const profiles = await base44.asServiceRole.entities.Profile.list('-created_date', 100);
        const userIds = profiles.map(p => p.created_by);

        for (const userId of userIds.slice(0, 100)) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: userId,
            type: 'event',
            title: `🎉 Novo Evento: ${event.name}`,
            message: event.description?.substring(0, 100) || 'Participe e ganhe recompensas!',
            icon: 'Sparkles',
            color: 'purple',
            priority: 'high',
          });
        }
      }
    }

    return Response.json({
      success: true,
      eventsEnded: ended,
      eventsStarted: started,
      timestamp: nowISO,
    });

  } catch (error) {
    console.error('Event status cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});