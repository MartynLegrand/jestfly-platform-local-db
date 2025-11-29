/**
 * AccountSecurityService - Segurança da conta
 * Placeholder para 2FA, sessões, etc.
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from '@/components/notifications/NotificationService';

class AccountSecurityServiceClass {
  // Registrar sessão
  async registerSession(userId, sessionData) {
    const { device, browser, ip, location } = sessionData;

    const session = await base44.entities.UserSession.create({
      user_id: userId,
      device: device || 'Unknown',
      browser: browser || 'Unknown',
      ip_address: ip,
      location,
      started_at: new Date().toISOString(),
      last_activity: new Date().toISOString(),
      is_active: true,
    });

    // Verificar se é novo dispositivo
    const previousSessions = await base44.entities.UserSession.filter({
      user_id: userId,
    });

    const isNewDevice = !previousSessions.some(s => 
      s.device === device && s.browser === browser
    );

    if (isNewDevice && previousSessions.length > 0) {
      // Notificar sobre novo dispositivo
      await NotificationService.create(userId, {
        type: 'system',
        title: '🔐 Novo login detectado',
        message: `Login de novo dispositivo: ${device} / ${browser}`,
        icon: 'Shield',
        color: 'amber',
        priority: 'high',
      });
    }

    return { success: true, session, isNewDevice };
  }

  // Atualizar atividade da sessão
  async updateSessionActivity(sessionId) {
    await base44.entities.UserSession.update(sessionId, {
      last_activity: new Date().toISOString(),
    });
  }

  // Encerrar sessão
  async endSession(sessionId, userId) {
    const sessions = await base44.entities.UserSession.filter({ id: sessionId });
    const session = sessions[0];

    if (!session || session.user_id !== userId) {
      return { success: false, error: 'Sessão não encontrada' };
    }

    await base44.entities.UserSession.update(sessionId, {
      is_active: false,
      ended_at: new Date().toISOString(),
    });

    return { success: true };
  }

  // Encerrar todas as sessões exceto atual
  async endAllOtherSessions(userId, currentSessionId) {
    const sessions = await base44.entities.UserSession.filter({
      user_id: userId,
      is_active: true,
    });

    let ended = 0;
    for (const session of sessions) {
      if (session.id !== currentSessionId) {
        await base44.entities.UserSession.update(session.id, {
          is_active: false,
          ended_at: new Date().toISOString(),
        });
        ended++;
      }
    }

    return { success: true, endedSessions: ended };
  }

  // Listar sessões ativas
  async getActiveSessions(userId) {
    const sessions = await base44.entities.UserSession.filter({
      user_id: userId,
      is_active: true,
    });

    return sessions.sort((a, b) => 
      new Date(b.last_activity) - new Date(a.last_activity)
    );
  }

  // Verificar se 2FA está habilitado (placeholder)
  async is2FAEnabled(userId) {
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    return prefs[0]?.two_factor_enabled || false;
  }

  // Habilitar 2FA (placeholder)
  async enable2FA(userId) {
    // Gerar secret (placeholder)
    const secret = 'PLACEHOLDER_SECRET_' + Math.random().toString(36).substring(2);
    
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    if (prefs[0]) {
      await base44.entities.UserPreferences.update(prefs[0].id, {
        two_factor_enabled: true,
        two_factor_secret: secret,
      });
    }

    return {
      success: true,
      secret,
      qrCode: `otpauth://totp/Jestfly:${userId}?secret=${secret}&issuer=Jestfly`,
    };
  }

  // Desabilitar 2FA
  async disable2FA(userId, code) {
    // Verificar código (placeholder)
    if (code !== '000000') {
      return { success: false, error: 'Código inválido' };
    }

    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    if (prefs[0]) {
      await base44.entities.UserPreferences.update(prefs[0].id, {
        two_factor_enabled: false,
        two_factor_secret: null,
      });
    }

    return { success: true };
  }

  // Verificar código 2FA (placeholder)
  async verify2FACode(userId, code) {
    // Em produção, verificaria com TOTP
    return { success: code === '000000' };
  }

  // Alterar senha (placeholder - auth é gerenciado pela plataforma)
  async requestPasswordChange(userId) {
    // Notificar sobre a solicitação
    await NotificationService.create(userId, {
      type: 'system',
      title: 'Alteração de Senha',
      message: 'Acesse seu email para alterar a senha',
      icon: 'Key',
      color: 'blue',
    });

    return { success: true, message: 'Email enviado' };
  }

  // Log de segurança
  async logSecurityEvent(userId, eventType, details) {
    await base44.entities.AuditLog.create({
      user_id: userId,
      action: eventType,
      entity_type: 'Security',
      entity_id: userId,
      details,
      severity: 'info',
    });
  }
}

export const accountSecurityService = new AccountSecurityServiceClass();
export default accountSecurityService;