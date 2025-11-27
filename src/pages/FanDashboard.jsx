import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Coins, Sparkles, Users, Gift, TrendingUp, ArrowRight,
  Music, Calendar, Star, Clock, Trophy, Zap
} from "lucide-react";
import { XPService } from "@/components/services/XPService";
import StatCard from "@/components/ui/StatCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import JAvatar3D from "@/components/ui/JAvatar3D";
import { SlideUp } from "@/components/ui/FadeIn";
import CoinBalanceCard from "@/components/economy/CoinBalanceCard";
import TransactionList from "@/components/economy/TransactionList";
import ArtistBadge from "@/components/ui/ArtistBadge";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";

const FanDashboard = () => {
  const [user, setUser] = useState(null);

  const [xpProgress, setXpProgress] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        
        // Claim daily login XP
        const dailyResult = await XPService.claimDailyLogin(userData.email);
        if (dailyResult.success && dailyResult.streak > 1) {
          // Show streak notification
        }
        
        // Load XP progress
        const progress = await XPService.getUserProgress(userData.email);
        setXpProgress(progress);
      } catch (e) {}
    };
    loadUser();
  }, []);

  const { data: airdrops = [] } = useQuery({
    queryKey: ['fan-airdrops'],
    queryFn: () => base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 3),
  });

  const { data: tokens = [] } = useQuery({
    queryKey: ['fan-tokens'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 4),
  });

  const { data: profile } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['user-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 5),
    enabled: !!user?.email
  });

  const userProfile = profile?.[0];

  const stats = {
    jestcoin: userProfile?.jestcoin_balance || 0,
    tokens: tokens.length,
    following: 0,
    rewards: airdrops.length
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with 3D Avatar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 mb-6">
          <SlideUp>
            <JAvatar3D
              src={userProfile?.avatar_url}
              fallback={user?.full_name}
              size="2xl"
              status="online"
              showGlow={true}
              glowColor="primary"
            />
          </SlideUp>
          <div className="flex-1">
            <GlassBanner
              icon={Sparkles}
              title={`Bem-vindo de volta${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}!`}
              subtitle="Confira as novidades no seu mundo Jestfly"
              gradient="from-emerald-500/20 via-blue-500/10 to-transparent"
              iconColor="text-emerald-400"
              iconBg="bg-emerald-500/20"
            />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Coins className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.jestcoin.toLocaleString()} JC</p>
                <p className="text-xs text-gray-500">Saldo JestCoin</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.tokens}</p>
                <p className="text-xs text-gray-500">JestTokens</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.following}</p>
                <p className="text-xs text-gray-500">Seguindo</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Gift className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.rewards}</p>
                <p className="text-xs text-gray-500">Recompensas</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* XP Progress Bar */}
        {xpProgress && (
          <SlideUp delay={0.05}>
            <GlassCard padding="default">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <span className="font-medium text-white">Nível {xpProgress.currentLevel}</span>
                  <JBadge variant="outline" size="sm" className="capitalize">{xpProgress.sealType}</JBadge>
                </div>
                <span className="text-sm text-gray-400">
                  {xpProgress.isMaxLevel ? 'MAX' : `${xpProgress.xpForNextLevel} XP para próximo nível`}
                </span>
              </div>
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-500"
                  style={{ width: `${xpProgress.progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-gray-500">{xpProgress.currentXP} XP</span>
                <Link to={createPageUrl("SealProgress")}>
                  <JButton variant="ghost" size="sm">
                    <Zap className="h-3 w-3 mr-1" />
                    Ver Detalhes
                  </JButton>
                </Link>
              </div>
            </GlassCard>
          </SlideUp>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Active Airdrops */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Airdrops Ativos</h3>
              <Link to={createPageUrl("FanAirdrop")}>
                <JButton variant="ghost" size="sm">
                  Ver Todos <ArrowRight className="ml-1 h-4 w-4" />
                </JButton>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {airdrops.length === 0 ? (
                <GlassCard padding="lg" className="sm:col-span-2 text-center">
                  <Gift className="h-8 w-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500">Nenhum airdrop ativo no momento</p>
                </GlassCard>
              ) : airdrops.map((drop, idx) => (
                <SlideUp key={drop.id} delay={idx * 0.05}>
                  <GlassCard padding="default" hover glow glowColor="amber" className="group cursor-pointer">
                    <div className="flex items-start justify-between mb-3">
                      <JBadge variant={drop.reward_type === 'nft' ? 'info' : 'success'} size="sm">
                        {drop.reward_type === 'nft' ? 'NFT' : `${drop.reward_amount} JC`}
                      </JBadge>
                      <span className="text-xs text-gray-500">{drop.claimed_count}/{drop.max_claims}</span>
                    </div>
                    <h4 className="font-semibold text-white group-hover:text-emerald-400 transition-colors">
                      {drop.title}
                    </h4>
                    <p className="text-sm text-gray-400 mt-1">by {drop.artist_name}</p>
                    <div className="mt-4">
                      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
                          style={{ width: `${(drop.claimed_count / drop.max_claims) * 100}%` }}
                        />
                      </div>
                    </div>
                  </GlassCard>
                </SlideUp>
              ))}
            </div>

            {/* Featured NFTs */}
            <div className="flex items-center justify-between mt-6">
              <h3 className="text-lg font-semibold text-white">JestTokens em Destaque</h3>
              <Link to={createPageUrl("FanStore")}>
                <JButton variant="ghost" size="sm">
                  Ver Loja <ArrowRight className="ml-1 h-4 w-4" />
                </JButton>
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-4">
              {tokens.length === 0 ? (
                <GlassCard padding="lg" className="col-span-2 md:col-span-4 text-center">
                  <Sparkles className="h-8 w-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500">Nenhum token disponível ainda</p>
                </GlassCard>
              ) : tokens.map((token, idx) => (
                <SlideUp key={token.id} delay={idx * 0.05}>
                  <motion.div whileHover={{ y: -4 }}>
                    <GlassCard padding="none" hover className="overflow-hidden cursor-pointer group">
                      <div className="aspect-square overflow-hidden">
                        <img src={token.image_url} alt={token.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <div className="p-3">
                        <p className="font-medium text-white text-sm truncate">{token.name}</p>
                        <p className="text-xs text-gray-400">{token.artist_name}</p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-emerald-400 font-medium">{token.price} JC</span>
                          <JBadge variant="outline" size="sm" className="capitalize">{token.rarity}</JBadge>
                        </div>
                      </div>
                    </GlassCard>
                  </motion.div>
                </SlideUp>
              ))}
            </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* JestCoin Balance Card */}
          <SlideUp delay={0.05}>
            <CoinBalanceCard 
              balance={stats.jestcoin}
              change={120}
              changeType="earn"
            />
          </SlideUp>

          {/* Transaction History */}
          <SlideUp delay={0.1}>
            <TransactionList 
              transactions={transactions}
              limit={5}
            />
          </SlideUp>

          {/* Top Artists */}
          <SlideUp delay={0.15}>
            <GlassCard padding="lg">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-400" />
                Top Artistas
              </h4>
              <div className="space-y-3">
                {[
                  { name: "Luna Star", followers: "12.5K", img: "photo-1494790108377-be9c29b29330" },
                  { name: "DJ Blaze", followers: "8.2K", img: "photo-1507003211169-0a1dd7228f2d" },
                  { name: "Echo", followers: "6.8K", img: "photo-1438761681033-6461ffad8d80" },
                ].map((artist, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/[0.03] transition-colors group">
                    <div className="flex items-center gap-3">
                      <JAvatar3D 
                        src={`https://images.unsplash.com/${artist.img}?w=100&q=80`} 
                        fallback={artist.name} 
                        size="sm"
                        showGlow={false}
                      />
                      <div>
                        <p className="text-sm font-medium text-white group-hover:text-primary transition-colors">{artist.name}</p>
                        <p className="text-xs text-gray-500">{artist.followers} seguidores</p>
                      </div>
                    </div>
                    <JButton variant="outline" size="sm">Seguir</JButton>
                  </div>
                ))}
              </div>
            </GlassCard>
          </SlideUp>
        </div>
      </div>
      </div>
    </div>
  );
};

export default FanDashboard;