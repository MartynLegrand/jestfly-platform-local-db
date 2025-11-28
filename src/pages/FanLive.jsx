import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  Radio, Calendar, Play, Users, Flame, Clock, Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import LiveStreamCard from '@/components/live/LiveStreamCard';
import LivePlayer from '@/components/live/LivePlayer';
import LiveChat from '@/components/live/LiveChat';
import { liveService } from '@/components/live/LiveService';

export default function FanLive() {
  const [user, setUser] = useState(null);
  const [selectedStream, setSelectedStream] = useState(null);
  const [tab, setTab] = useState('live');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});

    // Check URL params for specific stream
    const params = new URLSearchParams(window.location.search);
    const streamId = params.get('stream');
    if (streamId) {
      liveService.getLiveStreams().then(streams => {
        const stream = streams.find(s => s.id === streamId);
        if (stream) setSelectedStream(stream);
      });
    }
  }, []);

  // Get live streams
  const { data: liveStreams = [], isLoading: loadingLive } = useQuery({
    queryKey: ['live-streams'],
    queryFn: () => liveService.getLiveStreams(),
    refetchInterval: 30000,
  });

  // Get scheduled streams
  const { data: scheduledStreams = [], isLoading: loadingScheduled } = useQuery({
    queryKey: ['scheduled-streams'],
    queryFn: () => liveService.getScheduledStreams(),
  });

  // Get past streams (ended)
  const { data: pastStreams = [] } = useQuery({
    queryKey: ['past-streams'],
    queryFn: async () => {
      return base44.entities.LiveStream.filter({ status: 'ended' }, '-ended_at', 20);
    },
  });

  const handleWatch = (stream) => {
    setSelectedStream(stream);
  };

  const handleClosePlayer = () => {
    setSelectedStream(null);
    // Clear URL param
    window.history.replaceState({}, '', window.location.pathname);
  };

  // Filter by category
  const filterByCategory = (streams) => {
    if (category === 'all') return streams;
    return streams.filter(s => s.category === category);
  };

  const CATEGORIES = [
    { value: 'all', label: 'Todos' },
    { value: 'performance', label: 'Performance' },
    { value: 'talk', label: 'Talk Show' },
    { value: 'tutorial', label: 'Tutorial' },
    { value: 'qa', label: 'Q&A' },
    { value: 'listening_party', label: 'Listening Party' },
    { value: 'premiere', label: 'Première' },
  ];

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Full Screen Player */}
        <AnimatePresence>
          {selectedStream && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/95 p-4 lg:p-8"
            >
              <div className="h-full flex flex-col lg:flex-row gap-4">
                {/* Player */}
                <div className="flex-1 flex flex-col">
                  <LivePlayer 
                    stream={selectedStream}
                    onClose={handleClosePlayer}
                    className="flex-1"
                  />
                </div>

                {/* Chat */}
                <div className="w-full lg:w-80 h-64 lg:h-full">
                  <LiveChat 
                    streamId={selectedStream.id}
                    currentUser={user}
                    chatMode={selectedStream.chat_mode}
                    className="h-full"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <GlassBanner
          icon={Radio}
          title="Lives"
          subtitle="Assista performances ao vivo, Q&As, e conteúdo exclusivo dos artistas Jestfly"
          gradient="from-red-500/20 via-pink-500/10 to-transparent"
          iconColor="text-red-400"
          iconBg="bg-red-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Radio, label: 'Ao Vivo Agora', value: liveStreams.length, color: 'text-red-400', bg: 'bg-red-500/20', pulse: liveStreams.length > 0 },
            { icon: Users, label: 'Assistindo', value: liveStreams.reduce((sum, s) => sum + (s.viewer_count || 0), 0), color: 'text-green-400', bg: 'bg-green-500/20' },
            { icon: Calendar, label: 'Agendadas', value: scheduledStreams.length, color: 'text-blue-400', bg: 'bg-blue-500/20' },
            { icon: Play, label: 'Gravações', value: pastStreams.length, color: 'text-purple-400', bg: 'bg-purple-500/20' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 relative", stat.bg)}>
                  <stat.icon className={cn("h-5 w-5", stat.color)} />
                  {stat.pulse && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                  )}
                </div>
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-lg font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Live Now - Featured */}
        {liveStreams.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Flame className="h-5 w-5 text-red-400 animate-pulse" />
              <h3 className="font-semibold text-white">Ao Vivo Agora</h3>
              <JBadge className="bg-red-500/20 text-red-400">{liveStreams.length}</JBadge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveStreams.map((stream, idx) => (
                <motion.div
                  key={stream.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <LiveStreamCard 
                    stream={stream} 
                    onWatch={handleWatch}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs & Filters */}
        <GlassCard>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="live" className="gap-1.5">
                  <Radio className="h-4 w-4" />
                  Ao Vivo
                </TabsTrigger>
                <TabsTrigger value="scheduled" className="gap-1.5">
                  <Calendar className="h-4 w-4" />
                  Agendadas
                </TabsTrigger>
                <TabsTrigger value="past" className="gap-1.5">
                  <Clock className="h-4 w-4" />
                  Gravações
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Category filter */}
            <div className="flex gap-2 flex-wrap">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  className={cn(
                    "px-3 py-1.5 text-xs rounded-full transition-colors",
                    category === cat.value
                      ? "bg-purple-500 text-white"
                      : "bg-white/5 text-gray-400 hover:bg-white/10"
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </GlassCard>

        {/* Content based on tab */}
        {tab === 'live' && (
          liveStreams.length === 0 ? (
            <GlassCard className="text-center py-16">
              <Radio className="h-16 w-16 text-gray-700 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-white mb-2">Nenhuma live no momento</h4>
              <p className="text-gray-500">Volte mais tarde ou confira as lives agendadas</p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filterByCategory(liveStreams).map((stream, idx) => (
                <motion.div
                  key={stream.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <LiveStreamCard stream={stream} onWatch={handleWatch} />
                </motion.div>
              ))}
            </div>
          )
        )}

        {tab === 'scheduled' && (
          scheduledStreams.length === 0 ? (
            <GlassCard className="text-center py-16">
              <Calendar className="h-16 w-16 text-gray-700 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-white mb-2">Nenhuma live agendada</h4>
              <p className="text-gray-500">Siga seus artistas favoritos para ser notificado</p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filterByCategory(scheduledStreams).map((stream, idx) => (
                <motion.div
                  key={stream.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <LiveStreamCard stream={stream} onWatch={handleWatch} />
                </motion.div>
              ))}
            </div>
          )
        )}

        {tab === 'past' && (
          pastStreams.length === 0 ? (
            <GlassCard className="text-center py-16">
              <Play className="h-16 w-16 text-gray-700 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-white mb-2">Nenhuma gravação disponível</h4>
              <p className="text-gray-500">As lives gravadas aparecerão aqui</p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filterByCategory(pastStreams).map((stream, idx) => (
                <motion.div
                  key={stream.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <LiveStreamCard stream={stream} onWatch={handleWatch} />
                </motion.div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}