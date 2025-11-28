import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, Coins, TrendingUp, Clock, Sparkles, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { StakingService } from './StakingService';

const LOCK_OPTIONS = [
  { type: 'flexible', label: 'Flexível', days: 0, multiplier: 1, description: 'Retire a qualquer momento' },
  { type: 'locked_30', label: '30 Dias', days: 30, multiplier: 1.25, description: '+25% de ganhos' },
  { type: 'locked_90', label: '90 Dias', days: 90, multiplier: 1.5, description: '+50% de ganhos' },
  { type: 'locked_180', label: '180 Dias', days: 180, multiplier: 2, description: '+100% de ganhos' },
  { type: 'locked_365', label: '1 Ano', days: 365, multiplier: 3, description: '+200% de ganhos', featured: true },
];

const RARITY_COLORS = {
  common: 'text-gray-400',
  uncommon: 'text-green-400',
  rare: 'text-blue-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
  mythic: 'text-red-400',
};

export default function StakeNFTModal({ isOpen, onClose, userId }) {
  const [step, setStep] = useState(1); // 1: select NFT, 2: select lock type
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [selectedLockType, setSelectedLockType] = useState('flexible');
  const queryClient = useQueryClient();

  // Get available NFTs
  const { data: availableNFTs = [], isLoading } = useQuery({
    queryKey: ['available-nfts-for-staking', userId],
    queryFn: () => StakingService.getAvailableNFTsForStaking(userId),
    enabled: !!userId && isOpen,
  });

  // Stake mutation
  const stakeMutation = useMutation({
    mutationFn: () => StakingService.stakeNFT(userId, selectedNFT.id, selectedLockType),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`${selectedNFT.name} está em stake! Ganhando ${result.dailyRate.toFixed(2)} JC/dia`);
        queryClient.invalidateQueries(['staking-stats', userId]);
        queryClient.invalidateQueries(['user-stakes', userId]);
        queryClient.invalidateQueries(['available-nfts-for-staking', userId]);
        handleClose();
      } else {
        toast.error(result.error);
      }
    },
    onError: (error) => {
      toast.error('Erro ao fazer stake');
    },
  });

  const handleClose = () => {
    setStep(1);
    setSelectedNFT(null);
    setSelectedLockType('flexible');
    onClose();
  };

  const handleSelectNFT = (nft) => {
    setSelectedNFT(nft);
    setStep(2);
  };

  const handleStake = () => {
    stakeMutation.mutate();
  };

  // Calculate preview
  const getPreviewRate = () => {
    if (!selectedNFT) return 0;
    const rarityMultiplier = StakingService.getRarityInfo(selectedNFT.rarity).multiplier;
    const lockOption = LOCK_OPTIONS.find(o => o.type === selectedLockType);
    const multiplierValue = parseFloat(rarityMultiplier) || 1;
    return 1 * multiplierValue * (lockOption?.multiplier || 1);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Lock className="h-5 w-5 text-purple-400" />
            {step === 1 ? 'Selecione um NFT' : 'Escolha o Período'}
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Select NFT */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex-1 overflow-y-auto"
            >
              {isLoading ? (
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="aspect-square bg-white/5 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : availableNFTs.length === 0 ? (
                <div className="text-center py-12">
                  <Sparkles className="h-12 w-12 text-gray-700 mx-auto mb-3" />
                  <p className="text-gray-400">Nenhum NFT disponível para stake</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Compre NFTs no marketplace para começar a ganhar
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {availableNFTs.map((nft, idx) => (
                    <motion.button
                      key={nft.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => handleSelectNFT(nft)}
                      className="relative group overflow-hidden rounded-xl border border-white/10 hover:border-purple-500/50 transition-all"
                    >
                      <div className="aspect-square">
                        <img
                          src={nft.image_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${nft.id}`}
                          alt={nft.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 to-transparent">
                        <p className="text-sm font-medium text-white truncate">{nft.name}</p>
                        <p className={cn("text-xs", RARITY_COLORS[nft.rarity])}>
                          {nft.rarity}
                        </p>
                      </div>
                      <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <ChevronRight className="h-8 w-8 text-white" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* Step 2: Select Lock Type */}
          {step === 2 && selectedNFT && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              {/* Selected NFT Preview */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
                <img
                  src={selectedNFT.image_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${selectedNFT.id}`}
                  alt={selectedNFT.name}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div className="flex-1">
                  <p className="font-medium text-white">{selectedNFT.name}</p>
                  <p className={cn("text-sm", RARITY_COLORS[selectedNFT.rarity])}>
                    {selectedNFT.rarity} • {StakingService.getRarityInfo(selectedNFT.rarity).multiplier}
                  </p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="text-xs text-gray-500 hover:text-white"
                >
                  Trocar
                </button>
              </div>

              {/* Lock Options */}
              <div className="space-y-2">
                {LOCK_OPTIONS.map((option) => (
                  <button
                    key={option.type}
                    onClick={() => setSelectedLockType(option.type)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-xl border transition-all",
                      selectedLockType === option.type
                        ? "bg-purple-500/20 border-purple-500/50"
                        : "bg-white/[0.02] border-white/10 hover:border-white/20",
                      option.featured && "ring-1 ring-amber-500/30"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center",
                      selectedLockType === option.type ? "bg-purple-500" : "bg-white/10"
                    )}>
                      {option.days === 0 ? (
                        <TrendingUp className="h-5 w-5 text-white" />
                      ) : (
                        <Lock className="h-5 w-5 text-white" />
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">{option.label}</span>
                        {option.featured && <JBadge variant="warning" size="sm">Popular</JBadge>}
                      </div>
                      <p className="text-xs text-gray-500">{option.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-purple-400">{option.multiplier}x</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Preview */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Ganho Estimado por Dia</span>
                  <div className="flex items-center gap-2">
                    <Coins className="h-5 w-5 text-amber-400" />
                    <span className="text-2xl font-bold text-white">
                      {getPreviewRate().toFixed(2)}
                    </span>
                    <span className="text-gray-400">JC</span>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2 text-sm">
                  <span className="text-gray-500">Estimativa Mensal</span>
                  <span className="text-green-400">{(getPreviewRate() * 30).toFixed(0)} JC</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <JButton variant="ghost" onClick={() => setStep(1)} className="flex-1">
                  Voltar
                </JButton>
                <JButton 
                  onClick={handleStake} 
                  disabled={stakeMutation.isPending}
                  className="flex-1 gap-2"
                  glow
                >
                  <Lock className="h-4 w-4" />
                  {stakeMutation.isPending ? 'Processando...' : 'Fazer Stake'}
                </JButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}