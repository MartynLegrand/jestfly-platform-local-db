import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Zap, TrendingUp, Award, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Progress } from '@/components/ui/progress';

const RANK_TIERS = {
  bronze: { label: 'Bronze', color: 'text-amber-600', glow: 'from-amber-600/20' },
  silver: { label: 'Prata', color: 'text-gray-300', glow: 'from-gray-500/20' },
  gold: { label: 'Ouro', color: 'text-amber-400', glow: 'from-amber-500/20' },
  platinum: { label: 'Platina', color: 'text-cyan-300', glow: 'from-cyan-500/20' },
  diamond: { label: 'Diamante', color: 'text-purple-400', glow: 'from-purple-500/20' },
  master: { label: 'Mestre', color: 'text-pink-400', glow: 'from-pink-500/20' },
  legend: { label: 'Lenda', color: 'text-red-400', glow: 'from-red-500/20' },
};

export default function LevelProgressCard({ userLevel }) {
  if (!userLevel) return null;

  const level = userLevel.current_level || 1;
  const currentXP = userLevel.current_xp || 0;
  const xpToNext = userLevel.xp_to_next_level || 100;
  const progress = (currentXP / xpToNext) * 100;
  const rankTier = RANK_TIERS[userLevel.rank_tier] || RANK_TIERS.bronze;

  return (
    <GlassCard className="relative overflow-hidden">
      {/* Background gradient */}
      <div className={cn(
        "absolute inset-0 opacity-10 bg-gradient-to-br pointer-events-none",
        rankTier.glow,
        "to-transparent"
      )} />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
              className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center text-2xl",
                "bg-gradient-to-br from-purple-500/20 to-blue-500/20"
              )}
            >
              ⚡
            </motion.div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-textPrimary">Nível {level}</h3>
                <JBadge variant="outline" size="sm" className={rankTier.color}>
                  {rankTier.label}
                </JBadge>
              </div>
              <p className="text-xs text-textSecondary">{userLevel.rank_title || 'JestFlyer'}</p>
            </div>
          </div>

          <Link to={createPageUrl("Leaderboard")}>
            <JButton variant="ghost" size="sm">
              Ver Ranking
              <ChevronRight className="w-4 h-4 ml-1" />
            </JButton>
          </Link>
        </div>

        {/* Progress Bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-textSecondary">XP</span>
            <span className="font-medium text-purple-400">
              {currentXP.toLocaleString()} / {xpToNext.toLocaleString()}
            </span>
          </div>
          <Progress value={progress} className="h-3 bg-surface" />
        </div>

        {/* Stats Row */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-purple-400" />
            <span className="text-textSecondary">Total XP:</span>
            <span className="font-medium text-textPrimary">{(userLevel.total_xp || 0).toLocaleString()}</span>
          </div>
          {userLevel.xp_multiplier > 1 && (
            <JBadge variant="success" size="sm">
              {userLevel.xp_multiplier}x XP Ativo
            </JBadge>
          )}
        </div>
      </div>
    </GlassCard>
  );
}