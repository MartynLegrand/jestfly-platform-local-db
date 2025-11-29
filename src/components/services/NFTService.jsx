/**
 * NFTService - Serviço completo para gerenciamento de NFTs (JestTokens)
 */

import { base44 } from "@/api/base44Client";

class NFTServiceClass {
  
  // ============== MINTING ==============

  // Mint new NFT
  async mint(artistId, data) {
    // Buscar perfil do artista
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const artistProfile = profiles[0];

    // Criar o token
    const token = await base44.entities.JestToken.create({
      name: data.name,
      description: data.description,
      image_url: data.image_url,
      animation_url: data.animation_url || null,
      artist_id: artistId,
      artist_name: artistProfile?.display_name || artistId.split('@')[0],
      artist_avatar: artistProfile?.avatar_url,
      owner_id: artistId, // Artista é o owner inicial
      owner_name: artistProfile?.display_name,
      token_type: data.token_type || 'artwork',
      rarity: data.rarity || 'common',
      edition: data.edition || 1,
      total_editions: data.total_editions || 1,
      price: data.price || 0,
      original_price: data.price || 0,
      is_listed: false,
      is_staked: false,
      attributes: data.attributes || [],
      royalty_percentage: data.royalty_percentage || 5,
      views_count: 0,
      likes_count: 0,
      transfers_count: 0,
      card_template: data.card_template || 'basic',
      card_config: data.card_config || {},
      metadata: data.metadata || {},
    });

    // Adicionar à wallet do artista
    await this._addToWallet(artistId, token);

    // Criar activity
    await base44.entities.ActivityFeed.create({
      user_id: artistId,
      user_name: artistProfile?.display_name,
      user_avatar: artistProfile?.avatar_url,
      action: 'nft_mint',
      target_type: 'nft',
      target_id: token.id,
      target_name: token.name,
      target_image: token.image_url,
      metadata: { rarity: token.rarity, price: token.price },
    });

    return token;
  }

  // Mint multiple editions
  async mintEditions(artistId, data, quantity) {
    const tokens = [];
    for (let i = 1; i <= quantity; i++) {
      const token = await this.mint(artistId, {
        ...data,
        edition: i,
        total_editions: quantity,
      });
      tokens.push(token);
    }
    return tokens;
  }

  // ============== TRANSFER ==============

  // Transfer NFT
  async transfer(tokenId, fromUserId, toUserId, price = 0) {
    const tokens = await base44.entities.JestToken.filter({ id: tokenId });
    const token = tokens[0];

    if (!token) throw new Error('NFT não encontrado');
    if (token.owner_id !== fromUserId) throw new Error('Você não é dono deste NFT');
    if (token.is_staked) throw new Error('NFT está em stake');

    // Buscar perfis
    const fromProfiles = await base44.entities.Profile.filter({ created_by: fromUserId });
    const toProfiles = await base44.entities.Profile.filter({ created_by: toUserId });
    const toProfile = toProfiles[0];

    // Atualizar token
    await base44.entities.JestToken.update(tokenId, {
      owner_id: toUserId,
      owner_name: toProfile?.display_name || toUserId.split('@')[0],
      is_listed: false,
      listing_id: null,
      last_sale_price: price > 0 ? price : token.last_sale_price,
      last_sale_date: price > 0 ? new Date().toISOString() : token.last_sale_date,
      transfers_count: (token.transfers_count || 0) + 1,
    });

    // Atualizar wallets
    await this._removeFromWallet(fromUserId, token);
    await this._addToWallet(toUserId, token);

    // Processar royalties se for venda
    if (price > 0 && token.artist_id && token.artist_id !== fromUserId) {
      const royaltyAmount = Math.floor(price * (token.royalty_percentage || 5) / 100);
      if (royaltyAmount > 0) {
        await this._payRoyalty(token.artist_id, royaltyAmount, token.name);
      }
    }

    // Criar activities
    await base44.entities.ActivityFeed.create({
      user_id: toUserId,
      action: 'nft_purchase',
      target_type: 'nft',
      target_id: tokenId,
      target_name: token.name,
      target_image: token.image_url,
      target_user_id: fromUserId,
      metadata: { price, rarity: token.rarity },
    });

    return { success: true };
  }

  // ============== QUERIES ==============

  // Get NFTs by owner
  async getByOwner(ownerId) {
    return base44.entities.JestToken.filter({ owner_id: ownerId }, '-created_date');
  }

  // Get NFTs by artist
  async getByArtist(artistId) {
    return base44.entities.JestToken.filter({ artist_id: artistId }, '-created_date');
  }

  // Get NFTs by collection
  async getByCollection(collectionId) {
    return base44.entities.JestToken.filter({ collection_id: collectionId }, '-created_date');
  }

  // Get featured NFTs
  async getFeatured(limit = 10) {
    return base44.entities.JestToken.filter({ is_listed: true }, '-likes_count', limit);
  }

  // Get recent sales
  async getRecentSales(limit = 20) {
    return base44.entities.JestToken.filter(
      { last_sale_price: { $gt: 0 } },
      '-last_sale_date',
      limit
    );
  }

