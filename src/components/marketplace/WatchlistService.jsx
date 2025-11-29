/**
 * WatchlistService - Gerencia lista de favoritos/watchlist de NFTs
 * Com alertas de preço e tracking
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

class WatchlistServiceClass {
  // Adicionar NFT à watchlist
  async addToWatchlist(userId, token, options = {}) {
    // Check if already in watchlist
    const existing = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: token.id,
    });

    if (existing.length > 0) {
      return { success: false, error: 'NFT já está na sua watchlist' };
    }

    const watchlistItem = await base44.entities.NFTWatchlist.create({
      user_id: userId,
      token_id: token.id,
      token_name: token.name,
      token_image: token.image_url,
      token_rarity: token.rarity,
      collection_id: token.collection_id,
      collection_name: token.collection,
      price_when_added: token.price || 0,
      target_price: options.target_price || null,
      alert_enabled: options.alert_enabled ?? true,
      alert_type: options.alert_type || 'below',
      notes: options.notes || '',
    });

    return { success: true, item: watchlistItem };
  }

  // Remover da watchlist
  async removeFromWatchlist(userId, tokenId) {
    const items = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });

    if (items.length === 0) {
      return { success: false, error: 'NFT não encontrado na watchlist' };
    }

    await base44.entities.NFTWatchlist.delete(items[0].id);
    return { success: true };
  }

  // Verificar se está na watchlist
  async isInWatchlist(userId, tokenId) {
    const items = await base44.entities.NFTWatchlist.filter({
      user_id: userId,
      token_id: tokenId,
    });
    return items.length > 0;
  }

  // Obter watchlist do usuário
  async getUserWatchlist(userId) {
    const items = await base44.entities.NFTWatchlist.filter(
      { user_id: userId },
      '-created_date'
    );

    // Enrich with current prices
    const tokenIds = items.map(i => i.token_id);
    const tokens = await Promise.all(
      tokenIds.map(id => base44.entities.JestToken.filter({ id }).then(t => t[0]))
    );

    const tokenMap = {};
    tokens.filter(t => t).forEach(t => { tokenMap[t.id] = t; });

    return items.map(item => ({
      ...item,
      current_price: tokenMap[item.token_id]?.price || 0,
      is_listed: tokenMap[item.token_id]?.is_listed || false,
      price_change: tokenMap[item.token_id]?.price 
        ? tokenMap[item.token_id].price - (item.price_when_added || 0)
        : 0,
    }));
  }

  // Atualizar configurações de alerta
  async updateAlertSettings(itemId, settings) {
    await base44.entities.NFTWatchlist.update(itemId, {
      target_price: settings.target_price,
      alert_enabled: settings.alert_enabled,
      alert_type: settings.alert_type,
    });
    return { success: true };
  }

  // Verificar e enviar alertas de preço (chamado quando preço muda)
  async checkPriceAlerts(tokenId, newPrice) {
    const watchlistItems = await base44.entities.NFTWatchlist.filter({
      token_id: tokenId,
      alert_enabled: true,
    });

    for (const item of watchlistItems) {
      let shouldAlert = false;
      let alertMessage = '';

      if (item.target_price) {
        if (item.alert_type === 'below' && newPrice <= item.target_price) {
          shouldAlert = true;
          alertMessage = `${item.token_name} caiu para ${newPrice} JC (seu alvo: ${item.target_price} JC)`;
        } else if (item.alert_type === 'above' && newPrice >= item.target_price) {
          shouldAlert = true;
          alertMessage = `${item.token_name} subiu para ${newPrice} JC (seu alvo: ${item.target_price} JC)`;
        }
      }

      if (item.alert_type === 'any_change') {
        const priceChange = newPrice - (item.price_when_added || 0);
        const percentChange = item.price_when_added ? (priceChange / item.price_when_added * 100).toFixed(1) : 0;
        shouldAlert = true;
        alertMessage = `${item.token_name} mudou de preço: ${newPrice} JC (${priceChange >= 0 ? '+' : ''}${percentChange}%)`;
      }

      if (shouldAlert) {
        await NotificationService.create(item.user_id, {
          type: 'info',
          title: '📊 Alerta de Preço',
          message: alertMessage,
          icon: 'TrendingUp',
          color: 'amber',
          action_url: `/marketplace?token=${tokenId}`,
          entity_type: 'JestToken',
          entity_id: tokenId,
        });
      }
    }
  }

  // Obter estatísticas da watchlist
  async getWatchlistStats(userId) {
    const items = await this.getUserWatchlist(userId);

    return {
      total: items.length,
      listed: items.filter(i => i.is_listed).length,
      priceUp: items.filter(i => i.price_change > 0).length,
      priceDown: items.filter(i => i.price_change < 0).length,
      totalValueWhenAdded: items.reduce((sum, i) => sum + (i.price_when_added || 0), 0),
      totalCurrentValue: items.reduce((sum, i) => sum + (i.current_price || 0), 0),
    };
  }
}

export const watchlistService = new WatchlistServiceClass();
export default watchlistService;