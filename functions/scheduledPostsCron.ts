/**
 * Cron job para publicar posts agendados
 * Executa a cada minuto
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date().toISOString();
    
    // Get scheduled posts due for publishing
    const scheduledPosts = await base44.asServiceRole.entities.ScheduledPost.filter({
      status: 'scheduled',
    });
    
    const duePosts = scheduledPosts.filter(p => 
      p.scheduled_for && new Date(p.scheduled_for) <= new Date(now)
    );
    
    const results = [];
    
    for (const scheduledPost of duePosts) {
      try {
        // Get author profile
        const profiles = await base44.asServiceRole.entities.Profile.filter({
          created_by: scheduledPost.author_id,
        });
        const profile = profiles[0];
        
        // Create the actual post
        const newPost = await base44.asServiceRole.entities.CommunityPost.create({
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
        await base44.asServiceRole.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'published',
          published_post_id: newPost.id,
        });
        
        results.push({
          id: scheduledPost.id,
          success: true,
          post_id: newPost.id,
        });
      } catch (error) {
        // Mark as failed
        await base44.asServiceRole.entities.ScheduledPost.update(scheduledPost.id, {
          status: 'failed',
          error_message: error.message,
        });
        
        results.push({
          id: scheduledPost.id,
          success: false,
          error: error.message,
        });
      }
    }
    
    return Response.json({
      success: true,
      processed: duePosts.length,
      published: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});