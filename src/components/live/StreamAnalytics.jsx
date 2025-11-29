/**
 * StreamAnalytics - Analytics detalhado de streams
 * Métricas, gráficos, histórico
 */

import { base44 } from "@/api/base44Client";

class StreamAnalyticsClass {
  // Obter analytics de uma stream específica
  async getStreamAnalytics(streamId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return null;

    // Buscar mensagens do chat
    const messages = await base44.entities.Message.filter({
      conversation_id: `stream_${streamId}`,
    });

    // Buscar transações de tips
    const tips = await base44.entities.Transaction.filter({
      related_entity_id: streamId,
      source: 'live_tip',
    });

    // Buscar ingressos vendidos
    const tickets = await base44.entities.Transaction.filter({
      reference_id: streamId,
      source: 'stream_ticket',
    });

    // Calcular métricas
    const uniqueChatters = new Set(messages.map(m => m.sender_id)).size;
    const avgMessageLength = messages.length > 0
      ? Math.round(messages.reduce((sum, m) => sum + (m.content?.length || 0), 0) / messages.length)
      : 0;

    // Distribuição de mensagens por hora
    const messagesByHour = {};
    messages.forEach(m => {
      const hour = new Date(m.created_date).getHours();
      messagesByHour[hour] = (messagesByHour[hour] || 0) + 1;
    });

    // Top chatters
    const chatterCounts = {};
    messages.forEach(m => {
      chatterCounts[m.sender_id] = chatterCounts[m.sender_id] || {
        id: m.sender_id,
        name: m.sender_name,
        avatar: m.sender_avatar,
        count: 0,
      };
      chatterCounts[m.sender_id].count++;
    });
    const topChatters = Object.values(chatterCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Top tippers
    const tipperTotals = {};
    tips.forEach(t => {
      tipperTotals[t.user_id] = tipperTotals[t.user_id] || {
        id: t.user_id,
        total: 0,
        count: 0,
      };
      tipperTotals[t.user_id].total += t.amount;
      tipperTotals[t.user_id].count++;
    });
    const topTippers = Object.values(tipperTotals)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    // Engagement rate
    const engagementRate = stream.total_views > 0
      ? Math.round((uniqueChatters / stream.total_views) * 100)
      : 0;

    return {
      stream: {
        id: stream.id,
        title: stream.title,
        status: stream.status,
        category: stream.category,
        scheduledStart: stream.scheduled_start,
        actualStart: stream.actual_start,
        endedAt: stream.ended_at,
        durationMinutes: stream.duration_minutes,
      },
      viewers: {
        total: stream.total_views || 0,
        peak: stream.peak_viewers || 0,
        current: stream.viewer_count || 0,
        unique: uniqueChatters,
      },
      chat: {
        totalMessages: messages.length,
        uniqueChatters,
        avgMessageLength,
        messagesByHour,
        topChatters,
      },
      monetization: {
        totalTips: stream.total_tips || 0,
        tipsCount: stream.tips_count || 0,
        avgTip: stream.tips_count > 0 ? Math.round(stream.total_tips / stream.tips_count) : 0,
        topTippers,
        ticketsSold: tickets.length,
        ticketRevenue: tickets.reduce((sum, t) => sum + t.amount, 0),
        totalRevenue: (stream.total_tips || 0) + tickets.reduce((sum, t) => sum + t.amount, 0),
      },
      engagement: {
        rate: engagementRate,
        chatPerViewer: stream.total_views > 0 ? (messages.length / stream.total_views).toFixed(2) : 0,
        tipsPerViewer: stream.total_views > 0 ? ((stream.tips_count || 0) / stream.total_views * 100).toFixed(2) : 0,
      },
    };
  }

  // Obter analytics do artista (todas as streams)
  async getArtistAnalytics(artistId, period = 'month') {
    const streams = await base44.entities.LiveStream.filter({
      artist_id: artistId,
    });

    // Filtrar por período
    const now = new Date();
    let startDate;
    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
    } else {
      startDate = new Date(0);
    }

    const filteredStreams = streams.filter(s => 
      new Date(s.created_date) >= startDate
    );

    // Totais
    const totals = {
      streams: filteredStreams.length,
      liveStreams: filteredStreams.filter(s => s.status === 'live').length,
      completedStreams: filteredStreams.filter(s => s.status === 'ended').length,
      totalViews: filteredStreams.reduce((sum, s) => sum + (s.total_views || 0), 0),
      totalMinutes: filteredStreams.reduce((sum, s) => sum + (s.duration_minutes || 0), 0),
      totalTips: filteredStreams.reduce((sum, s) => sum + (s.total_tips || 0), 0),
      totalChatMessages: filteredStreams.reduce((sum, s) => sum + (s.chat_messages_count || 0), 0),
      peakViewers: Math.max(...filteredStreams.map(s => s.peak_viewers || 0), 0),
    };

    // Médias
    const avgViewsPerStream = totals.streams > 0 
      ? Math.round(totals.totalViews / totals.streams) 
      : 0;
    const avgDuration = totals.completedStreams > 0
      ? Math.round(totals.totalMinutes / totals.completedStreams)
      : 0;
    const avgTipsPerStream = totals.streams > 0
      ? Math.round(totals.totalTips / totals.streams)
      : 0;

    // Streams por categoria
    const byCategory = {};
    filteredStreams.forEach(s => {
      const cat = s.category || 'other';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    });

    // Views por dia (últimos 30 dias)
    const viewsByDay = {};
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      viewsByDay[dateStr] = 0;
    }
    
