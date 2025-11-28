import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { 
  Radio, Play, Pause, SkipForward, Volume2, VolumeX,
  Heart, Music, Headphones, BarChart3, Clock, Shuffle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRadio } from '@/components/radio/RadioContext';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import LoadingState from '@/components/ui/LoadingState';

const GENRE_COLORS = {
  electronic: 'from-purple-500/20 to-blue-500/20',
  house: 'from-pink-500/20 to-purple-500/20',
  techno: 'from-cyan-500/20 to-blue-500/20',
  ambient: 'from-emerald-500/20 to-teal-500/20',
  bass: 'from-orange-500/20 to-red-500/20',
  experimental: 'from-violet-500/20 to-pink-500/20',
  pop: 'from-rose-500/20 to-pink-500/20',
  hiphop: 'from-amber-500/20 to-orange-500/20',
  other: 'from-gray-500/20 to-slate-500/20',
};

const TrackCard = ({ track, isPlaying, onPlay }) => {
  const genreGradient = GENRE_COLORS[track.genre] || GENRE_COLORS.other;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="group"
    >
      <GlassCard 
        hover 
        className={cn(
          "p-4 transition-all",
          isPlaying && "ring-1 ring-purple-500/50 bg-purple-500/5"
        )}
      >
        <div className="flex items-center gap-4">
          {/* Cover */}
          <div className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0">
            {track.cover_url ? (
              <img 
                src={track.cover_url}
                alt={track.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className={cn(
                "w-full h-full flex items-center justify-center bg-gradient-to-br",
                genreGradient
              )}>
                <Music className="h-6 w-6 text-white/50" />
              </div>
            )}

            {/* Play overlay */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => onPlay(track)}
              className={cn(
                "absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity",
                isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              )}
            >
              {isPlaying ? (
                <Pause className="h-6 w-6 text-white" />
              ) : (
                <Play className="h-6 w-6 text-white ml-0.5" />
              )}
            </motion.button>

            {/* Playing indicator */}
            {isPlaying && (
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-end gap-0.5 h-3">
                {[1, 2, 3].map(i => (
                  <motion.div
                    key={i}
                    animate={{ height: ['30%', '100%', '30%'] }}
                    transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                    className="w-0.5 bg-purple-400 rounded-full"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-white truncate">{track.title}</h4>
            <p className="text-sm text-gray-400 truncate">{track.artist_name}</p>
          </div>

          {/* Meta */}
          <div className="hidden sm:flex items-center gap-4 text-gray-500">
            <JBadge variant="outline" size="sm" className="capitalize">
              {track.genre}
            </JBadge>
            {track.bpm && (
              <span className="text-xs">{track.bpm} BPM</span>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm text-white">{track.play_count || 0}</p>
              <p className="text-xs text-gray-500">plays</p>
            </div>
            <button className="p-2 rounded-lg hover:bg-white/5 transition-colors">
              <Heart className="h-4 w-4 text-gray-400 hover:text-red-400 transition-colors" />
            </button>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
};

export default function FanRadio() {
  const { isPlaying, currentTrack, play, pause, toggle } = useRadio();
  const [selectedGenre, setSelectedGenre] = useState('all');

  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ['radio-tracks'],
    queryFn: () => base44.entities.RadioTrack.filter({ is_active: true }),
  });

  const { data: featuredTracks = [] } = useQuery({
    queryKey: ['featured-tracks'],
    queryFn: () => base44.entities.RadioTrack.filter({ is_featured: true }),
  });

  // Get unique genres
  const genres = ['all', ...new Set(tracks.map(t => t.genre).filter(Boolean))];

  // Filter tracks
  const filteredTracks = selectedGenre === 'all' 
    ? tracks 
    : tracks.filter(t => t.genre === selectedGenre);

  const handlePlay = (track) => {
    if (currentTrack?.id === track.id) {
      toggle();
    } else {
      play(track);
    }
  };

  // Stats
  const totalPlays = tracks.reduce((sum, t) => sum + (t.play_count || 0), 0);
  const totalLikes = tracks.reduce((sum, t) => sum + (t.likes_count || 0), 0);

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <GlassBanner
          icon={Radio}
          title="Jestfly Radio"
          subtitle="Descubra novas músicas dos artistas da plataforma"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Faixas', value: tracks.length, icon: Music },
            { label: 'Total Plays', value: totalPlays.toLocaleString(), icon: BarChart3 },
            { label: 'Likes', value: totalLikes.toLocaleString(), icon: Heart },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <GlassCard className="text-center p-4">
                <stat.icon className="h-5 w-5 text-purple-400 mx-auto mb-2" />
                <p className="text-xl font-bold text-white">{stat.value}</p>
                <p className="text-xs text-gray-500">{stat.label}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Featured */}
        {featuredTracks.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Headphones className="h-5 w-5 text-purple-400" />
              Em Destaque
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {featuredTracks.slice(0, 2).map(track => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                >
                  <GlassCard 
                    className={cn(
                      "p-5 cursor-pointer",
                      currentTrack?.id === track.id && "ring-1 ring-purple-500"
                    )}
                    onClick={() => handlePlay(track)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden">
                        {track.cover_url ? (
                          <img 
                            src={track.cover_url}
                            alt={track.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                            <Music className="h-8 w-8 text-white/50" />
                          </div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          {currentTrack?.id === track.id && isPlaying ? (
                            <Pause className="h-8 w-8 text-white" />
                          ) : (
                            <Play className="h-8 w-8 text-white ml-1" />
                          )}
                        </div>
                      </div>
                      <div className="flex-1">
                        <JBadge variant="default" size="sm" className="mb-2">Featured</JBadge>
                        <h4 className="font-semibold text-white">{track.title}</h4>
                        <p className="text-sm text-gray-400">{track.artist_name}</p>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Genre Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {genres.map(genre => (
            <JButton
              key={genre}
              variant={selectedGenre === genre ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSelectedGenre(genre)}
              className="capitalize shrink-0"
            >
              {genre === 'all' ? 'Todos' : genre}
            </JButton>
          ))}
        </div>

        {/* Playlist */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Music className="h-5 w-5 text-purple-400" />
              Playlist ({filteredTracks.length})
            </h3>
            <JButton variant="ghost" size="sm">
              <Shuffle className="h-4 w-4 mr-2" />
              Shuffle
            </JButton>
          </div>

          {isLoading ? (
            <LoadingState message="Carregando playlist..." />
          ) : (
            <div className="space-y-2">
              {filteredTracks.map((track, i) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  isPlaying={currentTrack?.id === track.id && isPlaying}
                  onPlay={handlePlay}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}