import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  Radio, Play, Pause, Heart, Shuffle, SkipForward, 
  Music, Disc3, TrendingUp, Clock, Flame, Search, Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useRadio } from '@/components/radio/RadioContext';
import { liveService } from '@/components/live/LiveService';

const GENRE_COLORS = {
  electronic: 'bg-purple-500/20 text-purple-400',
  house: 'bg-blue-500/20 text-blue-400',
  techno: 'bg-red-500/20 text-red-400',
  ambient: 'bg-green-500/20 text-green-400',
  bass: 'bg-orange-500/20 text-orange-400',
  experimental: 'bg-pink-500/20 text-pink-400',
  pop: 'bg-yellow-500/20 text-yellow-400',
  hiphop: 'bg-amber-500/20 text-amber-400',
  other: 'bg-gray-500/20 text-gray-400',
};

const ENERGY_ICONS = {
  low: '🌙',
  medium: '⚡',
  high: '🔥',
  peak: '💥',
};

function TrackCard({ track, isCurrentTrack, isPlaying, onPlay, onLike, compact = false }) {
  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className={cn(
          "flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer group",
          isCurrentTrack 
            ? "bg-purple-500/20 border border-purple-500/30" 
            : "bg-white/[0.02] hover:bg-white/[0.05] border border-transparent"
        )}
        onClick={() => onPlay(track)}
      >
        {/* Cover */}
        <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
          {track.cover_url ? (
            <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
              <Music className="h-5 w-5 text-white/50" />
            </div>
          )}
          
          {/* Play overlay */}
          <div className={cn(
            "absolute inset-0 flex items-center justify-center bg-black/50 transition-opacity",
            isCurrentTrack && isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          )}>
            {isCurrentTrack && isPlaying ? (
              <div className="flex items-end gap-0.5 h-4">
                {[1, 2, 3].map(i => (
                  <motion.div
                    key={i}
                    animate={{ height: ['30%', '100%', '30%'] }}
                    transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                    className="w-1 bg-white rounded-full"
                  />
                ))}
              </div>
            ) : (
              <Play className="h-5 w-5 text-white fill-white" />
            )}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className={cn(
            "font-medium truncate",
            isCurrentTrack ? "text-purple-400" : "text-white"
          )}>
            {track.title}
          </p>
          <p className="text-xs text-gray-500 truncate">{track.artist_name}</p>
        </div>

        {/* Duration & Energy */}
        <div className="flex items-center gap-2 text-xs text-gray-500">
          {track.energy && <span>{ENERGY_ICONS[track.energy]}</span>}
          <span>{Math.floor((track.duration_seconds || 0) / 60)}:{((track.duration_seconds || 0) % 60).toString().padStart(2, '0')}</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <GlassCard padding="none" className="overflow-hidden">
        {/* Cover */}
        <div 
          className="relative aspect-square cursor-pointer"
          onClick={() => onPlay(track)}
        >
          {track.cover_url ? (
            <img 
              src={track.cover_url} 
              alt={track.title} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-500/30 via-blue-500/20 to-pink-500/30 flex items-center justify-center">
              <Disc3 className="h-16 w-16 text-white/30" />
            </div>
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

          {/* Play button */}
          <div className={cn(
            "absolute inset-0 flex items-center justify-center transition-opacity",
            isCurrentTrack && isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          )}>
            <div className={cn(
              "w-14 h-14 rounded-full flex items-center justify-center",
              isCurrentTrack && isPlaying 
                ? "bg-purple-500" 
                : "bg-white/20 backdrop-blur-sm hover:bg-white/30"
            )}>
              {isCurrentTrack && isPlaying ? (
                <Pause className="h-6 w-6 text-white" />
              ) : (
                <Play className="h-6 w-6 text-white fill-white ml-1" />
              )}
            </div>
          </div>

          {/* Genre badge */}
          <div className="absolute top-3 left-3">
            <JBadge className={GENRE_COLORS[track.genre] || GENRE_COLORS.other}>
              {track.genre}
            </JBadge>
          </div>

          {/* Featured badge */}
          {track.is_featured && (
            <div className="absolute top-3 right-3">
              <JBadge className="bg-amber-500/20 text-amber-400 gap-1">
                <Flame className="h-3 w-3" />
                Featured
              </JBadge>
            </div>
          )}

          {/* Now playing indicator */}
          {isCurrentTrack && isPlaying && (
            <div className="absolute bottom-3 left-3 flex items-center gap-2 px-2 py-1 rounded-full bg-purple-500 text-white text-xs">
              <div className="flex items-end gap-0.5 h-3">
                {[1, 2, 3].map(i => (
                  <motion.div
                    key={i}
                    animate={{ height: ['30%', '100%', '30%'] }}
                    transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                    className="w-0.5 bg-white rounded-full"
                  />
                ))}
              </div>
              Tocando
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4 space-y-3">
          <div>
            <h4 className={cn(
              "font-semibold truncate",
              isCurrentTrack ? "text-purple-400" : "text-white"
            )}>
              {track.title}
            </h4>
            <p className="text-sm text-gray-500 truncate">{track.artist_name}</p>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Play className="h-3 w-3" />
                {(track.play_count || 0).toLocaleString()}
              </span>
              <span className="flex items-center gap-1">
                <Heart className="h-3 w-3" />
                {(track.likes_count || 0).toLocaleString()}
              </span>
            </div>
            <span>
              {track.bpm && `${track.bpm} BPM`}
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <JButton 
              className="flex-1 gap-2" 
              onClick={() => onPlay(track)}
              variant={isCurrentTrack ? "default" : "secondary"}
            >
              {isCurrentTrack && isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pausar
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Tocar
                </>
              )}
            </JButton>
            <JButton 
              variant="ghost" 
              size="icon"
              onClick={() => onLike?.(track)}
            >
              <Heart className="h-4 w-4" />
            </JButton>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

export default function FanRadio() {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [genre, setGenre] = useState('all');

  const { currentTrack, isPlaying, play, toggle, playlist, setPlaylist } = useRadio();

  // Get all tracks
  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ['radio-tracks'],
    queryFn: () => liveService.getRadioPlaylist(100),
  });

  // Get featured tracks
  const { data: featuredTracks = [] } = useQuery({
    queryKey: ['featured-tracks'],
    queryFn: () => liveService.getFeaturedTracks(),
  });

  // Get stats
  const { data: stats } = useQuery({
    queryKey: ['radio-stats'],
    queryFn: () => liveService.getRadioStats(),
  });

  // Filter tracks
  const filteredTracks = tracks.filter(track => {
    const matchSearch = !search || 
      track.title?.toLowerCase().includes(search.toLowerCase()) ||
      track.artist_name?.toLowerCase().includes(search.toLowerCase());
    
    const matchGenre = genre === 'all' || track.genre === genre;
    
    const matchTab = tab === 'all' || 
      (tab === 'featured' && track.is_featured) ||
      (tab === 'recent' && true); // All tracks in recent for now

    return matchSearch && matchGenre && matchTab;
  });

  const handlePlay = (track) => {
    if (currentTrack?.id === track.id) {
      toggle();
    } else {
      play(track, filteredTracks);
    }
  };

  const handleShuffle = () => {
    if (filteredTracks.length === 0) return;
    const shuffled = [...filteredTracks].sort(() => Math.random() - 0.5);
    setPlaylist(shuffled);
    play(shuffled[0], shuffled);
  };

  const handleLike = async (track) => {
    await liveService.likeTrack(track.id);
  };

  const GENRES = [
    { value: 'all', label: 'Todos' },
    { value: 'electronic', label: 'Electronic' },
    { value: 'house', label: 'House' },
    { value: 'techno', label: 'Techno' },
    { value: 'ambient', label: 'Ambient' },
    { value: 'bass', label: 'Bass' },
    { value: 'experimental', label: 'Experimental' },
  ];

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6 pb-32">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Radio}
          title="Jestfly Radio"
          subtitle="Descubra novos sons, ouça seus artistas favoritos e explore a música da comunidade Jestfly"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            <JButton onClick={handleShuffle} className="gap-2">
              <Shuffle className="h-4 w-4" />
              Shuffle Play
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Music, label: 'Tracks', value: stats?.totalTracks || tracks.length, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { icon: Play, label: 'Total Plays', value: (stats?.totalPlays || 0).toLocaleString(), color: 'text-green-400', bg: 'bg-green-500/20' },
            { icon: Heart, label: 'Likes', value: (stats?.totalLikes || 0).toLocaleString(), color: 'text-red-400', bg: 'bg-red-500/20' },
            { icon: TrendingUp, label: 'Esta Semana', value: '+12%', color: 'text-blue-400', bg: 'bg-blue-500/20' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2", stat.bg)}>
                  <stat.icon className={cn("h-5 w-5", stat.color)} />
                </div>
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-lg font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Featured Tracks */}
        {featuredTracks.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Flame className="h-5 w-5 text-amber-400" />
              <h3 className="font-semibold text-white">Em Destaque</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {featuredTracks.slice(0, 4).map((track, idx) => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <TrackCard
                    track={track}
                    isCurrentTrack={currentTrack?.id === track.id}
                    isPlaying={isPlaying}
                    onPlay={handlePlay}
                    onLike={handleLike}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <GlassCard>
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="all">Todas</TabsTrigger>
                <TabsTrigger value="featured">Destaques</TabsTrigger>
                <TabsTrigger value="recent">Recentes</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              {/* Search */}
              <div className="relative flex-1 lg:flex-none lg:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <Input
                  placeholder="Buscar músicas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10"
                />
              </div>

              {/* Genre filter */}
              <div className="flex gap-1 flex-wrap">
                {GENRES.map(g => (
                  <button
                    key={g.value}
                    onClick={() => setGenre(g.value)}
                    className={cn(
                      "px-3 py-1.5 text-xs rounded-full transition-colors",
                      genre === g.value
                        ? "bg-purple-500 text-white"
                        : "bg-white/5 text-gray-400 hover:bg-white/10"
                    )}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Track Grid/List */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="aspect-square bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredTracks.length === 0 ? (
          <GlassCard className="text-center py-16">
            <Music className="h-16 w-16 text-gray-700 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">Nenhuma música encontrada</h4>
            <p className="text-gray-500">Tente uma busca diferente ou mude os filtros</p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {filteredTracks.map((track, idx) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  isCurrentTrack={currentTrack?.id === track.id}
                  isPlaying={isPlaying}
                  onPlay={handlePlay}
                  onLike={handleLike}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Queue / Up Next */}
        {playlist.length > 0 && currentTrack && (
          <GlassCard>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-white flex items-center gap-2">
                <Clock className="h-4 w-4 text-purple-400" />
                Próximas
              </h4>
              <JBadge>{playlist.length} músicas</JBadge>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {playlist.slice(
                playlist.findIndex(t => t.id === currentTrack.id) + 1,
                playlist.findIndex(t => t.id === currentTrack.id) + 6
              ).map((track, idx) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  isCurrentTrack={currentTrack?.id === track.id}
                  isPlaying={isPlaying}
                  onPlay={handlePlay}
                  compact
                />
              ))}
            </div>
          </GlassCard>
        )}
      </div>
    </div>
  );
}