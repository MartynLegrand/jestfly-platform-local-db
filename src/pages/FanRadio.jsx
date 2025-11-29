import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Radio, Play, Pause, SkipForward, SkipBack, Volume2, VolumeX,
  Heart, Share2, Music, Shuffle, Repeat, Clock, Star, BarChart2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRadio } from "@/components/radio/RadioContext";

const GENRES = {
  electronic: { label: 'Electronic', color: 'bg-blue-500' },
  house: { label: 'House', color: 'bg-purple-500' },
  techno: { label: 'Techno', color: 'bg-gray-500' },
  ambient: { label: 'Ambient', color: 'bg-green-500' },
  bass: { label: 'Bass', color: 'bg-red-500' },
  experimental: { label: 'Experimental', color: 'bg-pink-500' },
  pop: { label: 'Pop', color: 'bg-amber-500' },
  hiphop: { label: 'Hip-Hop', color: 'bg-orange-500' },
};

export default function FanRadio() {
  const radio = useRadio();
  const [user, setUser] = useState(null);
  const [likedTracks, setLikedTracks] = useState(new Set());

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar tracks
  const { data: tracks = [] } = useQuery({
    queryKey: ['radio-tracks'],
    queryFn: () => base44.entities.RadioTrack.filter({ is_active: true }, '-play_count'),
  });

  // Featured tracks
  const featuredTracks = tracks.filter(t => t.is_featured);

  // Top tracks
  const topTracks = [...tracks].sort((a, b) => (b.play_count || 0) - (a.play_count || 0)).slice(0, 10);

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: async (trackId) => {
      // Toggle like
      const isLiked = likedTracks.has(trackId);
      if (isLiked) {
        setLikedTracks(prev => { prev.delete(trackId); return new Set(prev); });
      } else {
        setLikedTracks(prev => new Set(prev).add(trackId));
        // Increment like count
        const track = tracks.find(t => t.id === trackId);
        if (track) {
          await base44.entities.RadioTrack.update(trackId, {
            like_count: (track.like_count || 0) + 1
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['radio-tracks']);
    }
  });

  const handlePlay = (track) => {
    if (radio?.playTrack) {
      radio.playTrack(track);
    }
  };

  const handleLike = (trackId) => {
    if (!user) {
      toast.error('Faça login para curtir');
      return;
    }
    likeMutation.mutate(trackId);
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentTrack = radio?.currentTrack;

  return (
    <PageShell
      title="Jestfly Radio"
      subtitle="Ouça as melhores tracks selecionadas pelos artistas"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Radio}
          title="Jestfly Radio"
          subtitle={`${tracks.length} tracks na rotação`}
          gradient="from-emerald-500/20 via-teal-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
          action={
            <JButton 
              glow 
              onClick={() => radio?.isPlaying ? radio.pause() : radio?.play()}
            >
              {radio?.isPlaying ? (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Pausar
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Ouvir
                </>
              )}
            </JButton>
          }
        />

        {/* Now Playing */}
        {currentTrack && (
          <NowPlayingCard track={currentTrack} radio={radio} onLike={handleLike} isLiked={likedTracks.has(currentTrack.id)} />
        )}

        {/* Featured */}
        {featuredTracks.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" />
              Em Destaque
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredTracks.slice(0, 3).map((track, idx) => (
                <TrackCard 
                  key={track.id} 
                  track={track} 
                  index={idx}
                  onPlay={() => handlePlay(track)}
                  onLike={() => handleLike(track.id)}
                  isLiked={likedTracks.has(track.id)}
                  isPlaying={currentTrack?.id === track.id && radio?.isPlaying}
                />
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="all">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Music className="w-4 h-4 mr-2" />
              Todas
            </TabsTrigger>
            <TabsTrigger value="top" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <BarChart2 className="w-4 h-4 mr-2" />
              Top 10
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4">
            <GlassCard padding="none">
              {/* Header */}
              <div className="grid grid-cols-12 gap-4 p-4 border-b border-borderSubtle text-xs text-textSecondary font-medium">
                <div className="col-span-1">#</div>
                <div className="col-span-5">TÍTULO</div>
                <div className="col-span-2 hidden md:block">GÊNERO</div>
                <div className="col-span-2 hidden md:block">BPM</div>
                <div className="col-span-1">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="col-span-1"></div>
              </div>

              {/* Tracks */}
              <div className="divide-y divide-borderSubtle">
                {tracks.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx + 1}
                    onPlay={() => handlePlay(track)}
                    onLike={() => handleLike(track.id)}
                    isLiked={likedTracks.has(track.id)}
                    isPlaying={currentTrack?.id === track.id && radio?.isPlaying}
                    formatDuration={formatDuration}
                  />
                ))}
              </div>
            </GlassCard>
          </TabsContent>

          <TabsContent value="top" className="mt-4">
            <GlassCard padding="none">
              <div className="divide-y divide-borderSubtle">
                {topTracks.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx + 1}
                    onPlay={() => handlePlay(track)}
                    onLike={() => handleLike(track.id)}
                    isLiked={likedTracks.has(track.id)}
                    isPlaying={currentTrack?.id === track.id && radio?.isPlaying}
                    formatDuration={formatDuration}
                    showPlays
                  />
                ))}
              </div>
            </GlassCard>
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function NowPlayingCard({ track, radio, onLike, isLiked }) {
  return (
    <GlassCard className="border-primary/20 bg-gradient-to-r from-primary/5 to-purple-500/5">
      <div className="flex flex-col md:flex-row items-center gap-6">
        {/* Cover */}
        <div className="shrink-0 w-32 h-32 rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/30 overflow-hidden relative">
          {track.cover_url ? (
            <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music className="w-12 h-12 text-gray-600" />
            </div>
          )}
          {radio?.isPlaying && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <div className="flex items-end gap-1 h-8">
                {[1, 2, 3, 4].map(i => (
                  <motion.div
                    key={i}
                    className="w-1 bg-primary rounded-full"
                    animate={{ height: ['30%', '100%', '50%', '80%', '30%'] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.1 }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 text-center md:text-left">
          <p className="text-xs text-primary uppercase tracking-wider mb-1">Tocando agora</p>
          <h3 className="text-xl font-bold text-textPrimary">{track.title}</h3>
          <p className="text-textSecondary">{track.artist_name}</p>
          <div className="flex items-center justify-center md:justify-start gap-2 mt-2">
            <JBadge variant="secondary" size="sm">{track.genre}</JBadge>
            {track.bpm && <JBadge variant="outline" size="sm">{track.bpm} BPM</JBadge>}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <JButton 
            variant="ghost" 
            size="icon" 
            onClick={() => radio?.previous?.()}
          >
            <SkipBack className="w-5 h-5" />
          </JButton>
          <JButton 
            size="icon" 
            className="w-14 h-14"
            onClick={() => radio?.isPlaying ? radio.pause() : radio?.play()}
          >
            {radio?.isPlaying ? (
              <Pause className="w-6 h-6" />
            ) : (
              <Play className="w-6 h-6 ml-1" />
            )}
          </JButton>
          <JButton 
            variant="ghost" 
            size="icon" 
            onClick={() => radio?.next?.()}
          >
            <SkipForward className="w-5 h-5" />
          </JButton>
          <JButton 
            variant="ghost" 
            size="icon"
            onClick={onLike}
            className={cn(isLiked && "text-pink-400")}
          >
            <Heart className={cn("w-5 h-5", isLiked && "fill-current")} />
          </JButton>
        </div>
      </div>
    </GlassCard>
  );
}

function TrackCard({ track, index, onPlay, onLike, isLiked, isPlaying }) {
  const genre = GENRES[track.genre] || { label: track.genre, color: 'bg-gray-500' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover className="cursor-pointer group" onClick={onPlay}>
        <div className="relative aspect-square rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 overflow-hidden mb-3">
          {track.cover_url ? (
            <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music className="w-12 h-12 text-gray-600" />
            </div>
          )}
          {track.is_featured && (
            <Star className="absolute top-2 right-2 w-5 h-5 text-amber-400 fill-amber-400" />
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
              {isPlaying ? (
                <Pause className="w-6 h-6 text-white" />
              ) : (
                <Play className="w-6 h-6 text-white ml-1" />
              )}
            </div>
          </div>
        </div>
        <h4 className="font-semibold text-textPrimary truncate">{track.title}</h4>
        <p className="text-sm text-textSecondary truncate">{track.artist_name}</p>
        <div className="flex items-center justify-between mt-2">
          <JBadge variant="secondary" size="sm">{genre.label}</JBadge>
          <button 
            onClick={(e) => { e.stopPropagation(); onLike(); }}
            className={cn("p-1 hover:text-pink-400", isLiked && "text-pink-400")}
          >
            <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
          </button>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function TrackRow({ track, index, onPlay, onLike, isLiked, isPlaying, formatDuration, showPlays }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.02 }}
      onClick={onPlay}
      className={cn(
        "grid grid-cols-12 gap-4 p-4 items-center hover:bg-surface/50 transition-colors cursor-pointer group",
        isPlaying && "bg-primary/10"
      )}
    >
      <div className="col-span-1 text-textSecondary">
        {isPlaying ? (
          <div className="flex items-end gap-0.5 h-4">
            {[1, 2, 3].map(i => (
              <motion.div
                key={i}
                className="w-0.5 bg-primary rounded-full"
                animate={{ height: ['30%', '100%', '50%'] }}
                transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
              />
            ))}
          </div>
        ) : (
          <span className="group-hover:hidden">{index}</span>
        )}
        <Play className="w-4 h-4 hidden group-hover:block" />
      </div>

      <div className="col-span-5 flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500/30 to-blue-500/30 shrink-0 overflow-hidden">
          {track.cover_url ? (
            <img src={track.cover_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music className="w-4 h-4 text-gray-600" />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <p className={cn("font-medium truncate", isPlaying ? "text-primary" : "text-textPrimary")}>
            {track.title}
          </p>
          <p className="text-xs text-textSecondary truncate">{track.artist_name}</p>
        </div>
      </div>

      <div className="col-span-2 hidden md:block">
        <JBadge variant="secondary" size="sm">{track.genre}</JBadge>
      </div>

      <div className="col-span-2 text-sm text-textSecondary hidden md:block">
        {track.bpm || '-'}
      </div>

      <div className="col-span-1 text-sm text-textSecondary">
        {showPlays ? `${track.play_count || 0}` : formatDuration(track.duration_seconds)}
      </div>

      <div className="col-span-1 flex justify-end">
        <button 
          onClick={(e) => { e.stopPropagation(); onLike(); }}
          className={cn(
            "p-2 rounded-full hover:bg-surface transition-colors",
            isLiked && "text-pink-400"
          )}
        >
          <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
        </button>
      </div>
    </motion.div>
  );
}