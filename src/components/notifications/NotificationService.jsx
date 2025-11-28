import { base44 } from '@/api/base44Client';

// Notification type configurations
const NOTIFICATION_CONFIG = {
  system: { icon: 'Bell', color: 'gray' },
  achievement: { icon: 'Trophy', color: 'amber' },
  level_up: { icon: 'Zap', color: 'purple' },
  challenge: { icon: 'Target', color: 'blue' },
  reward: { icon: 'Gift', color: 'emerald' },
  transaction: { icon: 'Coins', color: 'green' },
  referral: { icon: 'Users', color: 'pink' },
  airdrop: { icon: 'Sparkles', color: 'cyan' },
  nft: { icon: 'Image', color: 'violet' },
  community: { icon: 'MessageCircle', color: 'blue' },
  follow: { icon: 'UserPlus', color: 'pink' },
  like: { icon: 'Heart', color: 'red' },
  comment: { icon: 'MessageSquare', color: 'blue' },
  mention: { icon: 'AtSign', color: 'purple' },
  booking: { icon: 'Calendar', color: 'orange' },
  live: { icon: 'Radio', color: 'red' },
  announcement: { icon: 'Megaphone', color: 'amber' },
};

class NotificationServiceClass {
  // ============== CREATE NOTIFICATIONS ==============

  // Create a single notification
  async create(userId, type, title, message, options = {}) {
    const config = NOTIFICATION_CONFIG[type] || NOTIFICATION_CONFIG.system;

    const notification = await base44.entities.Notification.create({
      user_id: userId,
      type,
      title,
      message,
      icon: options.icon || config.icon,
      color: options.color || config.color,
      image_url: options.imageUrl,
      action_url: options.actionUrl,
      action_label: options.actionLabel,
      priority: options.priority || 'normal',
      is_read: false,
      metadata: options.metadata,
      group_key: options.groupKey,
      sender_id: options.senderId,
      sender_name: options.senderName,
      sender_avatar: options.senderAvatar,
      expires_at: options.expiresAt,
    });

    return notification;
  }

  // Bulk create notifications (for announcements, etc)
  async createBulk(userIds, type, title, message, options = {}) {
    const notifications = userIds.map(userId => ({
      user_id: userId,
      type,
      title,
      message,
      icon: options.icon || NOTIFICATION_CONFIG[type]?.icon || 'Bell',
      color: options.color || NOTIFICATION_CONFIG[type]?.color || 'gray',
      image_url: options.imageUrl,
      action_url: options.actionUrl,
      action_label: options.actionLabel,
      priority: options.priority || 'normal',
      is_read: false,
      metadata: options.metadata,
      group_key: options.groupKey,
    }));

    return base44.entities.Notification.bulkCreate(notifications);
  }

  // ============== CONVENIENCE METHODS ==============

  // Achievement unlocked
  async notifyAchievement(userId, achievement) {
    return this.create(userId, 'achievement', 
      '🏆 Conquista Desbloqueada!',
      `Você desbloqueou "${achievement.title}"`,
      {
        actionUrl: 'Achievements',
        actionLabel: 'Ver Conquistas',
        metadata: { achievement_id: achievement.id },
        imageUrl: achievement.image_url,
      }
    );
  }

  // Level up
  async notifyLevelUp(userId, newLevel, rankTitle) {
    return this.create(userId, 'level_up',
      '⬆️ Subiu de Nível!',
      `Parabéns! Você alcançou o nível ${newLevel} (${rankTitle})`,
      {
        actionUrl: 'SealProgress',
        actionLabel: 'Ver Progresso',
        priority: 'high',
        metadata: { level: newLevel, rank: rankTitle },
      }
    );
  }

  // Challenge completed
  async notifyChallenge(userId, challenge, rewards) {
    return this.create(userId, 'challenge',
      '✅ Desafio Completo!',
      `Você completou "${challenge.title}" e ganhou ${rewards.jestcoin || 0} JC`,
      {
        actionUrl: 'Achievements',
        metadata: { challenge_id: challenge.id, rewards },
      }
    );
  }

  // Transaction (earn/spend)
  async notifyTransaction(userId, type, amount, description) {
    const isEarn = type === 'earn';
    return this.create(userId, 'transaction',
      isEarn ? '💰 JestCoins Recebidos!' : '💸 JestCoins Gastos',
      `${isEarn ? '+' : '-'}${amount} JC - ${description}`,
      {
        actionUrl: 'Wallet',
        priority: amount >= 100 ? 'high' : 'normal',
        metadata: { type, amount },
      }
    );
  }

  // Referral completed
  async notifyReferral(userId, referredName, reward) {
    return this.create(userId, 'referral',
      '👥 Indicação Bem-Sucedida!',
      `${referredName} se juntou à plataforma! Você ganhou ${reward} JC`,
      {
        actionUrl: 'Referral',
        actionLabel: 'Ver Indicações',
        priority: 'high',
        metadata: { referred_name: referredName, reward },
      }
    );
  }

  // Airdrop available
  async notifyAirdrop(userId, airdrop) {
    return this.create(userId, 'airdrop',
      '🎁 Novo Airdrop Disponível!',
      `${airdrop.title} - Resgate ${airdrop.reward_amount} ${airdrop.reward_type === 'nft' ? 'NFT' : 'JC'}`,
      {
        actionUrl: 'FanAirdrop',
        actionLabel: 'Resgatar',
        priority: 'high',
        metadata: { airdrop_id: airdrop.id },
        imageUrl: airdrop.image_url,
      }
    );
  }

