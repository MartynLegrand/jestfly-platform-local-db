
import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Trophy, Medal, Award, TrendingUp, Users, Coins, 
  Sparkles, Calendar, ChevronDown, Crown, Zap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import LeaderboardCard from "@/components/gamification/LeaderboardCard";

const leaderboardTypes = [
  { id: 'xp', label: 'XP', icon: Zap, color: 'text-purple-400' },
  { id: 'jestcoin', label: 'JestCoins', icon: Coins, color: 'text-amber-400' },
  { id: 'nfts_owned', label: 'NFTs', icon: Sparkles, color: 'text-cyan-400' },
  { id: 'referrals', label: 'Referrals', icon: Users, color: 'text-green-400' },
];

const periods = [
  { id: 'weekly', label: 'Semanal' },
  { id: 'monthly', label: 'Mensal' },
  { id: 'all_time', label: 'Geral' },
];

export default function LeaderboardPage() {
  const [type, setType] = useState('xp');
  const [period, setPeriod] = useState('weekly');

  // Buscar usuário atual
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Gerar leaderboard dinamicamente
  const generateLeaderboard = async (type, period) => {
    try {
      let entries = [];

      if (type === 'xp') {
        const levels = await base44.entities.UserLevel.list('-total_xp', 100); // Fetch by total_xp, then filter/sort by period
        entries = levels.map((l, idx) => ({
          rank: idx + 1, // Will be re-calculated after sorting for the specific period
          user_id: l.user_id,
          user_name: l.user_id?.split('@')[0] || 'User',
          user_avatar: l.user_avatar, // Include user_avatar
          score: period === 'weekly' ? (l.weekly_xp || 0) : 
                 period === 'monthly' ? (l.monthly_xp || 0) : 
                 (l.total_xp || 0),
          change: 0 // Placeholder, actual change would require historical data
        }));
      } else if (type === 'jestcoin') {
        const wallets = await base44.entities.Wallet.list('-total_earned', 100);
        entries = wallets.map((w, idx) => ({
          rank: idx + 1,
          user_id: w.user_id,
          user_name: w.user_id?.split('@')[0] || 'User',
          user_avatar: w.user_avatar, // Assuming wallet object might have avatar
          score: w.total_earned || 0,
          change: 0
        }));
      } else if (type === 'nfts_owned') {
        const tokens = await base44.entities.JestToken.list();
        const ownerCounts = {};
        const userAvatars = {}; // To store user avatars
        tokens.forEach(t => {
          if (t.owner_id) {
            ownerCounts[t.owner_id] = (ownerCounts[t.owner_id] || 0) + 1;
            // Assuming we can get avatar from a user entity linked to t.owner_id
            // For now, we'll leave it as undefined and rely on JAvatar fallback
            // This would require fetching user data for each owner_id, which can be slow.
            // A more efficient way would be to pass a map of user_id to user_avatar to LeaderboardCard
          }
        });
        entries = Object.entries(ownerCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 100)
          .map(([userId, count], idx) => ({
            rank: idx + 1,
            user_id: userId,
            user_name: userId?.split('@')[0] || 'User',
            user_avatar: userAvatars[userId], // Use stored avatar
            score: count,
            change: 0
          }));
      } else if (type === 'referrals') {
        const referrals = await base44.entities.Referral.filter({ status: 'completed' });
        const referrerCounts = {};
        const userAvatars = {}; // To store user avatars
        referrals.forEach(r => {
          if (r.referrer_id) {
            referrerCounts[r.referrer_id] = (referrerCounts[r.referrer_id] || 0) + 1;
            // Same as NFTs, user_avatar would need to be fetched
          }
        });
        entries = Object.entries(referrerCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 100)
          .map(([userId, count], idx) => ({
            rank: idx + 1,
            user_id: userId,
            user_name: userId?.split('@')[0] || 'User',
            user_avatar: userAvatars[userId], // Use stored avatar
            score: count,
            change: 0
          }));
      }

      // Filter out entries with 0 score (unless it's a type where 0 is meaningful)
      // For XP, JestCoins, NFTs, Referrals, a 0 score means they haven't participated much.
      entries = entries.filter(e => e.score > 0);

      // Re-sort by score after period-specific filtering/score selection
      entries.sort((a, b) => b.score - a.score);
      entries = entries.map((e, idx) => ({ ...e, rank: idx + 1 }));

      return {
        type,
        period,
        entries: entries.slice(0, 100),
        total_participants: entries.length
      };
    } catch (error) {
      console.error('Erro ao gerar leaderboard:', error);
      return { type, period, entries: [], total_participants: 0 };
    }
  };


  // Buscar leaderboard
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['leaderboard', type, period],
    queryFn: async () => {
      // First, try to fetch existing leaderboard from base44
      const existingLeaderboards = await base44.entities.Leaderboard.filter({
        type,
        period,
        is_active: true // Assuming there's an active flag
      });

      if (existingLeaderboards.length > 0 && existingLeaderboards[0].entries?.length > 0) {
        return existingLeaderboards[0];
      }

      // If not found or empty, generate dynamically
      return await generateLeaderboard(type, period);
    },
    refetchOnWindowFocus: false, // Prevents refetching on window focus for potentially large data
  });

  // Buscar posição do usuário atual
  const { data: myPosition } = useQuery({
    queryKey: ['my-leaderboard-position', type, period, user?.email],
    queryFn: async () => {
      if (!leaderboard?.entries || !user?.email) return null;
      const entry = leaderboard.entries.find(e => e.user_id === user.email);
      // For dynamic leaderboards, the 'change' field might not be accurate or available.
      // We might need to compare with a previous period's leaderboard if 'change' is desired.
      return entry || null;
    },
    enabled: !!leaderboard && !!user?.email,
    refetchOnWindowFocus: false,
  });

  const topThree = leaderboard?.entries?.slice(0, 3) || [];
  const restOfList = leaderboard?.entries?.slice(3, 50) || []; // Display up to 50 entries in total

  const selectedTypeConfig = leaderboardTypes.find(t => t.id === type);

  return (
    <PageShell
      title="Leaderboard"
      subtitle="Veja quem está no topo da comunidade Jestfly"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Trophy}
          title="Rankings da Comunidade"
          subtitle="Compete com outros JestFlyers e ganhe recompensas exclusivas"
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4">
          <Tabs value={type} onValueChange={setType}>
            <TabsList className="bg-surface border border-borderSubtle">
              {leaderboardTypes.map(t => (
                <TabsTrigger 
                  key={t.id} 
                  value={t.id}
                  className="data-[state=active]:bg-primary data-[state=active]:text-white gap-1.5"
                >
                  <t.icon className={cn("w-4 h-4", t.color)} />
                  <span className="hidden sm:inline">{t.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-32 bg-surface border-borderSubtle">
              <SelectValue placeholder="Selecione o período" />
            </SelectTrigger>
            <SelectContent>
              {periods.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* My Position Card */}
        {myPosition && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <GlassCard className="border-primary/30 bg-primary/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center font-bold text-primary">
                    #{myPosition.rank}
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Sua posição</p>
                    <p className="text-lg font-bold text-textPrimary">
                      {myPosition.score?.toLocaleString()} {selectedTypeConfig?.label.toLowerCase()}
                    </p>
                  </div>
                </div>
                {leaderboard?.total_participants > 0 && (
                  <JBadge variant="info">
                    Top {Math.min(100, Math.round((myPosition.rank / (leaderboard?.total_participants || 1)) * 100))}%
                  </JBadge>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Top 3 Podium */}
        {topThree.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 py-6">
            {/* 2nd place */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <JAvatar
                src={topThree[1]?.user_avatar}
                fallback={topThree[1]?.user_name}
                size="lg"
                className="mb-3 ring-2 ring-gray-400"
              />
              <div className="w-10 h-10 rounded-full bg-gray-500/20 flex items-center justify-center mb-2">
                <Medal className="w-5 h-5 text-gray-300" />
              </div>
              <p className="font-medium text-textPrimary text-sm text-center truncate max-w-full">
                {topThree[1]?.user_name}
              </p>
              <p className="text-xs text-textSecondary">
                {topThree[1]?.score?.toLocaleString()} {selectedTypeConfig?.label.toLowerCase()}
              </p>
              <div className="w-full h-24 bg-gray-500/10 rounded-t-xl mt-4 flex items-end justify-center pb-2">
                <span className="text-2xl font-bold text-gray-400">2</span>
              </div>
            </motion.div>

            {/* 1st place */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center -mt-6"
            >
              <JAvatar
                src={topThree[0]?.user_avatar}
                fallback={topThree[0]?.user_name}
                size="lg"
                className="mb-3 ring-4 ring-amber-400"
              />
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center mb-2">
                <Crown className="w-6 h-6 text-amber-400" />
              </div>
              <p className="font-bold text-textPrimary text-center truncate max-w-full">
                {topThree[0]?.user_name}
              </p>
              <p className="text-sm text-amber-400 font-medium">
                {topThree[0]?.score?.toLocaleString()} {selectedTypeConfig?.label.toLowerCase()}
              </p>
              <div className="w-full h-32 bg-amber-500/10 rounded-t-xl mt-4 flex items-end justify-center pb-2">
                <span className="text-3xl font-bold text-amber-400">1</span>
              </div>
            </motion.div>

            {/* 3rd place */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <JAvatar
                src={topThree[2]?.user_avatar}
                fallback={topThree[2]?.user_name}
                size="lg"
                className="mb-3 ring-2 ring-amber-600"
              />
              <div className="w-10 h-10 rounded-full bg-amber-600/20 flex items-center justify-center mb-2">
                <Award className="w-5 h-5 text-amber-600" />
              </div>
              <p className="font-medium text-textPrimary text-sm text-center truncate max-w-full">
                {topThree[2]?.user_name}
              </p>
              <p className="text-xs text-textSecondary">
                {topThree[2]?.score?.toLocaleString()} {selectedTypeConfig?.label.toLowerCase()}
              </p>
              <div className="w-full h-20 bg-amber-600/10 rounded-t-xl mt-4 flex items-end justify-center pb-2">
                <span className="text-2xl font-bold text-amber-600">3</span>
              </div>
            </motion.div>
          </div>
        )}

        {/* Rest of Leaderboard */}
        <div className="space-y-2">
          {isLoading ? (
            [...Array(10)].map((_, i) => (
              <div key={i} className="h-16 bg-surface animate-pulse rounded-xl" />
            ))
          ) : restOfList.length === 0 && topThree.length === 0 ? (
            <GlassCard className="text-center py-16">
              <Trophy className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-textPrimary mb-2">
                Nenhum ranking ainda
              </h3>
              <p className="text-textSecondary">
                Seja o primeiro a aparecer no leaderboard!
              </p>
            </GlassCard>
          ) : (
            <AnimatePresence>
              {restOfList.map((entry, idx) => (
                <motion.div
                  key={entry.user_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.02 }}
                >
                  <LeaderboardCard
                    entry={entry}
                    currentUserId={user?.email}
                    showChange={period === 'weekly'} // Show change only for weekly
                    scoreLabel={selectedTypeConfig?.label.toLowerCase()}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Rewards Info */}
        <GlassCard padding="lg">
          <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            Recompensas do Ranking
          </h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
              <Crown className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="font-bold text-amber-400">1º Lugar</p>
              <p className="text-sm text-textSecondary">500 JC + NFT Exclusivo</p>
            </div>
            <div className="p-4 rounded-xl bg-gray-500/10 border border-gray-500/20 text-center">
              <Medal className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="font-bold text-gray-300">2º Lugar</p>
              <p className="text-sm text-textSecondary">300 JC + Badge</p>
            </div>
            <div className="p-4 rounded-xl bg-amber-600/10 border border-amber-600/20 text-center">
              <Award className="w-8 h-8 text-amber-600 mx-auto mb-2" />
              <p className="font-bold text-amber-600">3º Lugar</p>
              <p className="text-sm text-textSecondary">200 JC + Badge</p>
            </div>
          </div>
          <p className="text-xs text-textSecondary text-center mt-4">
            Recompensas distribuídas semanalmente aos domingos
          </p>
        </GlassCard>
      </div>
    </PageShell>
  );
}
