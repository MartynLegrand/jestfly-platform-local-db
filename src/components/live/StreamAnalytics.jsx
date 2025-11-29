/**
 * StreamAnalytics - Analytics de live streaming
 */

import { base44 } from "@/api/base44Client";

class StreamAnalyticsClass {
  // Registrar viewer
  async trackViewer(streamId, userId) {
    const streams = await base44.entities.LiveStream.filter({ id: streamId });
    const stream = streams[0];
    if (!stream) return;

    // Atualizar contagem
    const viewers = stream.current_viewers || [];
    if (!viewers.includes(userId)) {
      viewers.push(userId);
      await base44.entities.LiveStream.update(streamId, {
        current_viewers: viewers,
        viewer_count: viewers.length,
        peak_viewers: Math.max(stream.peak_viewers || 0, viewers.length),
      });
    }
  }

  // Remover viewer
  async removeViewer(streamId, userId) {
    const streams = await base44.entities.LiveStream.filter({ id: streamId });
    const stream = streams[0];
    if (!stream) return;

    const viewers = (stream.current_viewers || []).filter(v => v !== userId);
    await base44.entities.LiveStream.update(streamId, {
      current_viewers: viewers,
      viewer_count: viewers.length,
    });
  }

  // Obter analytics de stream
  async getStreamAnalytics(streamId) {
    const streams = await base44.entities.LiveStream.filter({ id: streamId });
    const stream = streams[0];
    if (!stream) return null;

    // Calcular duração
    const startTime = stream.started_at ? new Date(stream.started_at) : null;
    const endTime = stream.ended_at ? new Date(stream.ended_at) : new Date();
    const durationMinutes = startTime ? Math.round((endTime - startTime) / 60000) : 0;

    // Calcular média de viewers
    const avgViewers = stream.peak_viewers ? 
      Math.round((stream.peak_viewers + (stream.viewer_count || 0)) / 2) : 0;

    // Buscar chat messages
    const messages = await base44.entities.Message.filter({
      conversation_id: stream.chat_id,
    });

    // Calcular engajamento
    const uniqueChatters = new Set(messages.map(m => m.sender_id)).size;
    const engagementRate = stream.peak_viewers > 0 
      ? Math.round((uniqueChatters / stream.peak_viewers) * 100)
      : 0;

    return {
      stream_id: streamId,
      title: stream.title,
      status: stream.status,
      started_at: stream.started_at,
      ended_at: stream.ended_at,
      duration_minutes: durationMinutes,
      viewer_count: stream.viewer_count || 0,
      peak_viewers: stream.peak_viewers || 0,
      avg_viewers: avgViewers,
      total_messages: messages.length,
      unique_chatters: uniqueChatters,
      engagement_rate: engagementRate,
      tips_received: stream.tips_received || 0,
      tickets_sold: stream.tickets_sold || 0,
      revenue: (stream.tips_received || 0) + (stream.ticket_revenue || 0),
    };
  }

  // Obter analytics do artista
  async getArtistStreamAnalytics(artistId, period = 30) {
    const cutoffDate = new Date(Date.now() - period * 24 * 60 * 60 * 1000);
    
    const streams = await base44.entities.LiveStream.filter({
      artist_id: artistId,
    });

    const recentStreams = streams.filter(s => 
      new Date(s.created_date) >= cutoffDate
    );

    const totalViewers = recentStreams.reduce((sum, s) => sum + (s.peak_viewers || 0), 0);
    const totalDuration = recentStreams.reduce((sum, s) => {
      if (!s.started_at || !s.ended_at) return sum;
      return sum + (new Date(s.ended_at) - new Date(s.started_at)) / 60000;
    }, 0);
    const totalRevenue = recentStreams.reduce((sum, s) => 
      sum + (s.tips_received || 0) + (s.ticket_revenue || 0), 0
    );

    return {
      period_days: period,
      total_streams: recentStreams.length,
      total_viewers: totalViewers,
      avg_viewers_per_stream: recentStreams.length > 0 
        ? Math.round(totalViewers / recentStreams.length) : 0,
      total_duration_minutes: Math.round(totalDuration),
      avg_duration_minutes: recentStreams.length > 0 
        ? Math.round(totalDuration / recentStreams.length) : 0,
      total_revenue: totalRevenue,
      streams: recentStreams.map(s => ({
        id: s.id,
        title: s.title,
        date: s.started_at,
        peak_viewers: s.peak_viewers || 0,
        revenue: (s.tips_received || 0) + (s.ticket_revenue || 0),
      })),
    };
  }

  // Obter top streams
  async getTopStreams(limit = 10, period = 7) {
    const cutoffDate = new Date(Date.now() - period * 24 * 60 * 60 * 1000);
    
    const streams = await base44.entities.LiveStream.list('-peak_viewers', 100);

    return streams
      .filter(s => new Date(s.created_date) >= cutoffDate)
      .slice(0, limit)
      .map(s => ({
        id: s.id,
        title: s.title,
        artist_id: s.artist_id,
        artist_name: s.artist_name,
        thumbnail: s.thumbnail_url,
        peak_viewers: s.peak_viewers || 0,
        date: s.started_at,
      }));
  }
}

export const streamAnalytics = new StreamAnalyticsClass();
export default streamAnalytics;