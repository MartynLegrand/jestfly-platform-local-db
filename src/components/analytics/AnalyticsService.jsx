/**
 * AnalyticsService - Coleta e processa analytics da plataforma
 */

import { base44 } from "@/api/base44Client";

class AnalyticsServiceClass {
  
  // ============== PLATFORM OVERVIEW ==============
  
  async getPlatformOverview(period = 'week') {
    const now = new Date();
    const startDate = this._getStartDate(period, now);

    // Fetch all required data
    const [users, profiles, transactions, nfts, posts, bookings, stakes] = await Promise.all([
      base44.entities.User.list(),
      base44.entities.Profile.list(),
      base44.entities.Transaction.list('-created_date', 500),
      base44.entities.JestToken.list('-created_date', 500),
      base44.entities.CommunityPost.list('-created_date', 500),
      base44.entities.Booking.list('-created_date', 500),
      base44.entities.NFTStake.list('-created_date', 500),
    ]);

    // Filter by date
    const recentTransactions = transactions.filter(t => 
      new Date(t.created_date) >= startDate
    );
    const recentNFTs = nfts.filter(n => 
      new Date(n.created_date) >= startDate
    );
    const recentPosts = posts.filter(p => 
      new Date(p.created_date) >= startDate
    );
    const recentBookings = bookings.filter(b => 
      new Date(b.created_date) >= startDate
    );

    // Calculate metrics
    const activeUsers = profiles.filter(p => 
      p.last_active && new Date(p.last_active) >= startDate
    ).length;

    const revenue = recentTransactions
      .filter(t => t.type === 'spend')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const nftVolume = recentTransactions
      .filter(t => t.source === 'nft_purchase')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const engagement = {
      posts: recentPosts.length,
      likes: recentPosts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
      comments: recentPosts.reduce((sum, p) => sum + (p.comments_count || 0), 0),
    };

    return {
      users: {
        total: users.length,
        active: activeUsers,
        fans: profiles.filter(p => p.persona_type === 'fan').length,
        artists: profiles.filter(p => p.persona_type === 'artist').length,
      },
      economy: {
        totalRevenue: revenue,
        nftVolume,
        avgTransaction: recentTransactions.length > 0 
          ? Math.round(revenue / recentTransactions.length) 
          : 0,
        transactions: recentTransactions.length,
      },
      content: {
        nftsMinted: recentNFTs.length,
        postsCreated: recentPosts.length,
        bookings: recentBookings.length,
        stakesActive: stakes.filter(s => s.status === 'active').length,
      },
      engagement,
    };
  }

  // ============== USER ANALYTICS ==============

  async getUserAnalytics(userId) {
    const [
      transactions,
      nftsOwned,
      nftsCreated,
      posts,
      followers,
      following,
      referrals,
      bookings,
      stakes,
      level,
    ] = await Promise.all([
      base44.entities.Transaction.filter({ user_id: userId }),
      base44.entities.JestToken.filter({ owner_id: userId }),
      base44.entities.JestToken.filter({ artist_id: userId }),
      base44.entities.CommunityPost.filter({ author_id: userId }),
      base44.entities.UserFollow.filter({ following_id: userId }),
      base44.entities.UserFollow.filter({ follower_id: userId }),
      base44.entities.Referral.filter({ referrer_id: userId, status: 'completed' }),
      base44.entities.Booking.filter({ fan_id: userId }),
      base44.entities.NFTStake.filter({ user_id: userId }),
      base44.entities.UserLevel.filter({ user_id: userId }).then(l => l[0]),
    ]);

    const totalSpent = transactions
      .filter(t => t.type === 'spend')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const totalEarned = transactions
      .filter(t => t.type === 'earn')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    return {
      level: level?.current_level || 1,
      totalXP: level?.total_xp || 0,
      economy: {
        totalSpent,
        totalEarned,
        netBalance: totalEarned - totalSpent,
      },
      nfts: {
        owned: nftsOwned.length,
        created: nftsCreated.length,
        staked: stakes.filter(s => s.status === 'active').length,
      },
      social: {
        followers: followers.length,
        following: following.length,
        posts: posts.length,
        totalLikes: posts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
      },
      activity: {
        referrals: referrals.length,
        bookings: bookings.filter(b => b.status === 'completed').length,
        transactions: transactions.length,
      },
    };
  }

