/**
 * NFTService - Serviço completo de NFTs
 * Mint, transfer, royalties, metadata, collections
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/notifications/NotificationService";
import { ActivityService } from "@/components/activity/ActivityService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

// Mint costs by rarity
const MINT_COSTS = {
  common: 50,
  uncommon: 100,
  rare: 200,
  epic: 500,
  legendary: 1000,
  mythic: 2500,
};

// Default royalty percentage
const DEFAULT_ROYALTY = 5;

class NFTServiceClass {

  // ============== MINTING ==============

  async mintNFT(artistId, data) {
    const {
      name,
      description,
      imageUrl,
      animationUrl,
      rarity = 'common',
      tokenType = 'collectible',
      collectionId,
      collectionName,
      editions = 1,
      price = 0,
      attributes = [],
      royaltyPercentage = DEFAULT_ROYALTY,
      cardTemplate,
      cardConfig,
    } = data;

    // Validar
    if (!name || !imageUrl) {
      throw new Error('Nome e imagem são obrigatórios');
    }

    // Calcular custo do mint
    const mintCost = MINT_COSTS[rarity] * editions;

    // Verificar saldo do artista
    const wallet = await walletService.getOrCreateWallet(artistId);
    if ((wallet.jestcoin_balance || 0) < mintCost) {
      throw new Error(`Saldo insuficiente. Custo: ${mintCost} JC`);
    }

    // Buscar perfil do artista
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const artistProfile = profiles[0];

    // Deduzir custo
    await walletService.deductBalance(artistId, mintCost, 'nft_mint', `Mint: ${name}`);

    // Criar NFT(s)
    const mintedNFTs = [];
    
    for (let i = 1; i <= editions; i++) {
      const nft = await base44.entities.JestToken.create({
        name: editions > 1 ? `${name} #${i}` : name,
        description,
        image_url: imageUrl,
        animation_url: animationUrl,
        artist_id: artistId,
        artist_name: artistProfile?.display_name || artistId.split('@')[0],
        artist_avatar: artistProfile?.avatar_url,
        owner_id: artistId,
        owner_name: artistProfile?.display_name || artistId.split('@')[0],
        collection_id: collectionId,
        collection: collectionName,
        token_type: tokenType,
        rarity,
        edition: i,
        total_editions: editions,
        price,
        original_price: price,
        is_listed: false,
        is_staked: false,
        attributes,
        royalty_percentage: royaltyPercentage,
        views_count: 0,
        likes_count: 0,
        transfers_count: 0,
        card_template: cardTemplate,
        card_config: cardConfig,
      });
      
      mintedNFTs.push(nft);
    }

    // Atualizar wallet com NFTs
    for (const nft of mintedNFTs) {
      await walletService.addNFTToWallet(artistId, nft.id);
    }

    // Atualizar coleção se existir
    if (collectionId) {
      await this._updateCollectionStats(collectionId);
    }

    // Log activity
    await ActivityService.log(artistId, 'nft_mint', {
      userProfile: artistProfile,
      targetType: 'nft',
      targetId: mintedNFTs[0].id,
      targetName: name,
      targetImage: imageUrl,
      metadata: { rarity, editions, mintCost },
    });

    // Award XP
    await gamificationEngine.awardXP(artistId, 50, 'nft_mint', `Mintou ${name}`);
    await gamificationEngine.trackAction(artistId, 'nft_mint');

    // Check achievements
    await this._checkMintAchievements(artistId);

    return { success: true, nfts: mintedNFTs, mintCost };
  }

  // ============== TRANSFERS ==============

  async transferNFT(fromUserId, toUserId, nftId) {
    // Buscar NFT
    const nfts = await base44.entities.JestToken.filter({ id: nftId });
    const nft = nfts[0];

    if (!nft) throw new Error('NFT não encontrado');
    if (nft.owner_id !== fromUserId) throw new Error('Você não é dono deste NFT');
    if (nft.is_listed) throw new Error('NFT está listado. Cancele o listing primeiro.');
    if (nft.is_staked) throw new Error('NFT está em stake. Retire o stake primeiro.');

    // Buscar perfis
    const [fromProfiles, toProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: fromUserId }),
      base44.entities.Profile.filter({ created_by: toUserId }),
    ]);
    const fromProfile = fromProfiles[0];
    const toProfile = toProfiles[0];

    // Atualizar NFT
    await base44.entities.JestToken.update(nftId, {
      owner_id: toUserId,
      owner_name: toProfile?.display_name || toUserId.split('@')[0],
      transfers_count: (nft.transfers_count || 0) + 1,
    });

    // Atualizar wallets
    await walletService.removeNFTFromWallet(fromUserId, nftId);
    await walletService.addNFTToWallet(toUserId, nftId);

    // Registrar no histórico
    const { nftTransferHistoryService } = await import('@/components/services/NFTTransferHistoryService');
    await nftTransferHistoryService.recordTransfer(nftId, {
      fromUserId,
      fromUserName: fromProfile?.display_name || fromUserId.split('@')[0],
      toUserId,
      toUserName: toProfile?.display_name || toUserId.split('@')[0],
      transferType: 'transfer',
      price: 0,
    });

    // Log activity
    await ActivityService.log(fromUserId, 'nft_transfer', {
      userProfile: fromProfile,
      targetType: 'nft',
      targetId: nftId,
      targetName: nft.name,
      targetImage: nft.image_url,
      targetUserId: toUserId,
      targetUserName: toProfile?.display_name,
    });

    // Notificar destinatário
    await NotificationService.create(toUserId, {
      type: 'nft',
      title: '🎁 NFT Recebido!',
      message: `${fromProfile?.display_name || 'Alguém'} te enviou "${nft.name}"`,
      icon: 'Gift',
      color: 'purple',
      sender_id: fromUserId,
      sender_name: fromProfile?.display_name,
      sender_avatar: fromProfile?.avatar_url,
    });

    return { success: true };
  }

  async burnNFT(userId, nftId) {
    const nfts = await base44.entities.JestToken.filter({ id: nftId });
    const nft = nfts[0];

    if (!nft) throw new Error('NFT não encontrado');
    if (nft.owner_id !== userId) throw new Error('Você não é dono deste NFT');
    if (nft.is_listed) throw new Error('NFT está listado');
    if (nft.is_staked) throw new Error('NFT está em stake');

    // Remover da wallet
    await walletService.removeNFTFromWallet(userId, nftId);

    // Deletar NFT
    await base44.entities.JestToken.delete(nftId);

    return { success: true };
  }

  // ============== COLLECTIONS ==============

  async createCollection(artistId, data) {
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const profile = profiles[0];

    const collection = await base44.entities.NFTCollection.create({
      name: data.name,
      description: data.description,
      artist_id: artistId,
      artist_name: profile?.display_name || artistId.split('@')[0],
      cover_image: data.coverImage,
      total_items: 0,
      floor_price: 0,
      category: data.category || 'collectibles',
      completion_bonus: data.completionBonus || 0,
      status: 'active',
    });

    return collection;
  }

  async getCollections(options = {}) {
    const { artistId, category, status = 'active', limit = 50 } = options;

    let query = {};
    if (status) query.status = status;
    if (artistId) query.artist_id = artistId;
    if (category) query.category = category;

    return base44.entities.NFTCollection.filter(query, '-created_date', limit);
  }

  async getCollectionNFTs(collectionId) {
    return base44.entities.JestToken.filter({ collection_id: collectionId }, '-created_date', 100);
  }

  async _updateCollectionStats(collectionId) {
    const nfts = await this.getCollectionNFTs(collectionId);
    
    const listedNFTs = nfts.filter(n => n.is_listed && n.price > 0);
    const floorPrice = listedNFTs.length > 0 
      ? Math.min(...listedNFTs.map(n => n.price))
      : 0;

    await base44.entities.NFTCollection.update(collectionId, {
      total_items: nfts.length,
      floor_price: floorPrice,
    });
  }

  // ============== QUERIES ==============

  async getNFT(nftId) {
    const nfts = await base44.entities.JestToken.filter({ id: nftId });
    return nfts[0] || null;
  }

  async getUserNFTs(userId, options = {}) {
    const { includeStaked = true, includeListed = true } = options;
    
    let nfts = await base44.entities.JestToken.filter({ owner_id: userId }, '-created_date', 100);

    if (!includeStaked) {
      nfts = nfts.filter(n => !n.is_staked);
    }
    if (!includeListed) {
      nfts = nfts.filter(n => !n.is_listed);
    }

    return nfts;
  }

  async getArtistNFTs(artistId) {
    return base44.entities.JestToken.filter({ artist_id: artistId }, '-created_date', 200);
  }

  async getNFTsByRarity(rarity, limit = 50) {
    return base44.entities.JestToken.filter({ rarity }, '-created_date', limit);
  }

  async getRecentNFTs(limit = 20) {
    return base44.entities.JestToken.list('-created_date', limit);
  }

  async getTrendingNFTs(limit = 10) {
    const nfts = await base44.entities.JestToken.list('-views_count', 100);
    return nfts.slice(0, limit);
  }

  // ============== INTERACTIONS ==============

  async likeNFT(userId, nftId) {
    // Verificar se já curtiu (simplificado - poderia ter entidade separada)
    const nft = await this.getNFT(nftId);
    if (!nft) throw new Error('NFT não encontrado');

    await base44.entities.JestToken.update(nftId, {
      likes_count: (nft.likes_count || 0) + 1,
    });

    await gamificationEngine.trackAction(userId, 'interact_nft');

    return { success: true, newCount: (nft.likes_count || 0) + 1 };
  }

  async incrementViews(nftId) {
    const nft = await this.getNFT(nftId);
    if (nft) {
      await base44.entities.JestToken.update(nftId, {
        views_count: (nft.views_count || 0) + 1,
      });
    }
  }

  // ============== ROYALTIES ==============

  async calculateRoyalty(salePrice, nft) {
    const royaltyPercent = nft.royalty_percentage || DEFAULT_ROYALTY;
    return salePrice * (royaltyPercent / 100);
  }

  async getArtistRoyalties(artistId, period = 'all') {
    // Buscar todas as vendas de NFTs do artista
    const listings = await base44.entities.NFTListing.filter({
      status: 'sold',
    });

    // Filtrar por NFTs do artista
    const artistNFTs = await this.getArtistNFTs(artistId);
    const artistNFTIds = new Set(artistNFTs.map(n => n.id));

    const royaltySales = listings.filter(l => 
      artistNFTIds.has(l.token_id) && l.seller_id !== artistId
    );

    const totalRoyalties = royaltySales.reduce((sum, l) => 
      sum + (l.royalty_fee || 0), 0
    );

    return {
      totalRoyalties,
      salesCount: royaltySales.length,
      sales: royaltySales,
    };
  }

  // ============== METADATA ==============

  async updateNFTMetadata(userId, nftId, metadata) {
    const nft = await this.getNFT(nftId);
    
    if (!nft) throw new Error('NFT não encontrado');
    if (nft.artist_id !== userId) throw new Error('Apenas o artista pode editar metadata');

    await base44.entities.JestToken.update(nftId, {
      ...metadata,
    });

    return { success: true };
  }

  async updateCardConfig(userId, nftId, cardConfig) {
    const nft = await this.getNFT(nftId);
    
    if (!nft) throw new Error('NFT não encontrado');
    if (nft.artist_id !== userId) throw new Error('Apenas o artista pode editar');

    await base44.entities.JestToken.update(nftId, { card_config: cardConfig });

    return { success: true };
  }

  // ============== ACHIEVEMENTS ==============

  async _checkMintAchievements(userId) {
    const nfts = await this.getArtistNFTs(userId);
    
    // Primeiro NFT
    if (nfts.length === 1) {
      const achievements = await base44.entities.Achievement.filter({
        requirement_type: 'nft_created',
        requirement_value: 1,
      });
      if (achievements[0]) {
        await gamificationEngine.checkAchievement(userId, achievements[0].id);
      }
    }

    // 10 NFTs
    if (nfts.length >= 10) {
      const achievements = await base44.entities.Achievement.filter({
        requirement_type: 'nft_created',
        requirement_value: 10,
      });
      if (achievements[0]) {
        await gamificationEngine.checkAchievement(userId, achievements[0].id);
      }
    }

    // NFT raro
    const rareNFTs = nfts.filter(n => ['rare', 'epic', 'legendary', 'mythic'].includes(n.rarity));
    if (rareNFTs.length >= 1) {
      const achievements = await base44.entities.Achievement.filter({
        requirement_type: 'nft_rarity',
        category: 'nft',
      });
      for (const achievement of achievements) {
        await gamificationEngine.checkAchievement(userId, achievement.id);
      }
    }
  }

  // ============== STATS ==============

  async getArtistNFTStats(artistId) {
    const nfts = await this.getArtistNFTs(artistId);
    const listings = await base44.entities.NFTListing.filter({ seller_id: artistId, status: 'sold' });

    const totalMinted = nfts.length;
    const totalSold = listings.length;
    const totalVolume = listings.reduce((sum, l) => sum + (l.final_price || 0), 0);
    const totalRoyalties = listings.reduce((sum, l) => sum + (l.royalty_fee || 0), 0);

    const rarityBreakdown = {};
    nfts.forEach(n => {
      rarityBreakdown[n.rarity] = (rarityBreakdown[n.rarity] || 0) + 1;
    });

    return {
      totalMinted,
      totalSold,
      totalVolume,
      totalRoyalties,
      rarityBreakdown,
      avgPrice: totalSold > 0 ? totalVolume / totalSold : 0,
    };
  }

  async getPlatformNFTStats() {
    const [allNFTs, allListings, soldListings] = await Promise.all([
      base44.entities.JestToken.list(),
      base44.entities.NFTListing.filter({ status: 'active' }),
      base44.entities.NFTListing.filter({ status: 'sold' }),
    ]);

    return {
      totalNFTs: allNFTs.length,
      totalListed: allListings.length,
      totalSold: soldListings.length,
      totalVolume: soldListings.reduce((sum, l) => sum + (l.final_price || 0), 0),
    };
  }
}

export const NFTService = new NFTServiceClass();
export default NFTService;