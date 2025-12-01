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

    const existing = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });

    if (existing.length > 0) {
      throw new Error('NFT já está na sua watchlist');
    }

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

    const enriched = await Promise.all(items.map(async item => {
      const nfts = await base44.entities.JestToken.filter({ id: item.token_id });
      const nft = nfts[0];
      
      if (nft) {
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

  async checkPriceAlerts(tokenId, newPrice) {
    const items = await base44.entities.NFTWatchlist.filter({ token_id: tokenId });

    for (const item of items) {
      if (item.price_alert_below && newPrice <= item.price_alert_below) {
        await NotificationService.create(item.user_id, {
          type: 'nft',
          title: '📉 Alerta de Preço!',
          message: `${item.token_name} está agora a ${newPrice} JC (abaixo de ${item.price_alert_below} JC)`,
          icon: 'TrendingDown',
          priority: 'high',
        });
      }

      if (item.price_alert_above && newPrice >= item.price_alert_above) {
        await NotificationService.create(item.user_id, {
          type: 'nft',
          title: '📈 Alerta de Preço!',
          message: `${item.token_name} está agora a ${newPrice} JC (acima de ${item.price_alert_above} JC)`,
          icon: 'TrendingUp',
          priority: 'high',
        });
      }
    }
  }

  async notifyOnSale(tokenId) {
    const items = await base44.entities.NFTWatchlist.filter({
      token_id: tokenId,
      notify_on_sale: true,
    });

    const nfts = await base44.entities.JestToken.filter({ id: tokenId });
    const nft = nfts[0];

    for (const item of items) {
      await NotificationService.create(item.user_id, {
        type: 'nft',
        title: '🔔 NFT à Venda!',
        message: `${nft.name} que você acompanha foi listado por ${nft.price} JC`,
        icon: 'ShoppingBag',
        priority: 'normal',
      });
    }
  }

  async notifyOnTransfer(tokenId, fromUserId, toUserId) {
    const items = await base44.entities.NFTWatchlist.filter({
      token_id: tokenId,
      notify_on_transfer: true,
    });

    const nfts = await base44.entities.JestToken.filter({ id: tokenId });
    const nft = nfts[0];

    for (const item of items) {
      if (item.user_id !== fromUserId && item.user_id !== toUserId) {
        await NotificationService.create(item.user_id, {
          type: 'nft',
          title: '🔄 NFT Transferido',
          message: `${nft.name} mudou de dono`,
          icon: 'RefreshCw',
          priority: 'low',
        });
      }
    }
  }
}

export const nftWatchlistService = new NFTWatchlistServiceClass();
export default nftWatchlistService;