import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Trophy, Crown, Medal, Coins, Zap, Users, TrendingUp
} from "lucide-react";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JAvatar from "@/components/ui/JAvatar";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import moment from 'moment';

const CATEGORIES = [
  { id: 'jestcoin', label: 'JestCoin', icon: Coins, color: 'text-amber-400' },
  { id: 'engagement', label: 'Engajamento', icon: TrendingUp, color: 'text-blue-400' },
  { id: 'nft_sales', label: 'NFT Sales', icon: Trophy, color: 'text-purple-400' },
];

const getRankIcon = (rank) => {
  if (rank === 1) return <Crown className="h-5 w-5 text-amber-400" />;
  if (rank === 2) return <Medal className="h-5 w-5 text-gray-400" />;
  if (rank === 3) return <Medal className="h-5 w-5 text-amber-600" />;
  return <span className="text-sm font-bold text-textSecondary w-5 text-center">{rank}</span>;
};

export default function LeaderboardWidget({ user, fullPage = false }) {
  const [category, setCategory] = useState('jestcoin');
  const [period, setPeriod] = useState('weekly');
  
  const periodKey = period === 'weekly' 
    ? moment().format('YYYY-[W]WW')
    : period === 'monthly'
    ? moment().format('YYYY-MM')
    : 'alltime';

  // Fetch leaderboard
  const { data: leaderboard = [], isLoading } = useQuery({
    queryKey: ['leaderboard', category, period, periodKey],
    queryFn: () => base44.entities.Leaderboard.filter({ 
      category,
      period,
      period_key: period === 'alltime' ? 'alltime' : periodKey
    }, '-score', fullPage ? 50 : 10),
  });

  // Fetch profiles for avatar data
  const { data: profiles = [] } = useQuery({
    queryKey: ['leaderboard-profiles', leaderboard.map(l => l.user_id).join(',')],
    queryFn: async () => {
      if (leaderboard.length === 0) return [];
      const uniqueIds = [...new Set(leaderboard.map(l => l.user_id))];
      const results = await Promise.all(
        uniqueIds.slice(0, 10).map(id => 
          base44.entities.Profile.filter({ created_by: id }).catch(() => [])
        )
      );
      return results.flat();
    },
    enabled: leaderboard.length > 0,
  });

  const getProfile = (userId) => profiles.find(p => p.created_by === userId);

  const userRank = leaderboard.findIndex(l => l.user_id === user?.email) + 1;
  const userEntry = leaderboard.find(l => l.user_id === user?.email);

  return (
    <JCard className={fullPage ? "" : ""}>
      <JCardHeader>
        <div className="flex items-center justify-between">
          <JCardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            Ranking
          </JCardTitle>
        </div>
      </JCardHeader>

      {/* Period Selector */}
      <div className="flex gap-2 mb-4">
        {['weekly', 'monthly', 'alltime'].map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={cn(
              "px-3 py-1 text-xs rounded-full transition-all",
              period === p 
                ? "bg-primary text-white" 
                : "bg-surface text-textSecondary hover:text-textPrimary"
            )}
          >
            {p === 'weekly' ? 'Semanal' : p === 'monthly' ? 'Mensal' : 'Geral'}
          </button>
        ))}
      </div>

      {/* Category Tabs */}
      <Tabs value={category} onValueChange={setCategory}>
        <TabsList className="bg-surface border border-borderSubtle w-full mb-4">
          {CATEGORIES.map(cat => (
            <TabsTrigger 
              key={cat.id}
              value={cat.id}
              className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white text-xs"
            >
              <cat.icon className={cn("h-3 w-3 mr-1", cat.color)} />
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {CATEGORIES.map(cat => (
          <TabsContent key={cat.id} value={cat.id}>
            <div className="space-y-2">
              {/* Top 3 with special styling */}
              {leaderboard.slice(0, 3).map((entry, idx) => {
                const profile = getProfile(entry.user_id);
                const isCurrentUser = entry.user_id === user?.email;
                
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl transition-all",
                      idx === 0 && "bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-500/30",
                      idx === 1 && "bg-gradient-to-r from-gray-400/20 to-gray-400/5",
                      idx === 2 && "bg-gradient-to-r from-amber-700/20 to-amber-700/5",
                      isCurrentUser && "ring-2 ring-primary"
                    )}
                  >
                    {getRankIcon(idx + 1)}
                    <JAvatar
                      src={entry.user_avatar || profile?.avatar_url}
                      fallback={entry.user_name}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "font-medium truncate",
                        isCurrentUser ? "text-primary" : "text-textPrimary"
                      )}>
                        {entry.user_name}
                        {isCurrentUser && " (você)"}
                      </p>
                    </div>
                    <div className={cn("font-bold", cat.color)}>
                      {entry.score.toLocaleString()}
                    </div>
                  </div>
                );
              })}

              {/* Rest of the list */}
              {leaderboard.slice(3, fullPage ? 50 : 7).map((entry, idx) => {
                const profile = getProfile(entry.user_id);
                const isCurrentUser = entry.user_id === user?.email;
                
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "flex items-center gap-3 p-2 rounded-lg",
                      isCurrentUser ? "bg-primary/10 ring-1 ring-primary" : "bg-surface"
                    )}
                  >
                    {getRankIcon(idx + 4)}
                    <JAvatar
                      src={entry.user_avatar || profile?.avatar_url}
                      fallback={entry.user_name}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-sm truncate",
                        isCurrentUser ? "text-primary font-medium" : "text-textPrimary"
                      )}>
                        {entry.user_name}
                        {isCurrentUser && " (você)"}
                      </p>
                    </div>
                    <div className={cn("text-sm font-medium", cat.color)}>
                      {entry.score.toLocaleString()}
                    </div>
                  </div>
                );
              })}

              {leaderboard.length === 0 && (
                <p className="text-center text-textSecondary py-4">
                  Nenhum dado ainda para este período
                </p>
              )}

              {/* User rank if not in top 10 */}
              {userEntry && userRank > (fullPage ? 50 : 7) && (
                <div className="pt-3 border-t border-borderSubtle">
                  <div className="flex items-center gap-3 p-2 rounded-lg bg-primary/10 ring-1 ring-primary">
                    <span className="text-sm font-bold text-textSecondary w-5 text-center">
                      {userRank}
                    </span>
                    <JAvatar
                      src={null}
                      fallback={user?.full_name}
                      size="sm"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-primary">
                        Você
                      </p>
                    </div>
                    <div className={cn("text-sm font-medium", cat.color)}>
                      {userEntry.score.toLocaleString()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </JCard>
  );
}