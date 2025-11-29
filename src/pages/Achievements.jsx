import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Trophy, Lock, CheckCircle, Star, Sparkles, 
  Target, Zap, Users, Coins, Medal
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JBadge from "@/components/ui/JBadge";
import JButton from "@/components/ui/JButton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AchievementService } from "@/components/gamification/AchievementService";

const rarityConfig = {
  common: { label: 'Comum', color: 'text-gray-400', bg: 'bg-gray-500/20', border: 'border-gray-500/30' },
  uncommon: { label: 'Incomum', color: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500/30' },
  rare: { label: 'Raro', color: 'text-blue-400', bg: 'bg-blue-500/20', border: 'border-blue-500/30' },
  epic: { label: 'Épico', color: 'text-purple-400', bg: 'bg-purple-500/20', border: 'border-purple-500/30' },
  legendary: { label: 'Lendário', color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/30' },
};

const categoryConfig = {
  engagement: { label: 'Engajamento', icon: Target },
  nft: { label: 'NFTs', icon: Sparkles },
  community: { label: 'Comunidade', icon: Users },
  economy: { label: 'Economia', icon: Coins },
  special: { label: 'Especial', icon: Star },
};

export default function AchievementsPage() {
  const [category, setCategory] = useState('all');

  // Buscar usuário
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Buscar progresso de achievements
  const { data: progress, isLoading } = useQuery({
    queryKey: ['achievement-progress', user?.email],
    queryFn: () => AchievementService.getAchievementProgress(user.email),
    enabled: !!user?.email,
  });

  // Filtrar por categoria
  const filteredAchievements = progress?.achievements?.filter(a => 
    category === 'all' || a.category === category
  ) || [];

  const unlockedAchievements = filteredAchievements.filter(a => a.unlocked);
  const lockedAchievements = filteredAchievements.filter(a => !a.unlocked);

  return (
    <PageShell
      title="Conquistas"
      subtitle="Desbloqueie conquistas e ganhe recompensas exclusivas"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Trophy}
          title="Suas Conquistas"
          subtitle={`${progress?.unlocked || 0} de ${progress?.total || 0} desbloqueadas`}
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
          action={
            <div className="text-right">
              <p className="text-2xl font-bold text-amber-400">{progress?.percentage || 0}%</p>
              <p className="text-xs text-textSecondary">Completo</p>
            </div>
          }
        />

        {/* Progress Overview */}
        <GlassCard padding="lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-textPrimary">Progresso Geral</h3>
            <JBadge variant="info">{progress?.unlocked || 0} / {progress?.total || 0}</JBadge>
          </div>
          <Progress 
            value={progress?.percentage || 0} 
            className="h-3 bg-surface"
          />
          <div className="flex justify-between mt-2 text-xs text-textSecondary">
            <span>Iniciante</span>
            <span>Veterano</span>
            <span>Lenda</span>
          </div>
        </GlassCard>

        {/* Category Tabs */}
        <Tabs value={category} onValueChange={setCategory}>
          <TabsList className="bg-surface border border-borderSubtle flex-wrap h-auto gap-1 p-1">
            <TabsTrigger 
              value="all"
              className="data-[state=active]:bg-primary data-[state=active]:text-white"
            >
              Todas
            </TabsTrigger>
            {Object.entries(categoryConfig).map(([key, config]) => (
              <TabsTrigger 
                key={key} 
                value={key}
                className="data-[state=active]:bg-primary data-[state=active]:text-white gap-1"
              >
                <config.icon className="w-3 h-3" />
                <span className="hidden sm:inline">{config.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Unlocked Achievements */}
        {unlockedAchievements.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
              Desbloqueadas ({unlockedAchievements.length})
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {unlockedAchievements.map((achievement, idx) => (
                  <AchievementCard 
                    key={achievement.id} 
                    achievement={achievement} 
                    index={idx}
                    unlocked 
                  />
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Locked Achievements */}
        {lockedAchievements.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5 text-textSecondary" />
              Bloqueadas ({lockedAchievements.length})
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {lockedAchievements.map((achievement, idx) => (
                  <AchievementCard 
                    key={achievement.id} 
                    achievement={achievement} 
                    index={idx}
                    unlocked={false} 
                  />
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Empty State */}
        {isLoading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-40 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        )}

        {!isLoading && filteredAchievements.length === 0 && (
          <GlassCard className="text-center py-16">
            <Trophy className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-textPrimary mb-2">
              Nenhuma conquista encontrada
            </h3>
            <p className="text-textSecondary">
              Conquistas desta categoria aparecerão aqui
            </p>
          </GlassCard>
        )}
      </div>
    </PageShell>
  );
}

function AchievementCard({ achievement, index, unlocked }) {
  const rarity = rarityConfig[achievement.rarity] || rarityConfig.common;
  const categoryIcon = categoryConfig[achievement.category]?.icon || Trophy;
  const CategoryIcon = categoryIcon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ scale: 1.02 }}
    >
      <GlassCard 
        className={cn(
          "relative overflow-hidden transition-all",
          unlocked ? rarity.border : "border-borderSubtle opacity-60",
          unlocked && "ring-1 ring-offset-2 ring-offset-background",
          unlocked && rarity.border.replace('border-', 'ring-')
        )}
        padding="lg"
      >
        {/* Rarity glow */}
        {unlocked && (
          <div className={cn(
            "absolute inset-0 opacity-10 pointer-events-none",
            rarity.bg
          )} />
        )}

        {/* Lock overlay */}
        {!unlocked && (
          <div className="absolute top-3 right-3">
            <Lock className="w-5 h-5 text-textSecondary" />
          </div>
        )}

        <div className="relative z-10">
          {/* Icon */}
          <div className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center text-3xl mb-4",
            unlocked ? rarity.bg : "bg-surface"
          )}>
            {achievement.icon || '🏆'}
          </div>

          {/* Content */}
          <div className="mb-3">
            <div className="flex items-center gap-2 mb-1">
              <h4 className={cn(
                "font-semibold",
                unlocked ? "text-textPrimary" : "text-textSecondary"
              )}>
                {achievement.name}
              </h4>
            </div>
            <p className="text-sm text-textSecondary line-clamp-2">
              {achievement.description}
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between">
            <JBadge 
              variant="outline" 
              size="sm" 
              className={unlocked ? rarity.color : "text-textSecondary"}
            >
              {rarity.label}
            </JBadge>

            {unlocked && (achievement.xp_reward > 0 || achievement.jestcoin_reward > 0) && (
              <div className="flex items-center gap-2 text-xs">
                {achievement.xp_reward > 0 && (
                  <span className="flex items-center gap-1 text-purple-400">
                    <Zap className="w-3 h-3" />
                    +{achievement.xp_reward} XP
                  </span>
                )}
                {achievement.jestcoin_reward > 0 && (
                  <span className="flex items-center gap-1 text-amber-400">
                    <Coins className="w-3 h-3" />
                    +{achievement.jestcoin_reward}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}