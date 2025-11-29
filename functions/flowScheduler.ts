import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * flowScheduler - Executa flows agendados (cron job)
 * 
 * Deve ser chamado periodicamente (ex: a cada minuto)
 * Verifica schedules pendentes e executa os flows
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date();
    const nowISO = now.toISOString();

    // Buscar schedules ativos que precisam executar
    const schedules = await base44.asServiceRole.entities.FlowSchedule.filter({
      status: 'active',
    });

    const dueForeExecution = schedules.filter(s => {
      if (!s.next_run_at) return false;
      return new Date(s.next_run_at) <= now;
    });

    const results = [];

    for (const schedule of dueForeExecution) {
      try {
        // Buscar o flow
        const flow = await base44.asServiceRole.entities.PlannerFlow.get(schedule.flow_id);
        if (!flow || flow.status !== 'active') {
          await base44.asServiceRole.entities.FlowSchedule.update(schedule.id, {
            status: 'error',
            last_error: 'Flow não encontrado ou inativo',
          });
          continue;
        }

        // Criar execução
        const execution = await base44.asServiceRole.entities.FlowExecution.create({
          flow_id: flow.id,
          flow_name: flow.name,
          triggered_by: 'scheduler',
          schedule_id: schedule.id,
          status: 'running',
          started_at: nowISO,
          nodes_executed: 0,
          nodes_total: flow.nodes?.length || 0,
        });

        // Simular execução (em produção, seria o FlowExecutionEngine real)
        // Aqui podemos chamar uma função de execução ou processar inline
        
        // Marcar como completado (placeholder)
        await base44.asServiceRole.entities.FlowExecution.update(execution.id, {
          status: 'completed',
          completed_at: new Date().toISOString(),
          nodes_executed: flow.nodes?.length || 0,
        });

        // Atualizar schedule
        const newRunCount = (schedule.run_count || 0) + 1;
        const reachedMaxRuns = schedule.max_runs > 0 && newRunCount >= schedule.max_runs;

        // Calcular próximo run
        let nextRunAt = null;
        if (!reachedMaxRuns && schedule.schedule_type !== 'once') {
          if (schedule.schedule_type === 'interval' && schedule.interval_minutes) {
            nextRunAt = new Date(now.getTime() + schedule.interval_minutes * 60 * 1000).toISOString();
          } else if (schedule.schedule_type === 'cron' && schedule.cron_expression) {
            // Simplified cron - just add 1 day for daily, etc
            // In production, use a proper cron parser
            nextRunAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
          }
        }

        await base44.asServiceRole.entities.FlowSchedule.update(schedule.id, {
          last_run_at: nowISO,
          next_run_at: nextRunAt,
          run_count: newRunCount,
          status: reachedMaxRuns || schedule.schedule_type === 'once' ? 'completed' : 'active',
          last_error: null,
        });

        results.push({
          scheduleId: schedule.id,
          flowId: flow.id,
          flowName: flow.name,
          executionId: execution.id,
          status: 'success',
        });

      } catch (error) {
        console.error(`Error executing schedule ${schedule.id}:`, error);

        await base44.asServiceRole.entities.FlowSchedule.update(schedule.id, {
          last_error: error.message,
          // Don't stop schedule on error, just log it
        });

        results.push({
          scheduleId: schedule.id,
          flowId: schedule.flow_id,
          status: 'error',
          error: error.message,
        });
      }
    }

    return Response.json({
      success: true,
      timestamp: nowISO,
      schedulesChecked: schedules.length,
      schedulesExecuted: dueForeExecution.length,
      results,
    });

  } catch (error) {
    console.error('Flow scheduler error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});