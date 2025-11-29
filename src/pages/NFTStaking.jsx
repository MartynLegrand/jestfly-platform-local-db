import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Lock, Unlock, Coins, TrendingUp, Sparkles, Clock, 
  Zap, Gift, ChevronRight, Info, CheckCircle, AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import moment from "moment";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { stakingService } from "@/components/staking/StakingService";

const LOCK_OPTIONS = [
  { value: 'flexible', label: 'Flexível', days: 0, multiplier: '1x', color: 'text-gray-400' },
  { value: 'locked_30', label: '30 Dias', days: 30, multiplier: '1.25x', color: 'text-green-400' },
  { value: 'locked_90', label: '90 Dias', days: 90, multiplier: '1.5x', color: 'text-blue-400' },
  { value: 'locked_180', label: '180 Dias', days: 180, multiplier: '2x', color: 'text-purple-400' },
  { value: 'locked_365', label: '1 Ano', days: 365, multiplier: '3x', color: 'text-amber-400' },
];

const RARITY_CONFIG = {
  common: { label: 'Comum', color: 'text-gray-400', multiplier: '1x' },
  uncommon: { label: 'Incomum', color: 'text-green-400', multiplier: '1.25x' },
  rare: { label: 'Raro', color: 'text-blue-400', multiplier: '1.5x' },
  epic: { label: 'Épico', color: 'text-purple-400', multiplier: '2x' },
  legendary: { label: 'Lendário', color: 'text-amber-400', multiplier: '3x' },
  mythic: { label: 'Mítico', color: 'text-pink-400', multiplier: '5x' },
};

