import { base44 } from "@/api/base44Client";

// Centralized Notification Service
// Handles all in-app notifications

class NotificationServiceClass {
  
  // Create a notification
  async create(userId, { type, title, message, icon, actionUrl, referenceId, priority = 'normal' }) {
    try {
      const notification = await base44.entities.Notification.create({
        user_id: userId,
        type,
        title,
        message,
        icon,
        action_url: actionUrl,
        reference_id: referenceId,
        priority,
        is_read: false,
      });

      return notification;
    } catch (error) {
      console.error('Failed to create notification:', error);
      return null;
    }
  }

  // Bulk create notifications (for announcements)
  async broadcast(userIds, notificationData) {
    try {
      const notifications = userIds.map(userId => ({
        user_id: userId,
        ...notificationData,
        is_read: false,
      }));

      await base44.entities.Notification.bulkCreate(notifications);
      return { success: true, count: userIds.length };
    } catch (error) {
      console.error('Failed to broadcast:', error);
      return { success: false, error: error.message };
    }
  }

  // Get notifications for user
  async getForUser(userId, options = {}) {
    const { limit = 50, unreadOnly = false } = options;
    
    try {
      let filter = { user_id: userId };
      if (unreadOnly) filter.is_read = false;

      const notifications = await base44.entities.Notification.filter(
        filter,
        '-created_date',
        limit
      );

      return notifications;
    } catch (error) {
      console.error('Failed to get notifications:', error);
      return [];
    }
  }

  // Get unread count
  async getUnreadCount(userId) {
    try {
      const unread = await base44.entities.Notification.filter({
        user_id: userId,
        is_read: false
      });
      return unread.length;
    } catch (error) {
      return 0;
    }
  }

  // Mark as read
  async markAsRead(notificationId) {
    try {
      await base44.entities.Notification.update(notificationId, {
        is_read: true
      });
      return { success: true };
    } catch (error) {
      console.error('Failed to mark as read:', error);
      return { success: false };
    }
  }

  // Mark all as read
  async markAllAsRead(userId) {
    try {
      const unread = await base44.entities.Notification.filter({
        user_id: userId,
        is_read: false
      });

      await Promise.all(
        unread.map(n => 
          base44.entities.Notification.update(n.id, { is_read: true })
        )
      );

      return { success: true, count: unread.length };
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      return { success: false };
    }
  }

  // Delete notification
  async delete(notificationId) {
    try {
      await base44.entities.Notification.delete(notificationId);
      return { success: true };
    } catch (error) {
      console.error('Failed to delete:', error);
      return { success: false };
    }
  }

  // Convenience methods for common notifications
  async notifyNewFollower(userId, followerName) {
    return this.create(userId, {
      type: 'community',
      title: 'Novo Seguidor',
      message: `${followerName} começou a seguir você!`,
      icon: 'UserPlus',
      priority: 'normal',
    });
  }

  async notifyNewLike(userId, likerName, postTitle) {
    return this.create(userId, {
      type: 'community',
      title: 'Nova Curtida',
      message: `${likerName} curtiu seu post "${postTitle}"`,
      icon: 'Heart',
      priority: 'low',
    });
  }

  async notifyNewComment(userId, commenterName, postTitle) {
    return this.create(userId, {
      type: 'community',
      title: 'Novo Comentário',
      message: `${commenterName} comentou em "${postTitle}"`,
      icon: 'MessageCircle',
      priority: 'normal',
    });
  }

  async notifyPurchase(userId, itemTitle, amount) {
    return this.create(userId, {
      type: 'store',
      title: 'Compra Realizada!',
      message: `Você comprou "${itemTitle}" por ${amount} JC`,
      icon: 'ShoppingBag',
      priority: 'normal',
    });
  }

  async notifySale(artistId, itemTitle, amount, buyerName) {
    return this.create(artistId, {
      type: 'store',
      title: 'Venda Realizada!',
      message: `${buyerName} comprou "${itemTitle}" por ${amount} JC`,
      icon: 'Coins',
      priority: 'high',
    });
  }

  async notifyAirdropClaimed(userId, campaignTitle, reward) {
    return this.create(userId, {
      type: 'airdrop',
      title: 'Airdrop Resgatado!',
      message: `Você ganhou ${reward} JC do airdrop "${campaignTitle}"`,
      icon: 'Gift',
      priority: 'normal',
    });
  }

  async notifyNewBooking(artistId, requesterName, bookingType) {
    return this.create(artistId, {
      type: 'booking',
      title: 'Novo Pedido de Booking',
      message: `${requesterName} solicitou um ${bookingType}`,
      icon: 'Calendar',
      actionUrl: '/ArtistBookings',
      priority: 'high',
    });
  }

  async notifyBookingAccepted(userId, artistName) {
    return this.create(userId, {
      type: 'booking',
      title: 'Booking Aceito!',
      message: `${artistName} aceitou sua solicitação de booking`,
      icon: 'CheckCircle',
      priority: 'high',
    });
  }

  async notifyBookingRejected(userId, artistName) {
    return this.create(userId, {
      type: 'booking',
      title: 'Booking Recusado',
      message: `${artistName} não pode atender sua solicitação`,
      icon: 'XCircle',
      priority: 'normal',
    });
  }

  async notifyAchievementUnlocked(userId, achievementTitle, reward) {
    return this.create(userId, {
      type: 'system',
      title: 'Conquista Desbloqueada! 🏆',
      message: `Você conquistou "${achievementTitle}"${reward ? ` e ganhou ${reward} JC!` : ''}`,
      icon: 'Trophy',
      priority: 'high',
    });
  }

  async notifyLevelUp(userId, newLevel) {
    return this.create(userId, {
      type: 'system',
      title: 'Level Up! 🎉',
      message: `Parabéns! Você subiu para o nível ${newLevel}!`,
      icon: 'Zap',
      priority: 'high',
    });
  }

  async notifyNFTReceived(userId, tokenName, senderName) {
    return this.create(userId, {
      type: 'nft',
      title: 'NFT Recebido!',
      message: `Você recebeu o NFT "${tokenName}" de ${senderName}`,
      icon: 'Sparkles',
      priority: 'high',
    });
  }

  async notifyNFTSold(userId, tokenName, amount, buyerName) {
    return this.create(userId, {
      type: 'nft',
      title: 'NFT Vendido!',
      message: `"${tokenName}" foi vendido para ${buyerName} por ${amount} JC`,
      icon: 'BadgeCheck',
      priority: 'high',
    });
  }

  async notifyStakingReward(userId, amount) {
    return this.create(userId, {
      type: 'nft',
      title: 'Recompensa de Staking',
      message: `Você recebeu ${amount} JC de staking`,
      icon: 'Coins',
      priority: 'normal',
    });
  }

  async notifySystemMessage(userId, title, message) {
    return this.create(userId, {
      type: 'system',
      title,
      message,
      icon: 'Bell',
      priority: 'normal',
    });
  }
}

export const NotificationService = new NotificationServiceClass();
export default NotificationService;