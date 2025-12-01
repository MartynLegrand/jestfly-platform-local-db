/**
 * NFTTransferHistoryService - Histórico de transferências de NFTs
 * Rastreamento completo de ownership, vendas, transfers
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";

class NFTTransferHistoryServiceClass {
  
  async recordTransfer(tokenId, data) {
    const {
      fromUserId,
      fromUserName,
      toUserId,
      toUserName,
      transferType, // 'sale', 'transfer', 'mint'
      price,
      listingId,
    } = data;

    const nfts = await base44.entities.JestToken.filter({ id: tokenId });
    const nft = nfts[0];

    const record = await base44.entities.NFTTransferHistory.create({
      token_id: tokenId,
      token_name: nft?.name,
      token_image: nft?.image_url,
      from_user_id: fromUserId,
      from_user_name: fromUserName,
      to_user_id: toUserId,
      to_user_name: toUserName,
      transfer_type: transferType,
      price: price || 0,
      listing_id: listingId,
      transaction_hash: null, // Para Web3 futuro
    });

    return record;
  }

  async getTokenHistory(tokenId, limit = 50) {
    return base44.entities.NFTTransferHistory.filter(
      { token_id: tokenId },
      '-created_date',
      limit
    );
  }

  async getUserTransferHistory(userId, limit = 50) {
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

    const combined = [...sent, ...received].sort((a, b) => 
      new Date(b.created_date) - new Date(a.created_date)
    );

    return combined.slice(0, limit);
  }

  async getMarketplaceHistory(options = {}) {
    const { transferType, limit = 100 } = options;

    let query = {};
    if (transferType) query.transfer_type = transferType;

    return base44.entities.NFTTransferHistory.filter(query, '-created_date', limit);
  }

  async getSalesVolume(period = 'all') {
    const transfers = await base44.entities.NFTTransferHistory.filter({
      transfer_type: 'sale',
    });

    let filtered = transfers;
    if (period !== 'all') {
      const now = new Date();
      let cutoff;
      
      if (period === 'day') {
        cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      } else if (period === 'week') {
        cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (period === 'month') {
        cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      filtered = transfers.filter(t => new Date(t.created_date) > cutoff);
    }

    const volume = filtered.reduce((sum, t) => sum + (t.price || 0), 0);
    
    return {
      volume,
      count: filtered.length,
      avgPrice: filtered.length > 0 ? volume / filtered.length : 0,
    };
  }
}

export const nftTransferHistoryService = new NFTTransferHistoryServiceClass();
export default nftTransferHistoryService;