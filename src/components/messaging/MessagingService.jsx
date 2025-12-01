/**
 * MessagingService - Sistema de mensagens diretas
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";

class MessagingServiceClass {
  // ============== CONVERSATIONS ==============

  // Criar ou buscar conversa existente
  async getOrCreateConversation(userId, targetUserId) {
    // Buscar conversa existente entre os dois usuários
    const userConversations = await base44.entities.Conversation.filter({
      participant_ids: userId,
    });

    const existing = userConversations.find(c => 
      c.participant_ids?.includes(targetUserId)
    );

    if (existing) return existing;

    // Buscar profiles dos participantes
    const [userProfiles, targetProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: userId }),
      base44.entities.Profile.filter({ created_by: targetUserId }),
    ]);

    const userProfile = userProfiles[0];
    const targetProfile = targetProfiles[0];

    // Criar nova conversa
    const conversation = await base44.entities.Conversation.create({
      participant_ids: [userId, targetUserId],
      participants: [
        {
          id: userId,
          name: userProfile?.display_name || 'Usuário',
          avatar: userProfile?.avatar_url,
        },
        {
          id: targetUserId,
          name: targetProfile?.display_name || 'Usuário',
          avatar: targetProfile?.avatar_url,
        },
      ],
      type: 'direct',
      created_by: userId,
      last_message_at: new Date().toISOString(),
      unread_count: {},
    });

    return conversation;
  }

  // Listar conversas do usuário
  async getUserConversations(userId) {
    const conversations = await base44.entities.Conversation.filter({
      participant_ids: userId,
    });

    // Ordenar por última mensagem
    return conversations.sort((a, b) => 
      new Date(b.last_message_at || b.created_date) - new Date(a.last_message_at || a.created_date)
    );
  }

  // Buscar conversa por ID
  async getConversation(conversationId) {
    return base44.entities.Conversation.get(conversationId);
  }

  // Arquivar conversa
  async archiveConversation(conversationId, userId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation.participant_ids?.includes(userId)) {
      throw new Error('Não autorizado');
    }

    const archivedBy = conversation.archived_by || [];
    if (!archivedBy.includes(userId)) {
      archivedBy.push(userId);
    }

    await base44.entities.Conversation.update(conversationId, {
      archived_by: archivedBy,
    });

    return { success: true };
  }

  // ============== MESSAGES ==============

  // Enviar mensagem
  async sendMessage(conversationId, content, options = {}) {
    const user = await base44.auth.me();
    const profiles = await base44.entities.Profile.filter({ created_by: user.email });
    const profile = profiles[0];

    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Conversa não encontrada');
    if (!conversation.participant_ids?.includes(user.email)) {
      throw new Error('Não autorizado');
    }

    // Criar mensagem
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

    // Notificar outros participantes
    for (const participantId of conversation.participant_ids) {
      if (participantId !== user.email) {
        await base44.entities.Notification.create({
          user_id: participantId,
          type: 'message',
          title: 'Nova mensagem',
          message: `${profile?.display_name || 'Alguém'}: ${content.substring(0, 50)}...`,
          icon: 'MessageCircle',
          color: 'blue',
          sender_id: user.email,
          sender_name: profile?.display_name,
          sender_avatar: profile?.avatar_url,
          entity_type: 'Conversation',
          entity_id: conversationId,
          action_url: `/messages?conversation=${conversationId}`,
        });
      }
    }

    return message;
  }

  // Buscar mensagens da conversa
  async getMessages(conversationId, limit = 50, beforeId = null) {
    const messages = await base44.entities.Message.filter(
      { conversation_id: conversationId },
      '-created_date',
      limit
    );

    return messages.reverse(); // Oldest first
  }

  // Marcar mensagens como lidas
  async markAsRead(conversationId, userId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) return;

    const unreadCount = { ...conversation.unread_count };
    unreadCount[userId] = 0;

    await base44.entities.Conversation.update(conversationId, {
      unread_count: unreadCount,
    });

    // Marcar mensagens individuais
    const messages = await base44.entities.Message.filter({
      conversation_id: conversationId,
      is_read: false,
    });

    for (const msg of messages) {
      if (msg.sender_id !== userId) {
        await base44.entities.Message.update(msg.id, {
          is_read: true,
          read_at: new Date().toISOString(),
        });
      }
    }

    return { success: true };
  }

  // Deletar mensagem
  async deleteMessage(messageId, userId) {
    const message = await base44.entities.Message.get(messageId);
    if (!message) throw new Error('Mensagem não encontrada');
    if (message.sender_id !== userId) throw new Error('Não autorizado');

    await base44.entities.Message.update(messageId, {
      is_deleted: true,
      content: '[Mensagem apagada]',
    });

    return { success: true };
  }

  // ============== UTILS ==============

  // Contar mensagens não lidas
  async getUnreadCount(userId) {
    const conversations = await base44.entities.Conversation.filter({
      participant_ids: userId,
    });

    let totalUnread = 0;
    conversations.forEach(c => {
      totalUnread += c.unread_count?.[userId] || 0;
    });

    return totalUnread;
  }

  // Buscar conversas com mensagens não lidas
  async getUnreadConversations(userId) {
    const conversations = await this.getUserConversations(userId);
    return conversations.filter(c => (c.unread_count?.[userId] || 0) > 0);
  }

  // Bloquear usuário
  async blockUser(userId, blockedUserId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const blocked = profiles[0].blocked_users || [];
      if (!blocked.includes(blockedUserId)) {
        blocked.push(blockedUserId);
        await base44.entities.Profile.update(profiles[0].id, {
          blocked_users: blocked,
        });
      }
    }
    return { success: true };
  }

  // Verificar se está bloqueado
  async isBlocked(userId, targetUserId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    return profiles[0]?.blocked_users?.includes(targetUserId) || false;
  }
}

export const messagingService = new MessagingServiceClass();
export const MessagingService = messagingService;
export default messagingService;