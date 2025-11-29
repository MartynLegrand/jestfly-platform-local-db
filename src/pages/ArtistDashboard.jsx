import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Users, TrendingUp, DollarSign, Sparkles, Calendar,
  MessageCircle, ShoppingBag, Gift, Music, BarChart2,
  Activity, Eye, Heart, Zap, Crown, Clock
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";
import PostCard from "@/components/community/PostCard";
import BookingCard from "@/components/booking/BookingCard";
import ActivityFeedWidget from "@/components/activity/ActivityFeedWidget";

export default function ArtistDashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Buscar dados
  const { data: followers = [] } = useQuery({
    queryKey: ['followers', user?.email],
    queryFn: () => base44.entities.UserFollow.filter({ following_id: user?.email }),
    enabled: !!user?.email,
  });

  const { data: nfts = [] } = useQuery({
    queryKey: ['artist-nfts-dash', user?.email],
    queryFn: () => base44.entities.JestToken.filter({ artist_id: user?.email }),
    enabled: !!user?.email,
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['artist-bookings-dash', user?.email],
    queryFn: () => base44.entities.Booking.filter({ artist_id: user?.email }, '-created_date', 10),
    enabled: !!user?.email,
  });

  const { data: wallet } = useQuery({
    queryKey: ['wallet-dash', user?.email],
    queryFn: async () => {
      const wallets = await base44.entities.Wallet.filter({ user_id: user?.email });
      return wallets[0];
    },
    enabled: !!user?.email,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['artist-posts-dash', user?.email],
    queryFn: () => base44.entities.CommunityPost.filter({ author_id: user?.email }, '-created_date', 5),
    enabled: !!user?.email,
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['artist-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 10),
    enabled: !!user?.email,
  });

  // Calcular métricas
  const metrics = {
    followers: followers.length,
    newFollowers: followers.filter(f => 
      new Date(f.created_date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length,
    totalNFTs: nfts.length,
    nftsSold: nfts.filter(n => n.owner_id !== user?.email).length,
    totalRevenue: wallet?.total_earned || 0,
    monthlyRevenue: transactions
      .filter(t => t.type === 'earn' && new Date(t.created_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      .reduce((sum, t) => sum + (t.amount || 0), 0),
    pendingBookings: bookings.filter(b => b.status === 'pending').length,
    engagement: posts.reduce((sum, p) => sum + (p.likes_count || 0) + (p.comments_count || 0), 0),
  };

  return (
    <PageShell
      title="Artist Dashboard"
      subtitle={`Bem-vindo, ${user?.full_name || 'Artista'}`}
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Activity}
          title="Visão Geral"
          subtitle="Acompanhe seu desempenho na plataforma"
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to={createPageUrl("ArtistFanbase")}>
            <GlassCard hover className="text-center">
              <Users className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{metrics.followers}</p>
              <p className="text-xs text-textSecondary">Seguidores</p>
              {metrics.newFollowers > 0 && (
                <JBadge variant="success" size="sm" className="mt-2">
                  +{metrics.newFollowers} esta semana
                </JBadge>
              )}
            </GlassCard>
          </Link>

          <Link to={createPageUrl("Wallet")}>
            <GlassCard hover className="text-center">
              <DollarSign className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">
                {metrics.totalRevenue.toLocaleString()} JC
              </p>
              <p className="text-xs text-textSecondary">Receita Total</p>
              {metrics.monthlyRevenue > 0 && (
                <JBadge variant="success" size="sm" className="mt-2">
                  +{metrics.monthlyRevenue} este mês
                </JBadge>
              )}
            </GlassCard>
          </Link>

          <Link to={createPageUrl("ArtistNFT")}>
            <GlassCard hover className="text-center">
              <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{metrics.totalNFTs}</p>
              <p className="text-xs text-textSecondary">NFTs Mintados</p>
              <p className="text-xs text-emerald-400 mt-1">{metrics.nftsSold} vendidos</p>
            </GlassCard>
          </Link>

          <Link to={createPageUrl("ArtistBookings")}>
            <GlassCard hover className="text-center">
              <Calendar className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{bookings.length}</p>
              <p className="text-xs text-textSecondary">Bookings</p>
              {metrics.pendingBookings > 0 && (
                <JBadge variant="warning" size="sm" className="mt-2">
                  {metrics.pendingBookings} pendentes
                </JBadge>
              )}
            </GlassCard>
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Activity */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              Atividade Recente
            </h3>
            <ActivityFeedWidget limit={5} />
          </div>

          {/* Pending Bookings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
                <Calendar className="w-5 h-5 text-cyan-400" />
                Bookings Pendentes
              </h3>
              <Link to={createPageUrl("ArtistBookings")}>
                <JButton variant="ghost" size="sm">Ver todos</JButton>
              </Link>
            </div>
            {bookings.filter(b => b.status === 'pending').slice(0, 3).map(booking => (
              <BookingCard key={booking.id} booking={booking} compact />
            ))}
            {bookings.filter(b => b.status === 'pending').length === 0 && (
              <GlassCard className="text-center py-8">
                <Calendar className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-textSecondary text-sm">Nenhum booking pendente</p>
              </GlassCard>
            )}
          </div>
        </div>

        {/* Recent Posts */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-blue-400" />
              Posts Recentes
            </h3>
            <Link to={createPageUrl("ArtistCommunity")}>
              <JButton variant="ghost" size="sm">Ver todos</JButton>
            </Link>
          </div>
          <div className="space-y-4">
            {posts.slice(0, 2).map(post => (
              <PostCard key={post.id} post={post} compact />
            ))}
            {posts.length === 0 && (
              <GlassCard className="text-center py-8">
                <MessageCircle className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-textSecondary text-sm">Nenhum post ainda</p>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}