/**
 * NFTWatchlistService - Serviço de watchlist de NFTs
 * Acompanhamento, alertas de preço, notificações
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";

class NFTWatchlistServiceClass {
  // ============== WATCHLIST CRUD ==============

  async addToWatchlist(userId, tokenId, options = {}) {
    const { priceAlert, notifyOnSale, notifyOnTransfer } = options;

    // Verificar se já está na watchlist
    const existing = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });

    if (existing.length > 0) {
      throw new Error('NFT já está na sua watchlist');
    }

    // Buscar informações do NFT
    const nfts = await base44.entities.JestToken.filter({ id: tokenId });
    const nft = nfts[0];

    if (!nft) {
      throw new Error('NFT não encontrado');
    }

    const watchlistItem = await base44.entities.NFTWatchlist.create({
      user_id: userId,
      token_id: tokenId,
      token_name: nft.name,
      token_image: nft.image_url,
      token_rarity: nft.rarity,
      collection_id: nft.collection_id,
      collection_name: nft.collection,
      artist_id: nft.artist_id,
      artist_name: nft.artist_name,
      added_price: nft.price || 0,
      current_price: nft.price || 0,
      price_alert_below: priceAlert?.below || null,
      price_alert_above: priceAlert?.above || null,
      notify_on_sale: notifyOnSale !== false,
      notify_on_transfer: notifyOnTransfer !== false,
      notify_on_price_change: true,
    });

    return watchlistItem;
  }

  async removeFromWatchlist(userId, tokenId) {
    const items = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });

    if (items.length === 0) {
      throw new Error('NFT não está na watchlist');
    }

    await base44.entities.NFTWatchlist.delete(items[0].id);

    return { success: true };
  }

  async updateWatchlistItem(watchlistItemId, userId, updates) {
    const item = await base44.entities.NFTWatchlist.get(watchlistItemId);
    
    if (!item) throw new Error('Item não encontrado');
    if (item.user_id !== userId) throw new Error('Sem permissão');

    await base44.entities.NFTWatchlist.update(watchlistItemId, updates);

    return { success: true };
  }

  async getWatchlist(userId) {
    const items = await base44.entities.NFTWatchlist.filter(
      { user_id: userId },
      '-created_date'
    );

    // Atualizar preços atuais
    const enriched = await Promise.all(items.map(async item => {
      const nfts = await base44.entities.JestToken.filter({ id: item.token_id });
      const nft = nfts[0];
      
      if (nft) {
        // Atualizar preço no watchlist se mudou
        if (nft.price !== item.current_price) {
          await base44.entities.NFTWatchlist.update(item.id, {
            current_price: nft.price || 0,
            price_change: (nft.price || 0) - item.added_price,
            price_change_percent: item.added_price > 0 
              ? (((nft.price || 0) - item.added_price) / item.added_price) * 100 
              : 0,
          });
        }

        return {
          ...item,
          current_price: nft.price || 0,
          is_listed: nft.is_listed,
          is_staked: nft.is_staked,
          owner_id: nft.owner_id,
          owner_name: nft.owner_name,
          nft,
        };
      }

      return item;
    }));

    return enriched;
  }

  async isInWatchlist(userId, tokenId) {
    const items = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });
    return items.length > 0;
  }

  async getWatchlistCount(userId) {
    const items = await base44.entities.NFTWatchlist.filter({ user_id: userId });
    return items.length;
  }

  // ============== PRICE ALERTS ==============

  async setPriceAlert(userId, tokenId, alertType, price) {
    const items = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });

    if (items.length === 0) {
      // Adicionar à watchlist primeiro
      await this.addToWatchlist(userId, tokenId, {
        priceAlert: alertType === 'below' ? { below: price } : { above: price },
      });
    } else {
      const updates = alertType === 'below' 
        ? { price_alert_below: price }
        : { price_alert_above: price };
      
      await base44.entities.NFTWatchlist.update(items[0].id, updates);
    }

    return { success: true };
  }

  async removePriceAlert(userId, tokenId, alertType) {
    const items = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });

    if (items.length === 0) {
      throw new Error('NFT não está na watchlist');
    }

    const updates = alertType === 'below'
      ? { price_alert_below: null }
      : { price_alert_above: null };

    await base44.entities.NFTWatchlist.update(items[0].id, updates);

    return { success: true };
  }

  async checkPriceAlerts(tokenId, newPrice) {
    // Buscar todos os watchlist items para este token
    const items = await base44.entities.NFTWatchlist.filter({ token_id: tokenId });

    for (const item of items) {
      // Verificar alerta de preço abaixo
      if (item.price_alert_below && newPrice <= item.price_alert_below) {
        await NotificationService.create(item.user_id, {
          type: 'nft',
          title: '📉 Alerta de Preço!',
          message: `${item.token_name} está agora a ${newPrice} JC (abaixo de ${item.price_alert_below} JC)`,
          icon: 'TrendingDown',
          priority: 'high',
          actionUrl: '/nft-marketplace',
        });
      }

      // Verificar alerta de preço acima
      if (item.price_alert_above && newPrice >= item.price_alert_above) {
        await NotificationService.create(item.user_id, {
          type: 'nft',
          title: '📈 Alerta de Preço!',
          message: `${item.token_name} está agora a ${newPrice} JC (acima de ${item.price_alert_above} JC)`,
          icon: 'TrendingUp',
          priority: 'high',
          actionUrl: '/nft-marketplace',
        });
      }
    }

    return { success: true };
  }

  // ============== STATS ==============

  async getWatchlistStats(userId) {
    const items = await this.getWatchlist(userId);

    const totalValue = items.reduce((sum, i) => sum + (i.current_price || 0), 0);
    const totalChange = items.reduce((sum, i) => sum + ((i.current_price || 0) - i.added_price), 0);

    return {
      total: items.length,
      totalValue,
      totalChange,
      avgChange: items.length > 0 ? totalChange / items.length : 0,
      listed: items.filter(i => i.is_listed).length,
      staked: items.filter(i => i.is_staked).length,
    };
  }
}

export const nftWatchlistService = new NFTWatchlistServiceClass();
export default nftWatchlistService;