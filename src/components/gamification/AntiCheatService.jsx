/**
 * AntiCheatService - Prevenção de exploits e fraudes
 * Sistema de detecção e rate limiting
 */

import { base44 } from "@/api/base44Client";

// Configuração de limites
const RATE_LIMITS = {
  // Ações por hora
  hourly: {
    post: 20,
    comment: 50,
    like: 100,
    follow: 30,
    message: 100,
    tip: 20,
    claim_airdrop: 5,
    claim_mission: 20,
  },
  // Ações por dia
  daily: {
    post: 50,
    comment: 200,
    like: 500,
    follow: 100,
    message: 500,
    nft_mint: 20,
    nft_purchase: 50,
    tip: 100,
  },
  // Valores máximos
  max_values: {
    tip_single: 10000, // Máximo por tip
    tip_daily: 50000, // Máximo de tips por dia
    transfer_single: 100000, // Máximo por transferência
    transfer_daily: 500000, // Máximo de transferências por dia
  },
};

// Padrões suspeitos
const SUSPICIOUS_PATTERNS = {
  rapid_actions: 10, // Mais de X ações em 1 minuto
  same_target_actions: 5, // Mais de X ações no mesmo target em 1 hora
  new_account_threshold_hours: 24, // Conta nova = menos de 24h
};

class AntiCheatServiceClass {
  // Verificar rate limit antes de uma ação
  async checkRateLimit(userId, action, targetId = null) {
    const now = new Date();
    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Buscar logs de ação recentes
    const recentLogs = await base44.entities.AuditLog.filter({
      user_email: userId,
      action,
    });

    // Contar ações na última hora
    const hourlyCount = recentLogs.filter(l => 
      new Date(l.created_date) > hourAgo
    ).length;

    // Contar ações no último dia
    const dailyCount = recentLogs.filter(l => 
      new Date(l.created_date) > dayAgo
    ).length;

    // Verificar limites
    const hourlyLimit = RATE_LIMITS.hourly[action];
    const dailyLimit = RATE_LIMITS.daily[action];

    if (hourlyLimit && hourlyCount >= hourlyLimit) {
      await this._logSuspiciousActivity(userId, 'rate_limit_hourly', {
        action,
        count: hourlyCount,
        limit: hourlyLimit,
      });
      return {
        allowed: false,
        reason: 'rate_limit_hourly',
        message: `Limite horário atingido para ${action}`,
        retryAfter: 60 * 60, // 1 hora em segundos
      };
    }

    if (dailyLimit && dailyCount >= dailyLimit) {
      await this._logSuspiciousActivity(userId, 'rate_limit_daily', {
        action,
        count: dailyCount,
        limit: dailyLimit,
      });
      return {
        allowed: false,
        reason: 'rate_limit_daily',
        message: `Limite diário atingido para ${action}`,
        retryAfter: 24 * 60 * 60, // 24 horas em segundos
      };
    }

    // Verificar ações rápidas demais
    const minuteAgo = new Date(now.getTime() - 60 * 1000);
    const rapidCount = recentLogs.filter(l => 
      new Date(l.created_date) > minuteAgo
    ).length;

    if (rapidCount >= SUSPICIOUS_PATTERNS.rapid_actions) {
      await this._logSuspiciousActivity(userId, 'rapid_actions', {
        action,
        count: rapidCount,
        timeframe: '1 minute',
      });
      return {
        allowed: false,
        reason: 'too_fast',
        message: 'Muitas ações em pouco tempo. Aguarde um momento.',
        retryAfter: 60,
      };
    }

    // Verificar ações no mesmo target
    if (targetId) {
      const sameTargetCount = recentLogs.filter(l => 
        new Date(l.created_date) > hourAgo && 
        l.entity_id === targetId
      ).length;

      if (sameTargetCount >= SUSPICIOUS_PATTERNS.same_target_actions) {
        await this._logSuspiciousActivity(userId, 'same_target_spam', {
          action,
          targetId,
          count: sameTargetCount,
        });
        return {
          allowed: false,
          reason: 'same_target_limit',
          message: 'Muitas ações no mesmo item.',
          retryAfter: 60 * 60,
        };
      }
    }

    return { allowed: true };
  }

  // Verificar valor de transação
  async checkTransactionValue(userId, type, amount) {
    const maxSingle = RATE_LIMITS.max_values[`${type}_single`];
    const maxDaily = RATE_LIMITS.max_values[`${type}_daily`];

    // Verificar máximo por transação
    if (maxSingle && amount > maxSingle) {
      await this._logSuspiciousActivity(userId, 'high_value_transaction', {
        type,
        amount,
        limit: maxSingle,
      });
      return {
        allowed: false,
        reason: 'amount_too_high',
        message: `Valor máximo por ${type}: ${maxSingle} JC`,
      };
    }

    // Verificar total diário
    if (maxDaily) {
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const transactions = await base44.entities.Transaction.filter({
        user_id: userId,
        source: type,
      });

      const dailyTotal = transactions
        .filter(t => new Date(t.created_date) > dayAgo)
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      if (dailyTotal + amount > maxDaily) {
        await this._logSuspiciousActivity(userId, 'daily_limit_exceeded', {
          type,
          currentTotal: dailyTotal,
          attemptedAmount: amount,
          limit: maxDaily,
        });
        return {
          allowed: false,
          reason: 'daily_limit_exceeded',
          message: `Limite diário de ${type}: ${maxDaily} JC`,
          remaining: maxDaily - dailyTotal,
        };
      }
    }

    return { allowed: true };
  }

