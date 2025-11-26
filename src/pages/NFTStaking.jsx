import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Coins, Lock, Unlock, Sparkles, TrendingUp, Clock, Gift,
  AlertTriangle, CheckCircle
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

const RARITY_REWARDS = {
  common: 2,
  uncommon: 5,
  rare: 10,
  epic: 20,
  legendary: 50,
};

const LOCK_PERIODS = [
  { days: 7, multiplier: 1, label: '7 dias' },
  { days: 30, multiplier: 1.5, label: '30 dias' },
  { days: 90, multiplier: 2.5, label: '90 dias' },
];

export default function NFTStaking() {
  const [user, setUser] = useState(null);
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [lockPeriod, setLockPeriod] = useState(7);
  const [showStakeDialog, setShowStakeDialog] = useState(false);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Fetch user profile
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  // Fetch user's NFTs
  const { data: myNFTs = [] } = useQuery({
    queryKey: ['my-nfts', user?.email],
    queryFn: () => base44.entities.JestToken.filter({ owner_id: user?.email }),
    enabled: !!user?.email,
  });

  // Fetch staked NFTs
  const { data: stakedNFTs = [] } = useQuery({
    queryKey: ['staked-nfts', user?.email],
    queryFn: () => base44.entities.NFTStake.filter({ owner_id: user?.email, status: 'staked' }),
    enabled: !!user?.email,
  });

  const stakedTokenIds = new Set(stakedNFTs.map(s => s.token_id));
  const availableNFTs = myNFTs.filter(nft => !stakedTokenIds.has(nft.id));

  // Calculate rewards
  const calculateDailyReward = (rarity, multiplier = 1) => {
    const baseReward = RARITY_REWARDS[rarity] || RARITY_REWARDS.common;
    return Math.floor(baseReward * multiplier);
  };

  const calculatePendingReward = (stake) => {
    if (!stake.last_claim) return 0;
    const hoursSinceLastClaim = moment().diff(moment(stake.last_claim), 'hours');
    const dailyReward = stake.daily_reward || calculateDailyReward(stake.token_rarity);
    return Math.floor((hoursSinceLastClaim / 24) * dailyReward);
  };

  const totalDailyRewards = stakedNFTs.reduce((sum, s) => sum + (s.daily_reward || 0), 0);
  const totalPending = stakedNFTs.reduce((sum, s) => sum + calculatePendingReward(s), 0);

  // Stake mutation
  const stakeMutation = useMutation({
    mutationFn: async () => {
      const period = LOCK_PERIODS.find(p => p.days === lockPeriod);
      const dailyReward = calculateDailyReward(selectedNFT.rarity, period.multiplier);
      
      await base44.entities.NFTStake.create({
        token_id: selectedNFT.id,
        token_name: selectedNFT.name,
        token_image: selectedNFT.image_url,
        token_rarity: selectedNFT.rarity,
        owner_id: user.email,
        staked_at: new Date().toISOString(),
        unlock_at: moment().add(lockPeriod, 'days').toISOString(),
        daily_reward: dailyReward,
        last_claim: new Date().toISOString(),
        status: 'staked'
      });

      // Mark NFT as staked (not for sale)
      await base44.entities.JestToken.update(selectedNFT.id, {
        is_for_sale: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['staked-nfts']);
      queryClient.invalidateQueries(['my-nfts']);
      setShowStakeDialog(false);
      setSelectedNFT(null);
      toast.success('NFT em staking!');
    }
  });

  // Claim rewards mutation
  const claimMutation = useMutation({
    mutationFn: async (stake) => {
      const pending = calculatePendingReward(stake);
      if (pending <= 0) throw new Error('Nada para resgatar');

      // Update stake
      await base44.entities.NFTStake.update(stake.id, {
        last_claim: new Date().toISOString(),
        total_earned: (stake.total_earned || 0) + pending
      });

      // Update profile balance
      if (profile) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: (profile.jestcoin_balance || 0) + pending
        });
      }

      // Create transaction
      await base44.entities.Transaction.create({
        user_id: user.email,
        amount: pending,
        type: 'earn',
        source: 'staking',
        description: `Recompensa de staking: ${stake.token_name}`
      });

      return pending;
    },
    onSuccess: (amount) => {
      queryClient.invalidateQueries(['staked-nfts']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success(`+${amount} JC resgatados!`);
    },
    onError: (err) => {
      toast.error(err.message);
    }
  });

  // Claim all
  const claimAllMutation = useMutation({
    mutationFn: async () => {
      let totalClaimed = 0;
      
      for (const stake of stakedNFTs) {
        const pending = calculatePendingReward(stake);
        if (pending > 0) {
          await base44.entities.NFTStake.update(stake.id, {
            last_claim: new Date().toISOString(),
            total_earned: (stake.total_earned || 0) + pending
          });
          totalClaimed += pending;
        }
      }

      if (totalClaimed > 0 && profile) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: (profile.jestcoin_balance || 0) + totalClaimed
        });

        await base44.entities.Transaction.create({
          user_id: user.email,
          amount: totalClaimed,
          type: 'earn',
          source: 'staking',
          description: 'Recompensas de staking (todas)'
        });
      }

      return totalClaimed;
    },
    onSuccess: (amount) => {
      queryClient.invalidateQueries(['staked-nfts']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success(`+${amount} JC resgatados!`);
    }
  });

  // Unstake mutation
  const unstakeMutation = useMutation({
    mutationFn: async (stake) => {
      const now = moment();
      const unlockAt = moment(stake.unlock_at);
      
      if (now.isBefore(unlockAt)) {
        throw new Error(`Desbloqueio em ${unlockAt.fromNow()}`);
      }

      // Claim any pending rewards first
      const pending = calculatePendingReward(stake);
      if (pending > 0 && profile) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: (profile.jestcoin_balance || 0) + pending
        });
      }

      // Update stake status
      await base44.entities.NFTStake.update(stake.id, {
        status: 'unstaked',
        total_earned: (stake.total_earned || 0) + pending
      });

      return pending;
    },
    onSuccess: (pending) => {
      queryClient.invalidateQueries(['staked-nfts']);
      queryClient.invalidateQueries(['my-nfts']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success(`NFT removido do staking! ${pending > 0 ? `+${pending} JC` : ''}`);
    },
    onError: (err) => {
      toast.error(err.message);
    }
  });

  return (
    <PageShell
      title="NFT Staking"
      subtitle="Bloqueie seus NFTs e ganhe JestCoin passivamente"
      actions={
        <JBadge variant="success" size="lg">
          <Coins className="h-4 w-4 mr-1" />
          {(profile?.jestcoin_balance || 0).toLocaleString()} JC
        </JBadge>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SlideUp>
          <JCard className="p-4 text-center">
            <Lock className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold text-textPrimary">{stakedNFTs.length}</p>
            <p className="text-sm text-textSecondary">NFTs em Staking</p>
          </JCard>
        </SlideUp>
        <SlideUp delay={0.05}>
          <JCard className="p-4 text-center">
            <TrendingUp className="h-8 w-8 mx-auto mb-2 text-emerald-400" />
            <p className="text-2xl font-bold text-emerald-400">+{totalDailyRewards}</p>
            <p className="text-sm text-textSecondary">JC/dia</p>
          </JCard>
        </SlideUp>
        <SlideUp delay={0.1}>
          <JCard className="p-4 text-center">
            <Gift className="h-8 w-8 mx-auto mb-2 text-amber-400" />
            <p className="text-2xl font-bold text-amber-400">{totalPending}</p>
            <p className="text-sm text-textSecondary">Pendente</p>
          </JCard>
        </SlideUp>
        <SlideUp delay={0.15}>
          <JCard className="p-4">
            <JButton 
              className="w-full"
              onClick={() => claimAllMutation.mutate()}
              disabled={totalPending <= 0 || claimAllMutation.isPending}
              glow={totalPending > 0}
            >
              <Coins className="h-4 w-4 mr-2" />
              Resgatar Tudo
            </JButton>
          </JCard>
        </SlideUp>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Staked NFTs */}
        <SectionBlock title="Em Staking" description={`${stakedNFTs.length} NFTs gerando recompensas`}>
          {stakedNFTs.length === 0 ? (
            <JCard className="p-8 text-center">
              <Lock className="h-12 w-12 mx-auto mb-3 text-textSecondary/30" />
              <p className="text-textSecondary">Nenhum NFT em staking</p>
              <p className="text-sm text-textSecondary mt-1">Bloqueie NFTs para ganhar JestCoin</p>
            </JCard>
          ) : (
            <div className="space-y-3">
              {stakedNFTs.map((stake, idx) => {
                const pending = calculatePendingReward(stake);
                const isUnlocked = moment().isAfter(moment(stake.unlock_at));
                
                return (
                  <SlideUp key={stake.id} delay={idx * 0.03}>
                    <JCard className="p-4">
                      <div className="flex gap-4">
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-surface flex-shrink-0">
                          {stake.token_image ? (
                            <img src={stake.token_image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Sparkles className="h-8 w-8 text-primary/30" />
                            </div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium text-textPrimary">{stake.token_name}</h4>
                              <JBadge size="sm" variant="outline" className="mt-1">
                                {stake.token_rarity}
                              </JBadge>
                            </div>
                            <div className="text-right">
                              <p className="text-emerald-400 font-medium">+{stake.daily_reward} JC/dia</p>
                              <p className="text-xs text-textSecondary">
                                Total: {stake.total_earned || 0} JC
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-2 text-sm">
                              {isUnlocked ? (
                                <span className="text-emerald-400 flex items-center gap-1">
                                  <Unlock className="h-4 w-4" />
                                  Desbloqueado
                                </span>
                              ) : (
                                <span className="text-textSecondary flex items-center gap-1">
                                  <Clock className="h-4 w-4" />
                                  {moment(stake.unlock_at).fromNow()}
                                </span>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-2">
                              {pending > 0 && (
                                <JButton 
                                  size="sm"
                                  variant="outline"
                                  onClick={() => claimMutation.mutate(stake)}
                                  disabled={claimMutation.isPending}
                                >
                                  <Gift className="h-3 w-3 mr-1" />
                                  +{pending} JC
                                </JButton>
                              )}
                              {isUnlocked && (
                                <JButton 
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => unstakeMutation.mutate(stake)}
                                  disabled={unstakeMutation.isPending}
                                >
                                  <Unlock className="h-3 w-3 mr-1" />
                                  Remover
                                </JButton>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </JCard>
                  </SlideUp>
                );
              })}
            </div>
          )}
        </SectionBlock>

        {/* Available NFTs */}
        <SectionBlock title="Disponíveis para Staking" description={`${availableNFTs.length} NFTs`}>
          {availableNFTs.length === 0 ? (
            <JCard className="p-8 text-center">
              <Sparkles className="h-12 w-12 mx-auto mb-3 text-textSecondary/30" />
              <p className="text-textSecondary">Nenhum NFT disponível</p>
            </JCard>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {availableNFTs.map((nft, idx) => (
                <SlideUp key={nft.id} delay={idx * 0.03}>
                  <JCard 
                    className="overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all"
                    onClick={() => {
                      setSelectedNFT(nft);
                      setShowStakeDialog(true);
                    }}
                  >
                    <div className="aspect-square bg-surface">
                      {nft.image_url ? (
                        <img src={nft.image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Sparkles className="h-10 w-10 text-primary/30" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <h4 className="font-medium text-textPrimary text-sm truncate">{nft.name}</h4>
                      <div className="flex items-center justify-between mt-1">
                        <JBadge size="sm" variant="outline">{nft.rarity}</JBadge>
                        <span className="text-xs text-emerald-400">
                          +{calculateDailyReward(nft.rarity)}/dia
                        </span>
                      </div>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          )}
        </SectionBlock>
      </div>

      {/* Rewards Table */}
      <SectionBlock title="Recompensas por Raridade" className="mt-6">
        <JCard>
          <div className="grid grid-cols-5 gap-4 text-center">
            {Object.entries(RARITY_REWARDS).map(([rarity, reward]) => (
              <div key={rarity} className="p-3">
                <JBadge 
                  variant="outline" 
                  className={cn(
                    "mb-2",
                    rarity === 'legendary' && "border-amber-500/50 text-amber-400",
                    rarity === 'epic' && "border-purple-500/50 text-purple-400",
                    rarity === 'rare' && "border-blue-500/50 text-blue-400",
                  )}
                >
                  {rarity}
                </JBadge>
                <p className="text-lg font-bold text-emerald-400">+{reward}</p>
                <p className="text-xs text-textSecondary">JC/dia</p>
              </div>
            ))}
          </div>
        </JCard>
      </SectionBlock>

      {/* Stake Dialog */}
      <Dialog open={showStakeDialog} onOpenChange={setShowStakeDialog}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle>Stake NFT</DialogTitle>
          </DialogHeader>

          {selectedNFT && (
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-background">
                  {selectedNFT.image_url ? (
                    <img src={selectedNFT.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Sparkles className="h-10 w-10 text-primary/30" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-medium text-textPrimary">{selectedNFT.name}</h4>
                  <JBadge size="sm" variant="outline" className="mt-1">
                    {selectedNFT.rarity}
                  </JBadge>
                  <p className="text-sm text-emerald-400 mt-2">
                    Base: +{calculateDailyReward(selectedNFT.rarity)} JC/dia
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm text-textSecondary mb-2 block">Período de bloqueio</label>
                <Select value={String(lockPeriod)} onValueChange={(v) => setLockPeriod(parseInt(v))}>
                  <SelectTrigger className="bg-background border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCK_PERIODS.map(p => (
                      <SelectItem key={p.days} value={String(p.days)}>
                        {p.label} ({p.multiplier}x recompensa)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <JCard className="bg-background p-4">
                <div className="flex items-center justify-between">
                  <span className="text-textSecondary">Recompensa diária:</span>
                  <span className="text-xl font-bold text-emerald-400">
                    +{calculateDailyReward(selectedNFT.rarity, LOCK_PERIODS.find(p => p.days === lockPeriod)?.multiplier)} JC
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-textSecondary">Desbloqueio em:</span>
                  <span className="text-textPrimary">
                    {moment().add(lockPeriod, 'days').format('DD/MM/YYYY')}
                  </span>
                </div>
              </JCard>

              <div className="flex items-start gap-2 p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
                <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-400">
                  O NFT ficará bloqueado e não poderá ser vendido até o fim do período.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <JButton variant="ghost" onClick={() => setShowStakeDialog(false)}>
              Cancelar
            </JButton>
            <JButton 
              glow
              onClick={() => stakeMutation.mutate()}
              disabled={stakeMutation.isPending}
            >
              <Lock className="h-4 w-4 mr-2" />
              Confirmar Staking
            </JButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}