  // Search NFTs
  async search(query, filters = {}) {
    let nfts = await base44.entities.JestToken.list('-created_date', 200);

    // Filter by query
    if (query) {
      const q = query.toLowerCase();
      nfts = nfts.filter(nft => 
        nft.name?.toLowerCase().includes(q) ||
        nft.artist_name?.toLowerCase().includes(q) ||
        nft.collection?.toLowerCase().includes(q)
      );
    }

    // Apply filters
    if (filters.rarity) {
      nfts = nfts.filter(nft => nft.rarity === filters.rarity);
    }
    if (filters.token_type) {
      nfts = nfts.filter(nft => nft.token_type === filters.token_type);
    }
    if (filters.collection_id) {
      nfts = nfts.filter(nft => nft.collection_id === filters.collection_id);
    }
    if (filters.is_listed !== undefined) {
      nfts = nfts.filter(nft => nft.is_listed === filters.is_listed);
    }
    if (filters.min_price !== undefined) {
      nfts = nfts.filter(nft => (nft.price || 0) >= filters.min_price);
    }
    if (filters.max_price !== undefined) {
      nfts = nfts.filter(nft => (nft.price || 0) <= filters.max_price);
    }

    return nfts;
  }

  // ============== INTERACTIONS ==============

  // Like NFT
  async like(tokenId, userId) {
    const tokens = await base44.entities.JestToken.filter({ id: tokenId });
    const token = tokens[0];
    if (!token) return;

    await base44.entities.JestToken.update(tokenId, {
      likes_count: (token.likes_count || 0) + 1,
    });

    return { success: true };
  }

  // View NFT
  async recordView(tokenId) {
    const tokens = await base44.entities.JestToken.filter({ id: tokenId });
    const token = tokens[0];
    if (!token) return;

    await base44.entities.JestToken.update(tokenId, {
      views_count: (token.views_count || 0) + 1,
    });
  }

  // ============== COLLECTIONS ==============

  // Create collection
  async createCollection(artistId, data) {
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const profile = profiles[0];

    return base44.entities.NFTCollection.create({
      name: data.name,
      description: data.description,
      image_url: data.image_url,
      banner_url: data.banner_url,
      artist_id: artistId,
      artist_name: profile?.display_name,
      category: data.category || 'artwork',
      floor_price: 0,
      total_volume: 0,
      total_supply: 0,
      owners_count: 0,
      is_verified: false,
      royalty_percentage: data.royalty_percentage || 5,
    });
  }

  // Get collection stats
  async getCollectionStats(collectionId) {
    const nfts = await this.getByCollection(collectionId);
    const listedNfts = nfts.filter(n => n.is_listed && n.price > 0);
    const owners = new Set(nfts.map(n => n.owner_id).filter(Boolean));

    return {
      totalSupply: nfts.length,
      listed: listedNfts.length,
      floorPrice: listedNfts.length > 0 
        ? Math.min(...listedNfts.map(n => n.price))
        : 0,
      totalVolume: nfts.reduce((sum, n) => sum + (n.last_sale_price || 0), 0),
      ownersCount: owners.size,
    };
  }

  // ============== HELPERS ==============

  async _addToWallet(userId, token) {
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    const wallet = wallets[0];
    if (!wallet) return;

    const nftsOwned = [...(wallet.nfts_owned || [])];
    if (!nftsOwned.find(n => n.nft_id === token.id)) {
      nftsOwned.push({
        nft_id: token.id,
        name: token.name,
        collection: token.collection,
        rarity: token.rarity,
        acquired_at: new Date().toISOString(),
        is_staked: false,
      });
      await base44.entities.Wallet.update(wallet.id, { nfts_owned: nftsOwned });
    }
  }

  async _removeFromWallet(userId, token) {
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    const wallet = wallets[0];
    if (!wallet) return;

    const nftsOwned = (wallet.nfts_owned || []).filter(n => n.nft_id !== token.id);
    await base44.entities.Wallet.update(wallet.id, { nfts_owned: nftsOwned });
  }

  async _payRoyalty(artistId, amount, nftName) {
    const wallets = await base44.entities.Wallet.filter({ user_id: artistId });
    const wallet = wallets[0];
    if (!wallet) return;

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) + amount,
      total_earned: (wallet.total_earned || 0) + amount,
    });

    await base44.entities.Transaction.create({
      user_id: artistId,
      type: 'earn',
      amount,
      source: 'nft_royalty',
      description: `Royalty: ${nftName}`,
      status: 'completed',
    });

    await base44.entities.Notification.create({
      user_id: artistId,
      type: 'transaction',
      title: '💰 Royalty Recebido!',
      message: `Você recebeu ${amount} JC de royalty por ${nftName}`,
      icon: 'Coins',
      color: 'amber',
    });
  }

  // Get rarity config
  getRarityConfig(rarity) {
    const configs = {
      common: { label: 'Comum', color: 'gray', weight: 1 },
      uncommon: { label: 'Incomum', color: 'green', weight: 2 },
      rare: { label: 'Raro', color: 'blue', weight: 3 },
      epic: { label: 'Épico', color: 'purple', weight: 4 },
      legendary: { label: 'Lendário', color: 'amber', weight: 5 },
      mythic: { label: 'Mítico', color: 'pink', weight: 6 },
    };
    return configs[rarity] || configs.common;
  }

  // Get token type config
  getTokenTypeConfig(type) {
    const configs = {
      artwork: { label: 'Artwork', icon: 'Image' },
      music: { label: 'Música', icon: 'Music' },
      collectible: { label: 'Colecionável', icon: 'Sparkles' },
      access_pass: { label: 'Access Pass', icon: 'Ticket' },
      membership: { label: 'Membership', icon: 'Crown' },
      ticket: { label: 'Ticket', icon: 'Calendar' },
    };
    return configs[type] || configs.collectible;
  }
}

export const NFTService = new NFTServiceClass();
export default NFTService;