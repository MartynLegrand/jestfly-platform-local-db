/**
 * NFTHistoryService - Gerencia histórico/provenance de NFTs
 * Rastreia todas as transferências e vendas
 */

import { base44 } from "@/api/base44Client";

class NFTHistoryServiceClass {
  // Registrar transferência
  async recordTransfer(tokenId, data) {
    const token = (await base44.entities.JestToken.filter({ id: tokenId }))[0];
    if (!token) throw new Error('Token não encontrado');

    const history = await base44.entities.NFTTransferHistory.create({
      token_id: tokenId,
      token_name: token.name,
      from_user_id: data.from_user_id,
      from_user_name: data.from_user_name,
      to_user_id: data.to_user_id,
      to_user_name: data.to_user_name,
      transfer_type: data.transfer_type,
      price: data.price || null,
      transaction_id: data.transaction_id || null,
      listing_id: data.listing_id || null,
      is_on_chain: data.is_on_chain || false,
      block_number: data.block_number || null,
      tx_hash: data.tx_hash || null,
    });

    // Update token transfer count
    await base44.entities.JestToken.update(tokenId, {
      transfers_count: (token.transfers_count || 0) + 1,
      last_sale_price: data.price || token.last_sale_price,
      last_sale_date: data.price ? new Date().toISOString() : token.last_sale_date,
    });

    return history;
  }

  // Obter histórico de um NFT
  async getTokenHistory(tokenId) {
    const history = await base44.entities.NFTTransferHistory.filter(
      { token_id: tokenId },
      '-created_date'
    );

    return history;
  }

  // Obter provenance (cadeia de proprietários)
  async getProvenance(tokenId) {
    const history = await this.getTokenHistory(tokenId);
    
    // Build ownership chain
    const owners = [];
    let currentOwner = null;

    // Start from oldest (mint) to newest
    const sorted = [...history].sort((a, b) => 
      new Date(a.created_date) - new Date(b.created_date)
    );

    for (const transfer of sorted) {
      if (transfer.transfer_type === 'mint') {
        owners.push({
          user_id: transfer.to_user_id,
          user_name: transfer.to_user_name,
          acquired_via: 'mint',
          acquired_at: transfer.created_date,
          price: null,
        });
      } else {
        owners.push({
          user_id: transfer.to_user_id,
          user_name: transfer.to_user_name,
          acquired_via: transfer.transfer_type,
          acquired_at: transfer.created_date,
          price: transfer.price,
          from_user: transfer.from_user_name,
        });
      }
      currentOwner = transfer.to_user_id;
    }

    return {
      tokenId,
      totalTransfers: history.length,
      owners: owners.reverse(), // Most recent first
      currentOwner,
      mintedAt: sorted[0]?.created_date,
      originalMinter: sorted[0]?.to_user_name,
    };
  }

  // Obter histórico de vendas (apenas transações com preço)
  async getSalesHistory(tokenId) {
    const history = await base44.entities.NFTTransferHistory.filter({
      token_id: tokenId,
    });

    return history
      .filter(h => h.price && h.price > 0)
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
  }

  // Obter estatísticas de preço
  async getPriceStats(tokenId) {
    const sales = await this.getSalesHistory(tokenId);

    if (sales.length === 0) {
      return {
        totalSales: 0,
        averagePrice: 0,
        highestPrice: 0,
        lowestPrice: 0,
        totalVolume: 0,
        priceChange: 0,
      };
    }

    const prices = sales.map(s => s.price);
    const totalVolume = prices.reduce((sum, p) => sum + p, 0);

    return {
      totalSales: sales.length,
      averagePrice: Math.round(totalVolume / sales.length),
      highestPrice: Math.max(...prices),
      lowestPrice: Math.min(...prices),
      totalVolume,
      lastSalePrice: sales[0]?.price || 0,
      firstSalePrice: sales[sales.length - 1]?.price || 0,
      priceChange: sales.length >= 2 
        ? sales[0].price - sales[sales.length - 1].price 
        : 0,
    };
  }

  // Obter atividade recente de um usuário
  async getUserActivity(userId, limit = 50) {
    const sent = await base44.entities.NFTTransferHistory.filter(
      { from_user_id: userId },
      '-created_date',
      limit
    );

    const received = await base44.entities.NFTTransferHistory.filter(
      { to_user_id: userId },
      '-created_date',
      limit
    );

    // Merge and sort
    const all = [...sent, ...received]
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, limit);

    return all.map(h => ({
      ...h,
      direction: h.to_user_id === userId ? 'received' : 'sent',
    }));
  }

  // Obter atividade recente da plataforma
  async getRecentActivity(limit = 20) {
    return base44.entities.NFTTransferHistory.list('-created_date', limit);
  }
}

export const nftHistoryService = new NFTHistoryServiceClass();
export default nftHistoryService;