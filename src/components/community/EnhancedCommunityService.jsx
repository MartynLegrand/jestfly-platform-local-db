/**
 * EnhancedCommunityService - Serviço completo para comunidade
 * Gerencia posts, comentários, likes, trending, moderação
 */

import { base44 } from "@/api/base44Client";

class EnhancedCommunityServiceClass {
  
  // ============== POSTS ==============
  
  async createPost(userId, data) {
    const { content, mediaUrls = [], nftData = null, visibility = 'public', tags = [] } = data;

    // Get user profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Extract hashtags from content
    const hashtagRegex = /#(\w+)/g;
    const extractedTags = [];
    let match;
    while ((match = hashtagRegex.exec(content)) !== null) {
      extractedTags.push(match[1].toLowerCase());
    }

    // Extract mentions
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[1]);
    }

    // Create post
    const post = await base44.entities.CommunityPost.create({
      author_id: userId,
      author_name: profile?.display_name || userId.split('@')[0],
      author_avatar: profile?.avatar_url,
      author_persona: profile?.persona_type || 'fan',
      content,
      media_urls: mediaUrls,
      nft_data: nftData,
      visibility,
      tags: [...new Set([...tags, ...extractedTags])],
      mentions,
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
      views_count: 0,
      is_pinned: false,
      is_featured: false,
    });

    // Notify mentioned users
    if (mentions.length > 0) {
      await this._notifyMentions(mentions, userId, profile?.display_name, post.id, 'post');
    }

    // Award XP
    await this._awardXP(userId, 10, 'create_post');

    // Log activity
    await base44.entities.ActivityFeed.create({
      user_id: userId,
      user_name: profile?.display_name,
      user_avatar: profile?.avatar_url,
      user_persona: profile?.persona_type,
      action: 'post_create',
      target_type: 'post',
      target_id: post.id,
      visibility: 'public',
    });

    return post;
  }

  async getPost(postId) {
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    return posts[0] || null;
  }

  async updatePost(postId, userId, updates) {
    const post = await this.getPost(postId);
    if (!post) return { success: false, error: 'Post não encontrado' };
    if (post.author_id !== userId) return { success: false, error: 'Sem permissão' };

    await base44.entities.CommunityPost.update(postId, {
      ...updates,
      is_edited: true,
      edited_at: new Date().toISOString(),
    });

    return { success: true };
  }

  async deletePost(postId, userId, isAdmin = false) {
    const post = await this.getPost(postId);
    if (!post) return { success: false, error: 'Post não encontrado' };
    if (post.author_id !== userId && !isAdmin) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.CommunityPost.delete(postId);

    // Delete associated comments and likes
    const comments = await base44.entities.PostComment.filter({ post_id: postId });
    for (const c of comments) {
      await base44.entities.PostComment.delete(c.id);
    }

    const likes = await base44.entities.PostLike.filter({ post_id: postId });
    for (const l of likes) {
      await base44.entities.PostLike.delete(l.id);
    }

    return { success: true };
  }

  // ============== FEED ==============

  async getFeed(userId, options = {}) {
    const { type = 'all', limit = 20, skip = 0 } = options;

    let posts = [];

    if (type === 'following') {
      // Get posts from followed users
      const follows = await base44.entities.UserFollow.filter({ follower_id: userId });
      const followingIds = follows.map(f => f.following_id);

      if (followingIds.length > 0) {
        posts = await base44.entities.CommunityPost.filter({}, '-created_date', 100);
        posts = posts.filter(p => followingIds.includes(p.author_id) || p.author_id === userId);
      }
    } else {
      // Get all public posts
      posts = await base44.entities.CommunityPost.filter(
        { visibility: 'public' },
        '-created_date',
        100
      );
    }

    // Filter out hidden/reported posts
    posts = posts.filter(p => !p.is_hidden);

    // Sort: pinned first, then featured, then by date
    posts.sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      if (a.is_featured && !b.is_featured) return -1;
      if (!a.is_featured && b.is_featured) return 1;
      return new Date(b.created_date) - new Date(a.created_date);
    });

    // Paginate
    posts = posts.slice(skip, skip + limit);

    // Increment view count
    for (const post of posts) {
      await base44.entities.CommunityPost.update(post.id, {
        views_count: (post.views_count || 0) + 1,
      });
    }

    return posts;
  }

  async getUserPosts(userId, limit = 20) {
    return base44.entities.CommunityPost.filter(
      { author_id: userId },
      '-created_date',
      limit
    );
  }

  // ============== LIKES ==============

  async toggleLike(postId, userId, reactionType = 'like') {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Check existing like
    const likes = await base44.entities.PostLike.filter({
      post_id: postId,
      user_id: userId,
    });

    const existingLike = likes[0];

    if (existingLike) {
      // Remove like
      await base44.entities.PostLike.delete(existingLike.id);

      // Decrement count
      const post = await this.getPost(postId);
      if (post) {
        await base44.entities.CommunityPost.update(postId, {
          likes_count: Math.max(0, (post.likes_count || 1) - 1),
        });
      }

      return { liked: false };
    } else {
      // Add like
      await base44.entities.PostLike.create({
        post_id: postId,
        user_id: userId,
        user_name: profile?.display_name || userId.split('@')[0],
        user_avatar: profile?.avatar_url,
        reaction_type: reactionType,
      });

      // Increment count
      const post = await this.getPost(postId);
      if (post) {
        await base44.entities.CommunityPost.update(postId, {
          likes_count: (post.likes_count || 0) + 1,
        });

        // Notify author
        if (post.author_id !== userId) {
          await base44.entities.Notification.create({
            user_id: post.author_id,
            type: 'like',
            title: 'Nova curtida!',
            message: `${profile?.display_name} curtiu seu post`,
            icon: 'Heart',
            color: 'pink',
            action_url: `/post/${postId}`,
            sender_id: userId,
            sender_name: profile?.display_name,
            sender_avatar: profile?.avatar_url,
          });
        }
      }

      return { liked: true };
    }
  }

  async isLiked(postId, userId) {
    const likes = await base44.entities.PostLike.filter({
      post_id: postId,
      user_id: userId,
    });
    return likes.length > 0;
  }

  async getPostLikes(postId, limit = 50) {
    return base44.entities.PostLike.filter({ post_id: postId }, '-created_date', limit);
  }

  // ============== COMMENTS ==============

  async addComment(postId, userId, content, parentId = null) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Extract mentions
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;
    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[1]);
    }

    const comment = await base44.entities.PostComment.create({
      post_id: postId,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      user_persona: profile?.persona_type || 'fan',
      content,
      parent_id: parentId,
      mentions,
      likes_count: 0,
      replies_count: 0,
    });

    // Update post comment count
    const post = await this.getPost(postId);
    if (post) {
      await base44.entities.CommunityPost.update(postId, {
        comments_count: (post.comments_count || 0) + 1,
      });

      // Notify post author
      if (post.author_id !== userId) {
        await base44.entities.Notification.create({
          user_id: post.author_id,
          type: 'comment',
          title: 'Novo comentário!',
          message: `${profile?.display_name}: ${content.substring(0, 50)}`,
          icon: 'MessageCircle',
          color: 'blue',
          action_url: `/post/${postId}`,
          sender_id: userId,
          sender_name: profile?.display_name,
          sender_avatar: profile?.avatar_url,
        });
      }
    }

    // If reply, update parent and notify
    if (parentId) {
      const parentComments = await base44.entities.PostComment.filter({ id: parentId });
      const parent = parentComments[0];
      if (parent) {
        await base44.entities.PostComment.update(parentId, {
          replies_count: (parent.replies_count || 0) + 1,
        });

        if (parent.user_id !== userId) {
          await base44.entities.Notification.create({
            user_id: parent.user_id,
            type: 'comment',
            title: 'Nova resposta!',
            message: `${profile?.display_name} respondeu seu comentário`,
            icon: 'Reply',
            color: 'purple',
            action_url: `/post/${postId}`,
          });
        }
      }
    }

    // Notify mentions
    if (mentions.length > 0) {
      await this._notifyMentions(mentions, userId, profile?.display_name, postId, 'comment');
    }

    return comment;
  }

  async getComments(postId, parentId = null, limit = 50) {
    const filter = { post_id: postId };
    if (parentId === null) {
      // Top-level comments only
      const all = await base44.entities.PostComment.filter(filter, '-created_date', limit);
      return all.filter(c => !c.parent_id);
    } else {
      filter.parent_id = parentId;
      return base44.entities.PostComment.filter(filter, 'created_date', limit);
    }
  }

  async deleteComment(commentId, userId, isAdmin = false) {
    const comments = await base44.entities.PostComment.filter({ id: commentId });
    const comment = comments[0];

    if (!comment) return { success: false, error: 'Comentário não encontrado' };
    if (comment.user_id !== userId && !isAdmin) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.PostComment.delete(commentId);

    // Update post count
    const post = await this.getPost(comment.post_id);
    if (post) {
      await base44.entities.CommunityPost.update(comment.post_id, {
        comments_count: Math.max(0, (post.comments_count || 1) - 1),
      });
    }

    return { success: true };
  }

  // ============== TRENDING ==============

  async getTrendingTags(limit = 10) {
    const posts = await base44.entities.CommunityPost.filter({}, '-created_date', 200);

    // Count tags
    const tagCounts = {};
    posts.forEach(p => {
      (p.tags || []).forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    // Sort by count
    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag, count]) => ({ tag, count }));
  }

  async getTrendingPosts(limit = 10) {
    const posts = await base44.entities.CommunityPost.filter(
      { visibility: 'public' },
      '-created_date',
      100
    );

    // Score based on engagement
    const scored = posts.map(p => ({
      ...p,
      score: (p.likes_count || 0) * 2 + 
             (p.comments_count || 0) * 3 + 
             (p.shares_count || 0) * 5 +
             (p.views_count || 0) * 0.1,
    }));

    return scored.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  async getPostsByTag(tag, limit = 20) {
    const posts = await base44.entities.CommunityPost.filter({}, '-created_date', 100);
    return posts.filter(p => p.tags?.includes(tag.toLowerCase())).slice(0, limit);
  }

  // ============== HELPERS ==============

  async _notifyMentions(mentions, senderId, senderName, targetId, targetType) {
    const profiles = await base44.entities.Profile.list();

    for (const mention of mentions) {
      const profile = profiles.find(p => 
        p.display_name?.toLowerCase() === mention.toLowerCase() ||
        p.created_by?.split('@')[0].toLowerCase() === mention.toLowerCase()
      );

      if (profile && profile.created_by !== senderId) {
        await base44.entities.Notification.create({
          user_id: profile.created_by,
          type: 'mention',
          title: 'Você foi mencionado!',
          message: `${senderName} mencionou você em um ${targetType === 'post' ? 'post' : 'comentário'}`,
          icon: 'AtSign',
          color: 'blue',
          action_url: `/post/${targetId}`,
          sender_id: senderId,
          sender_name: senderName,
        });
      }
    }
  }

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

export const EnhancedCommunityService = new EnhancedCommunityServiceClass();
export default EnhancedCommunityService;