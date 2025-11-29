/**
 * LeaderboardCard - Card de ranking/leaderboard
 * Suporta múltiplos tipos de ranking
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, Medal, Crown, Zap, Coins, Users, Sparkles, 
  Heart, Flame, TrendingUp, ChevronRight, ArrowUp, ArrowDown
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import leaderboardService from './LeaderboardService';

const RANK_ICONS = {
  1: { icon: Crown, color: 'text-amber-400', bg: 'bg-amber-500/20' },
  2: { icon: Medal, color: 'text-gray-300', bg: 'bg-gray-500/20' },
  3: { icon: Medal, color: 'text-orange-400', bg: 'bg-orange-500/20' },
};

const LEADERBOARD_TYPES = [
  { key: 'xp', label: 'XP', icon: Zap, color: 'purple' },
  { key: 'jestcoins', label: 'JC', icon: Coins, color: 'amber' },
  { key: 'nfts', label: 'NFTs', icon: Sparkles, color: 'blue' },
  { key: 'referrals', label: 'Indicações', icon: Users, color: 'pink' },
  { key: 'streak', label: 'Streak', icon: Flame, color: 'orange' },
];

function LeaderboardRow({ entry, type, index }) {
  const rankConfig = RANK_ICONS[entry.rank];
  const RankIcon = rankConfig?.icon || Trophy;
  const isTopThree = entry.rank <= 3;

  const typeConfig = LEADERBOARD_TYPES.find(t => t.key === type);
  const ValueIcon = typeConfig?.icon || Zap;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg",
        isTopThree ? "bg-surface/80" : "hover:bg-surface/50",
        entry.rank === 1 && "border border-amber-500/30",
      )}
    >
      {/* Rank */}
      <div className={cn(
        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
        rankConfig?.bg || "bg-surface"
      )}>
        {isTopThree ? (
          <RankIcon className={cn("h-4 w-4", rankConfig?.color)} />
        ) : (
          <span className="text-sm font-medium text-gray-400">#{entry.rank}</span>
        )}
      </div>

      {/* User */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <Avatar className="h-8 w-8">
          <AvatarImage src={entry.userAvatar} />
          <AvatarFallback className="text-xs bg-surface">
            {entry.userName?.charAt(0) || '?'}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-medium text-sm truncate">{entry.userName}</span>
            {entry.isOfficial && (
              <span className="text-primary text-xs">✓</span>
            )}
          </div>
          {entry.level && (
            <span className="text-xs text-gray-500">Nível {entry.level}</span>
          )}
        </div>
      </div>

      {/* Value */}
      <div className="flex items-center gap-1.5 shrink-0">
        <ValueIcon className={cn("h-4 w-4", `text-${typeConfig?.color}-400`)} />
        <span className="font-semibold text-white">
          {entry.value?.toLocaleString()}
        </span>
      </div>

      {/* Rank change */}
      {entry.rankChange !== undefined && entry.rankChange !== 0 && (
        <div className={cn(
          "flex items-center text-xs",
          entry.rankChange > 0 ? "text-emerald-400" : "text-red-400"
        )}>
          {entry.rankChange > 0 ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          )}
          {Math.abs(entry.rankChange)}
        </div>
      )}
    </motion.div>
  );
}

export default function LeaderboardCard({
  defaultType = 'xp',
  showTabs = true,
  limit = 10,
  userId,
  compact = false,
  className = '',
}) {
  const [activeType, setActiveType] = useState(defaultType);
  const [leaderboard, setLeaderboard] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, [activeType]);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      let data = [];
      switch (activeType) {
        case 'xp':
          data = await leaderboardService.getXPLeaderboard('all', limit);
          break;
        case 'jestcoins':
          data = await leaderboardService.getJCLeaderboard(limit);
          break;
        case 'nfts':
          data = await leaderboardService.getNFTLeaderboard(limit);
          break;
        case 'referrals':
          data = await leaderboardService.getReferralLeaderboard(limit);
          break;
        case 'streak':
          data = await leaderboardService.getStreakLeaderboard(limit);
          break;
      }
      setLeaderboard(data);

      // Get user's rank
      if (userId) {
        const userEntry = data.find(e => e.userId === userId);
        setUserRank(userEntry?.rank || null);
      }
    } catch (error) {
      console.error('Error loading leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const typeConfig = LEADERBOARD_TYPES.find(t => t.key === activeType);

  if (compact) {
    return (
      <GlassCard padding="default" className={className}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            Top {limit}
          </h3>
          <JBadge variant="secondary">{typeConfig?.label}</JBadge>
        </div>

        <div className="space-y-2">
          {loading ? (
            <div className="text-center text-gray-500 py-8">Carregando...</div>
          ) : leaderboard.length === 0 ? (
            <div className="text-center text-gray-500 py-8">Nenhum dado</div>
          ) : (
            leaderboard.slice(0, 5).map((entry, idx) => (
              <LeaderboardRow key={entry.userId} entry={entry} type={activeType} index={idx} />
            ))
          )}
        </div>

        {userRank && userRank > 5 && (
          <div className="mt-4 pt-4 border-t border-borderSubtle">
            <p className="text-sm text-gray-400 text-center">
              Sua posição: <span className="text-primary font-semibold">#{userRank}</span>
            </p>
          </div>
        )}
      </GlassCard>
    );
  }

  return (
    <GlassCard padding="default" className={className}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-400" />
          Ranking
        </h3>
        {userRank && (
          <JBadge variant="default">
            Você: #{userRank}
          </JBadge>
        )}
      </div>

      {/* Tabs */}
      {showTabs && (
        <Tabs value={activeType} onValueChange={setActiveType} className="mb-4">
          <TabsList className="w-full bg-surface/50 p-1">
            {LEADERBOARD_TYPES.map(type => {
              const Icon = type.icon;
              return (
                <TabsTrigger 
                  key={type.key} 
                  value={type.key}
                  className="flex-1 gap-1"
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{type.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      )}

      {/* Leaderboard list */}
      <div className="space-y-1">
        {loading ? (
          <div className="text-center text-gray-500 py-12">Carregando ranking...</div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            Nenhum dado disponível para este ranking
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {leaderboard.map((entry, idx) => (
              <LeaderboardRow key={entry.userId} entry={entry} type={activeType} index={idx} />
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* User position highlight */}
      {userRank && userRank > limit && (
        <div className="mt-4 pt-4 border-t border-borderSubtle">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Sua posição atual</span>
            <span className="text-primary font-semibold">#{userRank}</span>
          </div>
        </div>
      )}
    </GlassCard>
  );
}