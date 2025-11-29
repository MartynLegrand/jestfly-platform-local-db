import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Award, Star, Trophy, Zap, Target, Users, Coins, 
  Sparkles, ChevronRight, Lock, CheckCircle, TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";

// Seal levels configuration
const SEAL_LEVELS = [
  { level: 1, name: 'Iniciante', points: 0, icon: '🌱', color: 'text-gray-400', rewards: { xpBonus: 0, jcBonus: 0 } },
  { level: 2, name: 'Explorador', points: 100, icon: '🔍', color: 'text-green-400', rewards: { xpBonus: 5, jcBonus: 5 } },
  { level: 3, name: 'Entusiasta', points: 300, icon: '⭐', color: 'text-blue-400', rewards: { xpBonus: 10, jcBonus: 10 } },
  { level: 4, name: 'Dedicado', points: 600, icon: '💎', color: 'text-purple-400', rewards: { xpBonus: 15, jcBonus: 15 } },
  { level: 5, name: 'Veterano', points: 1000, icon: '🏆', color: 'text-amber-400', rewards: { xpBonus: 20, jcBonus: 20 } },
  { level: 6, name: 'Elite', points: 1500, icon: '👑', color: 'text-pink-400', rewards: { xpBonus: 25, jcBonus: 25 } },
  { level: 7, name: 'Lenda', points: 2500, icon: '🌟', color: 'text-red-400', rewards: { xpBonus: 30, jcBonus: 30 } },
  { level: 8, name: 'Mítico', points: 4000, icon: '🔥', color: 'text-orange-400', rewards: { xpBonus: 40, jcBonus: 40 } },
  { level: 9, name: 'Imortal', points: 6000, icon: '⚡', color: 'text-cyan-400', rewards: { xpBonus: 50, jcBonus: 50 } },
  { level: 10, name: 'Transcendente', points: 10000, icon: '✨', color: 'text-yellow-400', rewards: { xpBonus: 100, jcBonus: 100 } },
];

// Ways to earn seal points
const EARNING_METHODS = [
  { action: 'daily_login', label: 'Login diário', points: 5, icon: Target },
  { action: 'complete_mission', label: 'Completar missão', points: 10, icon: CheckCircle },
  { action: 'buy_nft', label: 'Comprar NFT', points: 25, icon: Sparkles },
  { action: 'stake_nft', label: 'Fazer stake', points: 15, icon: Lock },
  { action: 'refer_friend', label: 'Indicar amigo', points: 50, icon: Users },
  { action: 'post_community', label: 'Postar na comunidade', points: 5, icon: TrendingUp },
  { action: 'claim_airdrop', label: 'Resgatar airdrop', points: 10, icon: Coins },
];

