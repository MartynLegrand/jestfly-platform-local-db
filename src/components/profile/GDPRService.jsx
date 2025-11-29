/**
 * GDPRService - Conformidade GDPR
 * Exportação de dados e exclusão de conta
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from '@/components/notifications/NotificationService';

class GDPRServiceClass {
  // Exportar todos os dados do usuário
  async exportUserData(userId) {
    const data = {
      export_date: new Date().toISOString(),
      user_id: userId,
      profile: null,
      wallet: null,
      nfts: [],
      posts: [],
      comments: [],
      messages_sent: [],
      transactions: [],
      achievements: [],
      badges: [],
      bookings: [],
      orders: [],
      activity: [],
      notifications: [],
      preferences: null,
    };

    // Profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    data.profile = profiles[0] || null;

    // Wallet
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    data.wallet = wallets[0] || null;

    // NFTs
    data.nfts = await base44.entities.JestToken.filter({ owner_id: userId });

    // Posts
    data.posts = await base44.entities.CommunityPost.filter({ author_id: userId });

    // Comments
    data.comments = await base44.entities.PostComment.filter({ user_id: userId });

    // Messages
    data.messages_sent = await base44.entities.Message.filter({ sender_id: userId });

    // Transactions
    data.transactions = await base44.entities.Transaction.filter({ user_id: userId });

    // Achievements
    data.achievements = await base44.entities.UserAchievement.filter({ user_id: userId });

    // Badges
    data.badges = await base44.entities.UserBadge.filter({ user_id: userId });

    // Bookings
    data.bookings = await base44.entities.Booking.filter({ user_id: userId });

    // Orders
    data.orders = await base44.entities.Order.filter({ buyer_id: userId });

    // Activity
    data.activity = await base44.entities.ActivityFeed.filter({ user_id: userId });

    // Notifications
    data.notifications = await base44.entities.Notification.filter({ user_id: userId });

    // Preferences
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    data.preferences = prefs[0] || null;

    // Criar arquivo JSON
    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    
    // Upload para storage
    const { file_url } = await base44.integrations.Core.UploadFile({ file: blob });

    // Notificar
    await NotificationService.create(userId, {
      type: 'system',
      title: 'Dados Exportados',
      message: 'Seus dados foram exportados e estão prontos para download',
      icon: 'Download',
      color: 'blue',
      action_url: file_url,
      action_label: 'Baixar',
    });

    return { success: true, download_url: file_url };
  }

  // Solicitar exclusão de conta
  async requestAccountDeletion(userId, reason = null) {
    // Criar solicitação
    await base44.entities.AuditLog.create({
      user_id: userId,
      action: 'account_deletion_request',
      entity_type: 'User',
      entity_id: userId,
      details: {
        reason,
        requested_at: new Date().toISOString(),
        scheduled_deletion: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
      severity: 'warning',
    });

    // Marcar conta para exclusão
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        deletion_requested: true,
        deletion_scheduled_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        deletion_reason: reason,
      });
    }

    // Notificar
    await NotificationService.create(userId, {
      type: 'system',
      title: 'Exclusão de Conta Solicitada',
      message: 'Sua conta será excluída em 30 dias. Você pode cancelar a qualquer momento.',
      icon: 'AlertTriangle',
      color: 'red',
      priority: 'high',
    });

    return { 
      success: true, 
      scheduled_deletion: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  // Cancelar exclusão de conta
  async cancelAccountDeletion(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        deletion_requested: false,
        deletion_scheduled_at: null,
        deletion_reason: null,
      });
    }

    await NotificationService.create(userId, {
      type: 'system',
      title: 'Exclusão Cancelada',
      message: 'A exclusão da sua conta foi cancelada com sucesso',
      icon: 'CheckCircle',
      color: 'emerald',
    });

    return { success: true };
  }

  // Processar exclusões agendadas (chamado por cron)
  async processScheduledDeletions() {
    const profiles = await base44.entities.Profile.filter({
      deletion_requested: true,
    });

    const now = new Date();
    const deleted = [];

    for (const profile of profiles) {
      if (!profile.deletion_scheduled_at) continue;
      if (new Date(profile.deletion_scheduled_at) > now) continue;

      // Executar exclusão
      await this._deleteUserData(profile.created_by);
      deleted.push(profile.created_by);
    }

    return { success: true, deleted };
  }

  // Deletar dados do usuário
  async _deleteUserData(userId) {
    // Anonimizar posts (manter conteúdo, remover autor)
    const posts = await base44.entities.CommunityPost.filter({ author_id: userId });
    for (const post of posts) {
      await base44.entities.CommunityPost.update(post.id, {
        author_id: 'deleted_user',
        author_name: '[Usuário Removido]',
        author_avatar: null,
      });
    }

    // Deletar mensagens
    const messages = await base44.entities.Message.filter({ sender_id: userId });
    for (const msg of messages) {
      await base44.entities.Message.delete(msg.id);
    }

    // Deletar notificações
    const notifications = await base44.entities.Notification.filter({ user_id: userId });
    for (const notif of notifications) {
      await base44.entities.Notification.delete(notif.id);
    }

    // Deletar preferências
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    for (const pref of prefs) {
      await base44.entities.UserPreferences.delete(pref.id);
    }

    // Deletar sessões
    const sessions = await base44.entities.UserSession.filter({ user_id: userId });
    for (const session of sessions) {
      await base44.entities.UserSession.delete(session.id);
    }

    // Deletar profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    for (const profile of profiles) {
      await base44.entities.Profile.delete(profile.id);
    }

    // Log
    await base44.entities.AuditLog.create({
      user_id: 'system',
      action: 'user_data_deleted',
      entity_type: 'User',
      entity_id: userId,
      details: { deleted_at: new Date().toISOString() },
      severity: 'warning',
    });
  }

  // Consentimento de cookies
  async saveCookieConsent(userId, consent) {
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    
    const consentData = {
      cookie_consent: consent,
      consent_date: new Date().toISOString(),
    };

    if (prefs[0]) {
      await base44.entities.UserPreferences.update(prefs[0].id, consentData);
    } else {
      await base44.entities.UserPreferences.create({
        user_id: userId,
        ...consentData,
      });
    }

    return { success: true };
  }
}

export const gdprService = new GDPRServiceClass();
export default gdprService;