/**
 * TrackVotingService - Votação de faixas na rádio
 */

import { base44 } from "@/api/base44Client";

class TrackVotingServiceClass {
  // Votar em uma faixa
  async voteForTrack(userId, trackId) {
    const tracks = await base44.entities.RadioTrack.filter({ id: trackId });
    const track = tracks[0];

    if (!track) {
      return { success: false, error: 'Faixa não encontrada' };
    }

    // Verificar se já votou (limitar a 1 voto por track por dia)
    const today = new Date().toISOString().split('T')[0];
    const voteKey = `vote_${userId}_${trackId}_${today}`;
    
    // Verificar votos existentes
    const existingVotes = track.votes || {};
    if (existingVotes[voteKey]) {
      return { success: false, error: 'Você já votou nesta faixa hoje' };
    }

    // Registrar voto
    existingVotes[voteKey] = new Date().toISOString();

    const newVoteCount = (track.vote_count || 0) + 1;

    await base44.entities.RadioTrack.update(trackId, {
      votes: existingVotes,
      vote_count: newVoteCount,
    });

    return { success: true, newVoteCount };
  }

  // Obter faixas mais votadas
  async getTopVotedTracks(limit = 10, period = 'day') {
    const tracks = await base44.entities.RadioTrack.filter({
      track_type: 'music',
      is_active: true,
    });

    // Filtrar votos por período
    const cutoffDate = this.getPeriodCutoff(period);
    
    const tracksWithRecentVotes = tracks.map(track => {
      const votes = track.votes || {};
      const recentVotes = Object.entries(votes).filter(([key, date]) => 
        new Date(date) >= cutoffDate
      ).length;

      return { ...track, recent_votes: recentVotes };
    });

    return tracksWithRecentVotes
      .sort((a, b) => b.recent_votes - a.recent_votes)
      .slice(0, limit);
  }

  // Obter sugestões baseadas em votos
  async getVoteSuggestions(limit = 5) {
    const topTracks = await this.getTopVotedTracks(20, 'week');
    
    // Filtrar tracks que não tocaram recentemente
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    return topTracks
      .filter(t => !t.last_played_at || new Date(t.last_played_at) < oneDayAgo)
      .slice(0, limit);
  }

  // Verificar se usuário votou
  async hasUserVoted(userId, trackId) {
    const tracks = await base44.entities.RadioTrack.filter({ id: trackId });
    const track = tracks[0];
    if (!track) return false;

    const today = new Date().toISOString().split('T')[0];
    const voteKey = `vote_${userId}_${trackId}_${today}`;
    
    return !!(track.votes?.[voteKey]);
  }

  // Limpar votos antigos (manutenção)
  async cleanOldVotes(daysOld = 30) {
    const cutoff = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
    const tracks = await base44.entities.RadioTrack.filter({ track_type: 'music' });

    let cleanedCount = 0;

    for (const track of tracks) {
      if (!track.votes) continue;

      const cleanedVotes = {};
      Object.entries(track.votes).forEach(([key, date]) => {
        if (new Date(date) >= cutoff) {
          cleanedVotes[key] = date;
        }
      });

      if (Object.keys(cleanedVotes).length !== Object.keys(track.votes).length) {
        await base44.entities.RadioTrack.update(track.id, { votes: cleanedVotes });
        cleanedCount++;
      }
    }

    return { success: true, tracksUpdated: cleanedCount };
  }

  // Helpers
  getPeriodCutoff(period) {
    const now = new Date();
    switch (period) {
      case 'hour':
        return new Date(now.getTime() - 60 * 60 * 1000);
      case 'day':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
      case 'week':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case 'month':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      default:
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
  }
}

export const trackVotingService = new TrackVotingServiceClass();
export default trackVotingService;