/**
 * RealtimeMessaging - Placeholder para mensagens em tempo real
 * Pronto para integrar WebSocket/Pusher quando disponível
 */

import { base44 } from "@/api/base44Client";

class RealtimeMessagingClass {
  constructor() {
    this.isConnected = false;
    this.subscriptions = new Map();
    this.pollingIntervals = new Map();
  }

  // Conectar (placeholder - usa polling por enquanto)
  async connect(userId) {
    this.userId = userId;
    this.isConnected = true;
    console.log('[RealtimeMessaging] Connected (polling mode)');
    return { success: true, mode: 'polling' };
  }

  // Desconectar
  disconnect() {
    this.isConnected = false;
    this.subscriptions.clear();
    
    // Limpar intervalos de polling
    this.pollingIntervals.forEach(interval => clearInterval(interval));
    this.pollingIntervals.clear();
    
    console.log('[RealtimeMessaging] Disconnected');
  }

  // Subscribe a uma conversa
  subscribeToConversation(conversationId, onMessage) {
    if (this.subscriptions.has(conversationId)) {
      return; // Já subscrito
    }

    this.subscriptions.set(conversationId, onMessage);

    // Polling fallback (5 segundos)
    const interval = setInterval(async () => {
      if (!this.isConnected) return;

      try {
        const messages = await base44.entities.Message.filter(
          { conversation_id: conversationId },
          '-created_date',
          1
        );

        if (messages[0]) {
          const lastMessage = messages[0];
          const lastKnownId = this.subscriptions.get(`${conversationId}_lastId`);
          
          if (lastMessage.id !== lastKnownId) {
            this.subscriptions.set(`${conversationId}_lastId`, lastMessage.id);
            onMessage(lastMessage);
          }
        }
      } catch (error) {
        console.error('[RealtimeMessaging] Polling error:', error);
      }
    }, 5000);

    this.pollingIntervals.set(conversationId, interval);
  }

  // Unsubscribe de uma conversa
  unsubscribeFromConversation(conversationId) {
    this.subscriptions.delete(conversationId);
    this.subscriptions.delete(`${conversationId}_lastId`);
    
    const interval = this.pollingIntervals.get(conversationId);
    if (interval) {
      clearInterval(interval);
      this.pollingIntervals.delete(conversationId);
    }
  }

  // Subscribe a notificações
  subscribeToNotifications(userId, onNotification) {
    const key = `notifications_${userId}`;
    this.subscriptions.set(key, onNotification);

    // Polling para notificações (10 segundos)
    const interval = setInterval(async () => {
      if (!this.isConnected) return;

      try {
        const notifications = await base44.entities.Notification.filter(
          { user_id: userId, is_read: false },
          '-created_date',
          1
        );

        if (notifications[0]) {
          const lastNotif = notifications[0];
          const lastKnownId = this.subscriptions.get(`${key}_lastId`);
          
          if (lastNotif.id !== lastKnownId) {
            this.subscriptions.set(`${key}_lastId`, lastNotif.id);
            onNotification(lastNotif);
          }
        }
      } catch (error) {
        console.error('[RealtimeMessaging] Notification polling error:', error);
      }
    }, 10000);

    this.pollingIntervals.set(key, interval);
  }

  // Enviar indicador de digitando
  async sendTypingIndicator(conversationId, isTyping) {
    // Placeholder - seria via WebSocket
    console.log(`[RealtimeMessaging] Typing: ${isTyping} in ${conversationId}`);
  }

  // Marcar presença online
  async setOnlineStatus(isOnline) {
    if (!this.userId) return;

    const profiles = await base44.entities.Profile.filter({ created_by: this.userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        is_online: isOnline,
        last_seen_at: new Date().toISOString(),
      });
    }
  }

  // Verificar status de conexão
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      mode: 'polling',
      subscriptionCount: this.subscriptions.size / 2, // Dividir por 2 porque temos _lastId entries
    };
  }
}

export const realtimeMessaging = new RealtimeMessagingClass();
export default realtimeMessaging;