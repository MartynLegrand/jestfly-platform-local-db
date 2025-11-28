import { base44 } from '@/api/base44Client';

class LiveService {
  // ============== STREAM MANAGEMENT ==============
  
  // Criar nova live
  async createStream(data) {
    const user = await base44.auth.me();
    const profiles = await base44.entities.Profile.filter({ created_by: user.email });
    const profile = profiles[0];

    const streamKey = this.generateStreamKey();
    
    const stream = await base44.entities.LiveStream.create({
      ...data,
      artist_id: user.email,
      artist_name: profile?.display_name || user.full_name,
      artist_avatar: profile?.avatar_url,
      stream_key: streamKey,
      status: data.scheduled_start ? 'scheduled' : 'live',
    });

    return stream;
  }

  // Gerar chave única de stream
  generateStreamKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let key = 'jfly_';
    for (let i = 0; i < 24; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  }

  // Iniciar stream
  async startStream(streamId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) throw new Error('Stream não encontrado');

    await base44.entities.LiveStream.update(streamId, {
      status: 'live',
      actual_start: new Date().toISOString(),
    });

    // Notificar seguidores
    await this.notifyFollowers(stream, 'started');

    return { success: true };
  }

  // Encerrar stream
  async endStream(streamId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) throw new Error('Stream não encontrado');

    const startTime = new Date(stream.actual_start || stream.scheduled_start);
    const endTime = new Date();
    const durationMinutes = Math.round((endTime - startTime) / 60000);

    await base44.entities.LiveStream.update(streamId, {
      status: 'ended',
      ended_at: endTime.toISOString(),
      duration_minutes: durationMinutes,
    });

    return { success: true, duration: durationMinutes };
  }

  // Atualizar contagem de viewers
  async updateViewerCount(streamId, count) {
    const stream = await base44.entities.LiveStream.get(streamId);
    
    await base44.entities.LiveStream.update(streamId, {
      viewer_count: count,
      peak_viewers: Math.max(stream.peak_viewers || 0, count),
      total_views: (stream.total_views || 0) + 1,
    });
  }

  // Buscar streams ao vivo
  async getLiveStreams() {
    return base44.entities.LiveStream.filter({ status: 'live' }, '-viewer_count');
  }

  // Buscar streams agendadas
  async getScheduledStreams() {
    const streams = await base44.entities.LiveStream.filter({ status: 'scheduled' });
    return streams.sort((a, b) => 
      new Date(a.scheduled_start) - new Date(b.scheduled_start)
    );
  }

  // Buscar streams do artista
  async getArtistStreams(artistId) {
    return base44.entities.LiveStream.filter({ artist_id: artistId }, '-created_date');
  }

  // Verificar acesso (NFT gate, ticket, etc)
  async checkAccess(streamId, userId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream) return { allowed: false, reason: 'Stream não encontrado' };

    // Público
    if (stream.visibility === 'public' && !stream.nft_gate?.enabled && !stream.ticket_price) {
      return { allowed: true };
    }

    // Verificar NFT gate
    if (stream.nft_gate?.enabled) {
      const userNFTs = await base44.entities.JestToken.filter({ owner_id: userId });
      const hasRequiredNFT = userNFTs.some(nft => {
        if (stream.nft_gate.collection_id && nft.collection !== stream.nft_gate.collection_id) {
          return false;
        }
        return true;
      });

      if (!hasRequiredNFT) {
        return { allowed: false, reason: 'NFT necessário para acessar' };
      }
    }

    // Verificar ticket
    if (stream.ticket_price > 0) {
      const tickets = await base44.entities.Transaction.filter({
        user_id: userId,
        reference_id: streamId,
        source: 'stream_ticket'
      });

      if (tickets.length === 0) {
        return { allowed: false, reason: 'Ingresso necessário', price: stream.ticket_price };
      }
    }

    return { allowed: true };
  }

  // Comprar ingresso
  async purchaseTicket(streamId, userId) {
    const stream = await base44.entities.LiveStream.get(streamId);
    if (!stream.ticket_price) return { success: true };

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    if (!profile || (profile.jestcoin_balance || 0) < stream.ticket_price) {
      throw new Error('Saldo insuficiente');
    }

    // Debitar
    await base44.entities.Profile.update(profile.id, {
      jestcoin_balance: profile.jestcoin_balance - stream.ticket_price
    });

    // Registrar transação
    await base44.entities.Transaction.create({
      user_id: userId,
      amount: stream.ticket_price,
      type: 'spend',
      source: 'stream_ticket',
      description: `Ingresso: ${stream.title}`,
      reference_id: streamId,
      balance_after: profile.jestcoin_balance - stream.ticket_price
    });

    return { success: true };
  }

  // Notificar seguidores
  async notifyFollowers(stream, event) {
    const follows = await base44.entities.UserFollow.filter({ 
      following_id: stream.artist_id 
    });

    for (const follow of follows) {
      await base44.entities.Notification.create({
        user_id: follow.follower_id,
        type: 'live_stream',
        title: event === 'started' 
          ? `${stream.artist_name} está ao vivo!` 
          : `${stream.artist_name} agendou uma live`,
        message: stream.title,
        action_url: `/live/${stream.id}`,
        reference_id: stream.id,
      });
    }
  }

  // ============== RADIO MANAGEMENT ==============

  // Adicionar track à rádio
  async addRadioTrack(data) {
    const user = await base44.auth.me();
    return base44.entities.RadioTrack.create({
      ...data,
      added_by: user.email,
    });
  }

  // Buscar próxima track (weighted random)
  async getNextTrack(currentTrackId = null) {
    const tracks = await base44.entities.RadioTrack.filter({ is_active: true });
    if (tracks.length === 0) return null;

    // Filtrar a track atual
    const availableTracks = currentTrackId 
      ? tracks.filter(t => t.id !== currentTrackId)
      : tracks;

    if (availableTracks.length === 0) return tracks[0];

    // Weighted random selection
    const totalWeight = availableTracks.reduce((sum, t) => sum + (t.rotation_weight || 1), 0);
    let random = Math.random() * totalWeight;

    for (const track of availableTracks) {
      random -= (track.rotation_weight || 1);
      if (random <= 0) {
        // Atualizar last_played e play_count
        await base44.entities.RadioTrack.update(track.id, {
          last_played: new Date().toISOString(),
          play_count: (track.play_count || 0) + 1
        });
        return track;
      }
    }

    return availableTracks[0];
  }

  // Buscar playlist da rádio
  async getRadioPlaylist(limit = 20) {
    return base44.entities.RadioTrack.filter({ is_active: true }, '-play_count', limit);
  }

  // Buscar tracks featured
  async getFeaturedTracks() {
    return base44.entities.RadioTrack.filter({ is_featured: true, is_active: true });
  }

  // Like em track
  async likeTrack(trackId) {
    const track = await base44.entities.RadioTrack.get(trackId);
    await base44.entities.RadioTrack.update(trackId, {
      likes_count: (track.likes_count || 0) + 1
    });
  }

  // Stats da rádio
  async getRadioStats() {
    const tracks = await base44.entities.RadioTrack.filter({ is_active: true });
    const totalPlays = tracks.reduce((sum, t) => sum + (t.play_count || 0), 0);
    const totalLikes = tracks.reduce((sum, t) => sum + (t.likes_count || 0), 0);

    return {
      totalTracks: tracks.length,
      totalPlays,
      totalLikes,
      topTracks: tracks.sort((a, b) => (b.play_count || 0) - (a.play_count || 0)).slice(0, 5),
    };
  }
}

export const liveService = new LiveService();
export default liveService;