  // ============== NFT ANALYTICS ==============

  async getNFTAnalytics(nftId) {
    const nft = await base44.entities.JestToken.filter({ id: nftId }).then(n => n[0]);
    if (!nft) return null;

    // Get transaction history
    const transactions = await base44.entities.Transaction.filter({
      'metadata.nft_id': nftId
    });

    const sales = transactions.filter(t => t.source === 'nft_purchase');

    // Get listing history
    const listings = await base44.entities.NFTListing.filter({ token_id: nftId });

    // Get offers
    const offers = await base44.entities.NFTOffer.filter({ token_id: nftId });

    return {
      nft,
      stats: {
        views: nft.views_count || 0,
        likes: nft.likes_count || 0,
        transfers: nft.transfers_count || 0,
        sales: sales.length,
      },
      pricing: {
        current: nft.price || 0,
        original: nft.original_price || 0,
        lastSale: nft.last_sale_price || 0,
        highestOffer: offers.length > 0 
          ? Math.max(...offers.filter(o => o.status === 'pending').map(o => o.amount))
          : 0,
      },
      history: {
        sales: sales.map(s => ({
          amount: s.amount,
          date: s.created_date,
        })),
        listings: listings.length,
        offers: offers.length,
      },
    };
  }

  // ============== MARKETPLACE ANALYTICS ==============

  async getMarketplaceAnalytics(period = 'week') {
    const startDate = this._getStartDate(period, new Date());

    const [listings, transactions, offers] = await Promise.all([
      base44.entities.NFTListing.list('-created_date', 500),
      base44.entities.Transaction.filter({ source: 'nft_purchase' }, '-created_date', 500),
      base44.entities.NFTOffer.list('-created_date', 500),
    ]);

    const recentSales = transactions.filter(t => 
      new Date(t.created_date) >= startDate
    );

    const activeListings = listings.filter(l => l.status === 'active');

    return {
      volume: {
        total: recentSales.reduce((sum, t) => sum + (t.amount || 0), 0),
        sales: recentSales.length,
        avgPrice: recentSales.length > 0
          ? Math.round(recentSales.reduce((sum, t) => sum + (t.amount || 0), 0) / recentSales.length)
          : 0,
      },
      marketplace: {
        activeListings: activeListings.length,
        floorPrice: activeListings.length > 0
          ? Math.min(...activeListings.map(l => l.price))
          : 0,
        totalOffers: offers.filter(o => o.status === 'pending').length,
      },
      topCollections: await this._getTopCollections(recentSales),
    };
  }

  // ============== ARTIST ANALYTICS ==============

