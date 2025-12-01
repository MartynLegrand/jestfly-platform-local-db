/**
 * WishlistService - Sistema de lista de desejos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";

class WishlistServiceClass {
  // ============== WISHLIST CRUD ==============

  async addToWishlist(userId, productId) {
    // Verificar se já está na wishlist
    const existing = await base44.entities.Wishlist.filter({
      user_id: userId,
      product_id: productId,
    });

    if (existing.length > 0) {
      throw new Error('Produto já está na sua wishlist');
    }

    // Buscar produto
    const products = await base44.entities.StoreItem.filter({ id: productId });
    const product = products[0];

    if (!product) {
      throw new Error('Produto não encontrado');
    }

    const wishlistItem = await base44.entities.Wishlist.create({
      user_id: userId,
      product_id: productId,
      product_name: product.name,
      product_image: product.image_url,
      product_price: product.price,
      artist_id: product.artist_id,
      artist_name: product.artist_name,
      added_price: product.price,
      notify_on_sale: true,
      notify_on_stock: true,
    });

    return wishlistItem;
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

  async toggleWishlist(userId, productId) {
    const isInWishlist = await this.isInWishlist(userId, productId);
    
    if (isInWishlist) {
      return this.removeFromWishlist(userId, productId);
    } else {
      return this.addToWishlist(userId, productId);
    }
  }

  async getWishlist(userId) {
    const items = await base44.entities.Wishlist.filter(
      { user_id: userId },
      '-created_date'
    );

    // Atualizar preços atuais
    const enriched = await Promise.all(items.map(async item => {
      const products = await base44.entities.StoreItem.filter({ id: item.product_id });
      const product = products[0];

      if (product) {
        // Atualizar preço no wishlist se mudou
        if (product.price !== item.product_price) {
          await base44.entities.Wishlist.update(item.id, {
            product_price: product.price,
            price_change: product.price - item.added_price,
            price_change_percent: item.added_price > 0 
              ? ((product.price - item.added_price) / item.added_price) * 100 
              : 0,
          });
        }

        return {
          ...item,
          product,
          current_price: product.price,
          is_available: product.is_available,
          in_stock: (product.stock || 0) > 0,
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

  // ============== NOTIFICATIONS ==============

  async checkStockAlerts() {
    // Buscar todos wishlist items com notify_on_stock = true
    const items = await base44.entities.Wishlist.filter({
      notify_on_stock: true,
    });

    for (const item of items) {
      const products = await base44.entities.StoreItem.filter({ id: item.product_id });
      const product = products[0];

      if (!product) continue;

      // Se produto voltou ao estoque, notificar
      if (product.is_available && (product.stock || 0) > 0) {
        // Verificar se já foi notificado sobre este restock
        if (!item.notified_stock_at || 
            new Date(product.updated_date) > new Date(item.notified_stock_at)) {
          
          await NotificationService.create(item.user_id, {
            type: 'store',
            title: '🔔 Produto Disponível!',
            message: `"${product.name}" voltou ao estoque!`,
            icon: 'Package',
            priority: 'normal',
            actionUrl: '/FanStore',
          });

          await base44.entities.Wishlist.update(item.id, {
            notified_stock_at: new Date().toISOString(),
          });
        }
      }
    }

    return { success: true };
  }

  async checkPriceAlerts() {
    // Buscar todos wishlist items com notify_on_sale = true
    const items = await base44.entities.Wishlist.filter({
      notify_on_sale: true,
    });

    for (const item of items) {
      const products = await base44.entities.StoreItem.filter({ id: item.product_id });
      const product = products[0];

      if (!product) continue;

      // Se preço caiu significativamente (>10% ou promoção ativa)
      const priceDropPercent = item.added_price > 0 
        ? ((item.added_price - product.price) / item.added_price) * 100 
        : 0;

      if (priceDropPercent > 10 || product.discount_percentage > 0) {
        // Verificar se já foi notificado sobre esta queda
        if (!item.notified_sale_at || 
            new Date(product.updated_date) > new Date(item.notified_sale_at)) {
          
          await NotificationService.create(item.user_id, {
            type: 'store',
            title: '💰 Promoção!',
            message: `"${product.name}" está com ${product.discount_percentage || Math.floor(priceDropPercent)}% de desconto!`,
            icon: 'Tag',
            priority: 'normal',
            actionUrl: '/FanStore',
          });

          await base44.entities.Wishlist.update(item.id, {
            notified_sale_at: new Date().toISOString(),
          });
        }
      }
    }

    return { success: true };
  }

  // ============== STATS ==============

  async getWishlistStats(userId) {
    const items = await this.getWishlist(userId);

    const available = items.filter(i => i.is_available && i.in_stock);
    const onSale = items.filter(i => i.product?.discount_percentage > 0);
    const totalValue = items.reduce((sum, i) => sum + (i.current_price || 0), 0);
    const totalSavings = items.reduce((sum, i) => {
      if (i.product?.discount_percentage > 0) {
        return sum + (i.product.original_price - i.product.price);
      }
      return sum;
    }, 0);

    return {
      total: items.length,
      available: available.length,
      onSale: onSale.length,
      totalValue,
      totalSavings,
    };
  }

  async getPopularWishlistItems(limit = 10) {
    const allItems = await base44.entities.Wishlist.list();

    // Contar por produto
    const productCounts = {};
    allItems.forEach(item => {
      productCounts[item.product_id] = (productCounts[item.product_id] || 0) + 1;
    });

    // Ordenar e pegar top
    const sorted = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    // Buscar dados dos produtos
    const topProducts = await Promise.all(
      sorted.map(async ([productId, count]) => {
        const products = await base44.entities.StoreItem.filter({ id: productId });
        return {
          product: products[0],
          wishlistCount: count,
        };
      })
    );

    return topProducts.filter(p => p.product);
  }
}

export const wishlistService = new WishlistServiceClass();
export default wishlistService;