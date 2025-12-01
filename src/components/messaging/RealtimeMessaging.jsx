/**
 * RealtimeMessaging - Sistema de mensagens em tempo real
 * Polling otimizado + preparado para WebSocket futuro
 */

import { base44 } from "@/api/base44Client";

const POLL_INTERVAL = 3000; // 3 segundos
const FAST_POLL_INTERVAL = 1000; // 1 segundo quando ativo

class RealtimeMessagingClass {
  constructor() {
    this.subscribers = new Map();
    this.pollingIntervals = new Map();
    this.lastMessageTimestamps = new Map();
    this.isActiveChat = new Map();
  }

  // Subscrever a uma conversa
  subscribe(conversationId, callback, options = {}) {
    const { userId } = options;
    
    // Adicionar subscriber
    if (!this.subscribers.has(conversationId)) {
      this.subscribers.set(conversationId, new Set());
    }
    this.subscribers.get(conversationId).add(callback);

    // Iniciar polling se não existe
    if (!this.pollingIntervals.has(conversationId)) {
      this._startPolling(conversationId, userId);
    }

    // Retornar função de unsubscribe
    return () => {
      this.unsubscribe(conversationId, callback);
    };
  }

  // Cancelar subscrição
  unsubscribe(conversationId, callback) {
    const subscribers = this.subscribers.get(conversationId);
    if (subscribers) {
      subscribers.delete(callback);
      
      // Se não há mais subscribers, parar polling
      if (subscribers.size === 0) {
        this._stopPolling(conversationId);
        this.subscribers.delete(conversationId);
      }
    }
  }

  // Marcar conversa como ativa (polling mais rápido)
  setActive(conversationId, active = true) {
    this.isActiveChat.set(conversationId, active);
    
    // Reiniciar polling com nova velocidade
    if (this.pollingIntervals.has(conversationId)) {
      this._stopPolling(conversationId);
      this._startPolling(conversationId);
    }
  }

