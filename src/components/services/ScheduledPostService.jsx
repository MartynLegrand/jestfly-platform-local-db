/**
 * ScheduledPostService - Agendamento de posts
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { CommunityService } from "@/components/community/CommunityService";

class ScheduledPostServiceClass {
  
  async schedulePost(userId, data) {
    const {
      content,
      postType,
      scheduledDate,
      mediaUrls = [],
      tags = [],
      visibility = 'public',
    } = data;

    if (!content || !scheduledDate) {
      throw new Error('Conteúdo e data são obrigatórios');
    }

    const scheduleTime = new Date(scheduledDate);
    if (scheduleTime <= new Date()) {
      throw new Error('Data deve ser no futuro');
    }

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    const scheduledPost = await base44.entities.ScheduledPost.create({
      author_id: userId,
      author_name: profile?.display_name || userId.split('@')[0],
      author_avatar: profile?.avatar_url,
      content,
      post_type: postType || 'general',
      media_urls: mediaUrls,
      tags,
      visibility,
      scheduled_for: scheduleTime.toISOString(),
      status: 'scheduled',
    });

    return scheduledPost;
  }

  async updateScheduledPost(postId, userId, data) {
    const post = await base44.entities.ScheduledPost.get(postId);
    
    if (!post) throw new Error('Post agendado não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');
    if (post.status === 'published') throw new Error('Post já foi publicado');

    const updated = await base44.entities.ScheduledPost.update(postId, data);
    return updated;
  }

  async cancelScheduledPost(postId, userId) {
    const post = await base44.entities.ScheduledPost.get(postId);
    
    if (!post) throw new Error('Post agendado não encontrado');
    if (post.author_id !== userId) throw new Error('Sem permissão');
    if (post.status === 'published') throw new Error('Post já foi publicado');

    await base44.entities.ScheduledPost.update(postId, { status: 'cancelled' });
    return { success: true };
  }

  async getUserScheduledPosts(userId) {
    return base44.entities.ScheduledPost.filter(
      { author_id: userId },
      'scheduled_for'
    );
  }

  async processDuePosts() {
    const now = new Date().toISOString();
    
    const duePosts = await base44.entities.ScheduledPost.filter({
      status: 'scheduled',
    });

    const toPublish = duePosts.filter(post => post.scheduled_for <= now);

    const results = {
      published: 0,
      failed: 0,
      errors: [],
    };

    for (const scheduledPost of toPublish) {
      try {
        const post = await CommunityService.createPost(scheduledPost.author_id, {
          content: scheduledPost.content,
          postType: scheduledPost.post_type,
          mediaUrls: scheduledPost.media_urls,
          tags: scheduledPost.tags,
          visibility: scheduledPost.visibility,
        });

        await base44.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'published',
          published_at: new Date().toISOString(),
          published_post_id: post.id,
        });

        results.published++;
      } catch (error) {
        await base44.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'failed',
          error_message: error.message,
        });

        results.failed++;
        results.errors.push({
          postId: scheduledPost.id,
          error: error.message,
        });
      }
    }

    return results;
  }

  async getUpcomingPosts(limit = 20) {
    const posts = await base44.entities.ScheduledPost.filter(
      { status: 'scheduled' },
      'scheduled_for',
      limit
    );

    return posts.filter(p => new Date(p.scheduled_for) > new Date());
  }
}

export const scheduledPostService = new ScheduledPostServiceClass();
export default scheduledPostService;