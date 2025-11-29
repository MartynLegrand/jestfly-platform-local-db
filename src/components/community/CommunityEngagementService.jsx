/**
 * CommunityEngagementService - Métricas e engajamento da comunidade
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";

class CommunityEngagementServiceClass {
  // ============== MÉTRICAS ==============

  // Métricas gerais da comunidade
  async getCommunityMetrics() {
    const [profiles, posts, follows, transactions] = await Promise.all([
      base44.entities.Profile.list(),
      base44.entities.CommunityPost.list(),
      base44.entities.UserFollow.list(),
      base44.entities.Transaction.list(),
    ]);

    // Calcular métricas
    const totalUsers = profiles.length;
    const totalPosts = posts.length;
    const totalFollows = follows.length;
    const totalEngagement = posts.reduce((sum, p) => 
      sum + (p.likes_count || 0) + (p.comments_count || 0), 0
    );
    const totalJCCirculating = transactions.reduce((sum, t) => {
      if (t.type === 'earn') return sum + (t.amount || 0);
      if (t.type === 'spend') return sum - (t.amount || 0);
      return sum;
    }, 0);

    // Usuários ativos (postaram nos últimos 7 dias)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const activeUsers = new Set(
      posts.filter(p => p.created_date > weekAgo).map(p => p.author_id)
    ).size;

    return {
      totalUsers,
      activeUsers,
      activeUserRate: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
      totalPosts,
      totalFollows,
      totalEngagement,
      avgEngagementPerPost: totalPosts > 0 ? Math.round(totalEngagement / totalPosts) : 0,
      totalJCCirculating: Math.max(0, totalJCCirculating),
      followsPerUser: totalUsers > 0 ? (totalFollows / totalUsers).toFixed(1) : 0,
    };
  }

  // Métricas de um usuário específico
  async getUserEngagementMetrics(userId) {
    const [posts, followers, following, likes, comments] = await Promise.all([
      base44.entities.CommunityPost.filter({ author_id: userId }),
      base44.entities.UserFollow.filter({ following_id: userId }),
      base44.entities.UserFollow.filter({ follower_id: userId }),
      base44.entities.PostLike.filter({ user_id: userId }),
      base44.entities.PostComment.filter({ author_id: userId }),
    ]);

    const totalLikesReceived = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);
    const totalCommentsReceived = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);

    return {
      postsCount: posts.length,
      followersCount: followers.length,
      followingCount: following.length,
      likesGiven: likes.length,
      commentsGiven: comments.length,
      likesReceived: totalLikesReceived,
      commentsReceived: totalCommentsReceived,
      engagementRate: posts.length > 0 
        ? Math.round((totalLikesReceived + totalCommentsReceived) / posts.length) 
        : 0,
    };
  }

  // Top engagers da semana
  async getTopEngagers(limit = 10) {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [posts, likes, comments] = await Promise.all([
      base44.entities.CommunityPost.list(),
      base44.entities.PostLike.list(),
      base44.entities.PostComment.list(),
    ]);

    // Count engagement per user
    const engagement = {};

    posts.filter(p => p.created_date > weekAgo).forEach(p => {
      engagement[p.author_id] = (engagement[p.author_id] || 0) + 5; // Posts worth 5 points
    });

    likes.filter(l => l.created_date > weekAgo).forEach(l => {
      engagement[l.user_id] = (engagement[l.user_id] || 0) + 1;
    });

    comments.filter(c => c.created_date > weekAgo).forEach(c => {
      engagement[c.author_id] = (engagement[c.author_id] || 0) + 2;
    });

    // Sort and get profiles
    const sorted = Object.entries(engagement)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return sorted.map(([userId, score], idx) => ({
      rank: idx + 1,
      userId,
      userName: profileMap[userId]?.display_name || 'Usuário',
      userAvatar: profileMap[userId]?.avatar_url,
      isOfficial: profileMap[userId]?.is_official_artist || false,
      engagementScore: score,
    }));
  }

  // Trending content (posts com mais engajamento recente)
  async getTrendingContent(limit = 10) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const posts = await base44.entities.CommunityPost.list('-created_date', 100);
    
    // Calculate trending score
    const scored = posts
      .filter(p => p.created_date > dayAgo)
      .map(p => ({
        ...p,
        trendingScore: (p.likes_count || 0) * 2 + (p.comments_count || 0) * 3 + (p.views_count || 0) * 0.1,
      }))
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, limit);

    return scored;
  }

  // ============== HASHTAGS / TRENDING ==============

  // Extrair e contar hashtags
  async getTrendingHashtags(limit = 10) {
    const posts = await base44.entities.CommunityPost.list('-created_date', 500);
    
    const hashtagCounts = {};
    const hashtagRegex = /#(\w+)/g;

    posts.forEach(post => {
      const matches = post.content?.match(hashtagRegex) || [];
      matches.forEach(tag => {
        const normalized = tag.toLowerCase();
        hashtagCounts[normalized] = (hashtagCounts[normalized] || 0) + 1;
      });

      // Also count from tags array
      (post.tags || []).forEach(tag => {
        const normalized = `#${tag.toLowerCase()}`;
        hashtagCounts[normalized] = (hashtagCounts[normalized] || 0) + 1;
      });
    });

    return Object.entries(hashtagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag, count], idx) => ({
        rank: idx + 1,
        tag,
        count,
      }));
  }

  // ============== GROWTH ==============

  // Métricas de crescimento
  async getGrowthMetrics() {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString();

    const profiles = await base44.entities.Profile.list();
    const posts = await base44.entities.CommunityPost.list();
    const transactions = await base44.entities.Transaction.list();

    // Users growth
    const usersThisMonth = profiles.filter(p => p.created_date >= thisMonth).length;
    const usersLastMonth = profiles.filter(p => 
      p.created_date >= lastMonth && p.created_date < thisMonth
    ).length;
    const userGrowth = usersLastMonth > 0 
      ? Math.round(((usersThisMonth - usersLastMonth) / usersLastMonth) * 100) 
      : 100;

    // Posts growth
    const postsThisMonth = posts.filter(p => p.created_date >= thisMonth).length;
    const postsLastMonth = posts.filter(p => 
      p.created_date >= lastMonth && p.created_date < thisMonth
    ).length;
    const postGrowth = postsLastMonth > 0 
      ? Math.round(((postsThisMonth - postsLastMonth) / postsLastMonth) * 100) 
      : 100;

    // JC volume
    const volumeThisMonth = transactions
      .filter(t => t.created_date >= thisMonth && t.type === 'earn')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    const volumeLastMonth = transactions
      .filter(t => t.created_date >= lastMonth && t.created_date < thisMonth && t.type === 'earn')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    const volumeGrowth = volumeLastMonth > 0 
      ? Math.round(((volumeThisMonth - volumeLastMonth) / volumeLastMonth) * 100) 
      : 100;

    return {
      users: {
        thisMonth: usersThisMonth,
        lastMonth: usersLastMonth,
        growth: userGrowth,
      },
      posts: {
        thisMonth: postsThisMonth,
        lastMonth: postsLastMonth,
        growth: postGrowth,
      },
      jcVolume: {
        thisMonth: volumeThisMonth,
        lastMonth: volumeLastMonth,
        growth: volumeGrowth,
      },
    };
  }
}

export const communityEngagementService = new CommunityEngagementServiceClass();
export default communityEngagementService;