  // NFT purchase/mint
  async notifyNFT(userId, action, nft) {
    const messages = {
      purchased: `Você adquiriu "${nft.name}"`,
      sold: `Seu NFT "${nft.name}" foi vendido!`,
      minted: `NFT "${nft.name}" criado com sucesso`,
      received: `Você recebeu o NFT "${nft.name}"`,
    };

    return this.create(userId, 'nft',
      action === 'sold' ? '💎 NFT Vendido!' : '🎨 Novo NFT!',
      messages[action] || `NFT "${nft.name}"`,
      {
        actionUrl: 'Wallet',
        metadata: { nft_id: nft.id, action },
        imageUrl: nft.image_url,
      }
    );
  }

  // New follower
  async notifyFollow(userId, follower) {
    return this.create(userId, 'follow',
      '👤 Novo Seguidor!',
      `${follower.display_name} começou a te seguir`,
      {
        actionUrl: `PublicProfile?id=${follower.created_by}`,
        senderId: follower.created_by,
        senderName: follower.display_name,
        senderAvatar: follower.avatar_url,
        groupKey: 'followers',
      }
    );
  }

  // Post liked
  async notifyLike(userId, liker, post) {
    return this.create(userId, 'like',
      '❤️ Curtida!',
      `${liker.display_name} curtiu seu post`,
      {
        actionUrl: 'FanCommunity',
        senderId: liker.created_by,
        senderName: liker.display_name,
        senderAvatar: liker.avatar_url,
        metadata: { post_id: post.id },
        groupKey: `likes_${post.id}`,
      }
    );
  }

  // New comment
  async notifyComment(userId, commenter, post, commentPreview) {
    return this.create(userId, 'comment',
      '💬 Novo Comentário!',
      `${commenter.display_name}: "${commentPreview.slice(0, 50)}${commentPreview.length > 50 ? '...' : ''}"`,
      {
        actionUrl: 'FanCommunity',
        senderId: commenter.created_by,
        senderName: commenter.display_name,
        senderAvatar: commenter.avatar_url,
        metadata: { post_id: post.id },
      }
    );
  }

  // Booking update
  async notifyBooking(userId, booking, status) {
    const messages = {
      pending: `Nova solicitação de ${booking.requester_name}`,
      accepted: `Sua reserva com ${booking.artist_name} foi aceita!`,
      rejected: `Sua reserva com ${booking.artist_name} foi recusada`,
      completed: `Reserva com ${booking.artist_name} concluída`,
    };

    return this.create(userId, 'booking',
      status === 'accepted' ? '✅ Reserva Confirmada!' : '📅 Atualização de Reserva',
      messages[status] || `Reserva atualizada: ${status}`,
      {
        actionUrl: 'ArtistBookings',
        priority: status === 'accepted' ? 'high' : 'normal',
        metadata: { booking_id: booking.id, status },
      }
    );
  }

  // Live starting
  async notifyLive(userId, stream, artistName) {
    return this.create(userId, 'live',
      '🔴 AO VIVO!',
      `${artistName} acabou de iniciar uma live: "${stream.title}"`,
      {
        actionUrl: 'FanLive',
        actionLabel: 'Assistir',
        priority: 'urgent',
        metadata: { stream_id: stream.id },
        imageUrl: stream.thumbnail_url,
      }
    );
  }

  // Announcement (admin broadcast)
  async notifyAnnouncement(userIds, title, message, options = {}) {
    return this.createBulk(userIds, 'announcement', title, message, {
      priority: 'high',
      ...options,
    });
  }

  // ============== READ/MANAGE ==============

  // Get user notifications
  async getNotifications(userId, limit = 50, unreadOnly = false) {
    const filter = { user_id: userId, is_dismissed: false };
    if (unreadOnly) filter.is_read = false;

    return base44.entities.Notification.filter(filter, '-created_date', limit);
  }

  // Get unread count
  async getUnreadCount(userId) {
    const unread = await base44.entities.Notification.filter({
      user_id: userId,
      is_read: false,
      is_dismissed: false,
    });
    return unread.length;
  }

  // Mark as read
  async markAsRead(notificationId) {
    return base44.entities.Notification.update(notificationId, {
      is_read: true,
      read_at: new Date().toISOString(),
    });
  }

  // Mark all as read
  async markAllAsRead(userId) {
    const unread = await base44.entities.Notification.filter({
      user_id: userId,
      is_read: false,
    });

    const updates = unread.map(n =>
      base44.entities.Notification.update(n.id, {
        is_read: true,
        read_at: new Date().toISOString(),
      })
    );

    return Promise.all(updates);
  }

  // Dismiss notification
  async dismiss(notificationId) {
    return base44.entities.Notification.update(notificationId, {
      is_dismissed: true,
    });
  }

  // Dismiss all
  async dismissAll(userId) {
    const notifications = await base44.entities.Notification.filter({
      user_id: userId,
      is_dismissed: false,
    });

    const updates = notifications.map(n =>
      base44.entities.Notification.update(n.id, { is_dismissed: true })
    );

    return Promise.all(updates);
  }

  // Delete old notifications (cleanup)
  async cleanup(userId, olderThanDays = 30) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - olderThanDays);

    const old = await base44.entities.Notification.filter({
      user_id: userId,
      is_read: true,
    });

    const toDelete = old.filter(n => new Date(n.created_date) < cutoff);
    const deletes = toDelete.map(n => base44.entities.Notification.delete(n.id));

    return Promise.all(deletes);
  }

  // ============== PREFERENCES ==============

  // Check if user wants this notification type
  async shouldNotify(userId, type) {
    // Get user preferences from profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const prefs = profiles[0]?.preferences || {};

    // Default to enabled
    if (prefs.notifications_enabled === false) return false;

    // Check specific type preferences if they exist
    const typePrefs = prefs.notification_types || {};
    return typePrefs[type] !== false;
  }
}

export const NotificationService = new NotificationServiceClass();
export default NotificationService;