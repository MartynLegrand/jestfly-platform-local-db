import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Lock, Plus, Coins, TrendingUp, Sparkles, 
  LayoutGrid, List, Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import StakingStatsCard from '@/components/staking/StakingStatsCard';
import StakeNFTCard from '@/components/staking/StakeNFTCard';
import StakeNFTModal from '@/components/staking/StakeNFTModal';
import { StakingService } from '@/components/staking/StakingService';

export default function NFTStaking() {
  const [user, setUser] = useState(null);
  const [showStakeModal, setShowStakeModal] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [filter, setFilter] = useState('all');
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Get user stakes
  const { data: stakes = [], isLoading } = useQuery({
    queryKey: ['user-stakes', user?.email],
    queryFn: () => StakingService.getUserStakes(user.email),
    enabled: !!user?.email,
    refetchInterval: 30000,
  });

  // Get available NFTs count
  const { data: availableNFTs = [] } = useQuery({
    queryKey: ['available-nfts-for-staking', user?.email],
    queryFn: () => StakingService.getAvailableNFTsForStaking(user?.email),
    enabled: !!user?.email,
  });

  // Claim mutation
  const claimMutation = useMutation({
    mutationFn: (stakeId) => StakingService.claimRewards(user.email, stakeId),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Coletou ${result.amount.toFixed(2)} JestCoins!`);
        queryClient.invalidateQueries(['user-stakes', user?.email]);
        queryClient.invalidateQueries(['staking-stats', user?.email]);
      } else {
        toast.error(result.error);
      }
    },
  });

  // Unstake mutation
  const unstakeMutation = useMutation({
    mutationFn: (stakeId) => StakingService.unstakeNFT(user.email, stakeId),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`NFT retirado! Total ganho: ${result.totalEarned.toFixed(2)} JC`);
        queryClient.invalidateQueries(['user-stakes', user?.email]);
        queryClient.invalidateQueries(['staking-stats', user?.email]);
        queryClient.invalidateQueries(['available-nfts-for-staking', user?.email]);
      } else {
        toast.error(result.error);
      }
    },
  });

  const handleClaimAll = (total) => {
    toast.success(`Coletou ${total.toFixed(2)} JestCoins de todos os stakes!`);
    queryClient.invalidateQueries(['user-stakes', user?.email]);
  };

  // Filter stakes
  const filteredStakes = stakes.filter(s => {
    if (filter === 'all') return true;
    if (filter === 'active') return s.status === 'active';
    if (filter === 'locked') return s.unlock_at && new Date(s.unlock_at) > new Date();
    if (filter === 'claimable') return s.pending_rewards >= 0.01;
    return true;
  });

  const activeStakes = stakes.filter(s => s.status === 'active');

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassCard className="max-w-md text-center p-8">
          <Lock className="h-16 w-16 text-purple-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">NFT Staking</h2>
          <p className="text-gray-400">Faça login para fazer stake dos seus NFTs</p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <GlassBanner
          icon={Lock}
          title="NFT Staking"
          subtitle="Faça stake dos seus NFTs e ganhe JestCoins diariamente. Quanto mais raro e maior o período, maiores os ganhos!"
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            <JButton onClick={() => setShowStakeModal(true)} glow className="gap-2">
              <Plus className="h-4 w-4" />
              Fazer Stake
              {availableNFTs.length > 0 && (
                <JBadge size="sm" className="ml-1">{availableNFTs.length}</JBadge>
              )}
            </JButton>
          }
        />

        {/* Stats Card */}
        <StakingStatsCard 
          userId={user.email} 
          onClaimAll={handleClaimAll}
        />

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <GlassCard className="text-center">
            <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="h-6 w-6 text-green-400" />
            </div>
            <h4 className="font-semibold text-white">Ganhos Passivos</h4>
            <p className="text-xs text-gray-500 mt-1">Seus NFTs trabalham por você 24/7</p>
          </GlassCard>

          <GlassCard className="text-center">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center mx-auto mb-3">
              <Lock className="h-6 w-6 text-purple-400" />
            </div>
            <h4 className="font-semibold text-white">Multiplicadores</h4>
            <p className="text-xs text-gray-500 mt-1">Bloqueie por mais tempo = maiores ganhos</p>
          </GlassCard>

          <GlassCard className="text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center mx-auto mb-3">
              <Coins className="h-6 w-6 text-amber-400" />
            </div>
            <h4 className="font-semibold text-white">Colete Diariamente</h4>
            <p className="text-xs text-gray-500 mt-1">Rewards acumulam automaticamente</p>
          </GlassCard>
        </div>

        {/* Stakes List */}
        <GlassCard>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-white">Seus Stakes</h3>
              <p className="text-sm text-gray-500">{activeStakes.length} NFTs em stake</p>
            </div>

            <div className="flex items-center gap-3">
              {/* Filter */}
              <div className="flex gap-1 p-1 rounded-lg bg-white/5">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'active', label: 'Ativos' },
                  { id: 'claimable', label: 'Coletáveis' },
                  { id: 'locked', label: 'Bloqueados' },
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={cn(
                      "px-3 py-1.5 text-xs rounded-md transition-colors",
                      filter === f.id
                        ? "bg-purple-500 text-white"
                        : "text-gray-400 hover:text-white"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* View Toggle */}
              <div className="flex gap-1 p-1 rounded-lg bg-white/5">
                <button
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    "p-1.5 rounded",
                    viewMode === 'grid' ? "bg-white/10" : "hover:bg-white/5"
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={cn(
                    "p-1.5 rounded",
                    viewMode === 'list' ? "bg-white/10" : "hover:bg-white/5"
                  )}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className={cn(
              "gap-4",
              viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "space-y-3"
            )}>
              {[1, 2, 3, 4].map(i => (
                <div 
                  key={i} 
                  className={cn(
                    "bg-white/5 rounded-xl animate-pulse",
                    viewMode === 'grid' ? "aspect-[3/4]" : "h-20"
                  )} 
                />
              ))}
            </div>
          ) : filteredStakes.length === 0 ? (
            <div className="text-center py-12">
              <Sparkles className="h-16 w-16 text-gray-700 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-white mb-2">
                {filter === 'all' ? 'Nenhum NFT em stake' : 'Nenhum stake encontrado'}
              </h4>
              <p className="text-gray-500 mb-6">
                {filter === 'all' 
                  ? 'Comece a ganhar JestCoins fazendo stake dos seus NFTs!'
                  : 'Tente outro filtro'}
              </p>
              {filter === 'all' && availableNFTs.length > 0 && (
                <JButton onClick={() => setShowStakeModal(true)} glow>
                  <Plus className="h-4 w-4 mr-2" />
                  Fazer Primeiro Stake
                </JButton>
              )}
            </div>
          ) : (
            <div className={cn(
              viewMode === 'grid' 
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" 
                : "space-y-3"
            )}>
              <AnimatePresence>
                {filteredStakes.map((stake) => (
                  <StakeNFTCard
                    key={stake.id}
                    stake={stake}
                    compact={viewMode === 'list'}
                    onClaim={(id) => claimMutation.mutate(id)}
                    onUnstake={(id) => unstakeMutation.mutate(id)}
                    isLoading={claimMutation.isPending || unstakeMutation.isPending}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </GlassCard>

        {/* Stake Modal */}
        <StakeNFTModal
          isOpen={showStakeModal}
          onClose={() => setShowStakeModal(false)}
          userId={user.email}
        />
      </div>
    </div>
  );
}