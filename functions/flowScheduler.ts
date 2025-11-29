import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { FlowExecutionEngine } from '../components/planner/FlowExecutionEngine.js';

/**
 * flowScheduler - Processa agendamentos de flows (cron jobs)
 * 
 * Deve ser chamado periodicamente (ex: a cada 5 minutos via cron externo)
 * Ou pode ser chamado manualmente para testar
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Auth check - only allow service role or admin
    let user;
    try {
      user = await base44.auth.me();
      if (user?.role !== 'admin') {
        return Response.json({ error: 'Admin only' }, { status: 403 });
      }
    } catch (e) {
      // Use service role if no user authenticated
    }

    // Get pending schedules
    const now = new Date().toISOString();
    const allSchedules = await base44.asServiceRole.entities.FlowSchedule.filter({ 
      status: 'active' 
    });

    const pendingSchedules = allSchedules.filter(s => 
      s.next_run_at && s.next_run_at <= now
    );

    const results = [];

    for (const schedule of pendingSchedules) {
      try {
        // Get flow
        const flows = await base44.asServiceRole.entities.PlannerFlow.filter({ 
          id: schedule.flow_id 
        });
        const flow = flows[0];

        if (!flow) {
          results.push({
            scheduleId: schedule.id,
            success: false,
            error: 'Flow not found',
          });
          continue;
        }

        // Execute flow
        const executionEngine = new FlowExecutionEngine(flow, {
          trigger: 'schedule',
          scheduleId: schedule.id,
        });

        const result = await executionEngine.execute();

        // Log execution
        await base44.asServiceRole.entities.FlowExecution.create({
          flow_id: schedule.flow_id,
          flow_name: flow.title,
          trigger_type: 'schedule',
          trigger_id: schedule.id,
          status: result.success ? 'success' : 'error',
          nodes_executed: result.nodesExecuted || 0,
          execution_time_ms: result.executionTime || 0,
          error_message: result.error || null,
          output_data: result.output || {},
        });

        // Calculate next run
        const newRunCount = (schedule.run_count || 0) + 1;
        const reachedMaxRuns = schedule.max_runs > 0 && newRunCount >= schedule.max_runs;

        let nextRunAt = null;
        let newStatus = schedule.status;

        if (schedule.schedule_type === 'once' || reachedMaxRuns) {
          newStatus = 'completed';
        } else if (schedule.schedule_type === 'interval' && schedule.interval_minutes) {
          nextRunAt = new Date(Date.now() + schedule.interval_minutes * 60 * 1000).toISOString();
        } else if (schedule.schedule_type === 'cron' && schedule.cron_expression) {
          // Simple cron parsing - for demo
          nextRunAt = calculateNextCronRun(schedule.cron_expression);
        }

        // Update schedule
        await base44.asServiceRole.entities.FlowSchedule.update(schedule.id, {
          status: newStatus,
          run_count: newRunCount,
          last_run_at: now,
          next_run_at: nextRunAt,
          last_error: result.error || null,
        });

        results.push({
          scheduleId: schedule.id,
          flowId: schedule.flow_id,
          success: result.success,
          nodesExecuted: result.nodesExecuted,
        });

      } catch (error) {
        results.push({
          scheduleId: schedule.id,
          success: false,
          error: error.message,
        });

        // Update schedule with error
        await base44.asServiceRole.entities.FlowSchedule.update(schedule.id, {
          last_error: error.message,
          last_run_at: now,
        });
      }
    }

    return Response.json({
      success: true,
      processed: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    });

  } catch (error) {
    console.error('Flow scheduler error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

// Helper: Calculate next cron run (simplified)
function calculateNextCronRun(cron) {
  const parts = cron.split(' ');
  if (parts.length < 5) return null;

  const now = new Date();
  const [minute, hour] = parts;

  const next = new Date(now);
  next.setSeconds(0);
  next.setMilliseconds(0);

  if (minute !== '*') next.setMinutes(parseInt(minute));
  if (hour !== '*') next.setHours(parseInt(hour));

  // If in the past, add a day
  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  return next.toISOString();
}