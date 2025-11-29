import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Video, Users, Eye, Clock, Play, Lock,
  Radio, Sparkles, ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";

import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import LoadingState from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";

export default function PublicLive() {
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Buscar lives ativas
  const { data: streams = [], isLoading } = useQuery({
    queryKey: ['public-lives'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'live' }, '-viewers_count'),
  });

  // Buscar lives agendadas
  const { data: upcomingStreams = [] } = useQuery({
    queryKey: ['upcoming-lives'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'scheduled' }, 'scheduled_start'),
  });

  const categories = ['all', 'music', 'dj', 'talk', 'gaming', 'tutorial'];

  const filteredStreams = selectedCategory === 'all' 
    ? streams 
    : streams.filter(s => s.category === selectedCategory);

  const handleWatchClick = (stream) => {
    // Redirect to login with return to FanLive
    base44.auth.redirectToLogin(createPageUrl('FanLive'));
  };

  return (
    <div className="min-h-screen bg-[#030306]">
      <PublicHeader />

      {/* Hero */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-red-500/10 via-transparent to-transparent" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-red-500/20 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 md:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 border border-red-500/30 mb-6">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-400 font-medium">{streams.length} Lives Ativas</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
              Assista <span className="text-red-500">Ao Vivo</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-8">
              Conecte-se com artistas em tempo real. Assista performances exclusivas, 
              participe de chats e ganhe rewards.
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <Link to={createPageUrl("Landing")}>
                <JButton variant="secondary">
                  Voltar ao Início
                </JButton>
              </Link>
              <JButton glow onClick={() => base44.auth.redirectToLogin(createPageUrl('FanLive'))}>
                <Play className="w-4 h-4 mr-2" />
                Entrar para Assistir
              </JButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Category Filter */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mb-8">
        <div className="flex flex-wrap gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all",
                selectedCategory === cat
                  ? "bg-red-500 text-white"
                  : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
              )}
            >
              {cat === 'all' ? 'Todas' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </section>

      {/* Live Streams Grid */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mb-16">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          Ao Vivo Agora
        </h2>

        {isLoading ? (
          <LoadingState message="Carregando lives..." />
        ) : filteredStreams.length === 0 ? (
          <EmptyState
            icon={Video}
            title="Nenhuma live no momento"
            description="Volte mais tarde ou confira as lives agendadas abaixo"
          />
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStreams.map((stream, index) => (
              <motion.div
                key={stream.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GlassCard 
                  hover 
                  className="overflow-hidden group cursor-pointer"
                  padding="none"
                  onClick={() => handleWatchClick(stream)}
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video overflow-hidden">
                    {stream.thumbnail_url ? (
                      <img 
                        src={stream.thumbnail_url} 
                        alt={stream.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-red-500/30 to-purple-500/30 flex items-center justify-center">
                        <Video className="w-12 h-12 text-white/30" />
                      </div>
                    )}

                    {/* Overlay */}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full">
                        <Lock className="w-4 h-4 text-white" />
                        <span className="text-white text-sm font-medium">Entrar para assistir</span>
                      </div>
                    </div>

                    {/* Live badge */}
                    <div className="absolute top-3 left-3">
                      <JBadge variant="danger" className="bg-red-500 text-white">
                        <span className="w-2 h-2 bg-white rounded-full mr-1.5 animate-pulse" />
                        LIVE
                      </JBadge>
                    </div>

                    {/* Viewers */}
                    <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2 py-1 bg-black/60 rounded text-xs text-white">
                      <Eye className="w-3 h-3" />
                      {stream.viewers_count || 0}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
                        {stream.host_avatar ? (
                          <img src={stream.host_avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-red-500 to-purple-500 flex items-center justify-center">
                            <Radio className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-white truncate">{stream.title}</h3>
                        <p className="text-sm text-gray-400 truncate">{stream.host_name || 'Jestfly'}</p>
                        {stream.category && (
                          <JBadge variant="outline" size="sm" className="mt-2">
                            {stream.category}
                          </JBadge>
                        )}
                      </div>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Lives */}
      {upcomingStreams.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-6 mb-16">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <Clock className="w-6 h-6 text-purple-400" />
            Próximas Lives
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingStreams.slice(0, 6).map((stream, index) => (
              <motion.div
                key={stream.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GlassCard hover className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                      {stream.thumbnail_url ? (
                        <img src={stream.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                          <Clock className="w-6 h-6 text-white/30" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white truncate">{stream.title}</h3>
                      <p className="text-sm text-gray-400">{stream.host_name}</p>
                      {stream.scheduled_start && (
                        <p className="text-xs text-purple-400 mt-1">
                          {new Date(stream.scheduled_start).toLocaleDateString('pt-BR', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mb-16">
        <GlassCard className="text-center py-12 px-6">
          <Sparkles className="w-12 h-12 text-purple-400 mx-auto mb-4" />
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Quer participar das lives?
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-6">
            Crie sua conta gratuita para assistir lives, participar do chat, 
            enviar tips e ganhar rewards exclusivos.
          </p>
          <JButton glow size="lg" onClick={() => base44.auth.redirectToLogin(createPageUrl('FanLive'))}>
            Criar Conta Grátis
            <ArrowRight className="w-4 h-4 ml-2" />
          </JButton>
        </GlassCard>
      </section>

      <PublicFooter />
    </div>
  );
}