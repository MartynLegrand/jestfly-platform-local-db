import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Lock, Coins, TrendingUp, Calendar, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import { StakingService } from './StakingService';

export default function StakingStatsCard({ userId, onClaimAll, className }) {
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['staking-stats', userId],
    queryFn: () => StakingService.getStakingStats(userId),
    enabled: !!userId,
    refetchInterval: 30000, // Refresh every 30s
  });

  const handleClaimAll = async () => {
    const result = await StakingService.claimAllRewards(userId);
    if (result.success) {
      refetch();
      onClaimAll?.(result.totalClaimed);
    }
  };

  if (isLoading) {
    return (
      <GlassCard className={cn("animate-pulse", className)}>
        <div className="h-32 bg-white/5 rounded-lg" />
      </GlassCard>
    );
  }

  const statItems = [
    {
      icon: Lock,
      label: 'NFTs em Stake',
      value: stats?.totalStaked || 0,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/20',
    },
    {
      icon: TrendingUp,
      label: 'Ganho/Dia',
      value: `${(stats?.totalDailyRate || 0).toFixed(2)}`,
      suffix: 'JC',
      color: 'text-green-400',
      bgColor: 'bg-green-500/20',
    },
    {
      icon: Coins,
      label: 'Pendente',
      value: `${(stats?.totalPending || 0).toFixed(2)}`,
      suffix: 'JC',
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/20',
      highlight: stats?.totalPending > 0,
    },
    {
      icon: Sparkles,
      label: 'Total Ganho',
      value: `${(stats?.totalEarned || 0).toFixed(0)}`,
      suffix: 'JC',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/20',
    },
  ];

  return (
    <GlassCard className={className}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Lock className="h-5 w-5 text-purple-400" />
          Staking Overview
        </h3>
        {stats?.totalPending > 0.01 && (
          <JButton size="sm" onClick={handleClaimAll} className="gap-2">
            <Coins className="h-4 w-4" />
            Coletar Tudo
          </JButton>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={cn(
                "p-3 rounded-xl bg-white/[0.03] border border-white/5",
                item.highlight && "ring-1 ring-amber-500/30"
              )}
            >
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-2", item.bgColor)}>
                <Icon className={cn("h-4 w-4", item.color)} />
              </div>
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className={cn("text-lg font-bold", item.color)}>
                {item.value}
                {item.suffix && <span className="text-xs ml-1">{item.suffix}</span>}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Estimates */}
      <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">Estimativa Mensal</span>
          <span className="text-white font-medium">{(stats?.monthlyEstimate || 0).toFixed(0)} JC</span>
        </div>
        <div className="flex items-center justify-between text-sm mt-1">
          <span className="text-gray-400">Estimativa Anual</span>
          <span className="text-purple-400 font-bold">{(stats?.yearlyEstimate || 0).toFixed(0)} JC</span>
        </div>
      </div>
    </GlassCard>
  );
}