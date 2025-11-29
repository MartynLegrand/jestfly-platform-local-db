/**
 * LeaderboardService - Gerencia rankings e leaderboards
 * Múltiplos tipos: XP, JestCoins, NFTs, Referrals, etc.
 */

import { base44 } from "@/api/base44Client";

class LeaderboardServiceClass {
  // ============== LEADERBOARD QUERIES ==============

  // Leaderboard por XP
  async getXPLeaderboard(period = 'all', limit = 50) {
    const levels = await base44.entities.UserLevel.list('-total_xp', limit);

    // Enrich with profile data
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return levels.map((level, idx) => ({
      rank: idx + 1,
      userId: level.user_id,
      userName: profileMap[level.user_id]?.display_name || 'Usuário',
      userAvatar: profileMap[level.user_id]?.avatar_url,
      isOfficial: profileMap[level.user_id]?.is_official_artist || false,
      value: level.total_xp || 0,
      level: level.current_level || 1,
      rankTier: level.rank_tier || 'bronze',
    }));
  }

  // Leaderboard por JestCoins
  async getJCLeaderboard(limit = 50) {
    const wallets = await base44.entities.Wallet.list('-jestcoin_balance', limit);

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return wallets.map((wallet, idx) => ({
      rank: idx + 1,
      userId: wallet.user_id,
      userName: profileMap[wallet.user_id]?.display_name || 'Usuário',
      userAvatar: profileMap[wallet.user_id]?.avatar_url,
      isOfficial: profileMap[wallet.user_id]?.is_official_artist || false,
      value: wallet.jestcoin_balance || 0,
      totalEarned: wallet.total_earned || 0,
    }));
  }

  // Leaderboard por NFTs
  async getNFTLeaderboard(limit = 50) {
    // Count NFTs per user
    const nfts = await base44.entities.JestToken.list();
    const counts = {};
    nfts.forEach(nft => {
      if (nft.owner_id) {
        counts[nft.owner_id] = (counts[nft.owner_id] || 0) + 1;
      }
    });

    // Sort and limit
    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return sorted.map(([userId, count], idx) => ({
      rank: idx + 1,
      userId,
      userName: profileMap[userId]?.display_name || 'Usuário',
      userAvatar: profileMap[userId]?.avatar_url,
      isOfficial: profileMap[userId]?.is_official_artist || false,
      value: count,
    }));
  }

  // Leaderboard por Referrals
  async getReferralLeaderboard(limit = 50) {
    const referrals = await base44.entities.Referral.filter({ status: 'rewarded' });
    
    const counts = {};
    referrals.forEach(ref => {
      counts[ref.referrer_id] = (counts[ref.referrer_id] || 0) + 1;
    });

    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return sorted.map(([userId, count], idx) => ({
      rank: idx + 1,
      userId,
      userName: profileMap[userId]?.display_name || 'Usuário',
      userAvatar: profileMap[userId]?.avatar_url,
      isOfficial: profileMap[userId]?.is_official_artist || false,
      value: count,
    }));
  }

  // Leaderboard por Streaks
  async getStreakLeaderboard(limit = 50) {
    const levels = await base44.entities.UserLevel.list('-login_streak', limit);

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return levels
      .filter(l => l.login_streak > 0)
      .map((level, idx) => ({
        rank: idx + 1,
        userId: level.user_id,
        userName: profileMap[level.user_id]?.display_name || 'Usuário',
        userAvatar: profileMap[level.user_id]?.avatar_url,
        isOfficial: profileMap[level.user_id]?.is_official_artist || false,
        value: level.login_streak || 0,
        maxStreak: level.max_streak || 0,
      }));
  }

  // Leaderboard de artistas por vendas
  async getArtistSalesLeaderboard(limit = 20) {
    const listings = await base44.entities.NFTListing.filter({ status: 'sold' });

    const sales = {};
    listings.forEach(listing => {
      if (listing.seller_id) {
        if (!sales[listing.seller_id]) {
          sales[listing.seller_id] = { count: 0, volume: 0 };
        }
        sales[listing.seller_id].count += 1;
        sales[listing.seller_id].volume += listing.final_price || 0;
      }
    });

    const sorted = Object.entries(sales)
      .sort((a, b) => b[1].volume - a[1].volume)
      .slice(0, limit);

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return sorted.map(([userId, data], idx) => ({
      rank: idx + 1,
      userId,
      userName: profileMap[userId]?.display_name || 'Artista',
      userAvatar: profileMap[userId]?.avatar_url,
      isOfficial: profileMap[userId]?.is_official_artist || false,
      salesCount: data.count,
      totalVolume: data.volume,
    }));
  }

  // ============== USER RANK ==============

  // Obter rank do usuário em cada categoria
  async getUserRanks(userId) {
    const [xp, jc, nfts, referrals, streaks] = await Promise.all([
      this.getXPLeaderboard('all', 1000),
      this.getJCLeaderboard(1000),
      this.getNFTLeaderboard(1000),
      this.getReferralLeaderboard(1000),
      this.getStreakLeaderboard(1000),
    ]);

    const findRank = (list) => {
      const entry = list.find(e => e.userId === userId);
      return entry ? entry.rank : null;
    };

    return {
      xp: findRank(xp),
      jestcoins: findRank(jc),
      nfts: findRank(nfts),
      referrals: findRank(referrals),
      streak: findRank(streaks),
      totalParticipants: Math.max(xp.length, jc.length),
    };
  }

  // ============== LEADERBOARD ENTITY ==============

  // Atualizar/criar entrada no leaderboard persistido
  async updateLeaderboardEntry(userId, category, score) {
    const existing = await base44.entities.Leaderboard.filter({
      user_id: userId,
      category,
    });

    if (existing.length > 0) {
      const entry = existing[0];
      if (score > entry.score) {
        await base44.entities.Leaderboard.update(entry.id, {
          score,
          previous_score: entry.score,
          updated_at: new Date().toISOString(),
        });
      }
    } else {
      // Get user profile
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      const profile = profiles[0];

      await base44.entities.Leaderboard.create({
        user_id: userId,
        user_name: profile?.display_name || 'Usuário',
        user_avatar: profile?.avatar_url,
        category,
        score,
        previous_score: 0,
      });
    }
  }

  // Recalcular ranks
  async recalculateRanks(category) {
    const entries = await base44.entities.Leaderboard.filter({ category }, '-score');

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const newRank = i + 1;
      const rankChange = entry.rank ? entry.rank - newRank : 0;

      await base44.entities.Leaderboard.update(entry.id, {
        rank: newRank,
        previous_rank: entry.rank || newRank,
        rank_change: rankChange,
      });
    }
  }
}

export const leaderboardService = new LeaderboardServiceClass();
export default leaderboardService;