/**
 * AccountSecurityService - Segurança da conta
 * Sessões, 2FA (preparado), logs de acesso
 */

import { base44 } from "@/api/base44Client";

class AccountSecurityServiceClass {
  // Obter sessões ativas
  async getActiveSessions(userId) {
    const sessions = await base44.entities.UserSession.filter({
      user_id: userId,
      is_revoked: false,
    });

    // Filtrar sessões não expiradas
    return sessions.filter(s => 
      !s.expires_at || new Date(s.expires_at) > new Date()
    ).sort((a, b) => 
      new Date(b.last_active) - new Date(a.last_active)
    );
  }

  // Registrar nova sessão
  async registerSession(userId, deviceInfo = {}) {
    const sessionToken = this._generateToken();

    const session = await base44.entities.UserSession.create({
      user_id: userId,
      session_token: sessionToken,
      device_info: {
        browser: deviceInfo.browser || this._detectBrowser(),
        os: deviceInfo.os || this._detectOS(),
        device: deviceInfo.device || 'unknown',
        ip_address: deviceInfo.ip || 'unknown',
      },
      location: deviceInfo.location || {},
      is_current: true,
      last_active: new Date().toISOString(),
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 dias
    });

    // Logar acesso
    await this._logSecurityEvent(userId, 'login', {
      session_id: session.id,
      device: deviceInfo,
    });

    return session;
  }

  // Revogar sessão
  async revokeSession(userId, sessionId) {
    const session = await base44.entities.UserSession.get(sessionId);
    if (!session) throw new Error('Sessão não encontrada');
    if (session.user_id !== userId) throw new Error('Sem permissão');

    await base44.entities.UserSession.update(sessionId, {
      is_revoked: true,
      is_current: false,
    });

    await this._logSecurityEvent(userId, 'session_revoked', {
      session_id: sessionId,
    });

    return { success: true };
  }

  // Revogar todas as sessões (exceto atual)
  async revokeAllSessions(userId, exceptSessionId = null) {
    const sessions = await this.getActiveSessions(userId);
    let revokedCount = 0;

    for (const session of sessions) {
      if (session.id === exceptSessionId) continue;
      
      await base44.entities.UserSession.update(session.id, {
        is_revoked: true,
        is_current: false,
      });
      revokedCount++;
    }

    await this._logSecurityEvent(userId, 'all_sessions_revoked', {
      revoked_count: revokedCount,
      except_session: exceptSessionId,
    });

    return { success: true, revokedCount };
  }

  // Atualizar última atividade
  async updateActivity(sessionId) {
    await base44.entities.UserSession.update(sessionId, {
      last_active: new Date().toISOString(),
    });
  }

