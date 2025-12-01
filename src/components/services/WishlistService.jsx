/**
 * WishlistService - Lista de desejos de produtos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";

class WishlistServiceClass {
  
  async addToWishlist(userId, productId) {
    const existing = await base44.entities.Wishlist.filter({
      user_id: userId,
      product_id: productId,
    });

    if (existing.length > 0) {
      throw new Error('Produto já está na wishlist');
    }

    const products = await base44.entities.StoreItem.filter({ id: productId });
    const product = products[0];

    if (!product) {
      throw new Error('Produto não encontrado');
    }

    const item = await base44.entities.Wishlist.create({
      user_id: userId,
      product_id: productId,
      product_name: product.name,
      product_image: product.image_url,
      product_price: product.price,
      artist_id: product.artist_id,
      artist_name: product.artist_name,
      category: product.category,
    });

    return item;
  }

  async removeFromWishlist(userId, productId) {
    const items = await base44.entities.Wishlist.filter({
      user_id: userId,
      product_id: productId,
    });

    if (items.length === 0) {
      throw new Error('Produto não está na wishlist');
    }

    await base44.entities.Wishlist.delete(items[0].id);
    return { success: true };
  }

  async getWishlist(userId) {
    const items = await base44.entities.Wishlist.filter(
      { user_id: userId },
      '-created_date'
    );

    const enriched = await Promise.all(items.map(async item => {
      const products = await base44.entities.StoreItem.filter({ id: item.product_id });
      const product = products[0];

      if (product) {
        const priceChanged = product.price !== item.product_price;
        const priceDropped = product.price < item.product_price;
        const backInStock = !product.is_available && (product.stock || 0) > 0;

        if (priceChanged) {
          await base44.entities.Wishlist.update(item.id, {
            product_price: product.price,
            price_change_detected: true,
          });
        }

        return {
          ...item,
          product,
          priceChanged,
          priceDropped,
          backInStock,
          currentPrice: product.price,
          originalPrice: item.product_price,
        };
      }

      return item;
    }));

    return enriched;
  }

  async isInWishlist(userId, productId) {
    const items = await base44.entities.Wishlist.filter({
      user_id: userId,
      product_id: productId,
    });
    return items.length > 0;
  }

  async getWishlistCount(userId) {
    const items = await base44.entities.Wishlist.filter({ user_id: userId });
    return items.length;
  }

  async notifyPriceDrops() {
    const items = await base44.entities.Wishlist.list();

    for (const item of items) {
      const products = await base44.entities.StoreItem.filter({ id: item.product_id });
      const product = products[0];

      if (!product) continue;

      if (product.price < item.product_price && item.price_change_detected !== true) {
        await NotificationService.create(item.user_id, {
          type: 'wishlist',
          title: '💰 Promoção!',
          message: `${product.name} baixou de preço! Agora ${product.price} JC`,
          icon: 'TrendingDown',
          priority: 'normal',
        });

        await base44.entities.Wishlist.update(item.id, {
          price_change_detected: true,
          product_price: product.price,
        });
      }

      if (!product.is_available && (product.stock || 0) > 0) {
        await NotificationService.create(item.user_id, {
          type: 'wishlist',
          title: '🎉 De Volta ao Estoque!',
          message: `${product.name} está disponível novamente!`,
          icon: 'Package',
          priority: 'normal',
        });
      }
    }
  }

  async clearWishlist(userId) {
    const items = await base44.entities.Wishlist.filter({ user_id: userId });
    await Promise.all(items.map(item => base44.entities.Wishlist.delete(item.id)));
    return { success: true };
  }
}

export const wishlistService = new WishlistServiceClass();
export default wishlistService;