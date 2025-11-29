/**
 * CommunityService - Serviço completo de gestão de comunidade
 * Integrado com DB, notificações, gamificação e analytics
 */

import { base44 } from "@/api/base44Client";
import { ActivityService } from "@/components/activity/ActivityService";
import { NotificationService } from "@/components/notifications/NotificationService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class CommunityServiceClass {

  // ============== POSTS ==============

  async createPost(userId, data) {
    // Buscar perfil do usuário
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Upload de mídia se houver
    let uploadedUrls = [];
    if (data.mediaFiles && data.mediaFiles.length > 0) {
      for (const file of data.mediaFiles) {
        const result = await base44.integrations.Core.UploadFile({ file });
        uploadedUrls.push(result.file_url);
      }
    }

    // Criar post
    const post = await base44.entities.CommunityPost.create({
      content: data.content,
      author_id: userId,
      author_name: profile?.display_name || userId.split('@')[0],
      author_avatar: profile?.avatar_url,
      author_persona: profile?.persona_type || 'fan',
      post_type: data.postType || 'general',
      media_urls: uploadedUrls.length > 0 ? uploadedUrls : data.mediaUrls || [],
      tags: data.tags || [],
      likes_count: 0,
      comments_count: 0,
      views_count: 0,
      is_pinned: false,
      visibility: data.visibility || 'public',
    });

    // Log activity
    await ActivityService.log(userId, 'post_create', {
      userProfile: profile,
      targetType: 'post',
      targetId: post.id,
      targetName: data.content?.substring(0, 50),
    });

    // Award XP
    await gamificationEngine.awardXP(userId, 15, 'post', 'Criou um post');
    await gamificationEngine.trackAction(userId, 'post');

    // Notificar seguidores (limitado)
    await this._notifyFollowersNewPost(userId, profile, post);

    return post;
  }

  async updatePost(postId, userId, data) {
    // Verificar propriedade
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    const post = posts[0];

    if (!post) throw new Error('Post não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');

    // Atualizar
    const updated = await base44.entities.CommunityPost.update(postId, {
      ...data,
      is_edited: true,
      edited_at: new Date().toISOString(),
    });

    return updated;
  }

  async deletePost(postId, userId, isAdmin = false) {
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    const post = posts[0];

    if (!post) throw new Error('Post não encontrado');
    if (post.author_id !== userId && !isAdmin) throw new Error('Sem permissão');

    // Deletar likes
    const likes = await base44.entities.PostLike.filter({ post_id: postId });
    await Promise.all(likes.map(l => base44.entities.PostLike.delete(l.id)));

    // Deletar comentários
    const comments = await base44.entities.PostComment.filter({ post_id: postId });
    await Promise.all(comments.map(c => base44.entities.PostComment.delete(c.id)));

    // Deletar post
    await base44.entities.CommunityPost.delete(postId);

    return { success: true };
  }

  async pinPost(postId, isPinned = true) {
    await base44.entities.CommunityPost.update(postId, { is_pinned: isPinned });
    return { success: true };
  }

  async getPost(postId) {
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    return posts[0] || null;
  }

  async getFeed(options = {}) {
    const { 
      filter = 'all', 
      sortBy = 'recent', 
      userId = null, 
      limit = 50 
    } = options;

    let posts = [];

    if (filter === 'following' && userId) {
      // Posts de quem o usuário segue
      const follows = await base44.entities.UserFollow.filter({ follower_id: userId });
      const followingIds = follows.map(f => f.following_id);
      
      const allPosts = await base44.entities.CommunityPost.list('-created_date', 200);
      posts = allPosts.filter(p => followingIds.includes(p.author_id));
    } else if (filter === 'artists') {
      posts = await base44.entities.CommunityPost.filter({ author_persona: 'artist' }, '-created_date', limit);
    } else if (filter === 'user' && userId) {
      posts = await base44.entities.CommunityPost.filter({ author_id: userId }, '-created_date', limit);
    } else {
      posts = await base44.entities.CommunityPost.list('-created_date', limit);
    }

    // Aplicar ordenação
    if (sortBy === 'trending') {
      posts.sort((a, b) => this._calculateTrendingScore(b) - this._calculateTrendingScore(a));
    } else if (sortBy === 'popular') {
      posts.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    }

    return posts.slice(0, limit);
  }

  async incrementViews(postId) {
    const posts = await base44.entities.CommunityPost.filter({ id: postId });
    if (posts[0]) {
      await base44.entities.CommunityPost.update(postId, {
        views_count: (posts[0].views_count || 0) + 1,
      });
    }
  }

  // ============== TRENDING ==============

  async getTrendingTags(limit = 10) {
    const posts = await base44.entities.CommunityPost.list('-created_date', 200);
    
    const tagCounts = {};
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

    posts.forEach(post => {
      const postDate = new Date(post.created_date).getTime();
      // Peso maior para posts recentes
      const recencyWeight = postDate > weekAgo ? 2 : 1;
      
      (post.tags || []).forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + recencyWeight;
      });
    });

    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag, count]) => ({ tag, count }));
  }

  async getTrendingPosts(limit = 5) {
    const posts = await base44.entities.CommunityPost.list('-created_date', 100);
    
    return posts
      .map(p => ({ ...p, trendingScore: this._calculateTrendingScore(p) }))
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, limit);
  }

  // ============== MODERATION ==============

  async reportPost(postId, userId, reason) {
    // Criar report
    await base44.entities.AuditLog.create({
      action: 'post_report',
      user_id: userId,
      entity_type: 'CommunityPost',
      entity_id: postId,
      details: { reason },
      severity: 'medium',
    });

    return { success: true };
  }

  async moderatePost(postId, action, moderatorId) {
    const post = await this.getPost(postId);
    if (!post) throw new Error('Post não encontrado');

    if (action === 'remove') {
      await this.deletePost(postId, moderatorId, true);
    } else if (action === 'hide') {
      await base44.entities.CommunityPost.update(postId, { visibility: 'hidden' });
    } else if (action === 'warn') {
      // Notificar autor
      await NotificationService.create(post.author_id, {
        type: 'moderation',
        title: 'Aviso de Moderação',
        message: 'Seu post foi sinalizado por violar as diretrizes da comunidade.',
        icon: 'AlertTriangle',
        color: 'amber',
      });
    }

    // Log de auditoria
    await base44.entities.AuditLog.create({
      action: `post_moderation_${action}`,
      user_id: moderatorId,
      entity_type: 'CommunityPost',
      entity_id: postId,
      details: { action },
      severity: 'medium',
    });

    return { success: true };
  }

  // ============== ANALYTICS ==============

  async getCommunityStats() {
    const posts = await base44.entities.CommunityPost.list();
    const likes = await base44.entities.PostLike.list();
    const comments = await base44.entities.PostComment.list();

    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

    return {
      totalPosts: posts.length,
      postsThisWeek: posts.filter(p => new Date(p.created_date).getTime() > weekAgo).length,
      totalLikes: likes.length,
      totalComments: comments.length,
      avgLikesPerPost: posts.length > 0 ? (likes.length / posts.length).toFixed(1) : 0,
      avgCommentsPerPost: posts.length > 0 ? (comments.length / posts.length).toFixed(1) : 0,
      topPosters: await this._getTopPosters(5),
    };
  }

  async getUserCommunityStats(userId) {
    const posts = await base44.entities.CommunityPost.filter({ author_id: userId });
    const totalLikes = posts.reduce((sum, p) => sum + (p.likes_count || 0), 0);
    const totalComments = posts.reduce((sum, p) => sum + (p.comments_count || 0), 0);
    const totalViews = posts.reduce((sum, p) => sum + (p.views_count || 0), 0);

    return {
      totalPosts: posts.length,
      totalLikes,
      totalComments,
      totalViews,
      avgEngagement: posts.length > 0 ? ((totalLikes + totalComments) / posts.length).toFixed(1) : 0,
    };
  }

  // ============== PRIVATE HELPERS ==============

  _calculateTrendingScore(post) {
    const likes = post.likes_count || 0;
    const comments = post.comments_count || 0;
    const views = post.views_count || 0;
    
    // Peso: comments > likes > views
    const engagementScore = (comments * 3) + (likes * 2) + (views * 0.1);
    
    // Decaimento temporal (posts mais antigos perdem pontos)
    const ageHours = (Date.now() - new Date(post.created_date).getTime()) / (1000 * 60 * 60);
    const timeFactor = Math.pow(0.95, ageHours / 24); // Decai ~5% por dia

    return engagementScore * timeFactor;
  }

  async _notifyFollowersNewPost(userId, profile, post) {
    // Buscar seguidores com notificações habilitadas
    const followers = await base44.entities.UserFollow.filter({
      following_id: userId,
      notifications_enabled: true,
    });

    // Limitar a 50 notificações para evitar spam
    const toNotify = followers.slice(0, 50);

    for (const follower of toNotify) {
      await NotificationService.create(follower.follower_id, {
        type: 'new_post',
        title: 'Novo Post',
        message: `${profile?.display_name || 'Alguém'} publicou um novo post`,
        icon: 'MessageCircle',
        color: 'purple',
        sender_id: userId,
        sender_name: profile?.display_name,
        sender_avatar: profile?.avatar_url,
        action_url: `/community?post=${post.id}`,
      });
    }
  }

  async _getTopPosters(limit = 5) {
    const posts = await base44.entities.CommunityPost.list();
    
    const posterCounts = {};
    posts.forEach(p => {
      if (!posterCounts[p.author_id]) {
        posterCounts[p.author_id] = {
          userId: p.author_id,
          name: p.author_name,
          avatar: p.author_avatar,
          count: 0,
          totalLikes: 0,
        };
      }
      posterCounts[p.author_id].count++;
      posterCounts[p.author_id].totalLikes += p.likes_count || 0;
    });

    return Object.values(posterCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }
}

export const CommunityService = new CommunityServiceClass();
export default CommunityService;