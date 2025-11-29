/**
 * MessagingService - Sistema completo de mensagens diretas
 */

import { base44 } from "@/api/base44Client";

class MessagingServiceClass {
  
  // ============== CONVERSATIONS ==============

  // Criar nova conversa
  async createConversation(userId, participants, type = 'direct', title = null) {
    // Verificar se já existe conversa direta entre os participantes
    if (type === 'direct' && participants.length === 2) {
      const existing = await this.findDirectConversation(participants[0].user_id, participants[1].user_id);
      if (existing) return existing;
    }

    const conversation = await base44.entities.Conversation.create({
      type,
      title: title || null,
      participants: participants.map(p => ({
        user_id: p.user_id,
        user_name: p.user_name,
        user_avatar: p.user_avatar,
        user_persona: p.user_persona || 'fan',
        is_admin: p.is_admin || false,
        joined_at: new Date().toISOString(),
        last_read_at: new Date().toISOString(),
        is_muted: false,
        is_blocked: false,
      })),
      last_message: null,
      unread_counts: {},
      is_archived: false,
      is_pinned: false,
    });

    return conversation;
  }

  // Buscar conversa direta entre dois usuários
  async findDirectConversation(userId1, userId2) {
    const conversations = await base44.entities.Conversation.filter({
      type: 'direct'
    });

    return conversations.find(conv => {
      const participantIds = conv.participants?.map(p => p.user_id) || [];
      return participantIds.includes(userId1) && participantIds.includes(userId2);
    });
  }

  // Buscar conversas do usuário
  async getUserConversations(userId, includeArchived = false) {
    const allConversations = await base44.entities.Conversation.list('-updated_date', 100);

    // Filtrar conversas onde o usuário é participante
    let conversations = allConversations.filter(conv => 
      conv.participants?.some(p => p.user_id === userId && !p.is_blocked)
    );

    if (!includeArchived) {
      conversations = conversations.filter(conv => !conv.is_archived);
    }

    // Calcular unread count para cada
    return conversations.map(conv => ({
      ...conv,
      unread_count: conv.unread_counts?.[userId] || 0,
      other_participants: conv.participants?.filter(p => p.user_id !== userId) || [],
    }));
  }

  // Buscar uma conversa
  async getConversation(conversationId) {
    const conversations = await base44.entities.Conversation.filter({ id: conversationId });
    return conversations[0] || null;
  }

  // Atualizar conversa
  async updateConversation(conversationId, updates) {
    return base44.entities.Conversation.update(conversationId, updates);
  }

  // Arquivar/desarquivar
  async toggleArchive(conversationId, userId) {
    const conv = await this.getConversation(conversationId);
    if (!conv) return null;
    return this.updateConversation(conversationId, { is_archived: !conv.is_archived });
  }

  // Fixar/desafixar
  async togglePin(conversationId) {
    const conv = await this.getConversation(conversationId);
    if (!conv) return null;
    return this.updateConversation(conversationId, { is_pinned: !conv.is_pinned });
  }

  // ============== MESSAGES ==============

