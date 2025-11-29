/**
 * Cron job para atualizar status de eventos e battle passes
 * Executa a cada hora
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date();
    const results = {
      events_started: 0,
      events_ended: 0,
      passes_started: 0,
      passes_ended: 0,
    };
    
    // ============== SEASONAL EVENTS ==============
    
    // Start upcoming events
    const upcomingEvents = await base44.asServiceRole.entities.SeasonalEvent.filter({
      status: 'upcoming',
    });
    
    for (const event of upcomingEvents) {
      if (event.starts_at && new Date(event.starts_at) <= now) {
        await base44.asServiceRole.entities.SeasonalEvent.update(event.id, {
          status: 'active',
        });
        results.events_started++;
      }
    }
    
    // End active events
    const activeEvents = await base44.asServiceRole.entities.SeasonalEvent.filter({
      status: 'active',
    });
    
    for (const event of activeEvents) {
      if (event.ends_at && new Date(event.ends_at) <= now) {
        await base44.asServiceRole.entities.SeasonalEvent.update(event.id, {
          status: 'ended',
        });
        results.events_ended++;
      }
    }
    
    // ============== BATTLE PASSES ==============
    
    // Start upcoming passes
    const upcomingPasses = await base44.asServiceRole.entities.BattlePass.filter({
      status: 'upcoming',
    });
    
    for (const pass of upcomingPasses) {
      if (pass.starts_at && new Date(pass.starts_at) <= now) {
        await base44.asServiceRole.entities.BattlePass.update(pass.id, {
          status: 'active',
        });
        results.passes_started++;
      }
    }
    
    // End active passes
    const activePasses = await base44.asServiceRole.entities.BattlePass.filter({
      status: 'active',
    });
    
    for (const pass of activePasses) {
      if (pass.ends_at && new Date(pass.ends_at) <= now) {
        await base44.asServiceRole.entities.BattlePass.update(pass.id, {
          status: 'ended',
        });
        results.passes_ended++;
      }
    }
    
    return Response.json({
      success: true,
      timestamp: now.toISOString(),
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});