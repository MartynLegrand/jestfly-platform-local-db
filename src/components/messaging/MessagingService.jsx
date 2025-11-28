import { base44 } from '@/api/base44Client';
import { NotificationService } from '@/components/notifications/NotificationService';

class MessagingServiceClass {
  // ============== CONVERSATIONS ==============

  async getOrCreateDirectConversation(userId, otherUserId, otherUserProfile) {
    // Check if conversation already exists
    const allConversations = await base44.entities.Conversation.filter({ type: 'direct' });
    
    const existing = allConversations.find(conv => {
      const participantIds = conv.participants.map(p => p.user_id);
      return participantIds.includes(userId) && participantIds.includes(otherUserId);
    });

    if (existing) return existing;

    // Get current user profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const currentProfile = profiles[0];

    // Create new conversation
    const conversation = await base44.entities.Conversation.create({
      type: 'direct',
      participants: [
        {
          user_id: userId,
          user_name: currentProfile?.display_name || userId.split('@')[0],
          user_avatar: currentProfile?.avatar_url,
          user_persona: currentProfile?.persona_type || 'fan',
          joined_at: new Date().toISOString(),
          is_admin: false,
          is_muted: false,
          is_blocked: false,
        },
        {
          user_id: otherUserId,
          user_name: otherUserProfile?.display_name || otherUserId.split('@')[0],
          user_avatar: otherUserProfile?.avatar_url,
          user_persona: otherUserProfile?.persona_type || 'fan',
          joined_at: new Date().toISOString(),
          is_admin: false,
          is_muted: false,
          is_blocked: false,
        },
      ],
      unread_counts: { [userId]: 0, [otherUserId]: 0 },
    });

    return conversation;
  }

  async createGroupConversation(creatorId, creatorProfile, participants, title, avatarUrl) {
    const allParticipants = [
      {
        user_id: creatorId,
        user_name: creatorProfile?.display_name || creatorId.split('@')[0],
        user_avatar: creatorProfile?.avatar_url,
        user_persona: creatorProfile?.persona_type || 'fan',
        joined_at: new Date().toISOString(),
        is_admin: true,
        is_muted: false,
        is_blocked: false,
      },
      ...participants.map(p => ({
        user_id: p.user_id,
        user_name: p.user_name,
        user_avatar: p.user_avatar,
        user_persona: p.user_persona || 'fan',
        joined_at: new Date().toISOString(),
        is_admin: false,
        is_muted: false,
        is_blocked: false,
      })),
    ];

    const unreadCounts = {};
    allParticipants.forEach(p => { unreadCounts[p.user_id] = 0; });

    return base44.entities.Conversation.create({
      type: 'group',
      title,
      avatar_url: avatarUrl,
      participants: allParticipants,
      unread_counts: unreadCounts,
    });
  }

  async getUserConversations(userId) {
    const allConversations = await base44.entities.Conversation.filter({}, '-updated_date', 100);
    
    return allConversations
      .filter(conv => conv.participants?.some(p => p.user_id === userId && !p.is_blocked))
      .filter(conv => !conv.is_archived)
      .sort((a, b) => {
        // Pinned first, then by last message
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        const aTime = a.last_message?.sent_at || a.updated_date;
        const bTime = b.last_message?.sent_at || b.updated_date;
        return new Date(bTime) - new Date(aTime);
      });
  }

  async getConversation(conversationId) {
    const convs = await base44.entities.Conversation.filter({ id: conversationId });
    return convs[0] || null;
  }

  async archiveConversation(conversationId, isArchived = true) {
    await base44.entities.Conversation.update(conversationId, { is_archived: isArchived });
  }

  async pinConversation(conversationId, isPinned = true) {
    await base44.entities.Conversation.update(conversationId, { is_pinned: isPinned });
  }

  async muteConversation(conversationId, userId, isMuted = true) {
    const conv = await this.getConversation(conversationId);
    if (!conv) return;

    const participants = conv.participants.map(p => 
      p.user_id === userId ? { ...p, is_muted: isMuted } : p
    );

    await base44.entities.Conversation.update(conversationId, { participants });
  }

  // ============== MESSAGES ==============

