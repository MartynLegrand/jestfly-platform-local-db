/**
 * TrackVotingService - Sistema de votação de faixas
 * Upvotes, skips, requests
 */

import { base44 } from "@/api/base44Client";

// Configuração de votação
const CONFIG = {
  SKIP_THRESHOLD: 0.5, // 50% dos ouvintes votam skip = pula
  REQUEST_COOLDOWN_MINUTES: 30, // Tempo entre requests do mesmo usuário
  MAX_REQUESTS_PER_HOUR: 3, // Máximo de requests por usuário por hora
  VOTE_WEIGHT_BY_LEVEL: true, // Votos de usuários de nível maior valem mais
};

class TrackVotingServiceClass {
  // Votar em uma track (upvote/downvote)
  async voteTrack(userId, trackId, voteType = 'up') {
    const track = await base44.entities.RadioTrack.get(trackId);
    if (!track) throw new Error('Faixa não encontrada');

    // Verificar se já votou
    const activities = await base44.entities.ActivityFeed.filter({
      user_id: userId,
      action: 'radio_vote',
      target_id: trackId,
    });

    // Filtrar por últimas 24h
    const recentVote = activities.find(a => 
      new Date(a.created_date) > new Date(Date.now() - 24 * 60 * 60 * 1000)
    );

    if (recentVote) {
      throw new Error('Você já votou nesta faixa recentemente');
    }

    // Obter peso do voto baseado no nível
    let voteWeight = 1;
    if (CONFIG.VOTE_WEIGHT_BY_LEVEL) {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (levels[0]) {
        voteWeight = Math.min(3, 1 + Math.floor(levels[0].current_level / 20));
      }
    }

    // Atualizar track
    const updates = {};
    if (voteType === 'up') {
      updates.likes_count = (track.likes_count || 0) + voteWeight;
      updates.vote_score = (track.vote_score || 0) + voteWeight;
    } else {
      updates.dislikes_count = (track.dislikes_count || 0) + voteWeight;
      updates.vote_score = (track.vote_score || 0) - voteWeight;
    }

    // Ajustar rotação baseado em votos
    const newWeight = Math.max(0.1, Math.min(10, 
      (track.rotation_weight || 1) + (voteType === 'up' ? 0.1 : -0.1) * voteWeight
    ));
    updates.rotation_weight = newWeight;

    await base44.entities.RadioTrack.update(trackId, updates);

    // Registrar atividade
    await base44.entities.ActivityFeed.create({
      user_id: userId,
      action: 'radio_vote',
      target_type: 'RadioTrack',
      target_id: trackId,
      target_name: track.title,
      metadata: { voteType, weight: voteWeight },
    });

    return { 
      success: true, 
      newScore: updates.vote_score,
      weight: voteWeight,
    };
  }

  // Solicitar skip da track atual
  async requestSkip(userId, trackId, currentListeners = 10) {
    // Registrar skip request
    await base44.entities.ActivityFeed.create({
      user_id: userId,
      action: 'radio_skip',
      target_type: 'RadioTrack',
      target_id: trackId,
    });

    // Contar skips recentes (últimos 5 minutos)
    const recentSkips = await base44.entities.ActivityFeed.filter({
      action: 'radio_skip',
      target_id: trackId,
    });

    const validSkips = recentSkips.filter(s => 
      new Date(s.created_date) > new Date(Date.now() - 5 * 60 * 1000)
    );

    const uniqueSkippers = new Set(validSkips.map(s => s.user_id)).size;
    const skipRatio = uniqueSkippers / Math.max(1, currentListeners);

    // Verificar se atingiu threshold
    const shouldSkip = skipRatio >= CONFIG.SKIP_THRESHOLD;

    if (shouldSkip) {
      // Registrar skip na track
      const track = await base44.entities.RadioTrack.get(trackId);
      if (track) {
        await base44.entities.RadioTrack.update(trackId, {
          skip_count: (track.skip_count || 0) + 1,
          rotation_weight: Math.max(0.1, (track.rotation_weight || 1) - 0.2),
        });
      }
    }

    return {
      skipsReceived: uniqueSkippers,
      threshold: Math.ceil(currentListeners * CONFIG.SKIP_THRESHOLD),
      shouldSkip,
      message: shouldSkip 
        ? 'Maioria votou, pulando faixa!' 
        : `${uniqueSkippers}/${Math.ceil(currentListeners * CONFIG.SKIP_THRESHOLD)} votos para pular`,
    };
  }

