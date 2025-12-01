/**
 * NFTTransferHistoryService - Histórico completo de transferências de NFTs
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";

class NFTTransferHistoryServiceClass {
  // ============== TRANSFER TRACKING ==============

  async recordTransfer(tokenId, data) {
    const {
      fromUserId,
      fromUserName,
      toUserId,
      toUserName,
      transferType, // 'sale', 'gift', 'transfer', 'mint', 'burn', 'stake', 'unstake'
      price = 0,
      listingId = null,
      offerId = null,
    } = data;

    // Buscar NFT
    const nfts = await base44.entities.JestToken.filter({ id: tokenId });
    const nft = nfts[0];

    if (!nft) {
      throw new Error('NFT não encontrado');
    }

    // Criar registro de transferência
    const transfer = await base44.entities.NFTTransferHistory.create({
      token_id: tokenId,
      token_name: nft.name,
      token_image: nft.image_url,
      token_rarity: nft.rarity,
      collection_id: nft.collection_id,
      from_user_id: fromUserId,
      from_user_name: fromUserName,
      to_user_id: toUserId,
      to_user_name: toUserName,
      transfer_type: transferType,
      price,
      listing_id: listingId,
      offer_id: offerId,
    });

    return transfer;
  }

  async getTokenHistory(tokenId) {
    return base44.entities.NFTTransferHistory.filter(
      { token_id: tokenId },
      '-created_date'
    );
  }

  async getUserTransferHistory(userId, options = {}) {
    const { transferType, limit = 100 } = options;

    // Buscar transferências onde o usuário foi remetente ou destinatário
    const allTransfers = await base44.entities.NFTTransferHistory.list('-created_date', 500);

    let userTransfers = allTransfers.filter(t => 
      t.from_user_id === userId || t.to_user_id === userId
    );

    if (transferType) {
      userTransfers = userTransfers.filter(t => t.transfer_type === transferType);
    }

    return userTransfers.slice(0, limit);
  }

  async getCollectionTransferHistory(collectionId) {
    return base44.entities.NFTTransferHistory.filter(
      { collection_id: collectionId },
      '-created_date',
      200
    );
  }

  // ============== STATS ==============

  async getTokenTransferStats(tokenId) {
    const history = await this.getTokenHistory(tokenId);

    const sales = history.filter(h => h.transfer_type === 'sale');
    const totalVolume = sales.reduce((sum, s) => sum + (s.price || 0), 0);
    const avgSalePrice = sales.length > 0 ? totalVolume / sales.length : 0;
    const highestSale = sales.length > 0 ? Math.max(...sales.map(s => s.price || 0)) : 0;

    return {
      totalTransfers: history.length,
      totalSales: sales.length,
      totalVolume,
      avgSalePrice,
      highestSale,
      uniqueOwners: new Set(history.map(h => h.to_user_id)).size + 1, // +1 for minter
      lastTransfer: history[0] || null,
    };
  }

  async getCollectionStats(collectionId) {
    const history = await this.getCollectionTransferHistory(collectionId);

    const sales = history.filter(h => h.transfer_type === 'sale');
    const totalVolume = sales.reduce((sum, s) => sum + (s.price || 0), 0);
    const floorPrice = sales.length > 0 ? Math.min(...sales.map(s => s.price || 0).filter(p => p > 0)) : 0;

    return {
      totalTransfers: history.length,
      totalSales: sales.length,
      totalVolume,
      floorPrice,
      uniqueTraders: new Set([
        ...history.map(h => h.from_user_id),
        ...history.map(h => h.to_user_id),
      ]).size,
    };
  }

  async getUserStats(userId) {
    const history = await this.getUserTransferHistory(userId);

    const bought = history.filter(h => h.to_user_id === userId && h.transfer_type === 'sale');
    const sold = history.filter(h => h.from_user_id === userId && h.transfer_type === 'sale');

    return {
      totalTransfers: history.length,
      totalBought: bought.length,
      totalSold: sold.length,
      totalSpent: bought.reduce((sum, t) => sum + (t.price || 0), 0),
      totalEarned: sold.reduce((sum, t) => sum + (t.price || 0), 0),
      uniqueTokens: new Set(history.map(h => h.token_id)).size,
    };
  }
}

export const nftTransferHistoryService = new NFTTransferHistoryServiceClass();
export default nftTransferHistoryService;