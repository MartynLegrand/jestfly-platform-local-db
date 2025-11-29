/**
 * EnhancedNFTService - Serviço completo para NFTs
 * Gerencia criação, transferência, marketplace, royalties
 */

import { base44 } from "@/api/base44Client";

// Platform fee percentage
const PLATFORM_FEE_PERCENT = 2.5;

class EnhancedNFTServiceClass {
  
  // ============== NFT CREATION ==============

  async mintNFT(creatorId, data) {
    const {
      name,
      description,
      imageUrl,
      animationUrl,
      tokenType = 'collectible',
      rarity = 'common',
      attributes = [],
      collectionId,
      totalEditions = 1,
      royaltyPercentage = 5,
      cardTemplate,
      cardConfig,
    } = data;

    // Get creator profile
    const profiles = await base44.entities.Profile.filter({ created_by: creatorId });
    const profile = profiles[0];

    // Get collection info if specified
    let collection = null;
    if (collectionId) {
      const collections = await base44.entities.NFTCollection.filter({ id: collectionId });
      collection = collections[0];
    }

    // Create NFT(s)
    const nfts = [];

    for (let edition = 1; edition <= totalEditions; edition++) {
      const nft = await base44.entities.JestToken.create({
        name: totalEditions > 1 ? `${name} #${edition}` : name,
        description,
        image_url: imageUrl,
        animation_url: animationUrl,
        artist_id: creatorId,
        artist_name: profile?.display_name || creatorId.split('@')[0],
        artist_avatar: profile?.avatar_url,
        owner_id: creatorId,
        owner_name: profile?.display_name || creatorId.split('@')[0],
        collection_id: collectionId,
        collection: collection?.name,
        token_type: tokenType,
        rarity,
        edition,
        total_editions: totalEditions,
        price: 0,
        original_price: 0,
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

      nfts.push(nft);
    }

    // Update collection stats
    if (collection) {
      await base44.entities.NFTCollection.update(collectionId, {
        total_items: (collection.total_items || 0) + totalEditions,
      });
    }

    // Award XP
    await this._awardXP(creatorId, 50, 'mint_nft');

    // Log activity
    await base44.entities.ActivityFeed.create({
      user_id: creatorId,
      user_name: profile?.display_name,
      user_avatar: profile?.avatar_url,
      action: 'nft_mint',
      target_type: 'nft',
      target_id: nfts[0].id,
      target_name: name,
      target_image: imageUrl,
      metadata: { rarity, editions: totalEditions },
    });

    return nfts;
  }

  async getNFT(nftId) {
    const nfts = await base44.entities.JestToken.filter({ id: nftId });
    return nfts[0] || null;
  }

  async updateNFT(nftId, ownerId, updates) {
    const nft = await this.getNFT(nftId);
    if (!nft) return { success: false, error: 'NFT não encontrado' };
    if (nft.owner_id !== ownerId) return { success: false, error: 'Sem permissão' };

    // Can only update certain fields
    const allowedUpdates = ['description', 'attributes', 'card_config'];
    const filteredUpdates = {};
    for (const key of allowedUpdates) {
      if (updates[key] !== undefined) {
        filteredUpdates[key] = updates[key];
      }
    }

    await base44.entities.JestToken.update(nftId, filteredUpdates);
    return { success: true };
  }

  // ============== MARKETPLACE ==============

  async listForSale(nftId, sellerId, price, listingType = 'fixed', auctionConfig = null) {
    const nft = await this.getNFT(nftId);
    if (!nft) return { success: false, error: 'NFT não encontrado' };
    if (nft.owner_id !== sellerId) return { success: false, error: 'Você não é dono deste NFT' };
    if (nft.is_listed) return { success: false, error: 'NFT já está listado' };
    if (nft.is_staked) return { success: false, error: 'NFT está em stake' };

    const profiles = await base44.entities.Profile.filter({ created_by: sellerId });
    const profile = profiles[0];

    // Create listing
    const listing = await base44.entities.NFTListing.create({
      token_id: nftId,
      token_name: nft.name,
      token_image: nft.image_url,
      token_rarity: nft.rarity,
      collection_id: nft.collection_id,
      collection_name: nft.collection,
      seller_id: sellerId,
      seller_name: profile?.display_name || sellerId.split('@')[0],
      seller_avatar: profile?.avatar_url,
      price,
      original_price: nft.original_price || price,
      listing_type: listingType,
      status: 'active',
      views_count: 0,
      watchers_count: 0,
      ...(listingType === 'auction' && {
        auction_start: auctionConfig?.startTime || new Date().toISOString(),
        auction_end: auctionConfig?.endTime,
        reserve_price: auctionConfig?.reservePrice || price,
        bids_count: 0,
      }),
    });

    // Update NFT status
    await base44.entities.JestToken.update(nftId, {
      is_listed: true,
      listing_id: listing.id,
      price,
    });

    return { success: true, listing };
  }

  async cancelListing(listingId, sellerId) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];

    if (!listing) return { success: false, error: 'Listing não encontrado' };
    if (listing.seller_id !== sellerId) return { success: false, error: 'Sem permissão' };
    if (listing.status !== 'active') return { success: false, error: 'Listing não está ativo' };

    // Update listing
    await base44.entities.NFTListing.update(listingId, { status: 'cancelled' });

    // Update NFT
    await base44.entities.JestToken.update(listing.token_id, {
      is_listed: false,
      listing_id: null,
    });

    return { success: true };
  }

