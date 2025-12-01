/**
 * StreamAnalytics - Analytics detalhado de streams
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";

class StreamAnalyticsClass {
  // ============== REAL-TIME METRICS ==============

  async trackView(streamId, userId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return;

    // Incrementar view count
    await base44.entities.LiveStream.update(streamId, {
      total_views: (stream.total_views || 0) + 1,
    });

    // Registrar viewer session
    await base44.entities.AuditLog.create({
      action: 'stream_view',
      user_id: userId,
      entity_type: 'LiveStream',
      entity_id: streamId,
      details: {
        timestamp: new Date().toISOString(),
        stream_title: stream.title,
      },
    });

    return { success: true };
  }

  async updateViewerCount(streamId, count) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return;

    await base44.entities.LiveStream.update(streamId, {
      viewer_count: count,
      peak_viewers: Math.max(stream.peak_viewers || 0, count),
    });

    return { success: true };
  }

  async trackChatActivity(streamId, messageCount = 1) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return;

    await base44.entities.LiveStream.update(streamId, {
      chat_messages_count: (stream.chat_messages_count || 0) + messageCount,
    });

    return { success: true };
  }

  // ============== ANALYTICS QUERIES ==============

  async getStreamAnalytics(streamId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return null;

    // Buscar mensagens do chat
    const messages = await base44.entities.Message.filter({
      conversation_id: `stream_${streamId}`,
    });

    const uniqueChatters = new Set(messages.map(m => m.sender_id)).size;
    const chatRate = stream.duration_minutes > 0 
      ? messages.length / stream.duration_minutes 
      : 0;

    // Buscar tips
    const tipMessages = messages.filter(m => m.message_type === 'tip');
    const avgTip = tipMessages.length > 0
      ? tipMessages.reduce((sum, m) => sum + (m.metadata?.tip_amount || 0), 0) / tipMessages.length
      : 0;

    // Engagement rate
    const engagementRate = stream.total_views > 0
      ? (uniqueChatters / stream.total_views) * 100
      : 0;

    return {
      totalViews: stream.total_views || 0,
      peakViewers: stream.peak_viewers || 0,
      currentViewers: stream.viewer_count || 0,
      durationMinutes: stream.duration_minutes || 0,
      chatMessages: messages.length,
      uniqueChatters,
      chatRate: Math.round(chatRate * 10) / 10,
      totalTips: stream.total_tips || 0,
      tipsCount: stream.tips_count || 0,
      avgTip: Math.round(avgTip),
      engagementRate: Math.round(engagementRate * 10) / 10,
      status: stream.status,
    };
  }

  async getArtistStreamAnalytics(artistId, period = 'all') {
    const streams = await base44.entities.LiveStream.filter({
      artist_id: artistId,
    });

    // Filtrar por período
    let filteredStreams = streams;
    if (period !== 'all') {
      const now = new Date();
      let cutoff;
      
      if (period === 'week') {
        cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (period === 'month') {
        cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (period === 'year') {
        cutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      }

      if (cutoff) {
        filteredStreams = streams.filter(s => new Date(s.created_date) > cutoff);
      }
    }

    const totalStreams = filteredStreams.length;
    const totalViews = filteredStreams.reduce((sum, s) => sum + (s.total_views || 0), 0);
    const totalTips = filteredStreams.reduce((sum, s) => sum + (s.total_tips || 0), 0);
    const totalDuration = filteredStreams.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
    const avgViewers = totalStreams > 0 ? totalViews / totalStreams : 0;
    const avgDuration = totalStreams > 0 ? totalDuration / totalStreams : 0;

    return {
      totalStreams,
      totalViews,
      totalTips,
      totalDuration,
      avgViewers: Math.round(avgViewers),
      avgDuration: Math.round(avgDuration),
      avgTipsPerStream: totalStreams > 0 ? Math.round(totalTips / totalStreams) : 0,
      peakStream: this.findPeakStream(filteredStreams),
    };
  }

  async getPlatformStreamAnalytics() {
    const streams = await base44.entities.LiveStream.list();

    const byCategory = {};
    const byStatus = {};

    streams.forEach(s => {
      // Por categoria
      const cat = s.category || 'other';
      if (!byCategory[cat]) {
        byCategory[cat] = { count: 0, views: 0, tips: 0 };
      }
      byCategory[cat].count++;
      byCategory[cat].views += s.total_views || 0;
      byCategory[cat].tips += s.total_tips || 0;

      // Por status
      byStatus[s.status] = (byStatus[s.status] || 0) + 1;
    });

    return {
      totalStreams: streams.length,
      totalViews: streams.reduce((sum, s) => sum + (s.total_views || 0), 0),
      totalTips: streams.reduce((sum, s) => sum + (s.total_tips || 0), 0),
      byCategory,
      byStatus,
      topStreamers: await this.getTopStreamers(10),
    };
  }

  // ============== LEADERBOARDS ==============

  async getTopStreamers(limit = 10) {
    const streams = await base44.entities.LiveStream.list();

    // Agrupar por artista
    const artistStats = {};
    streams.forEach(s => {
      if (!artistStats[s.artist_id]) {
        artistStats[s.artist_id] = {
          artistId: s.artist_id,
          artistName: s.artist_name,
          artistAvatar: s.artist_avatar,
          totalStreams: 0,
          totalViews: 0,
          totalTips: 0,
        };
      }
      artistStats[s.artist_id].totalStreams++;
      artistStats[s.artist_id].totalViews += s.total_views || 0;
      artistStats[s.artist_id].totalTips += s.total_tips || 0;
    });

    return Object.values(artistStats)
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, limit);
  }

  async getTopStreams(limit = 10) {
    const streams = await base44.entities.LiveStream.filter(
      { status: 'ended' },
      '-total_views',
      limit
    );

    return streams;
  }

  // ============== RETENTION & ENGAGEMENT ==============

  async calculateRetention(streamId) {
    // Buscar viewers únicos ao longo do tempo
    const logs = await base44.entities.AuditLog.filter({
      action: 'stream_view',
      entity_id: streamId,
    });

    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return 0;

    const uniqueViewers = new Set(logs.map(l => l.user_id)).size;
    const totalViews = stream.total_views || 0;

    // Retention = (unique viewers / total views) * 100
    return totalViews > 0 ? (uniqueViewers / totalViews) * 100 : 0;
  }

  async getViewerDemographics(streamId) {
    const logs = await base44.entities.AuditLog.filter({
      action: 'stream_view',
      entity_id: streamId,
    });

    const userIds = [...new Set(logs.map(l => l.user_id))];
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    const demographics = {
      byPersona: { fan: 0, artist: 0, staff: 0 },
      bySealLevel: {},
      newViewers: 0,
      returningViewers: 0,
    };

    for (const userId of userIds) {
      const profile = profileMap[userId];
      if (profile) {
        demographics.byPersona[profile.persona_type] = 
          (demographics.byPersona[profile.persona_type] || 0) + 1;
        
        const sealLevel = profile.seal_level || 1;
        demographics.bySealLevel[sealLevel] = 
          (demographics.bySealLevel[sealLevel] || 0) + 1;
      }

      // Verificar se é novo viewer (primeira stream)
      const userLogs = logs.filter(l => l.user_id === userId);
      if (userLogs.length === 1) {
        demographics.newViewers++;
      } else {
        demographics.returningViewers++;
      }
    }

    return demographics;
  }

  // ============== HELPERS ==============

  findPeakStream(streams) {
    if (streams.length === 0) return null;

    return streams.reduce((max, s) => 
      (s.peak_viewers || 0) > (max.peak_viewers || 0) ? s : max
    );
  }

  async exportAnalytics(streamId, format = 'json') {
    const analytics = await this.getStreamAnalytics(streamId);
    const demographics = await this.getViewerDemographics(streamId);

    const data = {
      stream_id: streamId,
      generated_at: new Date().toISOString(),
      analytics,
      demographics,
    };

    if (format === 'json') {
      return data;
    } else if (format === 'csv') {
      // Converter para CSV
      const csv = this.convertToCSV(data);
      return csv;
    }

    return data;
  }

  convertToCSV(data) {
    const rows = [
      ['Metric', 'Value'],
      ['Total Views', data.analytics.totalViews],
      ['Peak Viewers', data.analytics.peakViewers],
      ['Duration (min)', data.analytics.durationMinutes],
      ['Chat Messages', data.analytics.chatMessages],
      ['Total Tips (JC)', data.analytics.totalTips],
      ['Engagement Rate (%)', data.analytics.engagementRate],
    ];

    return rows.map(row => row.join(',')).join('\n');
  }
}

export const streamAnalytics = new StreamAnalyticsClass();
export default streamAnalytics;