    filteredStreams.forEach(s => {
      const dateStr = new Date(s.created_date).toISOString().split('T')[0];
      if (viewsByDay.hasOwnProperty(dateStr)) {
        viewsByDay[dateStr] += s.total_views || 0;
      }
    });

    // Top streams
    const topStreams = [...filteredStreams]
      .sort((a, b) => (b.total_views || 0) - (a.total_views || 0))
      .slice(0, 5)
      .map(s => ({
        id: s.id,
        title: s.title,
        views: s.total_views || 0,
        tips: s.total_tips || 0,
        date: s.created_date,
      }));

    return {
      period,
      totals,
      averages: {
        viewsPerStream: avgViewsPerStream,
        duration: avgDuration,
        tipsPerStream: avgTipsPerStream,
      },
      byCategory,
      viewsByDay,
      topStreams,
    };
  }

  // Obter analytics da plataforma (admin)
  async getPlatformAnalytics(period = 'month') {
    const now = new Date();
    let startDate;
    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const streams = await base44.entities.LiveStream.list('-created_date', 1000);
    const filteredStreams = streams.filter(s => 
      new Date(s.created_date) >= startDate
    );

    // Artistas únicos
    const uniqueArtists = new Set(filteredStreams.map(s => s.artist_id));

    // Categorias populares
    const categoryStats = {};
    filteredStreams.forEach(s => {
      const cat = s.category || 'other';
      if (!categoryStats[cat]) {
        categoryStats[cat] = { streams: 0, views: 0, tips: 0 };
      }
      categoryStats[cat].streams++;
      categoryStats[cat].views += s.total_views || 0;
      categoryStats[cat].tips += s.total_tips || 0;
    });

    // Top artistas
    const artistStats = {};
    filteredStreams.forEach(s => {
      if (!artistStats[s.artist_id]) {
        artistStats[s.artist_id] = {
          id: s.artist_id,
          name: s.artist_name,
          streams: 0,
          views: 0,
          tips: 0,
        };
      }
      artistStats[s.artist_id].streams++;
      artistStats[s.artist_id].views += s.total_views || 0;
      artistStats[s.artist_id].tips += s.total_tips || 0;
    });

    const topArtists = Object.values(artistStats)
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    return {
      period,
      totals: {
        streams: filteredStreams.length,
        activeStreams: filteredStreams.filter(s => s.status === 'live').length,
        uniqueArtists: uniqueArtists.size,
        totalViews: filteredStreams.reduce((sum, s) => sum + (s.total_views || 0), 0),
        totalTips: filteredStreams.reduce((sum, s) => sum + (s.total_tips || 0), 0),
        totalMinutes: filteredStreams.reduce((sum, s) => sum + (s.duration_minutes || 0), 0),
      },
      categoryStats,
      topArtists,
    };
  }

  // Rastrear visualização (para atualizar métricas)
  async trackView(streamId, userId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return;

    // Incrementar views
    await base44.entities.LiveStream.update(streamId, {
      total_views: (stream.total_views || 0) + 1,
    });

    // Criar registro de visualização (opcional, para analytics detalhado)
    await base44.entities.ActivityFeed.create({
      user_id: userId,
      action: 'watched_stream',
      target_type: 'LiveStream',
      target_id: streamId,
      target_name: stream.title,
      metadata: {
        artist_id: stream.artist_id,
        category: stream.category,
      },
    });
  }

  // Comparar períodos
  async compareAnalytics(artistId, period1, period2) {
    const [analytics1, analytics2] = await Promise.all([
      this.getArtistAnalytics(artistId, period1),
      this.getArtistAnalytics(artistId, period2),
    ]);

    const calculateChange = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    return {
      current: analytics1,
      previous: analytics2,
      changes: {
        streams: calculateChange(analytics1.totals.streams, analytics2.totals.streams),
        views: calculateChange(analytics1.totals.totalViews, analytics2.totals.totalViews),
        tips: calculateChange(analytics1.totals.totalTips, analytics2.totals.totalTips),
        duration: calculateChange(analytics1.totals.totalMinutes, analytics2.totals.totalMinutes),
      },
    };
  }
}

export const streamAnalytics = new StreamAnalyticsClass();
export default streamAnalytics;