  async buyNFT(listingId, buyerId) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];

    if (!listing) return { success: false, error: 'Listing não encontrado' };
    if (listing.status !== 'active') return { success: false, error: 'NFT não está disponível' };
    if (listing.seller_id === buyerId) return { success: false, error: 'Não pode comprar seu próprio NFT' };

    // Check buyer balance
    const { walletService } = await import('@/components/wallet/WalletService');
    const buyerWallet = await walletService.getWallet(buyerId);

    if ((buyerWallet?.jestcoin_balance || 0) < listing.price) {
      return { success: false, error: 'Saldo insuficiente' };
    }

    const nft = await this.getNFT(listing.token_id);
    if (!nft) return { success: false, error: 'NFT não encontrado' };

    // Calculate fees
    const platformFee = Math.floor(listing.price * (PLATFORM_FEE_PERCENT / 100));
    const royaltyFee = Math.floor(listing.price * ((nft.royalty_percentage || 0) / 100));
    const sellerReceives = listing.price - platformFee - royaltyFee;

    // Process payment
    await walletService.spendBalance(buyerId, listing.price, 'nft_purchase', `Compra: ${nft.name}`);
    await walletService.addBalance(listing.seller_id, sellerReceives, 'nft_sale', `Venda: ${nft.name}`);

    // Pay royalty to original creator
    if (royaltyFee > 0 && nft.artist_id && nft.artist_id !== listing.seller_id) {
      await walletService.addBalance(nft.artist_id, royaltyFee, 'nft_royalty', `Royalty: ${nft.name}`);
    }

    // Get buyer profile
    const profiles = await base44.entities.Profile.filter({ created_by: buyerId });
    const buyerProfile = profiles[0];

    // Update listing
    await base44.entities.NFTListing.update(listingId, {
      status: 'sold',
      sold_at: new Date().toISOString(),
      buyer_id: buyerId,
      buyer_name: buyerProfile?.display_name,
      final_price: listing.price,
      platform_fee: platformFee,
      royalty_fee: royaltyFee,
    });

    // Transfer NFT
    await base44.entities.JestToken.update(listing.token_id, {
      owner_id: buyerId,
      owner_name: buyerProfile?.display_name,
      is_listed: false,
      listing_id: null,
      last_sale_price: listing.price,
      last_sale_date: new Date().toISOString(),
      transfers_count: (nft.transfers_count || 0) + 1,
    });

    // Create transaction records
    await base44.entities.Transaction.create({
      user_id: buyerId,
      type: 'spend',
      amount: listing.price,
      source: 'nft_purchase',
      description: `Compra: ${nft.name}`,
      status: 'completed',
      metadata: { nft_id: nft.id, listing_id: listingId },
    });

    await base44.entities.Transaction.create({
      user_id: listing.seller_id,
      type: 'earn',
      amount: sellerReceives,
      source: 'nft_sale',
      description: `Venda: ${nft.name}`,
      status: 'completed',
      metadata: { nft_id: nft.id, listing_id: listingId, platform_fee: platformFee, royalty_fee: royaltyFee },
    });

    // Notifications
    await base44.entities.Notification.create({
      user_id: listing.seller_id,
      type: 'nft',
      title: '💰 NFT Vendido!',
      message: `${nft.name} foi vendido por ${listing.price} JC`,
      icon: 'DollarSign',
      color: 'green',
      action_url: '/Wallet',
    });

    await base44.entities.Notification.create({
      user_id: buyerId,
      type: 'nft',
      title: '🎉 NFT Adquirido!',
      message: `Você agora é dono de ${nft.name}`,
      icon: 'Sparkles',
      color: 'purple',
      action_url: '/NFTMarketplace',
    });

    // Award XP
    await this._awardXP(buyerId, 25, 'purchase_nft');
    await this._awardXP(listing.seller_id, 15, 'sell_nft');

    return { success: true, nft, platformFee, royaltyFee, sellerReceives };
  }

  // ============== OFFERS ==============

  async makeOffer(nftId, buyerId, amount, expiresIn = 7) {
    const nft = await this.getNFT(nftId);
    if (!nft) return { success: false, error: 'NFT não encontrado' };
    if (nft.owner_id === buyerId) return { success: false, error: 'Não pode fazer oferta no próprio NFT' };

    const profiles = await base44.entities.Profile.filter({ created_by: buyerId });
    const profile = profiles[0];

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresIn);

    const offer = await base44.entities.NFTOffer.create({
      token_id: nftId,
      token_name: nft.name,
      token_image: nft.image_url,
      owner_id: nft.owner_id,
      buyer_id: buyerId,
      buyer_name: profile?.display_name || buyerId.split('@')[0],
      buyer_avatar: profile?.avatar_url,
      amount,
      status: 'pending',
      expires_at: expiresAt.toISOString(),
    });

    // Notify owner
    await base44.entities.Notification.create({
      user_id: nft.owner_id,
      type: 'nft',
      title: '📩 Nova Oferta!',
      message: `${profile?.display_name} ofereceu ${amount} JC por ${nft.name}`,
      icon: 'Tag',
      color: 'blue',
      action_url: '/NFTMarketplace',
    });

    return { success: true, offer };
  }

  async acceptOffer(offerId, ownerId) {
    const offers = await base44.entities.NFTOffer.filter({ id: offerId });
    const offer = offers[0];

    if (!offer) return { success: false, error: 'Oferta não encontrada' };
    if (offer.owner_id !== ownerId) return { success: false, error: 'Sem permissão' };
    if (offer.status !== 'pending') return { success: false, error: 'Oferta não está pendente' };
    if (new Date(offer.expires_at) < new Date()) return { success: false, error: 'Oferta expirada' };

    // List and immediately sell to offeror
    const listResult = await this.listForSale(offer.token_id, ownerId, offer.amount);
    if (!listResult.success) return listResult;

    const buyResult = await this.buyNFT(listResult.listing.id, offer.buyer_id);
    if (!buyResult.success) {
      // Rollback listing
      await this.cancelListing(listResult.listing.id, ownerId);
      return buyResult;
    }

    // Update offer
    await base44.entities.NFTOffer.update(offerId, {
      status: 'accepted',
      completed_at: new Date().toISOString(),
    });

    // Reject other offers for this NFT
    const otherOffers = await base44.entities.NFTOffer.filter({
      token_id: offer.token_id,
      status: 'pending',
    });

    for (const other of otherOffers) {
      if (other.id !== offerId) {
        await base44.entities.NFTOffer.update(other.id, { status: 'rejected' });
      }
    }

    return { success: true };
  }

  async rejectOffer(offerId, ownerId) {
    const offers = await base44.entities.NFTOffer.filter({ id: offerId });
    const offer = offers[0];

    if (!offer) return { success: false, error: 'Oferta não encontrada' };
    if (offer.owner_id !== ownerId) return { success: false, error: 'Sem permissão' };

    await base44.entities.NFTOffer.update(offerId, { status: 'rejected' });

    return { success: true };
  }

  // ============== QUERIES ==============

  async getUserNFTs(userId, options = {}) {
    const { includeStaked = true, includeListed = true } = options;

    let nfts = await base44.entities.JestToken.filter({ owner_id: userId }, '-created_date');

    if (!includeStaked) {
      nfts = nfts.filter(n => !n.is_staked);
    }

    if (!includeListed) {
      nfts = nfts.filter(n => !n.is_listed);
    }

    return nfts;
  }

  async getActiveListings(options = {}) {
    const { collection, rarity, minPrice, maxPrice, sortBy = '-created_date', limit = 50 } = options;

    let listings = await base44.entities.NFTListing.filter({ status: 'active' }, sortBy, limit);

    if (collection) {
      listings = listings.filter(l => l.collection_id === collection);
    }

    if (rarity) {
      listings = listings.filter(l => l.token_rarity === rarity);
    }

    if (minPrice !== undefined) {
      listings = listings.filter(l => l.price >= minPrice);
    }

    if (maxPrice !== undefined) {
      listings = listings.filter(l => l.price <= maxPrice);
    }

    return listings;
  }

  async getMarketplaceStats() {
    const listings = await base44.entities.NFTListing.filter({});
    const activeListings = listings.filter(l => l.status === 'active');
    const soldListings = listings.filter(l => l.status === 'sold');

    const totalVolume = soldListings.reduce((sum, l) => sum + (l.final_price || 0), 0);
    const avgPrice = soldListings.length > 0 
      ? totalVolume / soldListings.length 
      : 0;

    const floorPrice = activeListings.length > 0
      ? Math.min(...activeListings.map(l => l.price))
      : 0;

    return {
      activeListings: activeListings.length,
      totalSold: soldListings.length,
      totalVolume,
      avgPrice: Math.round(avgPrice),
      floorPrice,
    };
  }

  // ============== HELPERS ==============

  async _awardXP(userId, amount, action) {
    try {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (levels.length > 0) {
        const level = levels[0];
        await base44.entities.UserLevel.update(level.id, {
          current_xp: (level.current_xp || 0) + amount,
          total_xp: (level.total_xp || 0) + amount,
        });
      }
    } catch (e) {
      console.log('XP award failed:', e);
    }
  }
}

export const EnhancedNFTService = new EnhancedNFTServiceClass();
export default EnhancedNFTService;