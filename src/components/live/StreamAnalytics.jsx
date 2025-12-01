/**
 * StreamAnalytics - Analytics detalhado de transmissões
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";

class StreamAnalyticsClass {
  
  async getStreamAnalytics(streamId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return null;

    const messages = await base44.entities.Message.filter(
      { conversation_id: `stream_${streamId}` },
      '-created_date',
      1000
    );

    const tips = messages.filter(m => m.message_type === 'tip');
    const uniqueViewers = new Set(messages.map(m => m.sender_id)).size;
    const uniqueChatters = new Set(
      messages.filter(m => m.message_type === 'text').map(m => m.sender_id)
    ).size;

    const hourlyBreakdown = this.calculateHourlyStats(messages, stream);

    return {
      streamId: stream.id,
      title: stream.title,
      artist: stream.artist_name,
      status: stream.status,
      
      viewership: {
        total: stream.total_views || 0,
        peak: stream.peak_viewers || 0,
        current: stream.viewer_count || 0,
        unique: uniqueViewers,
        avgWatchTime: this.calculateAvgWatchTime(stream),
      },
      
      engagement: {
        chatMessages: stream.chat_messages_count || messages.length,
        uniqueChatters,
        chatRate: this.calculateChatRate(messages, stream),
        tipsCount: tips.length,
        totalTips: stream.total_tips || 0,
        avgTip: tips.length > 0 ? (stream.total_tips || 0) / tips.length : 0,
      },
      
      duration: {
        planned: stream.duration_minutes,
        actual: stream.duration_minutes || this.calculateDuration(stream),
        started: stream.actual_start,
        ended: stream.ended_at,
      },
      
      revenue: {
        tips: stream.total_tips || 0,
        tickets: (stream.ticket_price || 0) * (stream.tickets_sold || 0),
        total: (stream.total_tips || 0) + ((stream.ticket_price || 0) * (stream.tickets_sold || 0)),
      },
      
      hourlyBreakdown,
    };
  }

  async getArtistStreamStats(artistId, period = 'all') {
    let streams = await base44.entities.LiveStream.filter({ artist_id: artistId });

    if (period !== 'all') {
      const cutoff = this.getPeriodCutoff(period);
      streams = streams.filter(s => new Date(s.created_date) > cutoff);
    }

    const totalStreams = streams.length;
    const totalViews = streams.reduce((sum, s) => sum + (s.total_views || 0), 0);
    const totalTips = streams.reduce((sum, s) => sum + (s.total_tips || 0), 0);
    const totalDuration = streams.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);

    const avgViewers = streams.length > 0 
      ? totalViews / streams.length 
      : 0;

    const topStream = streams.sort((a, b) => 
      (b.peak_viewers || 0) - (a.peak_viewers || 0)
    )[0];

    return {
      totalStreams,
      totalViews,
      totalTips,
      totalDuration,
      avgViewers: Math.round(avgViewers),
      avgDuration: streams.length > 0 ? Math.round(totalDuration / streams.length) : 0,
      topStream: topStream ? {
        title: topStream.title,
        peakViewers: topStream.peak_viewers,
        date: topStream.created_date,
      } : null,
      streamsByCategory: this.groupByCategory(streams),
    };
  }

  async getPlatformStreamStats() {
    const [allStreams, liveStreams] = await Promise.all([
      base44.entities.LiveStream.list(),
      base44.entities.LiveStream.filter({ status: 'live' }),
    ]);

    const totalViews = allStreams.reduce((sum, s) => sum + (s.total_views || 0), 0);
    const totalTips = allStreams.reduce((sum, s) => sum + (s.total_tips || 0), 0);

    return {
      totalStreams: allStreams.length,
      liveNow: liveStreams.length,
      totalViews,
      totalTips,
      totalDuration: allStreams.reduce((sum, s) => sum + (s.duration_minutes || 0), 0),
    };
  }

  calculateDuration(stream) {
    if (!stream.actual_start) return 0;
    const start = new Date(stream.actual_start);
    const end = stream.ended_at ? new Date(stream.ended_at) : new Date();
    return Math.round((end - start) / 60000);
  }

  calculateAvgWatchTime(stream) {
    if (!stream.total_views || !stream.duration_minutes) return 0;
    return Math.round((stream.duration_minutes / stream.total_views) * 60);
  }

  calculateChatRate(messages, stream) {
    const duration = this.calculateDuration(stream);
    if (duration === 0) return 0;
    return (messages.length / duration).toFixed(1);
  }

  calculateHourlyStats(messages, stream) {
    if (!stream.actual_start) return [];

    const hourly = {};
    const startTime = new Date(stream.actual_start).getTime();

    messages.forEach(msg => {
      const msgTime = new Date(msg.created_date).getTime();
      const hourIndex = Math.floor((msgTime - startTime) / (60 * 60 * 1000));
      
      if (!hourly[hourIndex]) {
        hourly[hourIndex] = { messages: 0, tips: 0 };
      }
      
      hourly[hourIndex].messages++;
      if (msg.message_type === 'tip') {
        hourly[hourIndex].tips++;
      }
    });

    return Object.entries(hourly).map(([hour, data]) => ({
      hour: parseInt(hour),
      ...data,
    }));
  }

  getPeriodCutoff(period) {
    const now = new Date();
    if (period === 'day') return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    if (period === 'week') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    if (period === 'month') return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return new Date(0);
  }

  groupByCategory(streams) {
    const groups = {};
    streams.forEach(s => {
      groups[s.category] = (groups[s.category] || 0) + 1;
    });
    return groups;
  }
}

export const streamAnalytics = new StreamAnalyticsClass();
export default streamAnalytics;