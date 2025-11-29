/**
 * ScheduledPostService - Agendamento de posts
 * Criação, edição e publicação automática
 */

import { base44 } from "@/api/base44Client";

class ScheduledPostServiceClass {
  // Agendar post
  async schedulePost(userId, data) {
    const { content, media_urls, post_type, tags, scheduled_for } = data;

    // Validate scheduled time (must be in the future)
    if (new Date(scheduled_for) <= new Date()) {
      return { success: false, error: 'A data de agendamento deve ser no futuro' };
    }

    // Get user profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    const scheduledPost = await base44.entities.ScheduledPost.create({
      author_id: userId,
      author_name: profile?.display_name || 'Usuário',
      content,
      media_urls: media_urls || [],
      post_type: post_type || 'general',
      tags: tags || [],
      scheduled_for,
      status: 'scheduled',
    });

    return { success: true, scheduledPost };
  }

  // Editar post agendado
  async updateScheduledPost(postId, userId, data) {
    const posts = await base44.entities.ScheduledPost.filter({ id: postId });
    const post = posts[0];

    if (!post) {
      return { success: false, error: 'Post não encontrado' };
    }

    if (post.author_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (post.status !== 'scheduled') {
      return { success: false, error: 'Post já foi publicado ou cancelado' };
    }

    // Validate new scheduled time if changing
    if (data.scheduled_for && new Date(data.scheduled_for) <= new Date()) {
      return { success: false, error: 'A data de agendamento deve ser no futuro' };
    }

    await base44.entities.ScheduledPost.update(postId, data);

    return { success: true };
  }

  // Cancelar post agendado
  async cancelScheduledPost(postId, userId) {
    const posts = await base44.entities.ScheduledPost.filter({ id: postId });
    const post = posts[0];

    if (!post || post.author_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (post.status !== 'scheduled') {
      return { success: false, error: 'Post já foi publicado ou cancelado' };
    }

    await base44.entities.ScheduledPost.update(postId, { status: 'cancelled' });

    return { success: true };
  }

  // Publicar imediatamente
  async publishNow(postId, userId) {
    const posts = await base44.entities.ScheduledPost.filter({ id: postId });
    const post = posts[0];

    if (!post || post.author_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (post.status !== 'scheduled') {
      return { success: false, error: 'Post já foi publicado ou cancelado' };
    }

    return this._publishPost(post);
  }

  // Listar posts agendados do usuário
  async getUserScheduledPosts(userId) {
    return base44.entities.ScheduledPost.filter(
      { author_id: userId, status: 'scheduled' },
      'scheduled_for',
      50
    );
  }

  // Processar posts agendados (chamado pelo cron)
  async processScheduledPosts() {
    const now = new Date().toISOString();

    // Get posts due for publishing
    const duePosts = await base44.entities.ScheduledPost.filter({
      status: 'scheduled',
    });

    const postsToPublish = duePosts.filter(p => 
      new Date(p.scheduled_for) <= new Date(now)
    );

    const results = [];

    for (const post of postsToPublish) {
      const result = await this._publishPost(post);
      results.push(result);
    }

    return {
      processed: results.length,
      success: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    };
  }

  // Publicar post (interno)
  async _publishPost(scheduledPost) {
    try {
      // Get author profile
      const profiles = await base44.entities.Profile.filter({ 
        created_by: scheduledPost.author_id 
      });
      const profile = profiles[0];

      // Create the actual post
      const newPost = await base44.entities.CommunityPost.create({
        content: scheduledPost.content,
        author_id: scheduledPost.author_id,
        author_name: scheduledPost.author_name,
        author_avatar: profile?.avatar_url,
        author_persona: profile?.persona_type || 'fan',
        post_type: scheduledPost.post_type,
        media_urls: scheduledPost.media_urls,
        tags: scheduledPost.tags,
        likes_count: 0,
        comments_count: 0,
        is_pinned: false,
      });

      // Update scheduled post status
      await base44.entities.ScheduledPost.update(scheduledPost.id, {
        status: 'published',
        published_post_id: newPost.id,
      });

      return { success: true, post: newPost };
    } catch (error) {
      // Mark as failed
      await base44.entities.ScheduledPost.update(scheduledPost.id, {
        status: 'failed',
        error_message: error.message,
      });

      return { success: false, error: error.message };
    }
  }
}

export const scheduledPostService = new ScheduledPostServiceClass();
export default scheduledPostService;