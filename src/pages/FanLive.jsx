import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Video, Play, Users, Eye, Clock, Calendar, 
  Lock, Coins, Star, Signal, Bell
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const CATEGORIES = {
  performance: { label: 'Performance', color: 'text-pink-400' },
  talk: { label: 'Talk Show', color: 'text-blue-400' },
  tutorial: { label: 'Tutorial', color: 'text-green-400' },
  qa: { label: 'Q&A', color: 'text-purple-400' },
  listening_party: { label: 'Listening Party', color: 'text-amber-400' },
  behind_scenes: { label: 'Behind Scenes', color: 'text-cyan-400' },
  premiere: { label: 'Premiere', color: 'text-red-400' },
};

export default function FanLive() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Buscar streams ao vivo
  const { data: liveStreams = [] } = useQuery({
    queryKey: ['live-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'live' }),
    refetchInterval: 30000, // Atualizar a cada 30s
  });

  // Buscar streams agendadas
  const { data: scheduledStreams = [] } = useQuery({
    queryKey: ['scheduled-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'scheduled' }, 'scheduled_start'),
  });

  // Buscar streams passadas
  const { data: pastStreams = [] } = useQuery({
    queryKey: ['past-streams'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'ended' }, '-ended_at', 20),
  });

  // Featured streams
  const featuredStreams = [...liveStreams, ...scheduledStreams].filter(s => s.is_featured);

  return (
    <PageShell
      title="Lives"
      subtitle="Assista transmissões ao vivo dos seus artistas favoritos"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Video}
          title="Jestfly Live"
          subtitle={liveStreams.length > 0 
            ? `${liveStreams.length} live${liveStreams.length > 1 ? 's' : ''} ao vivo agora!`
            : "Fique ligado nas próximas lives"
          }
          gradient="from-red-500/20 via-pink-500/10 to-transparent"
          iconColor="text-red-400"
          iconBg="bg-red-500/20"
        />

        {/* Live Now Section */}
        {liveStreams.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <Signal className="w-5 h-5 text-red-400 animate-pulse" />
              Ao Vivo Agora
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveStreams.map((stream, idx) => (
                <LiveStreamCard key={stream.id} stream={stream} isLive index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Featured */}
        {featuredStreams.length > 0 && liveStreams.length === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" />
              Em Destaque
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {featuredStreams.slice(0, 2).map((stream, idx) => (
                <LiveStreamCard key={stream.id} stream={stream} featured index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="upcoming">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="upcoming" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Calendar className="w-4 h-4 mr-2" />
              Próximas ({scheduledStreams.length})
            </TabsTrigger>
            <TabsTrigger value="past" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Clock className="w-4 h-4 mr-2" />
              Anteriores
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4">
            {scheduledStreams.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhuma live agendada</p>
                <p className="text-sm text-textSecondary mt-1">
                  Volte em breve para conferir novidades!
                </p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {scheduledStreams.map((stream, idx) => (
                  <ScheduledStreamCard key={stream.id} stream={stream} index={idx} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4">
            {pastStreams.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Video className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhuma live anterior</p>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pastStreams.map((stream, idx) => (
                  <LiveStreamCard key={stream.id} stream={stream} isPast index={idx} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function LiveStreamCard({ stream, isLive, isPast, featured, index }) {
  const category = CATEGORIES[stream.category] || CATEGORIES.performance;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover className="overflow-hidden group cursor-pointer">
        {/* Thumbnail */}
        <div className="relative aspect-video bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-lg mb-3 overflow-hidden">
          {stream.thumbnail_url ? (
            <img 
              src={stream.thumbnail_url} 
              alt={stream.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Video className="w-12 h-12 text-gray-600" />
            </div>
          )}

          {/* Status Badge */}
          {isLive && (
            <div className="absolute top-2 left-2 px-2 py-1 rounded-full bg-red-500/90 text-white text-xs font-bold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              AO VIVO
            </div>
          )}

          {/* Viewers */}
          {isLive && (
            <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/60 text-white text-xs flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {stream.viewer_count || 0}
            </div>
          )}

          {/* Past - Views */}
          {isPast && (
            <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/60 text-white text-xs flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {stream.total_views || 0} views
            </div>
          )}

          {/* Featured */}
          {stream.is_featured && (
            <Star className="absolute top-2 right-2 w-5 h-5 text-amber-400 fill-amber-400" />
          )}

          {/* Paid */}
          {stream.ticket_price > 0 && (
            <div className="absolute top-2 right-2 px-2 py-1 rounded bg-amber-500/90 text-white text-xs font-bold flex items-center gap-1">
              <Coins className="w-3 h-3" />
              {stream.ticket_price} JC
            </div>
          )}

          {/* Private */}
          {stream.visibility !== 'public' && (
            <Lock className="absolute top-2 right-8 w-4 h-4 text-gray-400" />
          )}

          {/* Play overlay */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-6 h-6 text-white fill-white" />
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <JAvatar
              src={stream.artist_avatar}
              fallback={stream.artist_name}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-textPrimary truncate group-hover:text-primary transition-colors">
                {stream.title}
              </h4>
              <p className="text-sm text-textSecondary">{stream.artist_name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <JBadge variant="secondary" size="sm" className={category.color}>
              {category.label}
            </JBadge>
            {isPast && stream.duration_minutes > 0 && (
              <span className="text-textSecondary">
                {stream.duration_minutes} min
              </span>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function ScheduledStreamCard({ stream, index }) {
  const scheduledDate = stream.scheduled_start ? new Date(stream.scheduled_start) : null;
  const category = CATEGORIES[stream.category] || CATEGORIES.performance;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover>
        <div className="flex items-center gap-4">
          {/* Date Box */}
          <div className="shrink-0 w-16 text-center">
            <div className="bg-primary/20 rounded-lg p-2">
              <p className="text-xs text-primary uppercase">
                {scheduledDate ? format(scheduledDate, 'EEE', { locale: ptBR }) : '-'}
              </p>
              <p className="text-2xl font-bold text-textPrimary">
                {scheduledDate ? format(scheduledDate, 'd') : '-'}
              </p>
              <p className="text-xs text-textSecondary">
                {scheduledDate ? format(scheduledDate, 'MMM', { locale: ptBR }) : ''}
              </p>
            </div>
          </div>

          {/* Thumbnail */}
          <div className="shrink-0 w-24 h-16 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 overflow-hidden">
            {stream.thumbnail_url ? (
              <img src={stream.thumbnail_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Video className="w-6 h-6 text-gray-600" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-semibold text-textPrimary truncate">{stream.title}</h4>
              {stream.is_featured && (
                <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
              )}
            </div>
            <p className="text-sm text-textSecondary">{stream.artist_name}</p>
            <div className="flex items-center gap-2 mt-1">
              <JBadge variant="secondary" size="sm" className={category.color}>
                {category.label}
              </JBadge>
              <span className="text-xs text-textSecondary">
                {scheduledDate ? format(scheduledDate, 'HH:mm') : ''}
              </span>
              {stream.ticket_price > 0 && (
                <JBadge variant="warning" size="sm">
                  <Coins className="w-3 h-3 mr-1" />
                  {stream.ticket_price} JC
                </JBadge>
              )}
            </div>
          </div>

          {/* Action */}
          <JButton variant="secondary" size="sm">
            <Bell className="w-4 h-4 mr-1" />
            Lembrar
          </JButton>
        </div>
      </GlassCard>
    </motion.div>
  );
}