/**
 * FlowSchedulerService - Gerencia agendamentos de flows
 * Suporta cron, intervalos e execuções únicas
 */

import { base44 } from "@/api/base44Client";

class FlowSchedulerServiceClass {
  // Criar agendamento
  async createSchedule(flowId, config) {
    const flows = await base44.entities.PlannerFlow.filter({ id: flowId });
    const flow = flows[0];
    if (!flow) throw new Error('Flow não encontrado');

    const user = await base44.auth.me();

    const schedule = await base44.entities.FlowSchedule.create({
      flow_id: flowId,
      flow_name: flow.title,
      schedule_type: config.schedule_type,
      cron_expression: config.cron_expression || null,
      interval_minutes: config.interval_minutes || null,
      run_at: config.run_at || null,
      timezone: config.timezone || 'America/Sao_Paulo',
      status: 'active',
      run_count: 0,
      max_runs: config.max_runs || 0,
      next_run_at: this.calculateNextRun(config),
      created_by: user?.email,
    });

    return schedule;
  }

  // Calcular próxima execução
  calculateNextRun(config) {
    const now = new Date();

    if (config.schedule_type === 'once' && config.run_at) {
      return config.run_at;
    }

    if (config.schedule_type === 'interval' && config.interval_minutes) {
      return new Date(now.getTime() + config.interval_minutes * 60 * 1000).toISOString();
    }

    if (config.schedule_type === 'cron' && config.cron_expression) {
      // Simplified cron parsing - in production use a proper cron parser
      return this.parseCronNextRun(config.cron_expression);
    }

    return null;
  }

  // Parse simples de cron (para demonstração)
  parseCronNextRun(cron) {
    // Format: minute hour day month weekday
    const parts = cron.split(' ');
    if (parts.length < 5) return null;

    const now = new Date();
    const [minute, hour] = parts;

    const next = new Date(now);
    next.setSeconds(0);
    next.setMilliseconds(0);

    if (minute !== '*') next.setMinutes(parseInt(minute));
    if (hour !== '*') next.setHours(parseInt(hour));

    // If the calculated time is in the past, add a day
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }

    return next.toISOString();
  }

  // Atualizar agendamento
  async updateSchedule(scheduleId, updates) {
    const schedule = (await base44.entities.FlowSchedule.filter({ id: scheduleId }))[0];
    if (!schedule) throw new Error('Agendamento não encontrado');

    const nextRun = updates.cron_expression || updates.interval_minutes || updates.run_at
      ? this.calculateNextRun({
          schedule_type: updates.schedule_type || schedule.schedule_type,
          cron_expression: updates.cron_expression || schedule.cron_expression,
          interval_minutes: updates.interval_minutes || schedule.interval_minutes,
          run_at: updates.run_at || schedule.run_at,
        })
      : schedule.next_run_at;

    await base44.entities.FlowSchedule.update(scheduleId, {
      ...updates,
      next_run_at: nextRun,
    });

    return { success: true };
  }

  // Pausar/retomar agendamento
  async toggleSchedule(scheduleId, status) {
    await base44.entities.FlowSchedule.update(scheduleId, { status });
    return { success: true };
  }

  // Deletar agendamento
  async deleteSchedule(scheduleId) {
    await base44.entities.FlowSchedule.delete(scheduleId);
    return { success: true };
  }

  // Obter agendamentos de um flow
  async getFlowSchedules(flowId) {
    return base44.entities.FlowSchedule.filter({ flow_id: flowId }, '-created_date');
  }

  // Obter agendamentos do usuário
  async getUserSchedules(userId) {
    return base44.entities.FlowSchedule.filter({ created_by: userId }, '-created_date');
  }

  // Obter agendamentos pendentes (para processamento)
  async getPendingSchedules() {
    const now = new Date().toISOString();
    const schedules = await base44.entities.FlowSchedule.filter({ status: 'active' });
    
    return schedules.filter(s => 
      s.next_run_at && s.next_run_at <= now
    );
  }

  // Marcar como executado e calcular próxima execução
  async markAsExecuted(scheduleId, success, error = null) {
    const schedule = (await base44.entities.FlowSchedule.filter({ id: scheduleId }))[0];
    if (!schedule) return;

    const newRunCount = (schedule.run_count || 0) + 1;
    const reachedMaxRuns = schedule.max_runs > 0 && newRunCount >= schedule.max_runs;

    const updates = {
      run_count: newRunCount,
      last_run_at: new Date().toISOString(),
      last_error: error,
    };

    if (schedule.schedule_type === 'once' || reachedMaxRuns) {
      updates.status = 'completed';
      updates.next_run_at = null;
    } else {
      // Calculate next run
      updates.next_run_at = this.calculateNextRun({
        schedule_type: schedule.schedule_type,
        cron_expression: schedule.cron_expression,
        interval_minutes: schedule.interval_minutes,
      });
    }

    await base44.entities.FlowSchedule.update(scheduleId, updates);
  }
}

export const flowSchedulerService = new FlowSchedulerServiceClass();
export default flowSchedulerService;