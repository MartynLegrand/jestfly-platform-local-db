import { base44 } from '@/api/base44Client';
import { walletService } from '@/components/wallet/WalletService';
import { NotificationService } from '@/components/notifications/NotificationService';
import { ActivityService } from '@/components/activity/ActivityService';
import { gamificationEngine } from '@/components/gamification/GamificationEngine';

// Platform fee (2.5%)
const PLATFORM_FEE_PERCENT = 2.5;

class MarketplaceServiceClass {
  // ============== HELPERS (INTERNAL) ==============

  // Record NFT transfer to history
  async _recordTransfer(tokenId, data) {
    try {
      const { nftTransferHistoryService } = await import('@/components/services/NFTTransferHistoryService');
      await nftTransferHistoryService.recordTransfer(tokenId, data);
    } catch (e) {
      console.warn('Could not record transfer:', e);
    }
  }

  // Check price alerts for watchlist
  async _checkPriceAlerts(tokenId, newPrice) {
    try {
      const { nftWatchlistService } = await import('@/components/services/NFTWatchlistService');
      await nftWatchlistService.checkPriceAlerts(tokenId, newPrice);
    } catch (e) {
      console.warn('Could not check price alerts:', e);
    }
  }

  // ============== LISTINGS ==============

  async createListing(userId, tokenId, price, listingType = 'fixed', auctionDays = null) {
    // Get NFT
    const nfts = await base44.entities.JestToken.filter({ id: tokenId });
    const nft = nfts[0];

    if (!nft) {
      return { success: false, error: 'NFT não encontrado' };
    }

    if (nft.owner_id !== userId) {
      return { success: false, error: 'Você não é dono deste NFT' };
    }

    if (nft.is_listed) {
      return { success: false, error: 'NFT já está listado' };
    }

    if (nft.is_staked) {
      return { success: false, error: 'NFT está em stake. Retire o stake primeiro.' };
    }

    // Get seller profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const sellerProfile = profiles[0];

    // Create listing
    const listingData = {
      token_id: tokenId,
      token_name: nft.name,
      token_image: nft.image_url,
      token_rarity: nft.rarity,
      collection_id: nft.collection_id,
      collection_name: nft.collection,
      seller_id: userId,
      seller_name: sellerProfile?.display_name || 'Usuário',
      seller_avatar: sellerProfile?.avatar_url,
      price,
      original_price: nft.original_price || nft.price,
      listing_type: listingType,
      status: 'active',
      views_count: 0,
      watchers_count: 0,
    };

    // Auction settings
    if (listingType === 'auction' && auctionDays) {
      listingData.auction_start = new Date().toISOString();
      listingData.auction_end = new Date(Date.now() + auctionDays * 24 * 60 * 60 * 1000).toISOString();
      listingData.reserve_price = price;
      listingData.highest_bid = 0;
      listingData.bids_count = 0;
    }

    const listing = await base44.entities.NFTListing.create(listingData);

    // Update NFT
    await base44.entities.JestToken.update(tokenId, {
      is_listed: true,
      listing_id: listing.id,
      price,
    });

    // Check price alerts for watchlist users
    await this._checkPriceAlerts(tokenId, price);

    // Notify watchlist users about new listing
    try {
      const { nftWatchlistService } = await import('@/components/services/NFTWatchlistService');
      await nftWatchlistService.notifyOnSale(tokenId);
    } catch (e) {
      console.warn('Could not notify watchlist:', e);
    }

    // Log activity
    await ActivityService.log(userId, 'nft_sale', {
      userProfile: sellerProfile,
      targetType: 'nft',
      targetId: tokenId,
      targetName: nft.name,
      targetImage: nft.image_url,
      metadata: { price, listingType },
    });

    return { success: true, listing };
  }

