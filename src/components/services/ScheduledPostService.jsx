/**
 * ScheduledPostService - Agendamento de posts
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { CommunityService } from "@/components/community/CommunityService";

class ScheduledPostServiceClass {
  // ============== SCHEDULED POST CRUD ==============

  async schedulePost(userId, data) {
    const {
      content,
      postType = 'general',
      mediaUrls = [],
      tags = [],
      visibility = 'public',
      scheduledFor,
    } = data;

    // Validar data
    if (!scheduledFor) {
      throw new Error('Data de agendamento obrigatória');
    }

    const scheduledDate = new Date(scheduledFor);
    if (scheduledDate <= new Date()) {
      throw new Error('Data deve ser futura');
    }

    // Buscar perfil
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Criar post agendado
    const scheduledPost = await base44.entities.ScheduledPost.create({
      author_id: userId,
      author_name: profile?.display_name || userId.split('@')[0],
      author_avatar: profile?.avatar_url,
      author_persona: profile?.persona_type || 'fan',
      content,
      post_type: postType,
      media_urls: mediaUrls,
      tags,
      visibility,
      scheduled_for: scheduledDate.toISOString(),
      status: 'scheduled',
      retry_count: 0,
    });

    return scheduledPost;
  }

  async updateScheduledPost(scheduledPostId, userId, data) {
    const post = await base44.entities.ScheduledPost.get(scheduledPostId);
    if (!post) throw new Error('Post agendado não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');

    if (post.status !== 'scheduled') {
      throw new Error('Não é possível editar post já publicado ou cancelado');
    }

    const updated = await base44.entities.ScheduledPost.update(scheduledPostId, data);

    return updated;
  }

  async cancelScheduledPost(scheduledPostId, userId) {
    const post = await base44.entities.ScheduledPost.get(scheduledPostId);
    if (!post) throw new Error('Post agendado não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');

    if (post.status !== 'scheduled') {
      throw new Error('Post já foi publicado ou cancelado');
    }

    await base44.entities.ScheduledPost.update(scheduledPostId, {
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
    });

    return { success: true };
  }

  async deleteScheduledPost(scheduledPostId, userId) {
    const post = await base44.entities.ScheduledPost.get(scheduledPostId);
    if (!post) throw new Error('Post agendado não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');

    await base44.entities.ScheduledPost.delete(scheduledPostId);

    return { success: true };
  }

  // ============== QUERIES ==============

  async getScheduledPosts(userId) {
    return base44.entities.ScheduledPost.filter(
      { author_id: userId, status: 'scheduled' },
      'scheduled_for'
    );
  }

  async getAllScheduledPosts() {
    return base44.entities.ScheduledPost.filter(
      { status: 'scheduled' },
      'scheduled_for'
    );
  }

  async getUserScheduledPostHistory(userId) {
    return base44.entities.ScheduledPost.filter(
      { author_id: userId },
      '-created_date',
      100
    );
  }

  // ============== PUBLISHING ==============

  async processScheduledPosts() {
    // Buscar posts que devem ser publicados agora
    const now = new Date().toISOString();
    const allScheduled = await base44.entities.ScheduledPost.filter({
      status: 'scheduled',
    });

    const toPublish = allScheduled.filter(p => p.scheduled_for <= now);

    let published = 0;
    let failed = 0;

    for (const scheduledPost of toPublish) {
      try {
        // Criar post real
        const post = await CommunityService.createPost(scheduledPost.author_id, {
          content: scheduledPost.content,
          postType: scheduledPost.post_type,
          mediaUrls: scheduledPost.media_urls,
          tags: scheduledPost.tags,
          visibility: scheduledPost.visibility,
        });

        // Atualizar scheduled post
        await base44.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'published',
          published_at: new Date().toISOString(),
          published_post_id: post.id,
        });

        published++;
      } catch (error) {
        // Marcar como failed
        await base44.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'failed',
          error_message: error.message,
          retry_count: (scheduledPost.retry_count || 0) + 1,
          last_retry_at: new Date().toISOString(),
        });

        failed++;

        // Se falhou menos de 3 vezes, reagendar para daqui 5 minutos
        if ((scheduledPost.retry_count || 0) < 3) {
          await base44.entities.ScheduledPost.update(scheduledPost.id, {
            status: 'scheduled',
            scheduled_for: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          });
        }
      }
    }

    return {
      processed: toPublish.length,
      published,
      failed,
    };
  }

  async publishNow(scheduledPostId, userId) {
    const post = await base44.entities.ScheduledPost.get(scheduledPostId);
    if (!post) throw new Error('Post agendado não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');

    if (post.status !== 'scheduled') {
      throw new Error('Post não está agendado');
    }

    // Criar post real
    const publishedPost = await CommunityService.createPost(post.author_id, {
      content: post.content,
      postType: post.post_type,
      mediaUrls: post.media_urls,
      tags: post.tags,
      visibility: post.visibility,
    });

    // Atualizar scheduled post
    await base44.entities.ScheduledPost.update(scheduledPostId, {
      status: 'published',
      published_at: new Date().toISOString(),
      published_post_id: publishedPost.id,
    });

    return { success: true, post: publishedPost };
  }

  async closePoll(pollId) {
    await base44.entities.PostPoll.update(pollId, {
      status: 'closed',
      closed_at: new Date().toISOString(),
    });

    return { success: true };
  }

  // ============== STATS ==============

  async getUserScheduledStats(userId) {
    const posts = await base44.entities.ScheduledPost.filter({ author_id: userId });

    return {
      total: posts.length,
      scheduled: posts.filter(p => p.status === 'scheduled').length,
      published: posts.filter(p => p.status === 'published').length,
      failed: posts.filter(p => p.status === 'failed').length,
      cancelled: posts.filter(p => p.status === 'cancelled').length,
    };
  }
}

export const scheduledPostService = new ScheduledPostServiceClass();
export default scheduledPostService;