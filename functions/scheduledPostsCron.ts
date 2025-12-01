import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Scheduled Posts Cron - Publica posts agendados
 * Roda a cada 10 minutos
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date().toISOString();
    
    const duePosts = await base44.asServiceRole.entities.ScheduledPost.filter({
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
        const profiles = await base44.asServiceRole.entities.Profile.filter({ 
          created_by: scheduledPost.author_id 
        });
        const profile = profiles[0];

        const post = await base44.asServiceRole.entities.CommunityPost.create({
          content: scheduledPost.content,
          author_id: scheduledPost.author_id,
          author_name: profile?.display_name || scheduledPost.author_id.split('@')[0],
          author_avatar: profile?.avatar_url,
          author_persona: profile?.persona_type || 'fan',
          post_type: scheduledPost.post_type || 'general',
          media_urls: scheduledPost.media_urls || [],
          tags: scheduledPost.tags || [],
          visibility: scheduledPost.visibility || 'public',
          likes_count: 0,
          comments_count: 0,
          views_count: 0,
          is_pinned: false,
        });

        await base44.asServiceRole.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'published',
          published_at: new Date().toISOString(),
          published_post_id: post.id,
        });

        results.published++;
      } catch (error) {
        await base44.asServiceRole.entities.ScheduledPost.update(scheduledPost.id, {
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

    return Response.json({
      success: true,
      ...results,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Scheduled posts cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});