  async cancelListing(userId, listingId) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];

    if (!listing) {
      return { success: false, error: 'Listing não encontrado' };
    }

    if (listing.seller_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (listing.status !== 'active') {
      return { success: false, error: 'Listing não está ativo' };
    }

    // Update listing
    await base44.entities.NFTListing.update(listingId, { status: 'cancelled' });

    // Update NFT
    await base44.entities.JestToken.update(listing.token_id, {
      is_listed: false,
      listing_id: null,
    });

    return { success: true };
  }

  async updateListingPrice(userId, listingId, newPrice) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];

    if (!listing || listing.seller_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (listing.listing_type === 'auction' && listing.bids_count > 0) {
      return { success: false, error: 'Não pode alterar preço após receber lances' };
    }

    await base44.entities.NFTListing.update(listingId, { price: newPrice });
    await base44.entities.JestToken.update(listing.token_id, { price: newPrice });

    return { success: true };
  }

  // ============== PURCHASES ==============

  async buyNFT(buyerId, listingId) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];

    if (!listing) {
      return { success: false, error: 'Listing não encontrado' };
    }

    if (listing.status !== 'active') {
      return { success: false, error: 'Este NFT não está mais disponível' };
    }

    if (listing.seller_id === buyerId) {
      return { success: false, error: 'Você não pode comprar seu próprio NFT' };
    }

    if (listing.listing_type === 'auction') {
      return { success: false, error: 'Este é um leilão. Faça um lance.' };
    }

    // Get buyer wallet
    const buyerWallet = await walletService.getOrCreateWallet(buyerId);
    if ((buyerWallet.jestcoin_balance || 0) < listing.price) {
      return { success: false, error: 'Saldo insuficiente' };
    }

    // Get NFT
    const nfts = await base44.entities.JestToken.filter({ id: listing.token_id });
    const nft = nfts[0];

    if (!nft) {
      return { success: false, error: 'NFT não encontrado' };
    }

    // Calculate fees
    const platformFee = listing.price * (PLATFORM_FEE_PERCENT / 100);
    const royaltyFee = listing.price * ((nft.royalty_percentage || 5) / 100);
    const sellerReceives = listing.price - platformFee - royaltyFee;

    // Get buyer profile
    const buyerProfiles = await base44.entities.Profile.filter({ created_by: buyerId });
    const buyerProfile = buyerProfiles[0];

    // Execute transaction
    // 1. Deduct from buyer
    await walletService.deductBalance(buyerId, listing.price, 'nft_purchase', `Compra: ${nft.name}`);

    // 2. Pay seller
    await walletService.addBalance(listing.seller_id, sellerReceives, 'nft_sale', `Venda: ${nft.name}`);

    // 3. Pay royalties to original artist (ALWAYS on secondary sales)
    if (nft.artist_id && royaltyFee > 0) {
      await walletService.addBalance(nft.artist_id, royaltyFee, 'nft_royalty', `Royalty: ${nft.name}`);
      
      // Notificar artista sobre royalty recebido
      if (nft.artist_id !== listing.seller_id) {
        await NotificationService.create(nft.artist_id, {
          type: 'transaction',
          title: '💰 Royalty Recebido!',
          message: `Você recebeu ${royaltyFee} JC de royalty pela venda de ${nft.name}`,
          icon: 'Coins',
          color: 'emerald',
        });
      }
    }

    // Update listing
    await base44.entities.NFTListing.update(listingId, {
      status: 'sold',
      sold_at: new Date().toISOString(),
      buyer_id: buyerId,
      buyer_name: buyerProfile?.display_name || 'Usuário',
      final_price: listing.price,
      platform_fee: platformFee,
      royalty_fee: royaltyFee,
    });

    // Transfer NFT ownership
    await base44.entities.JestToken.update(listing.token_id, {
      owner_id: buyerId,
      owner_name: buyerProfile?.display_name || 'Usuário',
      is_listed: false,
      listing_id: null,
      last_sale_price: listing.price,
      last_sale_date: new Date().toISOString(),
      transfers_count: (nft.transfers_count || 0) + 1,
    });

    // Record transfer history
    await this._recordTransfer(listing.token_id, {
      fromUserId: listing.seller_id,
      fromUserName: listing.seller_name,
      toUserId: buyerId,
      toUserName: buyerProfile?.display_name || 'Usuário',
      transferType: 'sale',
      price: listing.price,
      listingId: listingId,
    });

    // Notify watchlist users about transfer
    try {
      const { nftWatchlistService } = await import('@/components/services/NFTWatchlistService');
      await nftWatchlistService.notifyOnTransfer(listing.token_id, listing.seller_id, buyerId);
    } catch (e) {
      console.warn('Could not notify watchlist:', e);
    }

    // Log activity
    await ActivityService.log(buyerId, 'nft_purchase', {
      userProfile: buyerProfile,
      targetType: 'nft',
      targetId: listing.token_id,
      targetName: nft.name,
      targetImage: nft.image_url,
      targetUserId: listing.seller_id,
      targetUserName: listing.seller_name,
      metadata: { price: listing.price },
    });

    // Award XP
    await gamificationEngine.awardXP(buyerId, 50, 'nft_purchase', 'Comprou um NFT');

    // Notifications
    await NotificationService.create(buyerId, {
      type: 'nft',
      title: 'NFT Adquirido!',
      message: `Você comprou ${nft.name} por ${listing.price} JC`,
      icon: 'ShoppingBag',
      color: 'purple',
      action_url: '/nft-marketplace',
    });

    await NotificationService.create(listing.seller_id, {
      type: 'transaction',
      title: 'NFT Vendido!',
      message: `${nft.name} foi vendido por ${listing.price} JC`,
      icon: 'Coins',
      color: 'emerald',
      action_url: '/wallet',
    });

    return { 
      success: true, 
      nft, 
      transaction: { 
        price: listing.price, 
        platformFee, 
        royaltyFee, 
        sellerReceives 
      } 
    };
  }

  // ============== AUCTIONS ==============

  async placeBid(bidderId, listingId, bidAmount) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];

    if (!listing || listing.status !== 'active') {
      return { success: false, error: 'Leilão não disponível' };
    }

    if (listing.listing_type !== 'auction') {
      return { success: false, error: 'Este não é um leilão' };
    }

    if (listing.seller_id === bidderId) {
      return { success: false, error: 'Você não pode dar lance no seu próprio NFT' };
    }

    if (new Date(listing.auction_end) < new Date()) {
      return { success: false, error: 'Leilão encerrado' };
    }

    const minBid = listing.highest_bid > 0 ? listing.highest_bid * 1.05 : listing.reserve_price;
    if (bidAmount < minBid) {
      return { success: false, error: `Lance mínimo: ${minBid.toFixed(0)} JC` };
    }

    // Check balance
    const wallet = await walletService.getOrCreateWallet(bidderId);
    if ((wallet.jestcoin_balance || 0) < bidAmount) {
      return { success: false, error: 'Saldo insuficiente' };
    }

    // Get bidder profile
    const profiles = await base44.entities.Profile.filter({ created_by: bidderId });
    const bidderProfile = profiles[0];

    // Create offer record
    await base44.entities.NFTOffer.create({
      token_id: listing.token_id,
      listing_id: listingId,
      buyer_id: bidderId,
      buyer_name: bidderProfile?.display_name || 'Usuário',
      amount: bidAmount,
      status: 'pending',
      expires_at: listing.auction_end,
    });

    // Update listing
    await base44.entities.NFTListing.update(listingId, {
      highest_bid: bidAmount,
      highest_bidder_id: bidderId,
      highest_bidder_name: bidderProfile?.display_name || 'Usuário',
      bids_count: (listing.bids_count || 0) + 1,
    });

    // Notify seller
    await NotificationService.create(listing.seller_id, {
      type: 'nft',
      title: 'Novo Lance!',
      message: `${bidderProfile?.display_name || 'Alguém'} ofereceu ${bidAmount} JC por ${listing.token_name}`,
      icon: 'TrendingUp',
      color: 'amber',
    });

    // Notify previous highest bidder
    if (listing.highest_bidder_id && listing.highest_bidder_id !== bidderId) {
      await NotificationService.create(listing.highest_bidder_id, {
        type: 'nft',
        title: 'Lance Superado',
        message: `Seu lance de ${listing.highest_bid} JC foi superado`,
        icon: 'AlertCircle',
        color: 'red',
      });
    }

    return { success: true, newHighestBid: bidAmount };
  }

  // ============== QUERIES ==============

  async getActiveListings(options = {}) {
    const { 
      rarity, 
      collection, 
      minPrice, 
      maxPrice, 
      listingType,
      sortBy = '-created_date',
      limit = 50 
    } = options;

    let listings = await base44.entities.NFTListing.filter({ status: 'active' }, sortBy, limit);

    // Apply filters
    if (rarity) {
      listings = listings.filter(l => l.token_rarity === rarity);
    }
    if (collection) {
      listings = listings.filter(l => l.collection_id === collection);
    }
    if (minPrice) {
      listings = listings.filter(l => l.price >= minPrice);
    }
    if (maxPrice) {
      listings = listings.filter(l => l.price <= maxPrice);
    }
    if (listingType) {
      listings = listings.filter(l => l.listing_type === listingType);
    }

    return listings;
  }

  async getUserListings(userId, status = null) {
    const filter = { seller_id: userId };
    if (status) filter.status = status;
    return base44.entities.NFTListing.filter(filter, '-created_date', 100);
  }

  async getUserNFTs(userId) {
    return base44.entities.JestToken.filter({ owner_id: userId }, '-created_date', 100);
  }

  async getRecentSales(limit = 10) {
    return base44.entities.NFTListing.filter({ status: 'sold' }, '-sold_at', limit);
  }

  async getHotListings(limit = 6) {
    // Get listings with most views/watchers
    const listings = await base44.entities.NFTListing.filter({ status: 'active' }, '-views_count', limit);
    return listings;
  }

  async getListingDetails(listingId) {
    const listings = await base44.entities.NFTListing.filter({ id: listingId });
    const listing = listings[0];
    
    if (!listing) return null;

    // Get full NFT details
    const nfts = await base44.entities.JestToken.filter({ id: listing.token_id });
    const nft = nfts[0];

    // Get bids/offers for auctions
    let bids = [];
    if (listing.listing_type === 'auction') {
      bids = await base44.entities.NFTOffer.filter({ listing_id: listingId }, '-amount', 10);
    }

    // Increment views
    await base44.entities.NFTListing.update(listingId, {
      views_count: (listing.views_count || 0) + 1,
    });

    return { ...listing, nft, bids };
  }

  // ============== STATS ==============

  async getMarketplaceStats() {
    const [activeListings, soldListings, allNFTs] = await Promise.all([
      base44.entities.NFTListing.filter({ status: 'active' }),
      base44.entities.NFTListing.filter({ status: 'sold' }),
      base44.entities.JestToken.list('-created_date', 1000),
    ]);

    const totalVolume = soldListings.reduce((sum, l) => sum + (l.final_price || 0), 0);
    const floorPrice = activeListings.length > 0 
      ? Math.min(...activeListings.map(l => l.price))
      : 0;
    
    return {
      totalListings: activeListings.length,
      totalSales: soldListings.length,
      totalVolume,
      floorPrice,
      totalNFTs: allNFTs.length,
    };
  }

  // ============== HELPERS ==============

  getRarityColor(rarity) {
    const colors = {
      common: 'text-gray-400 bg-gray-500/20',
      uncommon: 'text-green-400 bg-green-500/20',
      rare: 'text-blue-400 bg-blue-500/20',
      epic: 'text-purple-400 bg-purple-500/20',
      legendary: 'text-amber-400 bg-amber-500/20',
      mythic: 'text-red-400 bg-red-500/20',
    };
    return colors[rarity] || colors.common;
  }
}

export const MarketplaceService = new MarketplaceServiceClass();
export default MarketplaceService;