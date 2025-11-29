import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, Gift, Copy, Share2, Trophy, TrendingUp, 
  CheckCircle, Clock, Coins, Zap, Link2, ChevronRight
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import referralService from "@/components/referral/ReferralService";

const TIER_CONFIG = [
  { count: 1, label: 'Bronze', color: 'text-amber-600', bg: 'bg-amber-600/20' },
  { count: 5, label: 'Prata', color: 'text-gray-300', bg: 'bg-gray-500/20' },
  { count: 10, label: 'Ouro', color: 'text-amber-400', bg: 'bg-amber-500/20' },
  { count: 25, label: 'Platina', color: 'text-cyan-300', bg: 'bg-cyan-500/20' },
  { count: 50, label: 'Diamante', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  { count: 100, label: 'Lenda', color: 'text-pink-400', bg: 'bg-pink-500/20' },
];

export default function ReferralPage() {
  const [copied, setCopied] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar código de referral do usuário
  const { data: referralCode } = useQuery({
    queryKey: ['referral-code', user?.email],
    queryFn: () => referralService.getUserReferralCode(user.email),
    enabled: !!user?.email,
  });

  // Buscar estatísticas
  const { data: stats, isLoading } = useQuery({
    queryKey: ['referral-stats', user?.email],
    queryFn: () => referralService.getReferralStats(user.email),
    enabled: !!user?.email,
  });

  // Buscar leaderboard
  const { data: leaderboard = [] } = useQuery({
    queryKey: ['referral-leaderboard'],
    queryFn: () => referralService.getReferralLeaderboard(10),
  });

  const referralLink = referralCode ? referralService.getReferralLink(referralCode) : '';

  const handleCopy = async () => {
    if (!referralCode) return;
    await referralService.copyReferralLink(referralCode);
    setCopied(true);
    toast.success('Link copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!referralLink) return;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Junte-se ao Jestfly!',
          text: 'Entre na comunidade Jestfly e ganhe recompensas exclusivas!',
          url: referralLink
        });
      } catch (err) {
        handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  const currentTier = stats?.currentTier || TIER_CONFIG[0];
  const nextTier = stats?.nextTier;
  const progressToNext = nextTier 
    ? ((stats?.completedReferrals || 0) / nextTier.count) * 100 
    : 100;

  return (
    <PageShell
      title="Programa de Indicações"
      subtitle="Convide amigos e ganhe recompensas"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Gift}
          title="Indique e Ganhe"
          subtitle="Ganhe JestCoins e XP para cada amigo que entrar na plataforma"
          gradient="from-pink-500/20 via-purple-500/10 to-transparent"
          iconColor="text-pink-400"
          iconBg="bg-pink-500/20"
        />

        {/* Referral Link Card */}
        <GlassCard className="border-primary/20">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex-1 w-full">
              <p className="text-sm text-textSecondary mb-2">Seu link de indicação:</p>
              <div className="flex gap-2">
                <Input
                  value={referralLink}
                  readOnly
                  className="bg-surface border-borderSubtle font-mono text-sm"
                />
                <JButton onClick={handleCopy} variant="secondary">
                  {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </JButton>
                <JButton onClick={handleShare} glow>
                  <Share2 className="w-4 h-4 mr-2" />
                  Compartilhar
                </JButton>
              </div>
            </div>
          </div>

          {/* Código */}
          <div className="mt-4 pt-4 border-t border-borderSubtle flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-textSecondary" />
              <span className="text-sm text-textSecondary">Código:</span>
              <code className="px-2 py-1 rounded bg-primary/20 text-primary font-bold">
                {referralCode || '...'}
              </code>
            </div>
          </div>
        </GlassCard>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="text-center">
            <Users className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {stats?.completedReferrals || 0}
            </p>
            <p className="text-xs text-textSecondary">Indicações Concluídas</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Clock className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {stats?.pendingReferrals || 0}
            </p>
            <p className="text-xs text-textSecondary">Pendentes</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Coins className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {stats?.totalEarned?.jestcoin || 0}
            </p>
            <p className="text-xs text-textSecondary">JC Ganhos</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Zap className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {stats?.totalEarned?.xp || 0}
            </p>
            <p className="text-xs text-textSecondary">XP Ganhos</p>
          </GlassCard>
        </div>

        {/* Tier Progress */}
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", currentTier.bg || 'bg-amber-600/20')}>
                <Trophy className={cn("w-6 h-6", currentTier.color || 'text-amber-600')} />
              </div>
              <div>
                <p className="font-semibold text-textPrimary">Tier {currentTier.label || 'Bronze'}</p>
                <p className="text-sm text-textSecondary">
                  {stats?.completedReferrals || 0} indicações
                </p>
              </div>
            </div>
            {nextTier && (
              <div className="text-right">
                <p className="text-sm text-textSecondary">Próximo tier:</p>
                <p className={cn("font-semibold", TIER_CONFIG.find(t => t.count === nextTier.count)?.color)}>
                  {TIER_CONFIG.find(t => t.count === nextTier.count)?.label} ({nextTier.count} indicações)
                </p>
              </div>
            )}
          </div>
          <Progress value={progressToNext} className="h-2" />
          <p className="text-xs text-textSecondary text-center mt-2">
            {nextTier 
              ? `${nextTier.count - (stats?.completedReferrals || 0)} indicações para o próximo tier`
              : 'Você atingiu o tier máximo! 🎉'
            }
          </p>
        </GlassCard>

        <Tabs defaultValue="history">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="history" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Histórico
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Ranking
            </TabsTrigger>
            <TabsTrigger value="rewards" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Recompensas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="mt-4 space-y-3">
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-surface animate-pulse rounded-xl" />
              ))
            ) : stats?.referrals?.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhuma indicação ainda</p>
                <p className="text-sm text-textSecondary mt-1">Compartilhe seu link para começar!</p>
              </GlassCard>
            ) : (
              stats?.referrals?.map((ref, idx) => (
                <motion.div
                  key={ref.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <GlassCard padding="sm">
                    <div className="flex items-center gap-3">
                      <JAvatar
                        src={ref.referred_avatar}
                        fallback={ref.referred_name}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-textPrimary truncate">
                          {ref.referred_name}
                        </p>
                        <p className="text-xs text-textSecondary">
                          {new Date(ref.created_date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <JBadge
                        variant={ref.status === 'rewarded' ? 'success' : 
                                ref.status === 'completed' ? 'info' : 
                                ref.status === 'expired' ? 'danger' : 'secondary'}
                        size="sm"
                      >
                        {ref.status === 'rewarded' ? 'Recompensado' :
                         ref.status === 'completed' ? 'Concluído' :
                         ref.status === 'expired' ? 'Expirado' : 'Pendente'}
                      </JBadge>
                      {ref.referrer_reward?.claimed && (
                        <span className="text-xs text-amber-400">
                          +{ref.referrer_reward.jestcoin} JC
                        </span>
                      )}
                    </div>
                  </GlassCard>
                </motion.div>
              ))
            )}
          </TabsContent>

          <TabsContent value="leaderboard" className="mt-4 space-y-2">
            {leaderboard.map((entry, idx) => (
              <GlassCard key={entry.userId} padding="sm" className={cn(
                entry.userId === user?.email && "border-primary/30 bg-primary/5"
              )}>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center font-bold",
                    idx === 0 ? "bg-amber-500/20 text-amber-400" :
                    idx === 1 ? "bg-gray-500/20 text-gray-300" :
                    idx === 2 ? "bg-amber-600/20 text-amber-600" :
                    "bg-surface text-textSecondary"
                  )}>
                    {idx + 1}
                  </div>
                  <JAvatar
                    src={entry.userAvatar}
                    fallback={entry.userName}
                    size="sm"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-textPrimary">{entry.userName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{entry.referralCount}</p>
                    <p className="text-xs text-textSecondary">indicações</p>
                  </div>
                </div>
              </GlassCard>
            ))}
          </TabsContent>

          <TabsContent value="rewards" className="mt-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {TIER_CONFIG.map((tier, idx) => {
                const tierReward = referralService.getTierForCount(tier.count);
                const isUnlocked = (stats?.completedReferrals || 0) >= tier.count;
                
                return (
                  <GlassCard 
                    key={tier.count}
                    className={cn(!isUnlocked && "opacity-60")}
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center mb-3",
                      tier.bg
                    )}>
                      <Trophy className={cn("w-6 h-6", tier.color)} />
                    </div>
                    <h4 className={cn("font-bold mb-1", tier.color)}>{tier.label}</h4>
                    <p className="text-sm text-textSecondary mb-3">{tier.count}+ indicações</p>
                    <div className="space-y-1 text-sm">
                      <p className="flex items-center gap-2">
                        <Coins className="w-4 h-4 text-amber-400" />
                        <span>{tierReward?.jestcoin || 50} JC por indicação</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-purple-400" />
                        <span>{tierReward?.xp || 100} XP por indicação</span>
                      </p>
                    </div>
                    {isUnlocked && (
                      <JBadge variant="success" size="sm" className="mt-3">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Desbloqueado
                      </JBadge>
                    )}
                  </GlassCard>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}