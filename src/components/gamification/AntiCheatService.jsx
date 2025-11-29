/**
 * AntiCheatService - Prevenção de exploits no sistema de gamificação
 */

import { base44 } from "@/api/base44Client";

// Limites por ação
const RATE_LIMITS = {
  like: { max: 100, period: 'day' },
  comment: { max: 50, period: 'day' },
  post: { max: 20, period: 'day' },
  claim_daily: { max: 1, period: 'day' },
  claim_mission: { max: 10, period: 'day' },
  referral: { max: 50, period: 'day' },
  nft_transfer: { max: 100, period: 'day' },
};

// Padrões suspeitos
const SUSPICIOUS_PATTERNS = {
  rapidActions: { threshold: 10, windowSeconds: 60 }, // 10 ações em 60 segundos
  sameTarget: { threshold: 5, windowMinutes: 5 }, // 5 ações no mesmo alvo em 5 min
  bulkTransfers: { threshold: 20, windowMinutes: 10 }, // 20 transfers em 10 min
};

class AntiCheatServiceClass {
  // Verificar se ação é permitida
  async checkAction(userId, actionType, targetId = null) {
    // Verificar rate limit
    const rateLimitCheck = await this.checkRateLimit(userId, actionType);
    if (!rateLimitCheck.allowed) {
      return {
        allowed: false,
        reason: 'rate_limit',
        message: `Limite de ${actionType} atingido. Tente novamente mais tarde.`,
      };
    }

    // Verificar padrões suspeitos
    const patternCheck = await this.checkSuspiciousPatterns(userId, actionType, targetId);
    if (!patternCheck.allowed) {
      await this.logSuspiciousActivity(userId, actionType, patternCheck.reason);
      return {
        allowed: false,
        reason: 'suspicious_pattern',
        message: 'Atividade suspeita detectada. Aguarde alguns minutos.',
      };
    }

    // Registrar ação
    await this.logAction(userId, actionType, targetId);

    return { allowed: true };
  }

  // Verificar rate limit
  async checkRateLimit(userId, actionType) {
    const limit = RATE_LIMITS[actionType];
    if (!limit) return { allowed: true };

    const periodStart = this.getPeriodStart(limit.period);
    
    const activities = await base44.entities.ActivityFeed.filter({
      user_id: userId,
      action: actionType,
    });

    const recentActivities = activities.filter(a => 
      new Date(a.created_date) >= periodStart
    );

    return {
      allowed: recentActivities.length < limit.max,
      current: recentActivities.length,
      max: limit.max,
      resetsAt: this.getPeriodEnd(limit.period),
    };
  }

  // Verificar padrões suspeitos
  async checkSuspiciousPatterns(userId, actionType, targetId) {
    const activities = await base44.entities.ActivityFeed.filter({
      user_id: userId,
    });

    const now = new Date();

    // Check rapid actions
    const rapidWindow = new Date(now.getTime() - SUSPICIOUS_PATTERNS.rapidActions.windowSeconds * 1000);
    const rapidActions = activities.filter(a => 
      a.action === actionType && new Date(a.created_date) >= rapidWindow
    );

    if (rapidActions.length >= SUSPICIOUS_PATTERNS.rapidActions.threshold) {
      return { allowed: false, reason: 'rapid_actions' };
    }

    // Check same target
    if (targetId) {
      const sameTargetWindow = new Date(now.getTime() - SUSPICIOUS_PATTERNS.sameTarget.windowMinutes * 60 * 1000);
      const sameTargetActions = activities.filter(a => 
        a.target_id === targetId && new Date(a.created_date) >= sameTargetWindow
      );

      if (sameTargetActions.length >= SUSPICIOUS_PATTERNS.sameTarget.threshold) {
        return { allowed: false, reason: 'same_target_spam' };
      }
    }

    // Check bulk transfers
    if (actionType === 'nft_transfer') {
      const bulkWindow = new Date(now.getTime() - SUSPICIOUS_PATTERNS.bulkTransfers.windowMinutes * 60 * 1000);
      const bulkTransfers = activities.filter(a => 
        a.action === 'nft_transfer' && new Date(a.created_date) >= bulkWindow
      );

      if (bulkTransfers.length >= SUSPICIOUS_PATTERNS.bulkTransfers.threshold) {
        return { allowed: false, reason: 'bulk_transfers' };
      }
    }

    return { allowed: true };
  }

  // Registrar ação
  async logAction(userId, actionType, targetId = null) {
    // Activity já é registrada pelo ActivityService
    // Este método é para tracking adicional se necessário
  }

  // Registrar atividade suspeita
  async logSuspiciousActivity(userId, actionType, reason) {
    await base44.entities.AuditLog.create({
      user_id: userId,
      action: 'suspicious_activity',
      entity_type: 'User',
      entity_id: userId,
      details: {
        action_type: actionType,
        reason,
        timestamp: new Date().toISOString(),
      },
      severity: 'warning',
    });

    // Incrementar contador de infrações
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const violations = (profiles[0].violation_count || 0) + 1;
      await base44.entities.Profile.update(profiles[0].id, {
        violation_count: violations,
        last_violation_at: new Date().toISOString(),
      });

      // Auto-suspender após múltiplas violações
      if (violations >= 10) {
        await base44.entities.Profile.update(profiles[0].id, {
          is_suspended: true,
          suspended_until: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          suspension_reason: 'Múltiplas violações de anti-cheat',
        });
      }
    }
  }

  // Verificar se usuário está suspenso
  async isUserSuspended(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (!profiles[0]) return false;

    if (!profiles[0].is_suspended) return false;

    // Verificar se suspensão expirou
    if (profiles[0].suspended_until) {
      if (new Date(profiles[0].suspended_until) <= new Date()) {
        await base44.entities.Profile.update(profiles[0].id, {
          is_suspended: false,
          suspended_until: null,
        });
        return false;
      }
    }

    return true;
  }

  // Helpers
  getPeriodStart(period) {
    const now = new Date();
    switch (period) {
      case 'hour':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours());
      case 'day':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
      case 'week':
        const day = now.getDay();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
      default:
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }
  }

  getPeriodEnd(period) {
    const start = this.getPeriodStart(period);
    switch (period) {
      case 'hour':
        return new Date(start.getTime() + 60 * 60 * 1000);
      case 'day':
        return new Date(start.getTime() + 24 * 60 * 60 * 1000);
      case 'week':
        return new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
      default:
        return new Date(start.getTime() + 24 * 60 * 60 * 1000);
    }
  }
}

export const antiCheatService = new AntiCheatServiceClass();
export default antiCheatService;