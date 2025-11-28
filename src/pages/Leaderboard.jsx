import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Trophy, Medal, Crown, TrendingUp, TrendingDown, Minus,
  Zap, Coins, Image, Users, Target, Flame, Star,
  ChevronRight, Search, Filter
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const LEADERBOARD_TYPES = [
  { id: 'xp', label: 'XP', icon: Zap, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  { id: 'jestcoin', label: 'JestCoin', icon: Coins, color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  { id: 'nfts_owned', label: 'NFTs', icon: Image, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  { id: 'referrals', label: 'Referrals', icon: Users, color: 'text-pink-400', bg: 'bg-pink-500/20' },
  { id: 'challenges', label: 'Desafios', icon: Target, color: 'text-amber-400', bg: 'bg-amber-500/20' },
  { id: 'streak', label: 'Streak', icon: Flame, color: 'text-orange-400', bg: 'bg-orange-500/20' },
];

const PERIODS = [
  { id: 'daily', label: 'Hoje' },
  { id: 'weekly', label: 'Semana' },
  { id: 'monthly', label: 'Mês' },
  { id: 'all_time', label: 'Geral' },
];

const RANK_STYLES = {
  1: { 
    bg: 'bg-gradient-to-r from-yellow-500/20 to-amber-500/20', 
    border: 'border-yellow-500/50',
    icon: Crown,
    color: 'text-yellow-400'
  },
  2: { 
    bg: 'bg-gradient-to-r from-gray-300/20 to-gray-400/20', 
    border: 'border-gray-400/50',
    icon: Medal,
    color: 'text-gray-300'
  },
  3: { 
    bg: 'bg-gradient-to-r from-amber-600/20 to-orange-600/20', 
    border: 'border-amber-600/50',
    icon: Medal,
    color: 'text-amber-500'
  },
};

export default function Leaderboard() {
  const [selectedType, setSelectedType] = useState('xp');
  const [selectedPeriod, setSelectedPeriod] = useState('weekly');
  const [searchQuery, setSearchQuery] = useState('');

  // Buscar usuário atual
  const { data: currentUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Buscar leaderboard
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['leaderboard', selectedType, selectedPeriod],
    queryFn: async () => {
      const boards = await base44.entities.Leaderboard.filter({
        type: selectedType,
        period: selectedPeriod,
        is_active: true
      });
      return boards[0] || null;
    },
  });

  // Buscar posição do usuário
  const { data: userRank } = useQuery({
    queryKey: ['user-rank', selectedType, currentUser?.email],
    queryFn: async () => {
      if (!currentUser || !leaderboard?.entries) return null;
      const entry = leaderboard.entries.find(e => e.user_id === currentUser.email);
      return entry || null;
    },
    enabled: !!currentUser && !!leaderboard,
  });

  const typeConfig = LEADERBOARD_TYPES.find(t => t.id === selectedType);
  const TypeIcon = typeConfig?.icon || Trophy;

  // Filtrar entries
  const filteredEntries = leaderboard?.entries?.filter(entry => {
    if (!searchQuery) return true;
    return entry.user_name?.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  // Top 3 para destaque
  const top3 = filteredEntries.slice(0, 3);
  const restEntries = filteredEntries.slice(3);

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Trophy}
          title="Leaderboard"
          subtitle="Veja quem está no topo da comunidade Jestfly"
          gradient="from-amber-500/20 via-yellow-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
        />

        {/* User Position Card */}
        {userRank && (
          <GlassCard className="border-purple-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img 
                    src={userRank.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.email}`}
                    alt="Você"
                    className="w-14 h-14 rounded-full border-2 border-purple-500"
                  />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center text-xs font-bold text-white">
                    {userRank.rank}
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Sua Posição</p>
                  <p className="text-2xl font-bold text-white">#{userRank.rank}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">{typeConfig?.label}</p>
                <p className="text-2xl font-bold" style={{ color: typeConfig?.color?.replace('text-', '') }}>
                  {userRank.score?.toLocaleString()}
                </p>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Type Tabs */}
          <div className="flex-1 overflow-x-auto">
            <Tabs value={selectedType} onValueChange={setSelectedType}>
              <TabsList className="bg-white/5 border border-white/10 p-1 w-full justify-start">
                {LEADERBOARD_TYPES.map(type => (
                  <TabsTrigger 
                    key={type.id}
                    value={type.id}
                    className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg whitespace-nowrap"
                  >
                    <type.icon className="h-4 w-4 mr-1" />
                    {type.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          {/* Period Selector */}
          <div className="flex rounded-lg bg-white/5 p-1 shrink-0">
            {PERIODS.map(period => (
              <button
                key={period.id}
                onClick={() => setSelectedPeriod(period.id)}
                className={cn(
                  "px-3 py-1.5 rounded text-sm font-medium transition-colors",
                  selectedPeriod === period.id 
                    ? "bg-purple-500 text-white" 
                    : "text-gray-400 hover:text-white"
                )}
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar jogador..."
            className="pl-10 bg-white/5 border-white/10 text-white"
          />
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
          </div>
        )}

        {/* Top 3 Podium */}
        {!isLoading && top3.length > 0 && (
          <div className="grid grid-cols-3 gap-4 py-6">
            {/* 2nd Place */}
            {top3[1] && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex flex-col items-center pt-8"
              >
                <div className="relative">
                  <img 
                    src={top3[1].user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${top3[1].user_id}`}
                    alt={top3[1].user_name}
                    className="w-16 h-16 rounded-full border-4 border-gray-400"
                  />
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-br from-gray-300 to-gray-500 flex items-center justify-center">
                    <span className="text-sm font-bold text-gray-800">2</span>
                  </div>
                </div>
                <p className="mt-4 font-semibold text-white text-center truncate max-w-full">{top3[1].user_name}</p>
                <p className={cn("text-sm font-bold", typeConfig?.color)}>{top3[1].score?.toLocaleString()}</p>
                <div className="mt-2 h-20 w-full rounded-t-lg bg-gradient-to-t from-gray-500/30 to-gray-400/10" />
              </motion.div>
            )}

            {/* 1st Place */}
            {top3[0] && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center"
              >
                <Crown className="h-8 w-8 text-yellow-400 mb-2 animate-pulse" />
                <div className="relative">
                  <img 
                    src={top3[0].user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${top3[0].user_id}`}
                    alt={top3[0].user_name}
                    className="w-20 h-20 rounded-full border-4 border-yellow-400 shadow-lg shadow-yellow-400/30"
                  />
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 flex items-center justify-center">
                    <span className="text-sm font-bold text-amber-900">1</span>
                  </div>
                </div>
                <p className="mt-4 font-bold text-white text-lg text-center truncate max-w-full">{top3[0].user_name}</p>
                <p className={cn("text-lg font-bold", typeConfig?.color)}>{top3[0].score?.toLocaleString()}</p>
                <div className="mt-2 h-28 w-full rounded-t-lg bg-gradient-to-t from-yellow-500/30 to-amber-400/10" />
              </motion.div>
            )}

            {/* 3rd Place */}
            {top3[2] && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex flex-col items-center pt-12"
              >
                <div className="relative">
                  <img 
                    src={top3[2].user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${top3[2].user_id}`}
                    alt={top3[2].user_name}
                    className="w-14 h-14 rounded-full border-4 border-amber-600"
                  />
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                    <span className="text-xs font-bold text-amber-900">3</span>
                  </div>
                </div>
                <p className="mt-4 font-semibold text-white text-sm text-center truncate max-w-full">{top3[2].user_name}</p>
                <p className={cn("text-sm font-bold", typeConfig?.color)}>{top3[2].score?.toLocaleString()}</p>
                <div className="mt-2 h-14 w-full rounded-t-lg bg-gradient-to-t from-amber-600/30 to-orange-500/10" />
              </motion.div>
            )}
          </div>
        )}

        {/* Rest of Leaderboard */}
        <GlassCard padding="none">
          <div className="divide-y divide-white/5">
            {restEntries.map((entry, index) => {
              const actualRank = index + 4;
              const isCurrentUser = entry.user_id === currentUser?.email;

              return (
                <motion.div
                  key={entry.user_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={cn(
                    "flex items-center gap-4 p-4 hover:bg-white/5 transition-colors",
                    isCurrentUser && "bg-purple-500/10 border-l-2 border-purple-500"
                  )}
                >
                  {/* Rank */}
                  <div className="w-10 text-center">
                    <span className={cn(
                      "text-lg font-bold",
                      actualRank <= 10 ? "text-white" : "text-gray-500"
                    )}>
                      {actualRank}
                    </span>
                  </div>

                  {/* Avatar */}
                  <img 
                    src={entry.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.user_id}`}
                    alt={entry.user_name}
                    className="w-10 h-10 rounded-full border border-white/20"
                  />

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white truncate">
                        {entry.user_name}
                        {isCurrentUser && <span className="text-purple-400 ml-1">(você)</span>}
                      </p>
                      {entry.is_artist && (
                        <JBadge variant="info" size="sm">Artista</JBadge>
                      )}
                    </div>
                  </div>

                  {/* Change indicator */}
                  <div className="w-8 flex justify-center">
                    {entry.change > 0 && (
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                    )}
                    {entry.change < 0 && (
                      <TrendingDown className="h-4 w-4 text-red-400" />
                    )}
                    {entry.change === 0 && (
                      <Minus className="h-4 w-4 text-gray-600" />
                    )}
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <p className={cn("font-bold", typeConfig?.color)}>
                      {entry.score?.toLocaleString()}
                    </p>
                  </div>

                  {/* Profile link */}
                  <Link to={createPageUrl(`PublicProfile?id=${entry.user_id}`)}>
                    <ChevronRight className="h-5 w-5 text-gray-600 hover:text-white transition-colors" />
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {/* Empty State */}
          {!isLoading && filteredEntries.length === 0 && (
            <div className="text-center py-12">
              <Trophy className="h-12 w-12 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum participante encontrado</p>
            </div>
          )}
        </GlassCard>

        {/* Rewards Info */}
        <GlassCard>
          <div className="flex items-center gap-3 mb-4">
            <Star className="h-5 w-5 text-amber-400" />
            <h3 className="font-semibold text-white">Recompensas do Ranking</h3>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 rounded-lg bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border border-yellow-500/20">
              <Crown className="h-6 w-6 text-yellow-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-yellow-400">1º Lugar</p>
              <p className="text-xs text-gray-400 mt-1">500 JC + NFT Exclusivo</p>
            </div>
            <div className="p-3 rounded-lg bg-gradient-to-br from-gray-400/10 to-gray-500/10 border border-gray-400/20">
              <Medal className="h-6 w-6 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-gray-300">2º Lugar</p>
              <p className="text-xs text-gray-400 mt-1">300 JC + Badge</p>
            </div>
            <div className="p-3 rounded-lg bg-gradient-to-br from-amber-600/10 to-orange-600/10 border border-amber-600/20">
              <Medal className="h-6 w-6 text-amber-500 mx-auto mb-2" />
              <p className="text-sm font-bold text-amber-500">3º Lugar</p>
              <p className="text-xs text-gray-400 mt-1">150 JC + Badge</p>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}