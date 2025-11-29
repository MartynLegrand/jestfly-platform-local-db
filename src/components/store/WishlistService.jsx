/**
 * WishlistService - Lista de desejos
 */

import { base44 } from "@/api/base44Client";

class WishlistServiceClass {
  async addToWishlist(userId, item) {
    // Check if already exists
    const existing = await base44.entities.Wishlist.filter({
      user_id: userId,
      item_id: item.id,
    });

    if (existing.length > 0) {
      return { success: false, error: 'Item já está na lista' };
    }

    const wishlistItem = await base44.entities.Wishlist.create({
      user_id: userId,
      item_id: item.id,
      item_name: item.name,
      item_image: item.image_url || item.image,
      item_price: item.price,
      item_type: item.item_type || 'digital',
      notify_on_sale: true,
      notify_on_restock: true,
    });

    return { success: true, item: wishlistItem };
  }

  async removeFromWishlist(userId, itemId) {
    const items = await base44.entities.Wishlist.filter({
      user_id: userId,
      item_id: itemId,
    });

    for (const item of items) {
      await base44.entities.Wishlist.delete(item.id);
    }

    return { success: true };
  }

  async getWishlist(userId) {
    return base44.entities.Wishlist.filter({ user_id: userId }, '-created_date', 100);
  }

  async isInWishlist(userId, itemId) {
    const items = await base44.entities.Wishlist.filter({
      user_id: userId,
      item_id: itemId,
    });
    return items.length > 0;
  }

  async updateNotifications(userId, itemId, notifications) {
    const items = await base44.entities.Wishlist.filter({
      user_id: userId,
      item_id: itemId,
    });

    if (items[0]) {
      await base44.entities.Wishlist.update(items[0].id, notifications);
    }

    return { success: true };
  }

  async notifyPriceChange(itemId, newPrice) {
    const watchers = await base44.entities.Wishlist.filter({
      item_id: itemId,
      notify_on_sale: true,
    });

    const { NotificationService } = await import('@/components/notifications/NotificationService');

    for (const watcher of watchers) {
      if (newPrice < watcher.item_price) {
        await NotificationService.create(watcher.user_id, {
          type: 'system',
          title: '💰 Preço Baixou!',
          message: `${watcher.item_name} agora custa ${newPrice} JC (era ${watcher.item_price} JC)`,
          icon: 'TrendingDown',
          color: 'emerald',
          action_url: '/store',
        });
      }
    }
  }

  async notifyRestock(itemId, itemName) {
    const watchers = await base44.entities.Wishlist.filter({
      item_id: itemId,
      notify_on_restock: true,
    });

    const { NotificationService } = await import('@/components/notifications/NotificationService');

    for (const watcher of watchers) {
      await NotificationService.create(watcher.user_id, {
        type: 'system',
        title: '📦 Produto Disponível!',
        message: `${itemName} está disponível novamente`,
        icon: 'Package',
        color: 'blue',
        action_url: '/store',
      });
    }
  }
}

export const wishlistService = new WishlistServiceClass();
export default wishlistService;