import { base44 } from '@/api/base44Client';

class CommunityServiceClass {
  // ============== POSTS ==============

  async getPosts(options = {}) {
    const { 
      limit = 20, 
      skip = 0, 
      type = 'all', 
      authorId = null,
      tag = null,
      sortBy = '-created_date' 
    } = options;

    let filter = {};

    if (type !== 'all') {
      filter.post_type = type;
    }

    if (authorId) {
      filter.author_id = authorId;
    }

    const posts = await base44.entities.CommunityPost.filter(filter, sortBy, limit + skip);
    
    // Filter by tag if needed
    let filteredPosts = posts;
    if (tag) {
      filteredPosts = posts.filter(p => p.tags?.includes(tag));
    }

    return filteredPosts.slice(skip, skip + limit);
  }

  async getPost(postId) {
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    return posts[0] || null;
  }

  async getFeed(userId, options = {}) {
    const { limit = 20, feedType = 'all' } = options;

    if (feedType === 'following') {
      // Get following list
      const follows = await base44.entities.UserFollow.filter({ follower_id: userId });
      const followingIds = follows.map(f => f.following_id);

      if (followingIds.length === 0) return [];

      const allPosts = await base44.entities.CommunityPost.filter({}, '-created_date', 200);
      return allPosts
        .filter(p => followingIds.includes(p.author_id))
        .slice(0, limit);
    }

    // All posts
    return this.getPosts({ limit, sortBy: '-created_date' });
  }

  async getPinnedPosts(limit = 5) {
    return base44.entities.CommunityPost.filter({ is_pinned: true }, '-created_date', limit);
  }

  async getTrendingPosts(limit = 10) {
    // Get recent posts and sort by engagement
    const recentPosts = await base44.entities.CommunityPost.filter({}, '-created_date', 100);
    
    return recentPosts
      .map(p => ({
        ...p,
        engagement: (p.likes_count || 0) * 2 + (p.comments_count || 0) * 3,
      }))
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, limit);
  }

  async deletePost(postId, userId, isAdmin = false) {
    const post = await this.getPost(postId);
    if (!post) return { success: false, error: 'Post não encontrado' };
    if (post.author_id !== userId && !isAdmin) {
      return { success: false, error: 'Sem permissão' };
    }

    // Delete associated likes
    const likes = await base44.entities.PostLike.filter({ post_id: postId });
    await Promise.all(likes.map(l => base44.entities.PostLike.delete(l.id)));

    // Delete associated comments
    const comments = await base44.entities.PostComment.filter({ post_id: postId });
    await Promise.all(comments.map(c => base44.entities.PostComment.delete(c.id)));

    // Delete post
    await base44.entities.CommunityPost.delete(postId);

    return { success: true };
  }

  async pinPost(postId, isPinned = true) {
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    if (posts[0]) {
      await base44.entities.CommunityPost.update(posts[0].id, { is_pinned: isPinned });
    }
    return { success: true };
  }

  // ============== SEARCH ==============

  async searchPosts(query, limit = 20) {
    const allPosts = await base44.entities.CommunityPost.filter({}, '-created_date', 200);
    const lowerQuery = query.toLowerCase();

    return allPosts
      .filter(p => 
        p.content?.toLowerCase().includes(lowerQuery) ||
        p.author_name?.toLowerCase().includes(lowerQuery) ||
        p.tags?.some(t => t.toLowerCase().includes(lowerQuery))
      )
      .slice(0, limit);
  }

  // ============== TRENDING TAGS ==============

  async getTrendingTags(limit = 10) {
    const recentPosts = await base44.entities.CommunityPost.filter({}, '-created_date', 100);
    
    const tagCounts = {};
    recentPosts.forEach(post => {
      (post.tags || []).forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag, count]) => ({ tag, count }));
  }

  // ============== USER STATS ==============

  async getUserCommunityStats(userId) {
    const [posts, likes, comments] = await Promise.all([
      base44.entities.CommunityPost.filter({ author_id: userId }),
      base44.entities.PostLike.filter({ user_id: userId }),
      base44.entities.PostComment.filter({ user_id: userId }),
    ]);

    const totalLikesReceived = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);
    const totalCommentsReceived = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);

    return {
      postsCount: posts.length,
      likesGiven: likes.length,
      commentsGiven: comments.length,
      likesReceived: totalLikesReceived,
      commentsReceived: totalCommentsReceived,
      engagement: totalLikesReceived + totalCommentsReceived,
    };
  }
}

export const CommunityService = new CommunityServiceClass();
export default CommunityService;