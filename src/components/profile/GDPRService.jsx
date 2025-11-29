/**
 * GDPRService - Conformidade GDPR
 * Export de dados, direito ao esquecimento, consentimento
 */

import { base44 } from "@/api/base44Client";

class GDPRServiceClass {
  // Exportar todos os dados do usuário
  async exportUserData(userId) {
    const exportData = {
      exportedAt: new Date().toISOString(),
      userId,
      data: {},
    };

    // Profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    exportData.data.profile = profiles[0] || null;

    // Wallet
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    exportData.data.wallet = wallets[0] || null;

    // Transactions
    exportData.data.transactions = await base44.entities.Transaction.filter({ user_id: userId });

    // NFTs
    exportData.data.nfts = await base44.entities.JestToken.filter({ owner_id: userId });

    // Posts
    exportData.data.posts = await base44.entities.CommunityPost.filter({ author_id: userId });

    // Comments
    exportData.data.comments = await base44.entities.PostComment.filter({ author_id: userId });

    // Likes
    exportData.data.likes = await base44.entities.PostLike.filter({ user_id: userId });

    // Follows (dado e recebido)
    exportData.data.following = await base44.entities.UserFollow.filter({ follower_id: userId });
    exportData.data.followers = await base44.entities.UserFollow.filter({ following_id: userId });

    // Achievements
    exportData.data.achievements = await base44.entities.UserAchievement.filter({ user_id: userId });

    // Badges
    exportData.data.badges = await base44.entities.UserBadge.filter({ user_id: userId });

    // Level
    const levels = await base44.entities.UserLevel.filter({ user_id: userId });
    exportData.data.level = levels[0] || null;

    // Bookings
    exportData.data.bookings = await base44.entities.Booking.filter({ fan_id: userId });

    // Orders
    exportData.data.orders = await base44.entities.Order.filter({ buyer_id: userId });

    // Messages (conversas)
    const conversations = await base44.entities.Conversation.filter({ participant_ids: userId });
    exportData.data.conversations = conversations.length;

    // Notifications
    exportData.data.notifications = await base44.entities.Notification.filter({ user_id: userId });

    // Preferences
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    exportData.data.preferences = prefs[0] || null;

    // Sessions
    exportData.data.sessions = await base44.entities.UserSession.filter({ user_id: userId });

    // Activity
    const activities = await base44.entities.ActivityFeed.filter({ user_id: userId });
    exportData.data.activity_count = activities.length;

    // Challenge progress
    exportData.data.challenges = await base44.entities.ChallengeProgress.filter({ user_id: userId });

    // Referrals
    exportData.data.referrals = await base44.entities.Referral.filter({ referrer_id: userId });

    // Logar export
    await base44.entities.AuditLog.create({
      user_email: userId,
      action: 'data_export',
      entity_type: 'GDPR',
      details: {
        entities_exported: Object.keys(exportData.data).length,
      },
    });

    return exportData;
  }

  // Solicitar exclusão de conta
  async requestAccountDeletion(userId, reason = '') {
    // Criar solicitação
    await base44.entities.AuditLog.create({
      user_email: userId,
      action: 'deletion_request',
      entity_type: 'GDPR',
      details: {
        reason,
        requested_at: new Date().toISOString(),
        scheduled_for: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 dias
      },
    });

    // Marcar profile como pending deletion
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        deletion_requested: true,
        deletion_scheduled: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    // Enviar email de confirmação
    await base44.integrations.Core.SendEmail({
      to: userId,
      subject: 'Solicitação de Exclusão de Conta - Jestfly',
      body: `
        <h2>Solicitação de Exclusão Recebida</h2>
        <p>Recebemos sua solicitação para excluir sua conta.</p>
        <p>Sua conta será excluída permanentemente em 30 dias.</p>
        <p>Se mudar de ideia, você pode cancelar a solicitação a qualquer momento fazendo login.</p>
        <p>Motivo informado: ${reason || 'Não informado'}</p>
      `,
    });

    return { 
      success: true, 
      scheduledFor: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  // Cancelar solicitação de exclusão
  async cancelDeletionRequest(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0] && profiles[0].deletion_requested) {
      await base44.entities.Profile.update(profiles[0].id, {
        deletion_requested: false,
        deletion_scheduled: null,
      });

      await base44.entities.AuditLog.create({
        user_email: userId,
        action: 'deletion_cancelled',
        entity_type: 'GDPR',
      });

      return { success: true };
    }

    return { success: false, message: 'Nenhuma solicitação pendente' };
  }