  // Verificar se é conta nova (restrições especiais)
  async checkNewAccountRestrictions(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles.length === 0) return { isNew: true, restrictions: true };

    const profile = profiles[0];
    const accountAge = Date.now() - new Date(profile.created_date).getTime();
    const thresholdMs = SUSPICIOUS_PATTERNS.new_account_threshold_hours * 60 * 60 * 1000;

    const isNew = accountAge < thresholdMs;

    return {
      isNew,
      restrictions: isNew,
      accountAgeHours: Math.floor(accountAge / (60 * 60 * 1000)),
      restrictionsLiftAt: isNew ? new Date(new Date(profile.created_date).getTime() + thresholdMs).toISOString() : null,
    };
  }

  // Verificar padrões de bot
  async checkBotPatterns(userId) {
    const flags = [];

    // Verificar timing consistente demais
    const logs = await base44.entities.AuditLog.filter({ user_email: userId });
    if (logs.length > 20) {
      const intervals = [];
      for (let i = 1; i < Math.min(logs.length, 50); i++) {
        const interval = new Date(logs[i-1].created_date) - new Date(logs[i].created_date);
        intervals.push(interval);
      }

      // Calcular desvio padrão
      const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const variance = intervals.reduce((sum, i) => sum + Math.pow(i - avg, 2), 0) / intervals.length;
      const stdDev = Math.sqrt(variance);

      // Se desvio padrão for muito baixo (timing muito consistente), é suspeito
      if (stdDev < 1000 && avg < 5000) { // Menos de 1s de variação e média de menos de 5s
        flags.push('consistent_timing');
      }
    }

    // Verificar perfil incompleto com muitas ações
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const profile = profiles[0];
      const hasMinimalProfile = !profile.avatar_url && !profile.bio;
      
      if (hasMinimalProfile && logs.length > 50) {
        flags.push('incomplete_profile_high_activity');
      }
    }

    // Verificar ações em horários suspeitos (madrugada em massa)
    const nightActions = logs.filter(l => {
      const hour = new Date(l.created_date).getHours();
      return hour >= 2 && hour <= 5;
    });

    if (nightActions.length > logs.length * 0.5 && logs.length > 20) {
      flags.push('mostly_night_activity');
    }

    if (flags.length >= 2) {
      await this._logSuspiciousActivity(userId, 'bot_patterns', { flags });
    }

    return {
      suspicious: flags.length >= 2,
      flags,
      score: flags.length,
    };
  }

  // Validar integridade de XP/JestCoin
  async validateUserEconomy(userId) {
    const issues = [];

    // Buscar todas as transações
    const transactions = await base44.entities.Transaction.filter({ user_id: userId });

    // Calcular balanço esperado
    let expectedBalance = 100; // Bônus inicial
    transactions.forEach(t => {
      if (t.type === 'earn') expectedBalance += t.amount || 0;
      if (t.type === 'spend') expectedBalance -= t.amount || 0;
    });

    // Verificar wallet atual
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    const wallet = wallets[0];

    if (wallet) {
      const actualBalance = wallet.jestcoin_balance || 0;
      const difference = Math.abs(expectedBalance - actualBalance);

      if (difference > 100) { // Tolerância de 100 JC para arredondamentos
        issues.push({
          type: 'balance_mismatch',
          expected: expectedBalance,
          actual: actualBalance,
          difference,
        });
      }
    }

    // Verificar XP
    const userLevels = await base44.entities.UserLevel.filter({ user_id: userId });
    if (userLevels[0]) {
      const level = userLevels[0];
      
      // Verificar se nível corresponde ao XP
      let expectedLevel = 1;
      let xpAccumulated = 0;
      while (xpAccumulated < level.total_xp && expectedLevel < 100) {
        xpAccumulated += Math.floor(100 * Math.pow(1.5, expectedLevel - 1));
        expectedLevel++;
      }

      if (Math.abs(expectedLevel - level.current_level) > 1) {
        issues.push({
          type: 'level_xp_mismatch',
          currentLevel: level.current_level,
          expectedLevel: expectedLevel - 1,
          totalXP: level.total_xp,
        });
      }
    }

    if (issues.length > 0) {
      await this._logSuspiciousActivity(userId, 'economy_integrity', { issues });
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  }

  // Logar atividade suspeita
  async _logSuspiciousActivity(userId, type, details) {
    await base44.entities.AuditLog.create({
      user_email: userId,
      action: 'suspicious_activity',
      entity_type: 'AntiCheat',
      details: {
        type,
        ...details,
        timestamp: new Date().toISOString(),
      },
    });
  }

  // Obter relatório de atividade suspeita
  async getSuspiciousActivityReport(limit = 100) {
    const logs = await base44.entities.AuditLog.filter({
      action: 'suspicious_activity',
    });

    return logs
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, limit);
  }

  // Obter usuários com mais flags
  async getFlaggedUsers() {
    const logs = await base44.entities.AuditLog.filter({
      action: 'suspicious_activity',
    });

    const userFlags = {};
    logs.forEach(log => {
      if (!userFlags[log.user_email]) {
        userFlags[log.user_email] = { count: 0, types: new Set() };
      }
      userFlags[log.user_email].count++;
      userFlags[log.user_email].types.add(log.details?.type);
    });

    return Object.entries(userFlags)
      .map(([userId, data]) => ({
        userId,
        flagCount: data.count,
        flagTypes: Array.from(data.types),
      }))
      .sort((a, b) => b.flagCount - a.flagCount);
  }
}

export const antiCheatService = new AntiCheatServiceClass();
export default antiCheatService;