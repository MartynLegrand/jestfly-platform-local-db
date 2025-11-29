/**
 * NotificationService - Sistema completo de notificações
 * Integrado com DB e real-time
 */

import { base44 } from "@/api/base44Client";

class NotificationServiceClass {

  // Criar notificação
  async create(userId, data) {
    const notification = await base44.entities.Notification.create({
      user_id: userId,
      type: data.type || 'info',
      title: data.title,
      message: data.message,
      icon: data.icon || 'Bell',
      color: data.color || 'purple',
      sender_id: data.sender_id || null,
      sender_name: data.sender_name || null,
      sender_avatar: data.sender_avatar || null,
      action_url: data.action_url || null,
      action_label: data.action_label || null,
      entity_type: data.entity_type || null,
      entity_id: data.entity_id || null,
      priority: data.priority || 'normal',
      is_read: false,
      read_at: null,
      metadata: data.metadata || {},
    });

    return notification;
  }

  // Buscar notificações do usuário
  async getNotifications(userId, options = {}) {
    const { limit = 50, unreadOnly = false } = options;

    let notifications;
    if (unreadOnly) {
      notifications = await base44.entities.Notification.filter(
        { user_id: userId, is_read: false },
        '-created_date',
        limit
      );
    } else {
      notifications = await base44.entities.Notification.filter(
        { user_id: userId },
        '-created_date',
        limit
      );
    }

    return notifications;
  }

  // Contar não lidas
  async getUnreadCount(userId) {
    const notifications = await base44.entities.Notification.filter({
      user_id: userId,
      is_read: false,
    });
    return notifications.length;
  }

  // Marcar como lida
  async markAsRead(notificationId) {
    await base44.entities.Notification.update(notificationId, {
      is_read: true,
      read_at: new Date().toISOString(),
    });
    return { success: true };
  }

  // Marcar todas como lidas
  async markAllAsRead(userId) {
    const unread = await base44.entities.Notification.filter({
      user_id: userId,
      is_read: false,
    });

    await Promise.all(unread.map(n => 
      base44.entities.Notification.update(n.id, {
        is_read: true,
        read_at: new Date().toISOString(),
      })
    ));

    return { success: true, count: unread.length };
  }

  // Deletar notificação
  async delete(notificationId) {
    await base44.entities.Notification.delete(notificationId);
    return { success: true };
  }

  // Limpar notificações antigas
  async clearOld(userId, daysOld = 30) {
    const cutoff = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000).toISOString();
    
    const old = await base44.entities.Notification.filter({
      user_id: userId,
      created_date: { $lt: cutoff },
    });

    await Promise.all(old.map(n => base44.entities.Notification.delete(n.id)));