  // Obter histórico de segurança
  async getSecurityHistory(userId, limit = 50) {
    const logs = await base44.entities.AuditLog.filter({
      user_email: userId,
      entity_type: 'Security',
    });

    return logs
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, limit);
  }

  // Verificar se IP é suspeito
  async checkSuspiciousIP(userId, ip) {
    // Buscar IPs anteriores
    const sessions = await base44.entities.UserSession.filter({
      user_id: userId,
    });

    const knownIPs = new Set(
      sessions.map(s => s.device_info?.ip_address).filter(Boolean)
    );

    // Se nunca viu esse IP, pode ser suspeito
    const isNew = !knownIPs.has(ip);

    // Verificar se é IP de país diferente (simplificado)
    // Em produção, usar API de geolocalização

    return {
      isNew,
      knownIPsCount: knownIPs.size,
      suspicious: isNew && knownIPs.size > 3, // Se já tem 3+ IPs e vem um novo
    };
  }

  // ============== 2FA (PREPARADO) ==============

  // Habilitar 2FA
  async enable2FA(userId, method = 'totp') {
    // Gerar secret (em produção, usar biblioteca específica)
    const secret = this._generateToken(32);

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        two_factor_enabled: true,
        two_factor_method: method,
        two_factor_secret: secret, // Em produção, encriptar
        two_factor_backup_codes: this._generateBackupCodes(),
      });
    }

    await this._logSecurityEvent(userId, '2fa_enabled', { method });

    return {
      success: true,
      secret, // Em produção, retornar QR code URL
      backupCodes: this._generateBackupCodes(),
    };
  }

  // Desabilitar 2FA
  async disable2FA(userId, verificationCode) {
    // Em produção, verificar código antes de desabilitar
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        two_factor_enabled: false,
        two_factor_method: null,
        two_factor_secret: null,
        two_factor_backup_codes: null,
      });
    }

    await this._logSecurityEvent(userId, '2fa_disabled', {});

    return { success: true };
  }

  // Verificar código 2FA
  async verify2FA(userId, code) {
    // Em produção, usar biblioteca TOTP para verificar
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    if (!profile?.two_factor_enabled) {
      return { valid: true }; // 2FA não habilitado
    }

    // Placeholder - em produção, verificar contra secret
    const isValid = code && code.length === 6;

    if (!isValid) {
      await this._logSecurityEvent(userId, '2fa_failed', {});
    }

    return { valid: isValid };
  }

  // ============== ALTERAÇÃO DE CREDENCIAIS ==============

  // Solicitar alteração de email
  async requestEmailChange(userId, newEmail) {
    const token = this._generateToken();

    // Verificar se email já está em uso
    const existing = await base44.entities.Profile.filter({ email: newEmail });
    if (existing.length > 0) {
      throw new Error('Email já está em uso');
    }

    // Salvar token temporário
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        pending_email: newEmail,
        email_change_token: token,
        email_change_expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    // Enviar email de confirmação
    await base44.integrations.Core.SendEmail({
      to: newEmail,
      subject: 'Confirme seu novo email - Jestfly',
      body: `
        <p>Você solicitou alteração de email. Clique no link abaixo para confirmar:</p>
        <p><a href="https://jestfly.com/confirm-email?token=${token}">Confirmar Email</a></p>
        <p>Este link expira em 24 horas.</p>
      `,
    });

    await this._logSecurityEvent(userId, 'email_change_requested', { newEmail });

    return { success: true };
  }

  // Confirmar alteração de email
  async confirmEmailChange(token) {
    const profiles = await base44.entities.Profile.filter({ email_change_token: token });
    const profile = profiles[0];

    if (!profile) {
      throw new Error('Token inválido');
    }

    if (new Date(profile.email_change_expires) < new Date()) {
      throw new Error('Token expirado');
    }

    await base44.entities.Profile.update(profile.id, {
      email: profile.pending_email,
      pending_email: null,
      email_change_token: null,
      email_change_expires: null,
    });

    await this._logSecurityEvent(profile.created_by, 'email_changed', {
      newEmail: profile.pending_email,
    });

    return { success: true };
  }

  // ============== HELPERS ==============

  _generateToken(length = 48) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';
    for (let i = 0; i < length; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  }

  _generateBackupCodes(count = 10) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      codes.push(this._generateToken(8).toUpperCase());
    }
    return codes;
  }

  _detectBrowser() {
    if (typeof navigator === 'undefined') return 'unknown';
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Safari')) return 'Safari';
    if (ua.includes('Edge')) return 'Edge';
    return 'unknown';
  }

  _detectOS() {
    if (typeof navigator === 'undefined') return 'unknown';
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iOS') || ua.includes('iPhone')) return 'iOS';
    return 'unknown';
  }

  async _logSecurityEvent(userId, action, details) {
    await base44.entities.AuditLog.create({
      user_email: userId,
      action,
      entity_type: 'Security',
      details: {
        ...details,
        timestamp: new Date().toISOString(),
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      },
    });
  }
}

export const accountSecurityService = new AccountSecurityServiceClass();
export default accountSecurityService;