  async sendMessage(conversationId, senderId, content, options = {}) {
    const { type = 'text', mediaUrl, nftData, jestcoinData, replyTo } = options;

    // Get sender profile
    const profiles = await base44.entities.Profile.filter({ created_by: senderId });
    const senderProfile = profiles[0];

    // Create message
    const message = await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: senderId,
      sender_name: senderProfile?.display_name || senderId.split('@')[0],
      sender_avatar: senderProfile?.avatar_url,
      sender_persona: senderProfile?.persona_type || 'fan',
      type,
      content,
      media_url: mediaUrl,
      nft_data: nftData,
      jestcoin_data: jestcoinData,
      reply_to: replyTo,
      reactions: [],
      read_by: [{ user_id: senderId, read_at: new Date().toISOString() }],
    });

    // Update conversation
    const conv = await this.getConversation(conversationId);
    if (conv) {
      const unreadCounts = { ...conv.unread_counts };
      conv.participants.forEach(p => {
        if (p.user_id !== senderId) {
          unreadCounts[p.user_id] = (unreadCounts[p.user_id] || 0) + 1;
        }
      });

      await base44.entities.Conversation.update(conversationId, {
        last_message: {
          content: type === 'text' ? content : `[${type}]`,
          sender_id: senderId,
          sender_name: senderProfile?.display_name,
          sent_at: new Date().toISOString(),
          type,
        },
        unread_counts,
      });

      // Notify other participants
      for (const participant of conv.participants) {
        if (participant.user_id !== senderId && !participant.is_muted) {
          await NotificationService.create({
            userId: participant.user_id,
            type: 'message',
            title: `Nova mensagem de ${senderProfile?.display_name || 'Alguém'}`,
            message: type === 'text' ? content.substring(0, 100) : `Enviou ${type}`,
            icon: 'MessageCircle',
            color: 'purple',
            actionUrl: `/Messages?conversation=${conversationId}`,
            senderId,
            senderName: senderProfile?.display_name,
            senderAvatar: senderProfile?.avatar_url,
          });
        }
      }
    }

    return message;
  }

  async getMessages(conversationId, limit = 50, beforeDate = null) {
    const messages = await base44.entities.Message.filter(
      { conversation_id: conversationId },
      '-created_date',
      200
    );

    let filtered = messages.filter(m => !m.is_deleted);
    
    if (beforeDate) {
      filtered = filtered.filter(m => new Date(m.created_date) < new Date(beforeDate));
    }

    return filtered.slice(0, limit).reverse();
  }

  async markAsRead(conversationId, userId) {
    // Update unread count
    const conv = await this.getConversation(conversationId);
    if (conv) {
      const unreadCounts = { ...conv.unread_counts, [userId]: 0 };
      
      // Update participant last_read_at
      const participants = conv.participants.map(p =>
        p.user_id === userId ? { ...p, last_read_at: new Date().toISOString() } : p
      );

      await base44.entities.Conversation.update(conversationId, { unread_counts, participants });
    }

    // Mark messages as read
    const unreadMessages = await base44.entities.Message.filter({ conversation_id: conversationId });
    for (const msg of unreadMessages) {
      if (msg.sender_id !== userId) {
        const alreadyRead = msg.read_by?.some(r => r.user_id === userId);
        if (!alreadyRead) {
          await base44.entities.Message.update(msg.id, {
            read_by: [...(msg.read_by || []), { user_id: userId, read_at: new Date().toISOString() }],
          });
        }
      }
    }
  }

  async editMessage(messageId, userId, newContent) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];

    if (!message || message.sender_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.Message.update(messageId, {
      content: newContent,
      is_edited: true,
      edited_at: new Date().toISOString(),
    });

    return { success: true };
  }

  async deleteMessage(messageId, userId, isAdmin = false) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];

    if (!message) return { success: false, error: 'Mensagem não encontrada' };
    if (message.sender_id !== userId && !isAdmin) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.Message.update(messageId, {
      is_deleted: true,
      deleted_at: new Date().toISOString(),
      content: 'Mensagem apagada',
    });

    return { success: true };
  }

  async addReaction(messageId, userId, userName, emoji) {
    const messages = await base44.entities.Message.filter({ id: messageId });
    const message = messages[0];
    if (!message) return;

    const reactions = message.reactions || [];
    const existingIdx = reactions.findIndex(r => r.user_id === userId && r.emoji === emoji);

    if (existingIdx >= 0) {
      // Remove reaction
      reactions.splice(existingIdx, 1);
    } else {
      // Add reaction
      reactions.push({ emoji, user_id: userId, user_name: userName });
    }

    await base44.entities.Message.update(messageId, { reactions });
  }

  // ============== JESTCOIN TRANSFER ==============

  async sendJestCoin(conversationId, senderId, recipientId, amount, message = '') {
    // Import WalletService dynamically to avoid circular deps
    const { WalletService } = await import('@/components/wallet/WalletService');

    // Transfer JestCoins
    const result = await WalletService.transfer(senderId, recipientId, amount, 'gift', message);
    if (!result.success) {
      return { success: false, error: result.error };
    }

    // Send message with transfer data
    await this.sendMessage(conversationId, senderId, `Enviou ${amount} JestCoins`, {
      type: 'jestcoin',
      jestcoinData: {
        amount,
        transaction_id: result.transactionId,
        message,
      },
    });

    return { success: true };
  }

  // ============== STATS ==============

  async getUnreadCount(userId) {
    const conversations = await this.getUserConversations(userId);
    return conversations.reduce((sum, conv) => sum + (conv.unread_counts?.[userId] || 0), 0);
  }

  async getTotalMessagesCount(userId) {
    const messages = await base44.entities.Message.filter({ sender_id: userId });
    return messages.length;
  }
}

export const MessagingService = new MessagingServiceClass();
export default MessagingService;