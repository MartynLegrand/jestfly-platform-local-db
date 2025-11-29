import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, TrendingUp, TrendingDown, Minus, Crown, Medal, Award } from 'lucide-react';
import { cn } from '@/lib/utils';
import GlassCard from '@/components/ui/GlassCard';
import JAvatar from '@/components/ui/JAvatar';
import JBadge from '@/components/ui/JBadge';

const rankIcons = {
  1: { icon: Crown, color: 'text-amber-400', bg: 'bg-amber-500/20' },
  2: { icon: Medal, color: 'text-gray-300', bg: 'bg-gray-500/20' },
  3: { icon: Award, color: 'text-amber-600', bg: 'bg-amber-600/20' },
};

export default function LeaderboardCard({ 
  entry, 
  currentUserId,
  showChange = true,
  onClick 
}) {
  const isCurrentUser = entry.user_id === currentUserId;
  const rankConfig = rankIcons[entry.rank];
  const RankIcon = rankConfig?.icon;

  const getChangeIcon = () => {
    if (!showChange || entry.change === undefined) return null;
    if (entry.change > 0) return <TrendingUp className="w-3 h-3 text-emerald-400" />;
    if (entry.change < 0) return <TrendingDown className="w-3 h-3 text-red-400" />;
    return <Minus className="w-3 h-3 text-gray-400" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ scale: 1.01 }}
      onClick={onClick}
      className={cn("cursor-pointer", onClick && "hover:ring-1 hover:ring-primary/30 rounded-xl")}
    >
      <GlassCard 
        padding="sm" 
        className={cn(
          "transition-all",
          isCurrentUser && "ring-2 ring-primary bg-primary/5",
          entry.rank <= 3 && "border-amber-500/20"
        )}
      >
        <div className="flex items-center gap-3">
          {/* Rank */}
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0",
            rankConfig ? rankConfig.bg : "bg-white/5",
            entry.rank <= 3 ? rankConfig?.color : "text-textSecondary"
          )}>
            {RankIcon ? (
              <RankIcon className="w-5 h-5" />
            ) : (
              <span className="text-sm">#{entry.rank}</span>
            )}
          </div>

          {/* Avatar */}
          <JAvatar
            src={entry.user_avatar}
            fallback={entry.user_name}
            size="sm"
          />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className={cn(
                "font-medium truncate",
                isCurrentUser ? "text-primary" : "text-textPrimary"
              )}>
                {entry.user_name}
              </p>
              {entry.is_artist && (
                <JBadge variant="outline" size="sm">🎵 Artista</JBadge>
              )}
              {isCurrentUser && (
                <JBadge variant="info" size="sm">Você</JBadge>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-textSecondary">
              <span>{entry.score?.toLocaleString()} pts</span>
              {showChange && entry.change !== undefined && entry.change !== 0 && (
                <span className={cn(
                  "flex items-center gap-0.5",
                  entry.change > 0 ? "text-emerald-400" : "text-red-400"
                )}>
                  {getChangeIcon()}
                  {Math.abs(entry.change)}
                </span>
              )}
            </div>
          </div>

          {/* Score highlight for top 3 */}
          {entry.rank <= 3 && (
            <div className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-bold",
              rankConfig?.bg,
              rankConfig?.color
            )}>
              {entry.score?.toLocaleString()}
            </div>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}