  // Iniciar polling
  _startPolling(conversationId, userId) {
    const poll = async () => {
      try {
        const messages = await this._fetchNewMessages(conversationId);
        
        if (messages.length > 0) {
          // Notificar subscribers
          const subscribers = this.subscribers.get(conversationId);
          if (subscribers) {
            subscribers.forEach(callback => {
              callback({
                type: 'new_messages',
                messages,
                conversationId,
              });
            });
          }

          // Atualizar timestamp
          const latestTimestamp = messages[messages.length - 1].created_date;
          this.lastMessageTimestamps.set(conversationId, latestTimestamp);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    };

    // Poll inicial
    poll();

    // Configurar intervalo
    const interval = this.isActiveChat.get(conversationId) 
      ? FAST_POLL_INTERVAL 
      : POLL_INTERVAL;
    
    const intervalId = setInterval(poll, interval);
    this.pollingIntervals.set(conversationId, intervalId);
  }

  // Parar polling
  _stopPolling(conversationId) {
    const intervalId = this.pollingIntervals.get(conversationId);
    if (intervalId) {
      clearInterval(intervalId);
      this.pollingIntervals.delete(conversationId);
    }
  }

  // Buscar novas mensagens
  async _fetchNewMessages(conversationId) {
    const lastTimestamp = this.lastMessageTimestamps.get(conversationId);
    
    const messages = await base44.entities.Message.filter(
      { conversation_id: conversationId },
      '-created_date',
      50
    );

    // Se não há timestamp anterior, retornar todas
    if (!lastTimestamp) {
      this.lastMessageTimestamps.set(
        conversationId, 
        messages[0]?.created_date || new Date().toISOString()
      );
      return messages.reverse();
    }

    // Filtrar apenas novas
    const newMessages = messages.filter(m => 
      new Date(m.created_date) > new Date(lastTimestamp)
    );

    return newMessages.reverse();
  }

  // Subscrever a todas as conversas do usuário (para badge de notificação)
  subscribeToAllConversations(userId, callback) {
    let intervalId = null;

    const poll = async () => {
      try {
        const conversations = await base44.entities.Conversation.filter({
          participant_ids: userId,
        });

        let totalUnread = 0;
        const unreadConversations = [];

        conversations.forEach(conv => {
          const unread = conv.unread_count?.[userId] || 0;
          totalUnread += unread;
          if (unread > 0) {
            unreadConversations.push({
              id: conv.id,
              name: conv.name || conv.title,
              unread,
              lastMessage: conv.last_message,
            });
          }
        });

        callback({
          totalUnread,
          unreadConversations,
        });
      } catch (error) {
        console.error('Polling all conversations error:', error);
      }
    };

    poll();
    intervalId = setInterval(poll, POLL_INTERVAL * 2); // Poll menos frequente

    // Retornar função de unsubscribe
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }

  // Subscrever a notificações em tempo real
  subscribeToNotifications(userId, callback) {
    let intervalId = null;
    let lastCheck = new Date().toISOString();

    const poll = async () => {
      try {
        const notifications = await base44.entities.Notification.filter({
          user_id: userId,
          is_read: false,
        });

        // Filtrar novas desde última checagem
        const newNotifications = notifications.filter(n => 
          new Date(n.created_date) > new Date(lastCheck)
        );

        if (newNotifications.length > 0) {
          callback({
            type: 'new_notifications',
            notifications: newNotifications,
            totalUnread: notifications.length,
          });
          lastCheck = new Date().toISOString();
        }
      } catch (error) {
        console.error('Notification polling error:', error);
      }
    };

    poll();
    intervalId = setInterval(poll, POLL_INTERVAL);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }

  // Enviar mensagem (otimistic update)
  async sendMessage(conversationId, content, options = {}) {
    const user = await base44.auth.me();
    const profiles = await base44.entities.Profile.filter({ created_by: user.email });
    const profile = profiles[0];

    // Criar mensagem temporária para UI
    const tempMessage = {
      id: `temp_${Date.now()}`,
      conversation_id: conversationId,
      sender_id: user.email,
      sender_name: profile?.display_name || user.full_name,
      sender_avatar: profile?.avatar_url,
      content,
      message_type: options.type || 'text',
      created_date: new Date().toISOString(),
      _pending: true,
    };

    // Notificar subscribers imediatamente (optimistic)
    const subscribers = this.subscribers.get(conversationId);
    if (subscribers) {
      subscribers.forEach(callback => {
        callback({
          type: 'optimistic_message',
          message: tempMessage,
          conversationId,
        });
      });
    }

    // Enviar de verdade
    try {
      const message = await base44.entities.Message.create({
        conversation_id: conversationId,
        sender_id: user.email,
        sender_name: profile?.display_name || user.full_name,
        sender_avatar: profile?.avatar_url,
        content,
        message_type: options.type || 'text',
        attachments: options.attachments || [],
        reply_to: options.replyTo || null,
        metadata: options.metadata || {},
        is_read: false,
      });

      // Atualizar conversa
      const conversation = await base44.entities.Conversation.get(conversationId);
      if (conversation) {
        const unreadCount = { ...conversation.unread_count };
        conversation.participant_ids.forEach(pid => {
          if (pid !== user.email) {
            unreadCount[pid] = (unreadCount[pid] || 0) + 1;
          }
        });

        await base44.entities.Conversation.update(conversationId, {
          last_message: content.substring(0, 100),
          last_message_at: new Date().toISOString(),
          last_sender_id: user.email,
          last_sender_name: profile?.display_name || user.full_name,
          unread_count: unreadCount,
        });
      }

      // Notificar que mensagem foi confirmada
      if (subscribers) {
        subscribers.forEach(callback => {
          callback({
            type: 'message_confirmed',
            tempId: tempMessage.id,
            message,
            conversationId,
          });
        });
      }

      return message;
    } catch (error) {
      // Notificar erro
      if (subscribers) {
        subscribers.forEach(callback => {
          callback({
            type: 'message_error',
            tempId: tempMessage.id,
            error: error.message,
            conversationId,
          });
        });
      }
      throw error;
    }
  }

  // Indicador de digitando (typing indicator)
  async setTyping(conversationId, isTyping) {
    // Para implementação futura com WebSocket
    // Por ora, podemos salvar em um campo temporário
    const user = await base44.auth.me();
    
    // Notificar subscribers locais
    const subscribers = this.subscribers.get(conversationId);
    if (subscribers) {
      subscribers.forEach(callback => {
        callback({
          type: 'typing_indicator',
          userId: user.email,
          isTyping,
          conversationId,
        });
      });
    }
  }

  // Limpar todas as subscrições
  cleanup() {
    this.pollingIntervals.forEach((intervalId) => {
      clearInterval(intervalId);
    });
    this.pollingIntervals.clear();
    this.subscribers.clear();
    this.lastMessageTimestamps.clear();
    this.isActiveChat.clear();
  }
}

export const realtimeMessaging = new RealtimeMessagingClass();
export default realtimeMessaging;