  // Solicitar uma música
  async requestTrack(userId, trackId) {
    const track = await base44.entities.RadioTrack.get(trackId);
    if (!track) throw new Error('Faixa não encontrada');
    if (!track.is_active) throw new Error('Faixa não disponível');

    // Verificar cooldown
    const userRequests = await base44.entities.ActivityFeed.filter({
      user_id: userId,
      action: 'radio_request',
    });

    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentRequests = userRequests.filter(r => 
      new Date(r.created_date) > hourAgo
    );

    if (recentRequests.length >= CONFIG.MAX_REQUESTS_PER_HOUR) {
      throw new Error(`Limite de ${CONFIG.MAX_REQUESTS_PER_HOUR} requests por hora`);
    }

    // Verificar cooldown específico
    const lastRequest = recentRequests[0];
    if (lastRequest) {
      const minutesSinceLastRequest = (Date.now() - new Date(lastRequest.created_date).getTime()) / 60000;
      if (minutesSinceLastRequest < CONFIG.REQUEST_COOLDOWN_MINUTES) {
        const waitTime = Math.ceil(CONFIG.REQUEST_COOLDOWN_MINUTES - minutesSinceLastRequest);
        throw new Error(`Aguarde ${waitTime} minutos para fazer outro request`);
      }
    }

    // Buscar profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const userName = profiles[0]?.display_name || userId.split('@')[0];

    // Registrar request
    await base44.entities.ActivityFeed.create({
      user_id: userId,
      action: 'radio_request',
      target_type: 'RadioTrack',
      target_id: trackId,
      target_name: track.title,
      metadata: {
        artist: track.artist,
        user_name: userName,
      },
    });

    // Aumentar prioridade temporária
    await base44.entities.RadioTrack.update(trackId, {
      request_count: (track.request_count || 0) + 1,
      last_requested: new Date().toISOString(),
      // Boost temporário na rotação
      rotation_weight: Math.min(10, (track.rotation_weight || 1) + 1),
    });

    return {
      success: true,
      track: {
        id: track.id,
        title: track.title,
        artist: track.artist,
      },
      position: await this.getRequestQueuePosition(trackId),
      message: `"${track.title}" adicionada à fila de requests!`,
    };
  }

  // Obter fila de requests
  async getRequestQueue(limit = 10) {
    const recentRequests = await base44.entities.ActivityFeed.filter({
      action: 'radio_request',
    });

    // Filtrar últimas 2 horas
    const validRequests = recentRequests.filter(r => 
      new Date(r.created_date) > new Date(Date.now() - 2 * 60 * 60 * 1000)
    );

    // Agrupar por track
    const trackRequests = {};
    validRequests.forEach(r => {
      if (!trackRequests[r.target_id]) {
        trackRequests[r.target_id] = {
          trackId: r.target_id,
          trackName: r.target_name,
          artist: r.metadata?.artist,
          requests: [],
        };
      }
      trackRequests[r.target_id].requests.push({
        userId: r.user_id,
        userName: r.metadata?.user_name,
        requestedAt: r.created_date,
      });
    });

    // Ordenar por número de requests
    const sorted = Object.values(trackRequests)
      .sort((a, b) => b.requests.length - a.requests.length)
      .slice(0, limit);

    return sorted.map((item, idx) => ({
      position: idx + 1,
      ...item,
      requestCount: item.requests.length,
    }));
  }

  // Obter posição na fila de requests
  async getRequestQueuePosition(trackId) {
    const queue = await this.getRequestQueue(50);
    const position = queue.findIndex(q => q.trackId === trackId);
    return position >= 0 ? position + 1 : null;
  }

  // Obter top tracks votadas
  async getTopVoted(period = 'week', limit = 20) {
    const tracks = await base44.entities.RadioTrack.filter({ is_active: true });
    
    return tracks
      .sort((a, b) => (b.vote_score || 0) - (a.vote_score || 0))
      .slice(0, limit)
      .map(t => ({
        id: t.id,
        title: t.title,
        artist: t.artist,
        score: t.vote_score || 0,
        likes: t.likes_count || 0,
        dislikes: t.dislikes_count || 0,
        plays: t.play_count || 0,
      }));
  }

  // Obter estatísticas de votação
  async getVotingStats() {
    const tracks = await base44.entities.RadioTrack.filter({ is_active: true });
    
    const totalVotes = tracks.reduce((sum, t) => 
      sum + (t.likes_count || 0) + (t.dislikes_count || 0), 0
    );
    const totalLikes = tracks.reduce((sum, t) => sum + (t.likes_count || 0), 0);
    const totalDislikes = tracks.reduce((sum, t) => sum + (t.dislikes_count || 0), 0);
    const totalSkips = tracks.reduce((sum, t) => sum + (t.skip_count || 0), 0);
    const totalRequests = tracks.reduce((sum, t) => sum + (t.request_count || 0), 0);

    const mostLiked = tracks
      .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0))
      .slice(0, 5);

    const mostRequested = tracks
      .sort((a, b) => (b.request_count || 0) - (a.request_count || 0))
      .slice(0, 5);

    const mostSkipped = tracks
      .sort((a, b) => (b.skip_count || 0) - (a.skip_count || 0))
      .slice(0, 5);

    return {
      totalTracks: tracks.length,
      totalVotes,
      totalLikes,
      totalDislikes,
      totalSkips,
      totalRequests,
      likeRatio: totalVotes > 0 ? Math.round((totalLikes / totalVotes) * 100) : 0,
      mostLiked,
      mostRequested,
      mostSkipped,
    };
  }
}

export const trackVotingService = new TrackVotingServiceClass();
export default trackVotingService;