export default function NFTStakingPage() {
  const [user, setUser] = useState(null);
  const [showStakeModal, setShowStakeModal] = useState(false);
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [selectedLockType, setSelectedLockType] = useState('flexible');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar stakes do usuário
  const { data: stakes = [], isLoading: loadingStakes } = useQuery({
    queryKey: ['user-stakes', user?.email],
    queryFn: () => stakingService.getUserStakes(user.email),
    enabled: !!user?.email,
    refetchInterval: 60000, // Atualizar rewards a cada minuto
  });

  // Buscar estatísticas
  const { data: stats } = useQuery({
    queryKey: ['staking-stats', user?.email],
    queryFn: () => stakingService.getUserStakingStats(user.email),
    enabled: !!user?.email,
  });

  // Buscar NFTs disponíveis para stake
  const { data: availableNFTs = [] } = useQuery({
    queryKey: ['available-nfts', user?.email],
    queryFn: async () => {
      const nfts = await base44.entities.JestToken.filter({ owner_id: user.email });
      return nfts.filter(n => !n.is_staked && !n.is_listed);
    },
    enabled: !!user?.email,
  });

  // Buscar pools
  const { data: pools = [] } = useQuery({
    queryKey: ['staking-pools'],
    queryFn: () => stakingService.getStakingPools(),
  });

  // Mutation: Stake NFT
  const stakeMutation = useMutation({
    mutationFn: ({ nftId, stakeType }) => 
      stakingService.stakeNFT(user.email, nftId, stakeType),
    onSuccess: (stake) => {
      queryClient.invalidateQueries(['user-stakes']);
      queryClient.invalidateQueries(['available-nfts']);
      queryClient.invalidateQueries(['staking-stats']);
      setShowStakeModal(false);
      setSelectedNFT(null);
      toast.success(`NFT em stake! Ganhando ${stake.effective_daily_rate?.toFixed(2)} JC/dia`);
    },
    onError: (err) => toast.error(err.message),
  });

  // Mutation: Unstake NFT
  const unstakeMutation = useMutation({
    mutationFn: (stakeId) => stakingService.unstakeNFT(user.email, stakeId),
    onSuccess: (result) => {
      queryClient.invalidateQueries(['user-stakes']);
      queryClient.invalidateQueries(['available-nfts']);
      queryClient.invalidateQueries(['staking-stats']);
      toast.success(`NFT retirado! Total ganho: ${result.totalEarned?.toFixed(2)} JC`);
    },
    onError: (err) => toast.error(err.message),
  });

  // Mutation: Claim rewards
  const claimMutation = useMutation({
    mutationFn: (stakeId) => stakingService.claimRewards(user.email, stakeId),
    onSuccess: (result) => {
      queryClient.invalidateQueries(['user-stakes']);
      queryClient.invalidateQueries(['staking-stats']);
      toast.success(`Coletou ${result.amount?.toFixed(2)} JC!`);
    },
  });

  // Mutation: Claim all rewards
  const claimAllMutation = useMutation({
    mutationFn: async () => {
      let totalClaimed = 0;
      for (const stake of activeStakes) {
        if ((stake.pendingRewards || 0) > 0) {
          const result = await stakingService.claimRewards(user.email, stake.id);
          totalClaimed += result.amount || 0;
        }
      }
      return { totalClaimed };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries(['user-stakes']);
      queryClient.invalidateQueries(['staking-stats']);
      toast.success(`Coletou ${result.totalClaimed.toFixed(2)} JC total!`);
    },
  });

  const activeStakes = stakes.filter(s => s.status === 'active');
  const completedStakes = stakes.filter(s => s.status === 'completed');
  const totalPending = activeStakes.reduce((sum, s) => sum + (s.pending_rewards || 0), 0);

  const handleOpenStakeModal = (nft) => {
    setSelectedNFT(nft);
    setSelectedLockType('flexible');
    setShowStakeModal(true);
  };

  const handleStake = () => {
    if (!selectedNFT) return;
    stakeMutation.mutate({ nftId: selectedNFT.id, stakeType: selectedLockType });
  };

  const getTimeRemaining = (unlockAt) => {
    if (!unlockAt) return null;
    const unlock = moment(unlockAt);
    const now = moment();
    if (unlock.isBefore(now)) return null;
    return unlock.fromNow(true);
  };

  return (
    <PageShell
      title="NFT Staking"
      subtitle="Faça stake dos seus NFTs e ganhe JestCoins passivamente"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Lock}
          title="Staking de NFTs"
          subtitle="Quanto mais raro e mais tempo, maior o rendimento"
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            totalPending >= 0.01 && (
              <JButton 
                glow 
                onClick={() => claimAllMutation.mutate()}
                disabled={claimAllMutation.isPending}
              >
                <Coins className="w-4 h-4 mr-2" />
                Coletar Tudo ({totalPending.toFixed(2)} JC)
              </JButton>
            )
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="text-center">
            <Lock className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats?.totalStaked || 0}</p>
            <p className="text-xs text-textSecondary">NFTs em Stake</p>
          </GlassCard>
          <GlassCard className="text-center">
            <TrendingUp className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {(stats?.totalDailyRate || 0).toFixed(2)}
            </p>
            <p className="text-xs text-textSecondary">JC/Dia</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Coins className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {(stats?.totalPending || 0).toFixed(2)}
            </p>
            <p className="text-xs text-textSecondary">Pendente</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Gift className="w-8 h-8 text-pink-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {(stats?.totalEarned || 0).toFixed(2)}
            </p>
            <p className="text-xs text-textSecondary">Total Ganho</p>
          </GlassCard>
        </div>

        {/* Multipliers Info */}
        <GlassCard>
          <div className="flex items-start gap-3 mb-4">
            <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-textPrimary mb-1">Como funciona</h4>
              <p className="text-sm text-textSecondary">
                Rendimento = Base (1 JC/dia) × Multiplicador de Raridade × Multiplicador de Lock
              </p>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-textSecondary mb-2">Por Raridade:</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(RARITY_CONFIG).map(([key, config]) => (
                  <JBadge key={key} variant="outline" size="sm" className={config.color}>
                    {config.label}: {config.multiplier}
                  </JBadge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-textSecondary mb-2">Por Tempo de Lock:</p>
              <div className="flex flex-wrap gap-2">
                {LOCK_OPTIONS.map(opt => (
                  <JBadge key={opt.value} variant="outline" size="sm" className={opt.color}>
                    {opt.label}: {opt.multiplier}
                  </JBadge>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>

        <Tabs defaultValue="staked">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="staked" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Lock className="w-4 h-4 mr-2" />
              Em Stake ({activeStakes.length})
            </TabsTrigger>
            <TabsTrigger value="available" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Sparkles className="w-4 h-4 mr-2" />
              Disponíveis ({availableNFTs.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Clock className="w-4 h-4 mr-2" />
              Histórico
            </TabsTrigger>
          </TabsList>

          {/* Staked NFTs */}
          <TabsContent value="staked" className="mt-4">
            {loadingStakes ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3].map(i => (
                  <div key={i} className="h-48 bg-surface animate-pulse rounded-xl" />
                ))}
              </div>
            ) : activeStakes.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Lock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum NFT em stake</p>
                <p className="text-sm text-textSecondary mt-1">
                  Faça stake dos seus NFTs para começar a ganhar!
                </p>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeStakes.map((stake, idx) => (
                  <StakedNFTCard
                    key={stake.id}
                    stake={stake}
                    index={idx}
                    onClaim={() => claimMutation.mutate(stake.id)}
                    onUnstake={() => unstakeMutation.mutate(stake.id)}
                    isClaiming={claimMutation.isPending}
                    isUnstaking={unstakeMutation.isPending}
                    getTimeRemaining={getTimeRemaining}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Available NFTs */}
          <TabsContent value="available" className="mt-4">
            {availableNFTs.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Sparkles className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum NFT disponível</p>
                <p className="text-sm text-textSecondary mt-1">
                  Adquira NFTs no marketplace para fazer stake
                </p>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableNFTs.map((nft, idx) => (
                  <AvailableNFTCard
                    key={nft.id}
                    nft={nft}
                    index={idx}
                    onStake={() => handleOpenStakeModal(nft)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* History */}
          <TabsContent value="history" className="mt-4">
            {completedStakes.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Clock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum histórico ainda</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {completedStakes.map((stake, idx) => (
                  <HistoryCard key={stake.id} stake={stake} index={idx} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Stake Modal */}
        <Dialog open={showStakeModal} onOpenChange={setShowStakeModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-md">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Fazer Stake</DialogTitle>
            </DialogHeader>

            {selectedNFT && (
              <div className="space-y-4 mt-4">
                {/* NFT Preview */}
                <div className="flex items-center gap-4 p-4 rounded-xl bg-surfaceAlt">
                  <div className="w-16 h-16 rounded-lg bg-surface overflow-hidden">
                    {selectedNFT.image_url ? (
                      <img src={selectedNFT.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-gray-600" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-textPrimary">{selectedNFT.name}</h4>
                    <JBadge 
                      variant="outline" 
                      size="sm" 
                      className={RARITY_CONFIG[selectedNFT.rarity]?.color}
                    >
                      {RARITY_CONFIG[selectedNFT.rarity]?.label || selectedNFT.rarity}
                    </JBadge>
                  </div>
                </div>

                {/* Lock Type Selection */}
                <div>
                  <p className="text-sm text-textSecondary mb-2">Período de Lock:</p>
                  <Select value={selectedLockType} onValueChange={setSelectedLockType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LOCK_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          <span className={opt.color}>
                            {opt.label} - {opt.multiplier} multiplicador
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Estimated Earnings */}
                <GlassCard className="bg-primary/5 border-primary/20">
                  <div className="flex items-center justify-between">
                    <span className="text-textSecondary">Rendimento estimado:</span>
                    <div className="text-right">
                      <p className="font-bold text-primary">
                        {(() => {
                          const rarityMult = { common: 1, uncommon: 1.25, rare: 1.5, epic: 2, legendary: 3, mythic: 5 }[selectedNFT.rarity] || 1;
                          const lockMult = { flexible: 1, locked_30: 1.25, locked_90: 1.5, locked_180: 2, locked_365: 3 }[selectedLockType] || 1;
                          return (1 * rarityMult * lockMult).toFixed(2);
                        })()} JC/dia
                      </p>
                      <p className="text-xs text-textSecondary">
                        ~{(() => {
                          const rarityMult = { common: 1, uncommon: 1.25, rare: 1.5, epic: 2, legendary: 3, mythic: 5 }[selectedNFT.rarity] || 1;
                          const lockMult = { flexible: 1, locked_30: 1.25, locked_90: 1.5, locked_180: 2, locked_365: 3 }[selectedLockType] || 1;
                          return (1 * rarityMult * lockMult * 30).toFixed(0);
                        })()} JC/mês
                      </p>
                    </div>
                  </div>
                </GlassCard>

                {/* Warning for locked */}
                {selectedLockType !== 'flexible' && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-300">
                      Ao escolher um período de lock, você não poderá retirar o NFT até o fim do período.
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  <JButton 
                    variant="secondary" 
                    className="flex-1"
                    onClick={() => setShowStakeModal(false)}
                  >
                    Cancelar
                  </JButton>
                  <JButton 
                    className="flex-1" 
                    glow
                    onClick={handleStake}
                    disabled={stakeMutation.isPending}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    {stakeMutation.isPending ? 'Processando...' : 'Confirmar Stake'}
                  </JButton>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function StakedNFTCard({ stake, index, onClaim, onUnstake, isClaiming, isUnstaking, getTimeRemaining }) {
  const rarityConfig = RARITY_CONFIG[stake.nft_rarity] || RARITY_CONFIG.common;
  const lockInfo = LOCK_OPTIONS.find(o => o.value === stake.stake_type) || LOCK_OPTIONS[0];
  const timeRemaining = getTimeRemaining(stake.unlock_at);
  const canUnstake = !timeRemaining;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover>
        {/* Image */}
        <div className="relative aspect-square rounded-lg bg-surface overflow-hidden mb-3">
          {stake.nft_image ? (
            <img src={stake.nft_image} alt={stake.nft_name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Sparkles className="w-12 h-12 text-gray-600" />
            </div>
          )}
          <div className="absolute top-2 left-2">
            <JBadge variant="secondary" size="sm" className="bg-black/60">
              <Lock className="w-3 h-3 mr-1" />
              {lockInfo.label}
            </JBadge>
          </div>
        </div>

        {/* Info */}
        <h4 className="font-semibold text-textPrimary truncate">{stake.nft_name}</h4>
        <div className="flex items-center gap-2 mt-1">
          <JBadge variant="outline" size="sm" className={rarityConfig.color}>
            {rarityConfig.label}
          </JBadge>
        </div>

        {/* Earnings */}
        <div className="mt-3 p-3 rounded-lg bg-surfaceAlt">
          <div className="flex justify-between text-sm">
            <span className="text-textSecondary">Rendimento:</span>
            <span className="text-emerald-400 font-medium">
              {stake.effective_daily_rate?.toFixed(2)} JC/dia
            </span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-textSecondary">Pendente:</span>
            <span className="text-amber-400 font-medium">
              {(stake.pending_rewards || 0).toFixed(2)} JC
            </span>
          </div>
          {timeRemaining && (
            <div className="flex justify-between text-sm mt-1">
              <span className="text-textSecondary">Desbloqueia em:</span>
              <span className="text-blue-400">{timeRemaining}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          <JButton 
            variant="secondary" 
            size="sm" 
            className="flex-1"
            onClick={onClaim}
            disabled={isClaiming || (stake.pending_rewards || 0) < 0.01}
          >
            <Coins className="w-4 h-4 mr-1" />
            Coletar
          </JButton>
          <JButton 
            variant={canUnstake ? "outline" : "ghost"}
            size="sm" 
            className="flex-1"
            onClick={onUnstake}
            disabled={isUnstaking || !canUnstake}
          >
            <Unlock className="w-4 h-4 mr-1" />
            Retirar
          </JButton>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function AvailableNFTCard({ nft, index, onStake }) {
  const rarityConfig = RARITY_CONFIG[nft.rarity] || RARITY_CONFIG.common;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover className="cursor-pointer" onClick={onStake}>
        <div className="relative aspect-square rounded-lg bg-surface overflow-hidden mb-3 group">
          {nft.image_url ? (
            <img src={nft.image_url} alt={nft.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Sparkles className="w-12 h-12 text-gray-600" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <JButton size="sm">
              <Lock className="w-4 h-4 mr-1" />
              Fazer Stake
            </JButton>
          </div>
        </div>
        <h4 className="font-semibold text-textPrimary truncate">{nft.name}</h4>
        <div className="flex items-center justify-between mt-1">
          <JBadge variant="outline" size="sm" className={rarityConfig.color}>
            {rarityConfig.label}
          </JBadge>
          <span className="text-xs text-textSecondary">
            {rarityConfig.multiplier} base
          </span>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function HistoryCard({ stake, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <GlassCard padding="sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-surface overflow-hidden shrink-0">
            {stake.nft_image ? (
              <img src={stake.nft_image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-gray-600" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-textPrimary truncate">{stake.nft_name}</p>
            <p className="text-xs text-textSecondary">
              {moment(stake.started_at).format('DD/MM/YYYY')} - {moment(stake.ended_at).format('DD/MM/YYYY')}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="font-bold text-emerald-400">+{(stake.total_earned || 0).toFixed(2)} JC</p>
            <p className="text-xs text-textSecondary">{stake.total_claims} claims</p>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}