    return { success: true, deleted: old.length };
  }

  // ============== NOTIFICAÇÕES ESPECÍFICAS ==============

  async notifyFollow(targetUserId, followerProfile) {
    return this.create(targetUserId, {
      type: 'follow',
      title: 'Novo Seguidor!',
      message: `${followerProfile?.display_name || 'Alguém'} começou a seguir você`,
      icon: 'UserPlus',
      color: 'blue',
      sender_id: followerProfile?.created_by,
      sender_name: followerProfile?.display_name,
      sender_avatar: followerProfile?.avatar_url,
      action_url: `/profile/${followerProfile?.created_by}`,
    });
  }

  async notifyLike(targetUserId, likerProfile, post) {
    return this.create(targetUserId, {
      type: 'like',
      title: 'Seu post foi curtido!',
      message: `${likerProfile?.display_name || 'Alguém'} curtiu seu post`,
      icon: 'Heart',
      color: 'pink',
      sender_id: likerProfile?.created_by,
      sender_name: likerProfile?.display_name,
      sender_avatar: likerProfile?.avatar_url,
      entity_type: 'CommunityPost',
      entity_id: post?.id,
      action_url: `/community?post=${post?.id}`,
    });
  }

  async notifyComment(targetUserId, commenterProfile, post, commentPreview) {
    return this.create(targetUserId, {
      type: 'comment',
      title: 'Novo comentário!',
      message: `${commenterProfile?.display_name || 'Alguém'}: ${commentPreview?.substring(0, 50)}...`,
      icon: 'MessageCircle',
      color: 'blue',
      sender_id: commenterProfile?.created_by,
      sender_name: commenterProfile?.display_name,
      sender_avatar: commenterProfile?.avatar_url,
      entity_type: 'CommunityPost',
      entity_id: post?.id,
      action_url: `/community?post=${post?.id}`,
    });
  }

  async notifyMention(targetUserId, mentionerProfile, post) {
    return this.create(targetUserId, {
      type: 'mention',
      title: 'Você foi mencionado!',
      message: `${mentionerProfile?.display_name || 'Alguém'} mencionou você em um post`,
      icon: 'AtSign',
      color: 'purple',
      sender_id: mentionerProfile?.created_by,
      sender_name: mentionerProfile?.display_name,
      sender_avatar: mentionerProfile?.avatar_url,
      entity_type: 'CommunityPost',
      entity_id: post?.id,
      action_url: `/community?post=${post?.id}`,
    });
  }

  async notifyNFTSale(sellerId, buyerProfile, nft, price) {
    return this.create(sellerId, {
      type: 'nft_sale',
      title: '🎉 NFT Vendido!',
      message: `${buyerProfile?.display_name || 'Alguém'} comprou "${nft.name}" por ${price} JC`,
      icon: 'Sparkles',
      color: 'emerald',
      sender_id: buyerProfile?.created_by,
      sender_name: buyerProfile?.display_name,
      sender_avatar: buyerProfile?.avatar_url,
      entity_type: 'JestToken',
      entity_id: nft.id,
      metadata: { price, nft_name: nft.name },
    });
  }

  async notifyBooking(artistId, fanProfile, booking) {
    return this.create(artistId, {
      type: 'booking',
      title: 'Nova Solicitação de Booking!',
      message: `${fanProfile?.display_name || 'Alguém'} solicitou um booking`,
      icon: 'Calendar',
      color: 'cyan',
      sender_id: fanProfile?.created_by,
      sender_name: fanProfile?.display_name,
      sender_avatar: fanProfile?.avatar_url,
      entity_type: 'Booking',
      entity_id: booking.id,
      action_url: '/bookings',
    });
  }

  async notifyBookingUpdate(userId, booking, status) {
    const statusMessages = {
      accepted: 'foi aceito! 🎉',
      rejected: 'foi recusado.',
      completed: 'foi concluído!',
      cancelled: 'foi cancelado.',
    };

    return this.create(userId, {
      type: 'booking_update',
      title: 'Atualização de Booking',
      message: `Seu booking "${booking.title}" ${statusMessages[status] || 'foi atualizado'}`,
      icon: 'Calendar',
      color: status === 'accepted' ? 'emerald' : status === 'rejected' ? 'red' : 'blue',
      entity_type: 'Booking',
      entity_id: booking.id,
      action_url: '/bookings',
    });
  }

  async notifyAirdropClaim(userId, campaign, reward) {
    return this.create(userId, {
      type: 'airdrop',
      title: '🎁 Airdrop Resgatado!',
      message: `Você resgatou ${reward.amount} ${reward.type === 'jestcoin' ? 'JC' : reward.type} do airdrop "${campaign.title}"`,
      icon: 'Gift',
      color: 'emerald',
      entity_type: 'AirdropCampaign',
      entity_id: campaign.id,
      metadata: reward,
    });
  }

  async notifyAchievement(userId, achievement) {
    return this.create(userId, {
      type: 'achievement',
      title: '🏆 Nova Conquista!',
      message: `Você desbloqueou "${achievement.name}"`,
      icon: 'Trophy',
      color: 'amber',
      entity_type: 'Achievement',
      entity_id: achievement.id,
      metadata: {
        icon: achievement.icon,
        rarity: achievement.rarity,
        xp_reward: achievement.xp_reward,
        jc_reward: achievement.jestcoin_reward,
      },
    });
  }

  async notifyLevelUp(userId, newLevel, rewards) {
    return this.create(userId, {
      type: 'level_up',
      title: '⚡ Subiu de Nível!',
      message: `Parabéns! Você chegou ao nível ${newLevel}`,
      icon: 'Zap',
      color: 'purple',
      priority: 'high',
      metadata: {
        level: newLevel,
        rewards,
      },
    });
  }

  async notifyTransaction(userId, transaction) {
    const isEarning = transaction.type === 'earn';
    
    return this.create(userId, {
      type: 'transaction',
      title: isEarning ? '💰 JestCoins Recebidos!' : '💸 JestCoins Gastos',
      message: `${isEarning ? '+' : '-'}${transaction.amount} JC - ${transaction.description}`,
      icon: 'Coins',
      color: isEarning ? 'emerald' : 'amber',
      entity_type: 'Transaction',
      entity_id: transaction.id,
      metadata: {
        amount: transaction.amount,
        type: transaction.type,
        source: transaction.source,
      },
    });
  }

  async notifyLiveStart(followerIds, artistProfile, stream) {
    const notifications = followerIds.map(followerId => 
      this.create(followerId, {
        type: 'live',
        title: '🔴 AO VIVO AGORA!',
        message: `${artistProfile?.display_name || 'Um artista'} está ao vivo: "${stream.title}"`,
        icon: 'Video',
        color: 'red',
        priority: 'high',
        sender_id: artistProfile?.created_by,
        sender_name: artistProfile?.display_name,
        sender_avatar: artistProfile?.avatar_url,
        entity_type: 'LiveStream',
        entity_id: stream.id,
        action_url: '/live',
        action_label: 'Assistir',
      })
    );

    return Promise.all(notifications.slice(0, 100)); // Limitar a 100
  }

  async notifySystem(userId, message, options = {}) {
    return this.create(userId, {
      type: 'system',
      title: options.title || 'Aviso do Sistema',
      message,
      icon: options.icon || 'Info',
      color: options.color || 'blue',
      priority: options.priority || 'normal',
    });
  }
}

export const NotificationService = new NotificationServiceClass();
export default NotificationService;