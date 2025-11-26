import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Trophy, Star, Target, Flame, Users, Coins, Crown, Filter,
  TrendingUp, Disc3, Lock, Check, ChevronRight
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import LevelProgress, { NextTierPreview } from "@/components/gamification/LevelProgress";
import AchievementCard from "@/components/gamification/AchievementCard";
import { cn } from "@/lib/utils";

const CATEGORY_TABS = [
  { id: 'all', label: 'Todas', icon: Trophy },
  { id: 'progression', label: 'Progressão', icon: TrendingUp },
  { id: 'community', label: 'Comunidade', icon: Users },
  { id: 'collector', label: 'Colecionador', icon: Disc3 },
  { id: 'creator', label: 'Criador', icon: Star },
  { id: 'special', label: 'Especiais', icon: Crown },
];

const TIER_ORDER = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];

export default function Achievements() {
  const [user, setUser] = useState(null);
  const [category, setCategory] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Fetch user level data
  const { data: userLevelData = [] } = useQuery({
    queryKey: ['user-level', user?.email],
    queryFn: () => base44.entities.UserLevel.filter({ user_id: user?.email }),
    enabled: !!user?.email,
  });
  const userLevel = userLevelData[0];

  // Fetch user profile
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  // Fetch all achievements
  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => base44.entities.Achievement.filter({ is_active: true }, 'order', 100),
  });

  // Fetch user's earned achievements
  const { data: userAchievements = [] } = useQuery({
    queryKey: ['user-achievements', user?.email],
    queryFn: () => base44.entities.UserAchievement.filter({ user_id: user?.email }),
    enabled: !!user?.email,
  });

  const earnedIds = userAchievements.map(ua => ua.achievement_id);
  const earnedMap = Object.fromEntries(userAchievements.map(ua => [ua.achievement_id, ua]));

  // Calculate progress for each achievement
  const getProgress = (achievement) => {
    if (!userLevel && !profile) return 0;
    
    switch (achievement.requirement_type) {
      case 'level': return userLevel?.level || 1;
      case 'xp': return userLevel?.total_xp || 0;
      case 'posts': return userLevel?.total_posts || 0;
      case 'likes': return userLevel?.total_likes_given || 0;
      case 'comments': return userLevel?.total_comments || 0;
      case 'streak': return userLevel?.streak_days || 0;
      case 'missions': return userLevel?.total_missions_completed || 0;
      case 'nfts_owned': return profile?.nfts_owned || 0;
      case 'jestcoin': return profile?.jestcoin_balance || 0;
      case 'followers': return profile?.followers_count || 0;
      default: return 0;
    }
  };

  // Filter achievements
  const filteredAchievements = achievements.filter(a => {
    if (category !== 'all' && a.category !== category) return false;
    if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
    return true;
  });

  // Sort: earned first, then by tier
  const sortedAchievements = [...filteredAchievements].sort((a, b) => {
    const aEarned = earnedIds.includes(a.id);
    const bEarned = earnedIds.includes(b.id);
    if (aEarned !== bEarned) return aEarned ? -1 : 1;
    return TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier);
  });

  // Stats
  const totalAchievements = achievements.length;
  const earnedCount = userAchievements.length;
  const totalXPEarned = userAchievements.reduce((sum, ua) => sum + (ua.xp_earned || 0), 0);
  const totalJCEarned = userAchievements.reduce((sum, ua) => sum + (ua.jestcoin_earned || 0), 0);

  // Tier counts
  const tierCounts = {};
  TIER_ORDER.forEach(tier => {
    tierCounts[tier] = {
      total: achievements.filter(a => a.tier === tier).length,
      earned: userAchievements.filter(ua => 
        achievements.find(a => a.id === ua.achievement_id)?.tier === tier
      ).length
    };
  });

  return (
    <PageShell
      title="Conquistas"
      subtitle="Desbloqueie emblemas e ganhe recompensas"
      maxWidth="6xl"
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1">
            {CATEGORY_TABS.map(tab => {
              const TabIcon = tab.icon;
              const count = tab.id === 'all' 
                ? earnedCount 
                : userAchievements.filter(ua => 
                    achievements.find(a => a.id === ua.achievement_id)?.category === tab.id
                  ).length;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setCategory(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all",
                    category === tab.id 
                      ? "bg-primary text-white" 
                      : "bg-surface/50 text-textSecondary hover:text-textPrimary hover:bg-surface"
                  )}
                >
                  <TabIcon className="h-4 w-4" />
                  {tab.label}
                  {count > 0 && (
                    <span className={cn(
                      "text-xs px-1.5 py-0.5 rounded-full",
                      category === tab.id ? "bg-white/20" : "bg-primary/20 text-primary"
                    )}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tier Filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-textSecondary" />
            <div className="flex gap-1">
              <button
                onClick={() => setTierFilter('all')}
                className={cn(
                  "px-3 py-1 rounded text-xs font-medium transition-all",
                  tierFilter === 'all' ? "bg-surface text-textPrimary" : "text-textSecondary hover:text-textPrimary"
                )}
              >
                Todos
              </button>
              {TIER_ORDER.map(tier => (
                <button
                  key={tier}
                  onClick={() => setTierFilter(tier)}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-medium capitalize transition-all",
                    tierFilter === tier ? "bg-surface text-textPrimary" : "text-textSecondary hover:text-textPrimary"
                  )}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          {/* Achievements Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            {sortedAchievements.map((achievement, idx) => {
              const earned = earnedIds.includes(achievement.id);
              const earnedData = earnedMap[achievement.id];
              
              return (
                <SlideUp key={achievement.id} delay={Math.min(idx * 0.03, 0.3)}>
                  <AchievementCard
                    achievement={achievement}
                    earned={earned}
                    earnedAt={earnedData?.earned_at}
                    progress={getProgress(achievement)}
                  />
                </SlideUp>
              );
            })}
          </div>

          {sortedAchievements.length === 0 && (
            <JCard className="p-12 text-center">
              <Trophy className="h-12 w-12 mx-auto mb-4 text-textSecondary/30" />
              <h3 className="text-lg font-medium text-textPrimary">Nenhuma conquista encontrada</h3>
              <p className="text-textSecondary mt-1">Tente ajustar os filtros</p>
            </JCard>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Level Progress */}
          {userLevel && (
            <SlideUp>
              <LevelProgress userLevel={userLevel} />
            </SlideUp>
          )}

          {/* Next Tier Preview */}
          {userLevel && (
            <SlideUp delay={0.1}>
              <NextTierPreview userLevel={userLevel} />
            </SlideUp>
          )}

          {/* Stats Card */}
          <SlideUp delay={0.15}>
            <JCard className="p-4">
              <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Seu Progresso
              </h3>
              
              <div className="space-y-4">
                {/* Overall progress */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-textSecondary">Conquistas</span>
                    <span className="text-sm font-medium text-textPrimary">
                      {earnedCount} / {totalAchievements}
                    </span>
                  </div>
                  <div className="h-2 bg-background rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(earnedCount / Math.max(totalAchievements, 1)) * 100}%` }}
                      className="h-full bg-primary rounded-full"
                    />
                  </div>
                </div>

                {/* Tier breakdown */}
                <div className="space-y-2">
                  {TIER_ORDER.map(tier => {
                    const data = tierCounts[tier];
                    if (data.total === 0) return null;
                    
                    return (
                      <div key={tier} className="flex items-center justify-between text-sm">
                        <span className={cn(
                          "capitalize font-medium",
                          tier === 'bronze' && "text-amber-600",
                          tier === 'silver' && "text-slate-400",
                          tier === 'gold' && "text-yellow-500",
                          tier === 'platinum' && "text-cyan-400",
                          tier === 'diamond' && "text-purple-400"
                        )}>
                          {tier}
                        </span>
                        <span className="text-textSecondary">
                          {data.earned} / {data.total}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Total rewards earned */}
                <div className="pt-3 border-t border-borderSubtle">
                  <p className="text-xs text-textSecondary uppercase tracking-wide mb-2">
                    Recompensas Ganhas
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded-lg bg-blue-500/10 text-center">
                      <p className="text-lg font-bold text-blue-400">{totalXPEarned.toLocaleString()}</p>
                      <p className="text-[10px] text-blue-400/70 uppercase">XP Total</p>
                    </div>
                    <div className="p-2 rounded-lg bg-amber-500/10 text-center">
                      <p className="text-lg font-bold text-amber-400">{totalJCEarned.toLocaleString()}</p>
                      <p className="text-[10px] text-amber-400/70 uppercase">JestCoin</p>
                    </div>
                  </div>
                </div>
              </div>
            </JCard>
          </SlideUp>

          {/* Streak Card */}
          {userLevel && (
            <SlideUp delay={0.2}>
              <JCard className="p-4 bg-gradient-to-br from-orange-500/10 to-red-500/5 border-orange-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-textSecondary uppercase tracking-wide">Streak Atual</p>
                    <p className="text-3xl font-bold text-orange-400">
                      {userLevel.streak_days || 0}
                      <span className="text-lg ml-1">dias</span>
                    </p>
                  </div>
                  <Flame className="h-10 w-10 text-orange-500" />
                </div>
                {userLevel.best_streak > 0 && (
                  <p className="text-xs text-textSecondary mt-2">
                    Melhor: <span className="text-orange-400">{userLevel.best_streak} dias</span>
                  </p>
                )}
              </JCard>
            </SlideUp>
          )}
        </div>
      </div>
    </PageShell>
  );
}