import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Users, Heart, MessageCircle, Share2, 
  Calendar, Clock, Bell, ChevronRight, Radio,
  Sparkles, Eye, Volume2, Loader2
} from 'lucide-react';
import { format, formatDistanceToNow, isPast, isFuture } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import LoadingState from '@/components/ui/LoadingState';
import EmptyState from '@/components/ui/EmptyState';

const CATEGORY_CONFIG = {
  performance: { label: 'Performance', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  talk: { label: 'Talk Show', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  tutorial: { label: 'Tutorial', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  qa: { label: 'Q&A', color: 'text-amber-400', bg: 'bg-amber-500/20' },
  listening_party: { label: 'Listening Party', color: 'text-pink-400', bg: 'bg-pink-500/20' },
  behind_scenes: { label: 'Bastidores', color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
  premiere: { label: 'Estreia', color: 'text-red-400', bg: 'bg-red-500/20' },
  other: { label: 'Outro', color: 'text-gray-400', bg: 'bg-gray-500/20' },
};

const LiveCard = ({ stream, isLive = false }) => {
  const category = CATEGORY_CONFIG[stream.category] || CATEGORY_CONFIG.other;
  const scheduledDate = stream.scheduled_start ? new Date(stream.scheduled_start) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      className="group"
    >
      <GlassCard hover className="overflow-hidden">
        {/* Thumbnail */}
        <div className="relative aspect-video">
          {stream.thumbnail_url ? (
            <img 
              src={stream.thumbnail_url} 
              alt={stream.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
              <Radio className="h-12 w-12 text-purple-400/50" />
            </div>
          )}

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

          {/* Live Badge */}
          {isLive && (
            <div className="absolute top-3 left-3">
              <JBadge variant="danger" className="animate-pulse">
                <span className="w-2 h-2 bg-red-400 rounded-full mr-1.5 animate-ping" />
                AO VIVO
              </JBadge>
            </div>
          )}

          {/* Viewer Count */}
          {isLive && stream.viewer_count > 0 && (
            <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-md bg-black/50 backdrop-blur-sm">
              <Eye className="h-3 w-3 text-white" />
              <span className="text-xs text-white font-medium">{stream.viewer_count}</span>
            </div>
          )}

          {/* Category */}
          <div className="absolute bottom-3 left-3">
            <JBadge variant="outline" className={cn(category.bg, "border-0")}>
              <span className={category.color}>{category.label}</span>
            </JBadge>
          </div>

          {/* Play overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <motion.div
              whileHover={{ scale: 1.1 }}
              className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center"
            >
              <Play className="h-8 w-8 text-white ml-1" />
            </motion.div>
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <div className="flex items-start gap-3">
            <JAvatar 
              src={stream.artist_avatar} 
              fallback={stream.artist_name}
              size="default"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-white truncate">{stream.title}</h3>
              <p className="text-sm text-gray-400">{stream.artist_name}</p>
              
              {scheduledDate && !isLive && (
                <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {isFuture(scheduledDate) 
                      ? `Em ${formatDistanceToNow(scheduledDate, { locale: ptBR })}`
                      : format(scheduledDate, "dd/MM 'às' HH:mm", { locale: ptBR })
                    }
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Stats */}
          {isLive && (
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/5">
              <div className="flex items-center gap-1 text-gray-500">
                <Heart className="h-4 w-4" />
                <span className="text-xs">{stream.likes_count || 0}</span>
              </div>
              <div className="flex items-center gap-1 text-gray-500">
                <MessageCircle className="h-4 w-4" />
                <span className="text-xs">Chat</span>
              </div>
              <JButton variant="ghost" size="sm" className="ml-auto">
                Assistir
                <ChevronRight className="h-4 w-4 ml-1" />
              </JButton>
            </div>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
};

export default function FanLive() {
  const [tab, setTab] = useState('live');

  const { data: liveStreams = [], isLoading: loadingLive } = useQuery({
    queryKey: ['live-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'live' }),
    refetchInterval: 30000, // Refresh every 30s
  });

  const { data: scheduledStreams = [], isLoading: loadingScheduled } = useQuery({
    queryKey: ['scheduled-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'scheduled' }, 'scheduled_start'),
  });

  const { data: pastStreams = [], isLoading: loadingPast } = useQuery({
    queryKey: ['past-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'ended' }, '-ended_at', 20),
  });

  const isLoading = loadingLive || loadingScheduled || loadingPast;

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <GlassBanner
          icon={Radio}
          title="Lives"
          subtitle="Assista transmissões ao vivo dos seus artistas favoritos"
          gradient="from-red-500/20 via-pink-500/10 to-transparent"
          iconColor="text-red-400"
          iconBg="bg-red-500/20"
        />

        {/* Featured Live */}
        {liveStreams.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="relative rounded-2xl overflow-hidden">
              {/* Background */}
              <div className="absolute inset-0">
                {liveStreams[0].thumbnail_url ? (
                  <img 
                    src={liveStreams[0].thumbnail_url}
                    alt=""
                    className="w-full h-full object-cover blur-xl opacity-30"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-red-500/20 to-purple-500/20" />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" />
              </div>

              {/* Content */}
              <div className="relative p-6 md:p-8 flex flex-col md:flex-row gap-6 items-center">
                <div className="relative w-full md:w-80 aspect-video rounded-xl overflow-hidden shrink-0">
                  {liveStreams[0].thumbnail_url ? (
                    <img 
                      src={liveStreams[0].thumbnail_url}
                      alt={liveStreams[0].title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                      <Radio className="h-16 w-16 text-purple-400/50" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <JBadge variant="danger" className="animate-pulse">
                      <span className="w-2 h-2 bg-red-400 rounded-full mr-1.5" />
                      AO VIVO
                    </JBadge>
                  </div>
                </div>

                <div className="flex-1 text-center md:text-left">
                  <JBadge variant="outline" className="mb-3">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Em Destaque
                  </JBadge>
                  <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
                    {liveStreams[0].title}
                  </h2>
                  <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
                    <JAvatar 
                      src={liveStreams[0].artist_avatar}
                      fallback={liveStreams[0].artist_name}
                      size="sm"
                    />
                    <span className="text-gray-400">{liveStreams[0].artist_name}</span>
                  </div>
                  <div className="flex items-center justify-center md:justify-start gap-4 text-sm text-gray-500 mb-6">
                    <div className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      <span>{liveStreams[0].viewer_count || 0} assistindo</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Heart className="h-4 w-4" />
                      <span>{liveStreams[0].likes_count || 0}</span>
                    </div>
                  </div>
                  <JButton glow size="lg">
                    <Play className="h-5 w-5 mr-2" />
                    Assistir Agora
                  </JButton>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="live" className="data-[state=active]:bg-red-500 data-[state=active]:text-white">
              <span className="w-2 h-2 bg-red-400 rounded-full mr-2 animate-pulse" />
              Ao Vivo ({liveStreams.length})
            </TabsTrigger>
            <TabsTrigger value="scheduled" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
              <Calendar className="h-4 w-4 mr-2" />
              Agenda ({scheduledStreams.length})
            </TabsTrigger>
            <TabsTrigger value="past" className="data-[state=active]:bg-gray-500 data-[state=active]:text-white">
              <Clock className="h-4 w-4 mr-2" />
              Anteriores
            </TabsTrigger>
          </TabsList>

          <div className="mt-6">
            {isLoading ? (
              <LoadingState message="Carregando lives..." />
            ) : (
              <>
                <TabsContent value="live">
                  {liveStreams.length === 0 ? (
                    <EmptyState
                      icon={Radio}
                      title="Nenhuma live no momento"
                      description="Confira a agenda para ver as próximas transmissões"
                    />
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {liveStreams.slice(1).map(stream => (
                        <LiveCard key={stream.id} stream={stream} isLive />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="scheduled">
                  {scheduledStreams.length === 0 ? (
                    <EmptyState
                      icon={Calendar}
                      title="Nenhuma live agendada"
                      description="Os artistas ainda não agendaram novas transmissões"
                    />
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {scheduledStreams.map(stream => (
                        <LiveCard key={stream.id} stream={stream} />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="past">
                  {pastStreams.length === 0 ? (
                    <EmptyState
                      icon={Clock}
                      title="Nenhuma gravação disponível"
                      description="As lives anteriores aparecerão aqui"
                    />
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {pastStreams.map(stream => (
                        <LiveCard key={stream.id} stream={stream} />
                      ))}
                    </div>
                  )}
                </TabsContent>
              </>
            )}
          </div>
        </Tabs>
      </div>
    </div>
  );
}