import { base44 } from '@/api/base44Client';
import { NotificationService } from '@/components/notifications/NotificationService';
import { ActivityService } from '@/components/activity/ActivityService';
import { gamificationEngine } from '@/components/gamification/GamificationEngine';

class PostInteractionServiceClass {
  // ============== LIKES ==============

  async likePost(postId, userId, reactionType = 'like') {
    // Check if already liked
    const existing = await base44.entities.PostLike.filter({
      post_id: postId,
      user_id: userId,
    });

    if (existing.length > 0) {
      // Update reaction type if different
      if (existing[0].reaction_type !== reactionType) {
        await base44.entities.PostLike.update(existing[0].id, { reaction_type: reactionType });
        return { success: true, action: 'updated', reactionType };
      }
      return { success: false, error: 'Já curtido' };
    }

    // Get user profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Create like
    await base44.entities.PostLike.create({
      post_id: postId,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      reaction_type: reactionType,
    });

    // Update post likes count
    await this.updatePostLikesCount(postId);

    // Get post for notification
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    const post = posts[0];

    if (post && post.author_id !== userId) {
      // Notify post author
      await NotificationService.notifyLike(post.author_id, profile, post);
    }

    // Award XP
    await gamificationEngine.awardXP(userId, 2, 'like', 'Curtiu um post');
    await gamificationEngine.trackAction(userId, 'like');

    return { success: true, action: 'liked', reactionType };
  }

  async unlikePost(postId, userId) {
    const existing = await base44.entities.PostLike.filter({
      post_id: postId,
      user_id: userId,
    });

    if (existing.length === 0) {
      return { success: false, error: 'Não curtido' };
    }

    await base44.entities.PostLike.delete(existing[0].id);
    await this.updatePostLikesCount(postId);

    return { success: true, action: 'unliked' };
  }

  async toggleLike(postId, userId, reactionType = 'like') {
    const isLiked = await this.hasLiked(postId, userId);
    if (isLiked) {
      return this.unlikePost(postId, userId);
    } else {
      return this.likePost(postId, userId, reactionType);
    }
  }

  async hasLiked(postId, userId) {
    const like = await base44.entities.PostLike.filter({
      post_id: postId,
      user_id: userId,
    });
    return like.length > 0;
  }

  async getUserReaction(postId, userId) {
    const like = await base44.entities.PostLike.filter({
      post_id: postId,
      user_id: userId,
    });
    return like[0]?.reaction_type || null;
  }

  async getPostLikes(postId, limit = 50) {
    return base44.entities.PostLike.filter({ post_id: postId }, '-created_date', limit);
  }

  async getLikesCount(postId) {
    const likes = await base44.entities.PostLike.filter({ post_id: postId });
    return likes.length;
  }

  async getReactionCounts(postId) {
    const likes = await base44.entities.PostLike.filter({ post_id: postId });
    const counts = { like: 0, love: 0, fire: 0, clap: 0, mind_blown: 0, total: likes.length };
    likes.forEach(l => {
      counts[l.reaction_type] = (counts[l.reaction_type] || 0) + 1;
    });
    return counts;
  }

  // ============== COMMENTS ==============

