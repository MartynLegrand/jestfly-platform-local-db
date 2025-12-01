import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Radio, Music, Play, Pause, SkipForward, SkipBack, 
  Volume2, Heart, Share2, Clock, Users, Sparkles,
  ArrowRight, LogIn, Headphones, ListMusic
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import PublicFooter from "@/components/public/PublicFooter";

export default function PublicRadio() {
  const [isPlaying, setIsPlaying] = useState(false);

  // Fetch radio tracks
  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ['public-radio-tracks'],
    queryFn: () => base44.entities.RadioTrack.list('-created_date', 50),
  });

  // Fetch profiles for artist info
  const { data: profiles = [] } = useQuery({
    queryKey: ['public-profiles-radio'],
    queryFn: () => base44.entities.Profile.list('-created_date', 200),
  });

  const getProfile = (artistId) => {
    return profiles.find(p => p.created_by === artistId) || {};
  };

  const featuredTracks = tracks.filter(t => t.is_featured).slice(0, 6);
  const recentTracks = tracks.slice(0, 12);

  return (
    <div className="min-h-screen bg-[#030306] pt-20">

      {/* Hero */}
      <section className="relative pt-24 pb-16 px-4 overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-purple-500/20 rounded-full blur-[150px]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px]" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/20 border border-purple-500/30 mb-6">
              <Headphones className="w-4 h-4 text-purple-400" />
              <span className="text-purple-400 text-sm font-medium">
                Jestfly Radio
              </span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
              Ouça a Melhor Música
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8">
              Descubra novos artistas, curta suas músicas favoritas e faça parte da comunidade Jestfly
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <JButton 
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                glow
              >
                <LogIn className="h-5 w-5 mr-2" />
                Entrar para Ouvir
              </JButton>
              <JButton variant="secondary">
                <ListMusic className="h-5 w-5 mr-2" />
                Ver Playlists
              </JButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Now Playing Preview */}
      <section className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <GlassCard className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Album Art */}
              <div className="relative w-48 h-48 rounded-2xl overflow-hidden bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex-shrink-0">
                <div className="absolute inset-0 flex items-center justify-center">
                  <Radio className="h-16 w-16 text-white/30" />
                </div>
                <motion.div
                  animate={{ rotate: isPlaying ? 360 : 0 }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-4 rounded-full border-2 border-white/10"
                />
              </div>

              {/* Track Info */}
              <div className="flex-1 text-center md:text-left">
                <JBadge variant="secondary" size="sm" className="mb-2">
                  <Radio className="h-3 w-3 mr-1" />
                  Ao Vivo
                </JBadge>
                <h2 className="text-2xl font-bold text-white mb-1">Jestfly Radio</h2>
                <p className="text-gray-400 mb-4">Músicas selecionadas pelos melhores artistas</p>
                
                {/* Controls Preview */}
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <button className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors">
                    <SkipBack className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={() => base44.auth.redirectToLogin()}
                    className="w-14 h-14 rounded-full bg-purple-500 flex items-center justify-center text-white hover:bg-purple-600 transition-colors"
                  >
                    <Play className="h-6 w-6 ml-1" />
                  </button>
                  <button className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors">
                    <SkipForward className="h-5 w-5" />
                  </button>
                </div>

                <p className="text-xs text-gray-500 mt-3">
                  Entre para desbloquear o player completo
                </p>
              </div>

              {/* Stats */}
              <div className="flex md:flex-col gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-white">24/7</p>
                  <p className="text-xs text-gray-500">Streaming</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-purple-400">{tracks.length || '50'}+</p>
                  <p className="text-xs text-gray-500">Tracks</p>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Featured Tracks */}
      {featuredTracks.length > 0 && (
        <section className="py-12 px-4 bg-white/[0.02]">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="h-6 w-6 text-amber-400" />
              <h2 className="text-2xl font-bold text-white">Em Destaque</h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredTracks.map((track, idx) => {
                const profile = getProfile(track.artist_id);
                
                return (
                  <motion.div
                    key={track.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <GlassCard hover className="p-4 group cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex-shrink-0">
                          {track.cover_url ? (
                            <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Music className="h-6 w-6 text-white/30" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Play className="h-6 w-6 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-white truncate">{track.title}</h3>
                          <p className="text-sm text-gray-400 truncate">{track.artist_name || profile.display_name}</p>
                        </div>
                        <Heart className="h-5 w-5 text-gray-600 hover:text-pink-400 transition-colors" />
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Recent Tracks */}
      {recentTracks.length > 0 && (
        <section className="py-12 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <Clock className="h-6 w-6 text-blue-400" />
              <h2 className="text-2xl font-bold text-white">Adicionadas Recentemente</h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentTracks.map((track, idx) => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <GlassCard hover className="overflow-hidden group cursor-pointer">
                    <div className="relative aspect-square">
                      {track.cover_url ? (
                        <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                          <Music className="h-10 w-10 text-white/20" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center">
                          <Play className="h-5 w-5 text-white ml-0.5" />
                        </div>
                      </div>
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-white text-sm truncate">{track.title}</h3>
                      <p className="text-xs text-gray-500 truncate">{track.artist_name}</p>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Empty State */}
      {tracks.length === 0 && !isLoading && (
        <section className="py-24 px-4">
          <div className="max-w-xl mx-auto text-center">
            <div className="w-20 h-20 rounded-2xl bg-purple-500/20 flex items-center justify-center mx-auto mb-6">
              <Radio className="h-10 w-10 text-purple-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Rádio em Breve</h2>
            <p className="text-gray-400 mb-8">
              Estamos preparando uma experiência musical incrível para você. Entre na plataforma para ser notificado quando a rádio estiver no ar.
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
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 via-blue-500/10 to-transparent pointer-events-none" />
            
            <div className="relative z-10">
              <Headphones className="h-12 w-12 text-purple-400 mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-white mb-4">
                Pronto para Ouvir?
              </h2>
              <p className="text-gray-400 mb-8 max-w-lg mx-auto">
                Crie sua conta gratuita e desbloqueie acesso completo à rádio, 
                playlists exclusivas, e a possibilidade de votar nas próximas músicas!
              </p>
              <JButton 
                onClick={() => base44.auth.redirectToLogin()}
                glow
                size="lg"
              >
                <LogIn className="h-5 w-5 mr-2" />
                Começar Agora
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