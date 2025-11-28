import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { 
  Zap, TrendingUp, Flame, Award, Star, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import { Progress } from '@/components/ui/progress';
import { gamificationEngine } from './GamificationEngine';

const TIER_COLORS = {
  bronze: 'from-amber-700 to-amber-900 border-amber-700/50',
  silver: 'from-gray-400 to-gray-600 border-gray-400/50',
  gold: 'from-yellow-400 to-amber-500 border-yellow-400/50',
  platinum: 'from-cyan-300 to-cyan-500 border-cyan-400/50',
  diamond: 'from-purple-400 to-pink-500 border-purple-400/50',
  master: 'from-red-500 to-orange-500 border-red-400/50',
  legend: 'from-indigo-500 via-purple-500 to-pink-500 border-indigo-400/50',
};

export default function LevelProgressCard({ userId, compact = false }) {
  const { data: userLevel, isLoading } = useQuery({
    queryKey: ['user-level', userId],
    queryFn: () => gamificationEngine.getUserLevel(userId),
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <GlassCard className="animate-pulse">
        <div className="h-24 bg-white/5 rounded-lg" />
      </GlassCard>
    );
  }

  const level = userLevel?.current_level || 1;
  const currentXP = userLevel?.current_xp || 0;
  const xpToNext = userLevel?.xp_to_next_level || 100;
  const progress = userLevel?.level_progress_percentage || 0;
  const rankTitle = userLevel?.rank_title || 'Novato';
  const rankTier = userLevel?.rank_tier || 'bronze';
  const totalXP = userLevel?.total_xp || 0;
  const weeklyXP = userLevel?.weekly_xp || 0;
  const hasMultiplier = userLevel?.xp_multiplier > 1 && 
    new Date(userLevel?.multiplier_expires_at) > new Date();

  const tierColor = TIER_COLORS[rankTier] || TIER_COLORS.bronze;

  if (compact) {
    return (
      <Link to={createPageUrl('SealProgress')}>
        <GlassCard hover className="p-3">
          <div className="flex items-center gap-3">
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg",
              "bg-gradient-to-br border",
              tierColor
            )}>
              {level}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">{rankTitle}</span>
                {hasMultiplier && (
                  <JBadge variant="warning" size="sm">
                    {userLevel.xp_multiplier}x XP
                  </JBadge>
                )}
              </div>
              <Progress value={progress} className="h-1.5 mt-1" />
            </div>
            <ChevronRight className="h-4 w-4 text-gray-500" />
          </div>
        </GlassCard>
      </Link>
    );
  }

  return (
    <GlassCard className="overflow-hidden">
      {/* Header with level badge */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              "relative w-16 h-16 rounded-2xl flex items-center justify-center",
              "bg-gradient-to-br border-2",
              tierColor
            )}
          >
            <span className="text-2xl font-bold text-white">{level}</span>
            {/* Glow effect */}
            <div className="absolute inset-0 rounded-2xl blur-xl opacity-40 bg-inherit -z-10" />
          </motion.div>
          <div>
            <h3 className="text-xl font-bold text-white">{rankTitle}</h3>
            <p className="text-sm text-gray-400 capitalize">{rankTier}</p>
          </div>
        </div>

        {hasMultiplier && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/30"
          >
            <Flame className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-bold text-amber-400">
              {userLevel.xp_multiplier}x XP
            </span>
          </motion.div>
        )}
      </div>

      {/* XP Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-400">Progresso para Nível {level + 1}</span>
          <span className="text-white font-medium">
            {currentXP.toLocaleString()} / {xpToNext.toLocaleString()} XP
          </span>
        </div>
        <div className="relative">
          <Progress value={progress} className="h-3" />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="absolute top-0 left-0 h-3 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 opacity-50 blur-sm"
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-center">
          <Zap className="h-5 w-5 text-purple-400 mx-auto mb-1" />
          <p className="text-lg font-bold text-white">{totalXP.toLocaleString()}</p>
          <p className="text-[10px] text-gray-500">XP Total</p>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-center">
          <TrendingUp className="h-5 w-5 text-emerald-400 mx-auto mb-1" />
          <p className="text-lg font-bold text-white">{weeklyXP.toLocaleString()}</p>
          <p className="text-[10px] text-gray-500">XP Semana</p>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-center">
          <Star className="h-5 w-5 text-amber-400 mx-auto mb-1" />
          <p className="text-lg font-bold text-white">{level}</p>
          <p className="text-[10px] text-gray-500">Nível</p>
        </div>
      </div>

      {/* Next rank preview */}
      <div className="mt-4 p-3 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-400">Próximo rank:</span>
          </div>
          <span className="text-sm font-semibold text-white">
            {gamificationEngine.getRankTitle(level + 5).title}
          </span>
        </div>
      </div>
    </GlassCard>
  );
}