  // Executar exclusão (admin/cron)
  async executeAccountDeletion(userId) {
    // Anonimizar ao invés de deletar completamente (para integridade referencial)
    
    // Profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        display_name: 'Usuário Removido',
        avatar_url: null,
        banner_url: null,
        bio: null,
        location: null,
        is_deleted: true,
      });
    }

    // Posts - anonimizar
    const posts = await base44.entities.CommunityPost.filter({ author_id: userId });
    for (const post of posts) {
      await base44.entities.CommunityPost.update(post.id, {
        author_name: 'Usuário Removido',
        author_avatar: null,
      });
    }

    // Comments - anonimizar
    const comments = await base44.entities.PostComment.filter({ author_id: userId });
    for (const comment of comments) {
      await base44.entities.PostComment.update(comment.id, {
        author_name: 'Usuário Removido',
        author_avatar: null,
      });
    }

    // Deletar dados sensíveis
    // Wallet
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    for (const w of wallets) {
      await base44.entities.Wallet.delete(w.id);
    }

    // Sessions
    const sessions = await base44.entities.UserSession.filter({ user_id: userId });
    for (const s of sessions) {
      await base44.entities.UserSession.delete(s.id);
    }

    // Preferences
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    for (const p of prefs) {
      await base44.entities.UserPreferences.delete(p.id);
    }

    // Notifications
    const notifications = await base44.entities.Notification.filter({ user_id: userId });
    for (const n of notifications) {
      await base44.entities.Notification.delete(n.id);
    }

    // Logar
    await base44.entities.AuditLog.create({
      user_email: 'system',
      action: 'account_deleted',
      entity_type: 'GDPR',
      details: { deleted_user: userId },
    });

    return { success: true };
  }

  // Salvar consentimento de cookies
  async saveCookieConsent(userId, consent) {
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    
    if (prefs[0]) {
      await base44.entities.UserPreferences.update(prefs[0].id, {
        cookie_consent: {
          necessary: true, // Sempre true
          analytics: consent.analytics || false,
          marketing: consent.marketing || false,
          preferences: consent.preferences || false,
          consented_at: new Date().toISOString(),
        },
      });
    } else {
      await base44.entities.UserPreferences.create({
        user_id: userId,
        cookie_consent: {
          necessary: true,
          analytics: consent.analytics || false,
          marketing: consent.marketing || false,
          preferences: consent.preferences || false,
          consented_at: new Date().toISOString(),
        },
      });
    }

    return { success: true };
  }

  // Obter status de consentimento
  async getConsentStatus(userId) {
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    return prefs[0]?.cookie_consent || null;
  }

  // Atualizar preferências de privacidade
  async updatePrivacySettings(userId, settings) {
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    
    const privacySettings = {
      profile_visibility: settings.profileVisibility || 'public',
      show_online_status: settings.showOnlineStatus !== false,
      show_activity: settings.showActivity !== false,
      allow_messages_from: settings.allowMessagesFrom || 'everyone',
      show_nft_collection: settings.showNFTCollection !== false,
      show_wallet_balance: settings.showWalletBalance || false,
    };

    if (prefs[0]) {
      await base44.entities.UserPreferences.update(prefs[0].id, {
        privacy: privacySettings,
      });
    } else {
      await base44.entities.UserPreferences.create({
        user_id: userId,
        privacy: privacySettings,
      });
    }

    await base44.entities.AuditLog.create({
      user_email: userId,
      action: 'privacy_settings_updated',
      entity_type: 'GDPR',
      details: settings,
    });

    return { success: true };
  }

  // Verificar conformidade GDPR
  async checkCompliance(userId) {
    const issues = [];

    // Verificar consentimento
    const consent = await this.getConsentStatus(userId);
    if (!consent) {
      issues.push({
        type: 'missing_consent',
        message: 'Consentimento de cookies não registrado',
      });
    }

    // Verificar preferências de privacidade
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    if (!prefs[0]?.privacy) {
      issues.push({
        type: 'missing_privacy_settings',
        message: 'Preferências de privacidade não configuradas',
      });
    }

    // Verificar se tem dados exportados recentemente
    const exports = await base44.entities.AuditLog.filter({
      user_email: userId,
      action: 'data_export',
    });
    const recentExport = exports.find(e => 
      new Date(e.created_date) > new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
    );

    return {
      compliant: issues.length === 0,
      issues,
      lastDataExport: recentExport?.created_date || null,
      consentDate: consent?.consented_at || null,
    };
  }

  // Gerar relatório de privacidade (para admin)
  async generatePrivacyReport() {
    const allPrefs = await base44.entities.UserPreferences.list();
    const deletionRequests = await base44.entities.AuditLog.filter({
      action: 'deletion_request',
    });
    const dataExports = await base44.entities.AuditLog.filter({
      action: 'data_export',
    });

    const withConsent = allPrefs.filter(p => p.cookie_consent).length;
    const withAnalytics = allPrefs.filter(p => p.cookie_consent?.analytics).length;
    const withMarketing = allPrefs.filter(p => p.cookie_consent?.marketing).length;

    return {
      totalUsers: allPrefs.length,
      withConsent,
      consentRate: allPrefs.length > 0 ? Math.round((withConsent / allPrefs.length) * 100) : 0,
      analyticsConsent: withAnalytics,
      marketingConsent: withMarketing,
      deletionRequests: deletionRequests.length,
      pendingDeletions: deletionRequests.filter(d => 
        new Date(d.details?.scheduled_for) > new Date()
      ).length,
      dataExports: dataExports.length,
      last30DaysExports: dataExports.filter(e => 
        new Date(e.created_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      ).length,
    };
  }
}

export const gdprService = new GDPRServiceClass();
export default gdprService;