export default function SealProgressPage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Buscar perfil do usuário
  const { data: profile } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.Profile.filter({ created_by: user.email });
      return profiles[0] || { seal_points: 0, seal_level: 1 };
    },
    enabled: !!user?.email,
  });

  // Buscar histórico de pontos
  const { data: history = [] } = useQuery({
    queryKey: ['seal-history', user?.email],
    queryFn: async () => {
      const transactions = await base44.entities.Transaction.filter({
        user_id: user.email,
        source: 'seal_points'
      }, '-created_date', 20);
      return transactions;
    },
    enabled: !!user?.email,
  });

  const currentPoints = profile?.seal_points || 0;
  const currentLevel = SEAL_LEVELS.find(l => currentPoints >= l.points && 
    (SEAL_LEVELS[SEAL_LEVELS.indexOf(l) + 1]?.points > currentPoints || SEAL_LEVELS.indexOf(l) === SEAL_LEVELS.length - 1)
  ) || SEAL_LEVELS[0];
  
  const nextLevel = SEAL_LEVELS[SEAL_LEVELS.indexOf(currentLevel) + 1];
  const progressToNext = nextLevel 
    ? ((currentPoints - currentLevel.points) / (nextLevel.points - currentLevel.points)) * 100
    : 100;

  return (
    <PageShell
      title="Selo Jestfly"
      subtitle="Seu progresso e benefícios na plataforma"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Award}
          title="Seu Selo"
          subtitle="Suba de nível e desbloqueie benefícios exclusivos"
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
        />

        {/* Current Level Card */}
        <GlassCard className="relative overflow-hidden">
          {/* Background glow */}
          <div className={cn(
            "absolute inset-0 opacity-10 pointer-events-none",
            currentLevel.color.replace('text-', 'bg-')
          )} />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
            {/* Seal Badge */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={cn(
                "w-32 h-32 rounded-full flex items-center justify-center text-6xl",
                "bg-gradient-to-br from-white/10 to-white/5 border-4",
                currentLevel.color.replace('text-', 'border-')
              )}
            >
              {currentLevel.icon}
            </motion.div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <JBadge className={currentLevel.color} variant="outline" size="sm">
                Nível {currentLevel.level}
              </JBadge>
              <h2 className={cn("text-3xl font-bold mt-2", currentLevel.color)}>
                {currentLevel.name}
              </h2>
              <p className="text-textSecondary mt-1">
                {currentPoints.toLocaleString()} pontos de selo
              </p>

              {/* Progress to next level */}
              {nextLevel && (
                <div className="mt-4 max-w-md">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-textSecondary">Próximo nível: {nextLevel.name}</span>
                    <span className={nextLevel.color}>{nextLevel.points - currentPoints} pts restantes</span>
                  </div>
                  <Progress value={progressToNext} className="h-3" />
                </div>
              )}
            </div>

            {/* Benefits */}
            <div className="shrink-0 text-center md:text-right">
              <p className="text-xs text-textSecondary mb-2">Bônus Atuais</p>
              <div className="flex gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-400">+{currentLevel.rewards.xpBonus}%</p>
                  <p className="text-xs text-textSecondary">XP</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-amber-400">+{currentLevel.rewards.jcBonus}%</p>
                  <p className="text-xs text-textSecondary">JestCoin</p>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Level Roadmap */}
        <div>
          <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-400" />
            Níveis do Selo
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {SEAL_LEVELS.map((level, idx) => {
              const isUnlocked = currentPoints >= level.points;
              const isCurrent = level.level === currentLevel.level;

              return (
                <motion.div
                  key={level.level}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <GlassCard
                    className={cn(
                      "text-center transition-all",
                      isCurrent && "ring-2 ring-primary",
                      !isUnlocked && "opacity-50"
                    )}
                    padding="sm"
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-2xl",
                      isUnlocked ? level.color.replace('text-', 'bg-').replace('400', '500/20') : 'bg-gray-500/20'
                    )}>
                      {isUnlocked ? level.icon : <Lock className="w-5 h-5 text-gray-500" />}
                    </div>
                    <p className={cn("font-semibold text-sm", isUnlocked ? level.color : "text-gray-500")}>
                      {level.name}
                    </p>
                    <p className="text-xs text-textSecondary">{level.points} pts</p>
                    {isUnlocked && level.rewards.xpBonus > 0 && (
                      <p className="text-[10px] text-emerald-400 mt-1">+{level.rewards.xpBonus}% bônus</p>
                    )}
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* How to Earn */}
        <div>
          <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-400" />
            Como Ganhar Pontos
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {EARNING_METHODS.map((method, idx) => {
              const Icon = method.icon;
              return (
                <motion.div
                  key={method.action}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <GlassCard padding="sm" className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-textPrimary truncate">{method.label}</p>
                    </div>
                    <JBadge variant="success" size="sm">+{method.points}</JBadge>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Recent History */}
        {history.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              Histórico Recente
            </h3>
            <GlassCard padding="none">
              <div className="divide-y divide-borderSubtle">
                {history.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.02 }}
                    className="flex items-center justify-between p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                        <Award className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-textPrimary">{item.description}</p>
                        <p className="text-xs text-textSecondary">
                          {new Date(item.created_date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <JBadge variant="success" size="sm">+{item.amount}</JBadge>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </div>
        )}

        {/* Benefits Preview */}
        <GlassCard>
          <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Benefícios por Nível
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <Zap className="w-8 h-8 text-purple-400 mb-2" />
              <h4 className="font-semibold text-purple-400">Bônus de XP</h4>
              <p className="text-sm text-textSecondary mt-1">
                Ganhe mais XP em todas as ações. Quanto maior seu selo, maior o bônus.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <Coins className="w-8 h-8 text-amber-400 mb-2" />
              <h4 className="font-semibold text-amber-400">Bônus de JestCoin</h4>
              <p className="text-sm text-textSecondary mt-1">
                Receba mais JestCoins em recompensas, airdrops e staking.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <Star className="w-8 h-8 text-emerald-400 mb-2" />
              <h4 className="font-semibold text-emerald-400">Acesso Exclusivo</h4>
              <p className="text-sm text-textSecondary mt-1">
                Desbloqueie airdrops exclusivos e acesso antecipado a features.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-pink-500/10 border border-pink-500/20">
              <Award className="w-8 h-8 text-pink-400 mb-2" />
              <h4 className="font-semibold text-pink-400">Badge Exclusivo</h4>
              <p className="text-sm text-textSecondary mt-1">
                Exiba seu selo no perfil e tenha destaque na comunidade.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>
    </PageShell>
  );
}