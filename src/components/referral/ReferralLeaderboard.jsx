import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Crown, Medal, Users, TrendingUp, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import { referralService } from './ReferralService';

const RANK_STYLES = {
  1: { icon: Crown, color: 'text-yellow-400', bg: 'bg-gradient-to-r from-yellow-500/20 to-amber-500/20', border: 'border-yellow-500/30' },
  2: { icon: Medal, color: 'text-gray-300', bg: 'bg-gradient-to-r from-gray-400/20 to-gray-500/20', border: 'border-gray-400/30' },
  3: { icon: Medal, color: 'text-amber-600', bg: 'bg-gradient-to-r from-amber-600/20 to-orange-600/20', border: 'border-amber-600/30' },
};

export default function ReferralLeaderboard({ userId, limit = 10 }) {
  const { data: leaderboard = [], isLoading } = useQuery({
    queryKey: ['referral-leaderboard', limit],
    queryFn: () => referralService.getReferralLeaderboard(limit),
  });

  const userRank = leaderboard.findIndex(e => e.userId === userId) + 1;

  if (isLoading) {
    return (
      <GlassCard className="animate-pulse">
        <div className="h-64 bg-white/5 rounded-lg" />
      </GlassCard>
    );
  }

  return (
    <GlassCard>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-pink-500/20">
            <Users className="h-5 w-5 text-pink-400" />
          </div>
          <h3 className="font-semibold text-white">Top Indicadores</h3>
        </div>
        <Link to={createPageUrl('Leaderboard')}>
          <JBadge variant="outline" className="cursor-pointer hover:bg-white/5">
            Ver Todos <ChevronRight className="h-3 w-3 ml-1" />
          </JBadge>
        </Link>
      </div>

      {/* User Position */}
      {userRank > 0 && userRank <= limit && (
        <div className="mb-4 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
          <div className="flex items-center justify-between">
            <span className="text-sm text-purple-400">Sua posição</span>
            <span className="text-lg font-bold text-white">#{userRank}</span>
          </div>
        </div>
      )}

      {/* Leaderboard List */}
      <div className="space-y-2">
        {leaderboard.length === 0 ? (
          <div className="text-center py-8">
            <Users className="h-10 w-10 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500">Seja o primeiro a indicar amigos!</p>
          </div>
        ) : (
          leaderboard.map((entry, idx) => {
            const rankStyle = RANK_STYLES[entry.rank];
            const RankIcon = rankStyle?.icon;
            const isCurrentUser = entry.userId === userId;

            return (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl transition-colors",
                  rankStyle?.bg || "bg-white/[0.02]",
                  rankStyle?.border && `border ${rankStyle.border}`,
                  isCurrentUser && "ring-2 ring-purple-500"
                )}
              >
                {/* Rank */}
                <div className="w-8 flex items-center justify-center">
                  {RankIcon ? (
                    <RankIcon className={cn("h-5 w-5", rankStyle.color)} />
                  ) : (
                    <span className="text-sm font-bold text-gray-500">{entry.rank}</span>
                  )}
                </div>

                {/* Avatar */}
                <img
                  src={entry.userAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.userId}`}
                  alt={entry.userName}
                  className="w-8 h-8 rounded-full border border-white/10"
                />

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-sm font-medium truncate",
                    isCurrentUser ? "text-purple-400" : "text-white"
                  )}>
                    {entry.userName}
                    {isCurrentUser && " (você)"}
                  </p>
                </div>

                {/* Count */}
                <div className="text-right">
                  <p className="text-lg font-bold text-pink-400">{entry.referralCount}</p>
                  <p className="text-[10px] text-gray-500">indicações</p>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </GlassCard>
  );
}