  // Enviar mensagem
  async sendMessage(conversationId, senderId, content, type = 'text', metadata = {}) {
    const conv = await this.getConversation(conversationId);
    if (!conv) throw new Error('Conversa não encontrada');

    // Verificar se é participante
    const senderParticipant = conv.participants?.find(p => p.user_id === senderId);
    if (!senderParticipant) throw new Error('Você não faz parte desta conversa');

    // Buscar perfil do sender
    const profiles = await base44.entities.Profile.filter({ created_by: senderId });
    const senderProfile = profiles[0];

    // Criar mensagem
    const message = await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: senderId,
      sender_name: senderProfile?.display_name || senderId.split('@')[0],
      sender_avatar: senderProfile?.avatar_url,
      sender_persona: senderProfile?.persona_type || 'fan',
      type,
      content,
      media_url: metadata.media_url || null,
      media_metadata: metadata.media_metadata || null,
      nft_data: metadata.nft_data || null,
      jestcoin_data: metadata.jestcoin_data || null,
      reply_to: metadata.reply_to || null,
      reactions: [],
      read_by: [{ user_id: senderId, read_at: new Date().toISOString() }],
      is_edited: false,
      is_deleted: false,
      is_pinned: false,
    });

    // Atualizar last_message na conversa
    const lastMessage = {
      content: type === 'text' ? content : `[${type}]`,
      sender_id: senderId,
      sender_name: senderProfile?.display_name || senderId.split('@')[0],
      sent_at: new Date().toISOString(),
      type,
    };

    // Incrementar unread para outros participantes
    const unreadCounts = { ...(conv.unread_counts || {}) };
    conv.participants?.forEach(p => {
      if (p.user_id !== senderId && !p.is_muted) {
        unreadCounts[p.user_id] = (unreadCounts[p.user_id] || 0) + 1;
      }
    });

    await this.updateConversation(conversationId, {
      last_message: lastMessage,
      unread_counts: unreadCounts,
    });

    // Criar notificações para outros participantes
    await this._notifyParticipants(conv, senderId, content, type);

    return message;
  }

  // Buscar mensagens de uma conversa
  async getMessages(conversationId, limit = 50, before = null) {
    let messages;
    if (before) {
      messages = await base44.entities.Message.filter({
        conversation_id: conversationId,
        created_date: { $lt: before }
      }, '-created_date', limit);
    } else {
      messages = await base44.entities.Message.filter(
        { conversation_id: conversationId },
        '-created_date',
        limit
      );
    }

    // Ordenar cronologicamente
    return messages.reverse();
  }

  // Marcar como lida
  async markAsRead(conversationId, userId) {
    const conv = await this.getConversation(conversationId);
    if (!conv) return;

    // Resetar unread count
    const unreadCounts = { ...(conv.unread_counts || {}) };
    unreadCounts[userId] = 0;

    // Atualizar last_read do participante
    const participants = conv.participants?.map(p => {
      if (p.user_id === userId) {
        return { ...p, last_read_at: new Date().toISOString() };
      }
      return p;
    });

    await this.updateConversation(conversationId, {
      unread_counts: unreadCounts,
      participants,
    });

    // Marcar mensagens como lidas
    const messages = await base44.entities.Message.filter({
      conversation_id: conversationId
    }, '-created_date', 50);

    for (const msg of messages) {
      if (!msg.read_by?.some(r => r.user_id === userId)) {
        const readBy = [...(msg.read_by || []), { user_id: userId, read_at: new Date().toISOString() }];
        await base44.entities.Message.update(msg.id, { read_by: readBy });
      }
    }
  }

  // Editar mensagem
  async editMessage(messageId, userId, newContent) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];

    if (!message) throw new Error('Mensagem não encontrada');
    if (message.sender_id !== userId) throw new Error('Sem permissão');

    return base44.entities.Message.update(messageId, {
      content: newContent,
      is_edited: true,
      edited_at: new Date().toISOString(),
    });
  }

  // Deletar mensagem
  async deleteMessage(messageId, userId) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];

    if (!message) throw new Error('Mensagem não encontrada');
    if (message.sender_id !== userId) throw new Error('Sem permissão');

    return base44.entities.Message.update(messageId, {
      is_deleted: true,
      deleted_at: new Date().toISOString(),
      content: 'Mensagem apagada',
    });
  }

  // Adicionar reação
  async addReaction(messageId, userId, emoji) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];
    if (!message) return;

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    let reactions = [...(message.reactions || [])];
    
    // Remover reação existente do mesmo usuário
    reactions = reactions.filter(r => r.user_id !== userId);
    
    // Adicionar nova reação
    reactions.push({
      emoji,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
    });

    return base44.entities.Message.update(messageId, { reactions });
  }

  // Remover reação
  async removeReaction(messageId, userId) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];
    if (!message) return;

    const reactions = (message.reactions || []).filter(r => r.user_id !== userId);
    return base44.entities.Message.update(messageId, { reactions });
  }

  // ============== HELPERS ==============

  async _notifyParticipants(conversation, senderId, content, type) {
    const profiles = await base44.entities.Profile.filter({ created_by: senderId });
    const senderProfile = profiles[0];
    const senderName = senderProfile?.display_name || senderId.split('@')[0];

    const notifications = conversation.participants
      ?.filter(p => p.user_id !== senderId && !p.is_muted)
      .map(p => ({
        user_id: p.user_id,
        type: 'message',
        title: conversation.type === 'direct' ? senderName : (conversation.title || 'Grupo'),
        message: type === 'text' 
          ? (content.length > 50 ? content.substring(0, 50) + '...' : content)
          : `Enviou ${type === 'image' ? 'uma imagem' : type === 'nft' ? 'um NFT' : 'uma mídia'}`,
        icon: 'MessageCircle',
        color: 'purple',
        action_url: `/messages?conversation=${conversation.id}`,
        sender_id: senderId,
        sender_name: senderName,
        sender_avatar: senderProfile?.avatar_url,
        metadata: { conversation_id: conversation.id },
      }));

    if (notifications?.length > 0) {
      await base44.entities.Notification.bulkCreate(notifications);
    }
  }

  // Buscar contagem total de não lidas
  async getTotalUnreadCount(userId) {
    const conversations = await this.getUserConversations(userId);
    return conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
  }

  // Buscar usuários para iniciar conversa
  async searchUsers(query, currentUserId) {
    if (!query || query.length < 2) return [];

    const profiles = await base44.entities.Profile.list('-created_date', 50);
    
    return profiles
      .filter(p => 
        p.created_by !== currentUserId &&
        (p.display_name?.toLowerCase().includes(query.toLowerCase()) ||
         p.created_by?.toLowerCase().includes(query.toLowerCase()))
      )
      .slice(0, 10)
      .map(p => ({
        user_id: p.created_by,
        user_name: p.display_name || p.created_by.split('@')[0],
        user_avatar: p.avatar_url,
        user_persona: p.persona_type,
        is_official_artist: p.is_official_artist,
      }));
  }
}

export const MessagingService = new MessagingServiceClass();
export default MessagingService;