  async getArtistAnalytics(artistId, period = 'month') {
    const startDate = this._getStartDate(period, new Date());

    const [
      nftsCreated,
      transactions,
      followers,
      posts,
      bookings,
      streams,
    ] = await Promise.all([
      base44.entities.JestToken.filter({ artist_id: artistId }),
      base44.entities.Transaction.list('-created_date', 500),
      base44.entities.UserFollow.filter({ following_id: artistId }),
      base44.entities.CommunityPost.filter({ author_id: artistId }),
      base44.entities.Booking.filter({ artist_id: artistId }),
      base44.entities.LiveStream.filter({ artist_id: artistId }),
    ]);

    const artistTransactions = transactions.filter(t => 
      (t.user_id === artistId || t.metadata?.artist_id === artistId) &&
      new Date(t.created_date) >= startDate
    );

    const revenue = artistTransactions
      .filter(t => t.type === 'earn')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const nftSales = transactions.filter(t => 
      t.source === 'nft_sale' && 
      t.user_id === artistId &&
      new Date(t.created_date) >= startDate
    );

    const bookingRevenue = bookings
      .filter(b => b.status === 'completed' && new Date(b.created_date) >= startDate)
      .reduce((sum, b) => sum + (b.price || 0), 0);

    return {
      fanbase: {
        followers: followers.length,
        growth: 0, // TODO: calculate from historical data
      },
      content: {
        nftsCreated: nftsCreated.length,
        postsPublished: posts.length,
        totalLikes: posts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
        liveStreams: streams.length,
      },
      revenue: {
        total: revenue,
        nftSales: nftSales.length,
        nftRevenue: nftSales.reduce((sum, s) => sum + (s.amount || 0), 0),
        bookings: bookings.filter(b => b.status === 'completed').length,
        bookingRevenue,
      },
      engagement: {
        avgPostLikes: posts.length > 0 
          ? Math.round(posts.reduce((sum, p) => sum + (p.likes_count || 0), 0) / posts.length)
          : 0,
        totalStreamViews: streams.reduce((sum, s) => sum + (s.total_views || 0), 0),
      },
    };
  }

  // ============== HELPERS ==============

  _getStartDate(period, now) {
    const date = new Date(now);
    switch (period) {
      case 'day':
        date.setDate(date.getDate() - 1);
        break;
      case 'week':
        date.setDate(date.getDate() - 7);
        break;
      case 'month':
        date.setMonth(date.getMonth() - 1);
        break;
      case 'year':
        date.setFullYear(date.getFullYear() - 1);
        break;
      default:
        date.setDate(date.getDate() - 7);
    }
    return date;
  }

  async _getTopCollections(sales) {
    const collectionVolume = {};

    for (const sale of sales) {
      const nfts = await base44.entities.JestToken.filter({ id: sale.metadata?.nft_id });
      const nft = nfts[0];
      if (nft?.collection_id) {
        collectionVolume[nft.collection_id] = (collectionVolume[nft.collection_id] || 0) + sale.amount;
      }
    }

    const sorted = Object.entries(collectionVolume)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const collections = await base44.entities.NFTCollection.list();

    return sorted.map(([id, volume]) => {
      const collection = collections.find(c => c.id === id);
      return {
        id,
        name: collection?.name || 'Unknown',
        volume,
      };
    });
  }

  // ============== TIME SERIES ==============

  async getTimeSeriesData(metric, period = 'week', granularity = 'day') {
    const now = new Date();
    const startDate = this._getStartDate(period, now);
    
    // Get relevant data based on metric
    let data = [];
    
    switch (metric) {
      case 'users':
        data = await base44.entities.Profile.list();
        break;
      case 'transactions':
        data = await base44.entities.Transaction.list();
        break;
      case 'nfts':
        data = await base44.entities.JestToken.list();
        break;
      case 'posts':
        data = await base44.entities.CommunityPost.list();
        break;
      default:
        return [];
    }

    // Filter by date and group
    const filtered = data.filter(item => 
      new Date(item.created_date) >= startDate
    );

    // Group by granularity
    const grouped = this._groupByDate(filtered, granularity);

    return grouped;
  }

  _groupByDate(items, granularity) {
    const groups = {};

    items.forEach(item => {
      const date = new Date(item.created_date);
      let key;

      if (granularity === 'hour') {
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
      } else if (granularity === 'day') {
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      } else if (granularity === 'week') {
        const week = Math.floor(date.getDate() / 7);
        key = `${date.getFullYear()}-${date.getMonth()}-${week}`;
      } else {
        key = `${date.getFullYear()}-${date.getMonth()}`;
      }

      groups[key] = (groups[key] || 0) + 1;
    });

    return Object.entries(groups).map(([date, count]) => ({ date, count }));
  }
}

export const AnalyticsService = new AnalyticsServiceClass();
export default AnalyticsService;