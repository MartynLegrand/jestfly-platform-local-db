import { base44 } from "@/api/base44Client";

// Create a new notification
export const createNotification = async ({
  userId,
  type = 'system',
  title,
  message,
  icon,
  actionUrl,
  referenceId,
  priority = 'normal'
}) => {
  return await base44.entities.Notification.create({
    user_id: userId,
    type,
    title,
    message,
    icon,
    action_url: actionUrl,
    reference_id: referenceId,
    priority,
    is_read: false
  });
};

// Notification types with defaults
export const NotificationTypes = {
  BOOKING_NEW: {
    type: 'booking',
    icon: 'Calendar',
    priority: 'high'
  },
  BOOKING_ACCEPTED: {
    type: 'booking',
    icon: 'CheckCircle',
    priority: 'high'
  },
  BOOKING_CANCELLED: {
    type: 'booking',
    icon: 'XCircle',
    priority: 'normal'
  },
  AIRDROP_CLAIMED: {
    type: 'airdrop',
    icon: 'Gift',
    priority: 'normal'
  },
  AIRDROP_NEW: {
    type: 'airdrop',
    icon: 'Sparkles',
    priority: 'normal'
  },
  TRANSACTION_RECEIVED: {
    type: 'transaction',
    icon: 'Coins',
    priority: 'normal'
  },
  TRANSACTION_SENT: {
    type: 'transaction',
    icon: 'ArrowUpRight',
    priority: 'low'
  },
  PURCHASE_COMPLETE: {
    type: 'store',
    icon: 'ShoppingBag',
    priority: 'normal'
  },
  NFT_MINTED: {
    type: 'nft',
    icon: 'Sparkles',
    priority: 'high'
  },
  NFT_RECEIVED: {
    type: 'nft',
    icon: 'Gift',
    priority: 'high'
  },
  COMMUNITY_MENTION: {
    type: 'community',
    icon: 'AtSign',
    priority: 'normal'
  },
  COMMUNITY_REPLY: {
    type: 'community',
    icon: 'MessageCircle',
    priority: 'normal'
  },
  SYSTEM_UPDATE: {
    type: 'system',
    icon: 'Bell',
    priority: 'low'
  }
};

// Helper functions for common notifications
export const notifyBookingCreated = async (artistEmail, booking) => {
  return createNotification({
    userId: artistEmail,
    ...NotificationTypes.BOOKING_NEW,
    title: 'New Booking Request',
    message: `${booking.requester_name} requested a ${booking.booking_type} on ${booking.date}`,
    actionUrl: 'ArtistBookings',
    referenceId: booking.id
  });
};

export const notifyAirdropClaimed = async (userEmail, campaign, amount) => {
  return createNotification({
    userId: userEmail,
    ...NotificationTypes.AIRDROP_CLAIMED,
    title: 'Airdrop Claimed!',
    message: `You received ${amount} JC from "${campaign.title}"`,
    actionUrl: 'FanAirdrop',
    referenceId: campaign.id
  });
};

export const notifyPurchaseComplete = async (userEmail, item) => {
  return createNotification({
    userId: userEmail,
    ...NotificationTypes.PURCHASE_COMPLETE,
    title: 'Purchase Complete',
    message: `You purchased "${item.title}" for ${item.price} JC`,
    actionUrl: 'FanStore',
    referenceId: item.id
  });
};

export const notifyTransactionReceived = async (userEmail, amount, source) => {
  return createNotification({
    userId: userEmail,
    ...NotificationTypes.TRANSACTION_RECEIVED,
    title: 'JestCoin Received',
    message: `You received ${amount} JC from ${source}`,
    actionUrl: 'FanProfile'
  });
};

export const notifyNftMinted = async (artistEmail, nft) => {
  return createNotification({
    userId: artistEmail,
    ...NotificationTypes.NFT_MINTED,
    title: 'NFT Created',
    message: `Your NFT "${nft.name}" has been minted successfully`,
    actionUrl: 'ArtistNFT',
    referenceId: nft.id
  });
};

export default {
  createNotification,
  NotificationTypes,
  notifyBookingCreated,
  notifyAirdropClaimed,
  notifyPurchaseComplete,
  notifyTransactionReceived,
  notifyNftMinted
};