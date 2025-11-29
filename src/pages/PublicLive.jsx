import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Radio, Users, Eye, Clock, Play, Lock, 
  Sparkles, Calendar, ArrowRight, LogIn
} from "lucide-react";
import { motion } from "framer-motion";
import moment from "moment";
import { cn } from "@/lib/utils";

import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";

export default function PublicLive() {
  const [filter, setFilter] = useState('all'); // all, live, scheduled

  // Fetch live streams
  const { data: streams = [], isLoading } = useQuery({
    queryKey: ['public-streams'],
    queryFn: () => base44.entities.LiveStream.list('-created_date', 50),
  });

  // Fetch profiles for artist info
  const { data: profiles = [] } = useQuery({
    queryKey: ['public-profiles-live'],
    queryFn: () => base44.entities.Profile.list('-created_date', 200),
  });

  const getProfile = (artistId) => {
    return profiles.find(p => p.created_by === artistId) || {};
  };

  const filteredStreams = streams.filter(s => {
    if (filter === 'live') return s.status === 'live';
    if (filter === 'scheduled') return s.status === 'scheduled';
    return true;
  });

  const liveNow = streams.filter(s => s.status === 'live');
  const upcoming = streams.filter(s => s.status === 'scheduled');
  const ended = streams.filter(s => s.status === 'ended').slice(0, 8);

  return (
    <div className="min-h-screen bg-[#030306]">
      <PublicHeader />

      {/* Hero */}
      <section className="relative pt-24 pb-16 px-4 overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-red-500/20 rounded-full blur-[150px]" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[100px]" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 border border-red-500/30 mb-6">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-red-400 text-sm font-medium">
                {liveNow.length} ao vivo agora
              </span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
              Live Streaming
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8">
              Assista performances ao vivo, participe do chat e interaja com seus artistas favoritos
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <JButton 
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                glow
              >
                <LogIn className="h-5 w-5 mr-2" />
                Entrar para Assistir
              </JButton>
              <JButton variant="secondary">
                <Calendar className="h-5 w-5 mr-2" />
                Ver Agenda
              </JButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Now Section */}
      {liveNow.length > 0 && (
        <section className="py-12 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <h2 className="text-2xl font-bold text-white">Ao Vivo Agora</h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {liveNow.map((stream, idx) => {
                const profile = getProfile(stream.artist_id);
                
                return (
                  <motion.div
                    key={stream.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <GlassCard hover className="overflow-hidden group cursor-pointer">
                      {/* Thumbnail */}
                      <div className="relative aspect-video">
                        {stream.thumbnail_url ? (
                          <img 
                            src={stream.thumbnail_url}
                            alt={stream.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-red-500/30 to-purple-500/30 flex items-center justify-center">
                            <Radio className="h-12 w-12 text-white/30" />
                          </div>
                        )}

                        {/* Overlay */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="text-center">
                            <Lock className="h-8 w-8 text-white mx-auto mb-2" />
                            <p className="text-white text-sm">Entre para assistir</p>
                          </div>
                        </div>

                        {/* Live Badge */}
                        <div className="absolute top-3 left-3">
                          <JBadge variant="danger" size="sm" className="gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            AO VIVO
                          </JBadge>
                        </div>

                        {/* Viewers */}
                        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/60 backdrop-blur-sm">
                          <Eye className="h-3 w-3 text-gray-300" />
                          <span className="text-xs text-white">{stream.viewer_count || 0}</span>
                        </div>
                      </div>

                      {/* Info */}
                      <div className="p-4">
                        <h3 className="font-semibold text-white truncate group-hover:text-red-400 transition-colors">
                          {stream.title}
                        </h3>
                        <div className="flex items-center gap-2 mt-2">
                          {profile.avatar_url ? (
                            <img 
                              src={profile.avatar_url}
                              alt={stream.artist_name}
                              className="w-6 h-6 rounded-full"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-purple-500/30" />
                          )}
                          <span className="text-sm text-gray-400">
                            {stream.artist_name || profile.display_name || 'Artista'}
                          </span>
                        </div>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Streams */}
      {upcoming.length > 0 && (
        <section className="py-12 px-4 bg-white/[0.02]">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <Calendar className="h-6 w-6 text-purple-400" />
              <h2 className="text-2xl font-bold text-white">Próximas Lives</h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {upcoming.slice(0, 8).map((stream, idx) => {
                const profile = getProfile(stream.artist_id);
                
                return (
                  <motion.div
                    key={stream.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <GlassCard hover className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        {profile.avatar_url ? (
                          <img 
                            src={profile.avatar_url}
                            alt={stream.artist_name}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-purple-500/30 flex items-center justify-center">
                            <Radio className="h-5 w-5 text-purple-400" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{stream.artist_name}</p>
                          <p className="text-xs text-gray-500">
                            {moment(stream.scheduled_start).format('DD/MM HH:mm')}
                          </p>
                        </div>
                      </div>
                      <h3 className="text-sm text-gray-300 line-clamp-2">{stream.title}</h3>
                      <JBadge variant="secondary" size="sm" className="mt-3">
                        <Clock className="h-3 w-3 mr-1" />
                        {moment(stream.scheduled_start).fromNow()}
                      </JBadge>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Past Streams */}
      {ended.length > 0 && (
        <section className="py-12 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <Play className="h-6 w-6 text-gray-400" />
              <h2 className="text-2xl font-bold text-white">Replays Disponíveis</h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {ended.map((stream, idx) => {
                const profile = getProfile(stream.artist_id);
                
                return (
                  <motion.div
                    key={stream.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <GlassCard hover className="overflow-hidden group cursor-pointer">
                      <div className="relative aspect-video">
                        {stream.thumbnail_url ? (
                          <img 
                            src={stream.thumbnail_url}
                            alt={stream.title}
                            className="w-full h-full object-cover opacity-70"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-gray-500/30 to-gray-700/30" />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <Lock className="h-5 w-5 text-white" />
                          </div>
                        </div>
                      </div>
                      <div className="p-3">
                        <h3 className="text-sm font-medium text-white truncate">{stream.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">{stream.artist_name}</p>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Empty State */}
      {streams.length === 0 && !isLoading && (
        <section className="py-24 px-4">
          <div className="max-w-xl mx-auto text-center">
            <div className="w-20 h-20 rounded-2xl bg-purple-500/20 flex items-center justify-center mx-auto mb-6">
              <Radio className="h-10 w-10 text-purple-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Nenhuma Live Programada</h2>
            <p className="text-gray-400 mb-8">
              Ainda não há lives agendadas. Entre na plataforma para ser notificado quando novas lives forem anunciadas.
            </p>
            <JButton onClick={() => base44.auth.redirectToLogin()} glow>
              <LogIn className="h-5 w-5 mr-2" />
              Criar Conta Grátis
            </JButton>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <GlassCard className="p-8 md:p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 via-purple-500/10 to-transparent pointer-events-none" />
            
            <div className="relative z-10">
              <Sparkles className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-white mb-4">
                Quer assistir às lives exclusivas?
              </h2>
              <p className="text-gray-400 mb-8 max-w-lg mx-auto">
                Crie sua conta gratuita e tenha acesso a lives exclusivas, chat em tempo real, 
                envie tips para seus artistas favoritos e muito mais!
              </p>
              <JButton 
                onClick={() => base44.auth.redirectToLogin()}
                glow
                size="lg"
              >
                <LogIn className="h-5 w-5 mr-2" />
                Entrar Agora
                <ArrowRight className="h-5 w-5 ml-2" />
              </JButton>
            </div>
          </GlassCard>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}