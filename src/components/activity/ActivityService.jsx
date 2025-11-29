/**
 * ActivityService - Registra atividades dos usuários
 */

import { base44 } from "@/api/base44Client";

class ActivityServiceClass {
  
  // Registrar atividade
  async log(userId, action, data = {}) {
    const {
      userProfile,
      targetType = 'none',
      targetId,
      targetName,
      targetImage,
      targetUserId,
      targetUserName,
      targetUserAvatar,
      metadata = {},
      visibility = 'public',
    } = data;

    return base44.entities.ActivityFeed.create({
      user_id: userId,
      user_name: userProfile?.display_name || userId.split('@')[0],
      user_avatar: userProfile?.avatar_url,
      user_persona: userProfile?.persona_type || 'fan',
      action,
      target_type: targetType,
      target_id: targetId || null,
      target_name: targetName || null,
      target_image: targetImage || null,
      target_user_id: targetUserId || null,
      target_user_name: targetUserName || null,
      target_user_avatar: targetUserAvatar || null,
      metadata,
      visibility,
      is_featured: false,
      likes_count: 0,
      comments_count: 0,
    });
  }

  // Buscar feed de atividades
  async getFeed(userId = null, limit = 20, filters = {}) {
    let query = { visibility: 'public' };

    // Feed personalizado (following)
    if (userId && filters.following) {
      const follows = await base44.entities.UserFollow.filter({ follower_id: userId });
      const followingIds = follows.map(f => f.following_id);
      
      const allActivities = await base44.entities.ActivityFeed.list('-created_date', 100);
      return allActivities
        .filter(a => followingIds.includes(a.user_id))
        .slice(0, limit);
    }

    // Feed específico de um usuário
    if (filters.user_id) {
      query.user_id = filters.user_id;
    }

    // Filtrar por tipo de ação
    if (filters.action) {
      query.action = filters.action;
    }

    return base44.entities.ActivityFeed.filter(query, '-created_date', limit);
  }

  // Buscar atividades por tipo
  async getByAction(action, limit = 10) {
    return base44.entities.ActivityFeed.filter({ action }, '-created_date', limit);
  }

  // Limpar atividades antigas (cleanup)
  async cleanupOldActivities(daysOld = 90) {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000).toISOString();
    
    const oldActivities = await base44.entities.ActivityFeed.filter({
      created_date: { $lt: cutoffDate }
    });

    for (const activity of oldActivities) {
      await base44.entities.ActivityFeed.delete(activity.id);
    }

    return { deleted: oldActivities.length };
  }

  // Estatísticas de atividade do usuário
  async getUserActivityStats(userId, days = 30) {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    
    const activities = await base44.entities.ActivityFeed.filter({
      user_id: userId,
      created_date: { $gt: cutoffDate }
    });

    const actionCounts = {};
    activities.forEach(a => {
      actionCounts[a.action] = (actionCounts[a.action] || 0) + 1;
    });

    return {
      totalActivities: activities.length,
      actionBreakdown: actionCounts,
      mostActiveDay: this._getMostActiveDay(activities),
    };
  }

  // Helper: dia mais ativo
  _getMostActiveDay(activities) {
    const dayCounts = {};
    activities.forEach(a => {
      const day = new Date(a.created_date).toISOString().split('T')[0];
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });

    const sorted = Object.entries(dayCounts).sort((a, b) => b[1] - a[1]);
    return sorted[0] ? { date: sorted[0][0], count: sorted[0][1] } : null;
  }
}

export const ActivityService = new ActivityServiceClass();
export default ActivityService;