  async addComment(postId, userId, content, parentId = null) {
    // Get user profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Extract mentions (@username)
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;
    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[1]);
    }

    // Create comment
    const comment = await base44.entities.PostComment.create({
      post_id: postId,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      user_persona: profile?.persona_type || 'fan',
      content,
      parent_id: parentId,
      mentions,
    });

    // Update post comments count
    await this.updatePostCommentsCount(postId);

    // Update parent reply count if this is a reply
    if (parentId) {
      await this.updateCommentRepliesCount(parentId);
    }

    // Get post for notification
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    const post = posts[0];

    if (post && post.author_id !== userId) {
      // Notify post author
      await NotificationService.notifyComment(post.author_id, profile, post, content);
    }

    // Notify mentioned users
    // (In production, would resolve @usernames to user IDs)

    // Award XP
    await gamificationEngine.awardXP(userId, 5, 'comment', 'Comentou em um post');
    await gamificationEngine.trackAction(userId, 'comment');

    // Log activity
    await ActivityService.log(userId, 'post_comment', {
      userProfile: profile,
      targetType: 'post',
      targetId: postId,
      targetUserId: post?.author_id,
      targetUserName: post?.author_name,
    });

    return { success: true, comment };
  }

  async editComment(commentId, userId, newContent) {
    const comments = await base44.entities.PostComment.filter({ id: commentId });
    const comment = comments[0];

    if (!comment) {
      return { success: false, error: 'Comentário não encontrado' };
    }

    if (comment.user_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.PostComment.update(commentId, {
      content: newContent,
      is_edited: true,
      edited_at: new Date().toISOString(),
    });

    return { success: true };
  }

  async deleteComment(commentId, userId, isAdmin = false) {
    const comments = await base44.entities.PostComment.filter({ id: commentId });
    const comment = comments[0];

    if (!comment) {
      return { success: false, error: 'Comentário não encontrado' };
    }

    if (comment.user_id !== userId && !isAdmin) {
      return { success: false, error: 'Sem permissão' };
    }

    const postId = comment.post_id;
    const parentId = comment.parent_id;

    // Delete replies first
    const replies = await base44.entities.PostComment.filter({ parent_id: commentId });
    await Promise.all(replies.map(r => base44.entities.PostComment.delete(r.id)));

    // Delete comment
    await base44.entities.PostComment.delete(commentId);

    // Update counts
    await this.updatePostCommentsCount(postId);
    if (parentId) {
      await this.updateCommentRepliesCount(parentId);
    }

    return { success: true };
  }

  async getComments(postId, limit = 50) {
    // Get top-level comments only
    const comments = await base44.entities.PostComment.filter(
      { post_id: postId },
      '-created_date',
      limit
    );
    return comments.filter(c => !c.parent_id);
  }

  async getReplies(commentId, limit = 20) {
    return base44.entities.PostComment.filter(
      { parent_id: commentId },
      'created_date',
      limit
    );
  }

  async getCommentsWithReplies(postId, limit = 50) {
    const allComments = await base44.entities.PostComment.filter(
      { post_id: postId },
      'created_date',
      200
    );

    // Organize into tree
    const topLevel = allComments.filter(c => !c.parent_id);
    const repliesMap = {};
    
    allComments.filter(c => c.parent_id).forEach(reply => {
      if (!repliesMap[reply.parent_id]) {
        repliesMap[reply.parent_id] = [];
      }
      repliesMap[reply.parent_id].push(reply);
    });

    return topLevel.slice(0, limit).map(comment => ({
      ...comment,
      replies: repliesMap[comment.id] || [],
    }));
  }

  async pinComment(commentId, isPinned = true) {
    await base44.entities.PostComment.update(commentId, { is_pinned: isPinned });
    return { success: true };
  }

  // ============== HELPERS ==============

  async updatePostLikesCount(postId) {
    const count = await this.getLikesCount(postId);
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    if (posts[0]) {
      await base44.entities.CommunityPost.update(posts[0].id, { likes_count: count });
    }
  }

  async updatePostCommentsCount(postId) {
    const comments = await base44.entities.PostComment.filter({ post_id: postId });
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    if (posts[0]) {
      await base44.entities.CommunityPost.update(posts[0].id, { comments_count: comments.length });
    }
  }

  async updateCommentRepliesCount(commentId) {
    const replies = await base44.entities.PostComment.filter({ parent_id: commentId });
    await base44.entities.PostComment.update(commentId, { replies_count: replies.length });
  }

  // Get user's liked posts
  async getUserLikedPosts(userId, limit = 50) {
    const likes = await base44.entities.PostLike.filter({ user_id: userId }, '-created_date', limit);
    return likes.map(l => l.post_id);
  }
}

export const PostInteractionService = new PostInteractionServiceClass();
export default PostInteractionService;