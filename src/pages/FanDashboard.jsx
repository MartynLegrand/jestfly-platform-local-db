import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Sparkles, TrendingUp, Gift, Users, Activity, Zap,
  Coins, Trophy, Lock, Calendar, MessageCircle, Star,
  Play, ArrowRight, ShoppingBag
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
import DailyMissionsCard from "@/components/gamification/DailyMissionsCard";
import LevelProgressCard from "@/components/gamification/LevelProgressCard";
import ActivityFeedWidget from "@/components/activity/ActivityFeedWidget";

export default function FanDashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Buscar dados
  const { data: wallet } = useQuery({
    queryKey: ['wallet', user?.email],
    queryFn: async () => {
      const wallets = await base44.entities.Wallet.filter({ user_id: user?.email });
      return wallets[0];
    },
    enabled: !!user?.email,
  });

  const { data: userLevel } = useQuery({
    queryKey: ['user-level', user?.email],
    queryFn: async () => {
      const levels = await base44.entities.UserLevel.filter({ user_id: user?.email });
      return levels[0] || { current_level: 1, current_xp: 0, xp_to_next_level: 100 };
    },
    enabled: !!user?.email,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.Profile.filter({ created_by: user?.email });
      return profiles[0];
    },
    enabled: !!user?.email,
  });

  const { data: airdrops = [] } = useQuery({
    queryKey: ['active-airdrops'],
    queryFn: () => base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 3),
  });

  const { data: liveStreams = [] } = useQuery({
    queryKey: ['live-now'],
    queryFn: () => base44.entities.LiveStream.filter({ status: 'live' }),
    refetchInterval: 60000,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['feed-posts'],
    queryFn: () => base44.entities.CommunityPost.filter({ visibility: 'public' }, '-created_date', 3),
  });

  const { data: achievements = [] } = useQuery({
    queryKey: ['recent-achievements', user?.email],
    queryFn: async () => {
      const userAchievements = await base44.entities.UserAchievement.filter({ user_id: user?.email }, '-unlocked_at', 3);
      return userAchievements;
    },
    enabled: !!user?.email,
  });

  // Quick stats
  const stats = {
    balance: wallet?.jestcoin_balance || 0,
    nftsOwned: wallet?.nfts_owned?.length || 0,
    stakingYield: wallet?.staking_info?.daily_yield || 0,
    sealPoints: profile?.seal_points || 0,
  };

  return (
    <PageShell
      title="Dashboard"
      subtitle={`Bem-vindo de volta, ${user?.full_name?.split(' ')[0] || 'JestFlyer'}!`}
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <GlassBanner
          icon={Sparkles}
          title="Seu Hub Jestfly"
          subtitle="Tudo o que está acontecendo na plataforma"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to={createPageUrl("Wallet")}>
            <GlassCard hover className="text-center">
              <Coins className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.balance.toLocaleString()}</p>
              <p className="text-xs text-textSecondary">JestCoins</p>
            </GlassCard>
          </Link>

          <Link to={createPageUrl("NFTMarketplace")}>
            <GlassCard hover className="text-center">
              <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.nftsOwned}</p>
              <p className="text-xs text-textSecondary">NFTs</p>
            </GlassCard>
          </Link>

          <Link to={createPageUrl("NFTStaking")}>
            <GlassCard hover className="text-center">
              <Lock className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.stakingYield.toFixed(1)}</p>
              <p className="text-xs text-textSecondary">JC/dia staking</p>
            </GlassCard>
          </Link>

          <Link to={createPageUrl("SealProgress")}>
            <GlassCard hover className="text-center">
              <Trophy className="w-8 h-8 text-pink-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.sealPoints}</p>
              <p className="text-xs text-textSecondary">Pontos de Selo</p>
            </GlassCard>
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Live Now */}
            {liveStreams.length > 0 && (
              <GlassCard className="border-red-500/20 bg-gradient-to-r from-red-500/5 to-pink-500/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <h3 className="font-semibold text-red-400">AO VIVO AGORA</h3>
                  </div>
                  <Link to={createPageUrl("FanLive")}>
                    <JButton size="sm" variant="ghost">Ver todas</JButton>
                  </Link>
                </div>
                {liveStreams.slice(0, 2).map(stream => (
                  <div key={stream.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 cursor-pointer">
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-red-500/30 to-pink-500/30" />
                    <div className="flex-1">
                      <h4 className="font-medium text-white">{stream.title}</h4>
                      <p className="text-sm text-textSecondary">{stream.artist_name}</p>
                    </div>
                    <JButton size="sm">
                      <Play className="w-4 h-4 mr-1" />
                      Assistir
                    </JButton>
                  </div>
                ))}
              </GlassCard>
            )}

            {/* Level Progress */}
            <LevelProgressCard userLevel={userLevel} />

            {/* Recent Feed */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-400" />
                  Feed da Comunidade
                </h3>
                <Link to={createPageUrl("FanCommunity")}>
                  <JButton variant="ghost" size="sm">Ver mais</JButton>
                </Link>
              </div>
              <div className="space-y-4">
                {posts.map(post => (
                  <PostCard key={post.id} post={post} currentUserId={user?.email} compact />
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Daily Missions */}
            <DailyMissionsCard />

            {/* Active Airdrops */}
            {airdrops.length > 0 && (
              <GlassCard>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-textPrimary flex items-center gap-2">
                    <Gift className="w-5 h-5 text-emerald-400" />
                    Airdrops Ativos
                  </h3>
                  <Link to={createPageUrl("FanAirdrop")}>
                    <JButton variant="ghost" size="sm">Ver todos</JButton>
                  </Link>
                </div>
                <div className="space-y-3">
                  {airdrops.map(airdrop => (
                    <Link key={airdrop.id} to={createPageUrl("FanAirdrop")}>
                      <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors cursor-pointer">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-white text-sm">{airdrop.title}</h4>
                          <JBadge variant="success" size="sm">
                            {airdrop.reward_amount} JC
                          </JBadge>
                        </div>
                        <p className="text-xs text-textSecondary line-clamp-1">
                          {airdrop.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Recent Achievements */}
            {achievements.length > 0 && (
              <GlassCard>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-textPrimary flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    Conquistas Recentes
                  </h3>
                  <Link to={createPageUrl("Achievements")}>
                    <JButton variant="ghost" size="sm">Ver todas</JButton>
                  </Link>
                </div>
                <div className="space-y-2">
                  {achievements.map(achievement => (
                    <div key={achievement.id} className="flex items-center gap-3 p-2 rounded-lg bg-amber-500/10">
                      <span className="text-2xl">{achievement.achievement_icon}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-400">{achievement.achievement_name}</p>
                        <p className="text-xs text-textSecondary">
                          {new Date(achievement.unlocked_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Quick Links */}
            <GlassCard>
              <h3 className="font-semibold text-textPrimary mb-4">Links Rápidos</h3>
              <div className="space-y-2">
                <Link to={createPageUrl("NFTMarketplace")}>
                  <JButton variant="secondary" size="sm" className="w-full justify-start">
                    <Sparkles className="w-4 h-4 mr-2" />
                    NFT Marketplace
                  </JButton>
                </Link>
                <Link to={createPageUrl("FanStore")}>
                  <JButton variant="secondary" size="sm" className="w-full justify-start">
                    <ShoppingBag className="w-4 h-4 mr-2" />
                    Loja
                  </JButton>
                </Link>
                <Link to={createPageUrl("Leaderboard")}>
                  <JButton variant="secondary" size="sm" className="w-full justify-start">
                    <Trophy className="w-4 h-4 mr-2" />
                    Ranking
                  </JButton>
                </Link>
                <Link to={createPageUrl("Referral")}>
                  <JButton variant="secondary" size="sm" className="w-full justify-start">
                    <Users className="w-4 h-4 mr-2" />
                    Indique & Ganhe
                  </JButton>
                </Link>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </PageShell>
  );
}