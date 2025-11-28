import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tag, Gavel, Clock, Coins, ChevronRight, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { MarketplaceService } from './MarketplaceService';

const RARITY_TEXT = {
  common: 'text-gray-400',
  uncommon: 'text-green-400',
  rare: 'text-blue-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
  mythic: 'text-red-400',
};

export default function ListNFTModal({ isOpen, onClose, userId }) {
  const [step, setStep] = useState(1);
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [listingType, setListingType] = useState('fixed');
  const [price, setPrice] = useState('');
  const [auctionDays, setAuctionDays] = useState(3);
  const queryClient = useQueryClient();

  // Get user's NFTs available for listing
  const { data: userNFTs = [], isLoading } = useQuery({
    queryKey: ['user-nfts-for-listing', userId],
    queryFn: async () => {
      const nfts = await MarketplaceService.getUserNFTs(userId);
      return nfts.filter(nft => !nft.is_listed && !nft.is_staked);
    },
    enabled: !!userId && isOpen,
  });

  // List mutation
  const listMutation = useMutation({
    mutationFn: () => MarketplaceService.createListing(
      userId, 
      selectedNFT.id, 
      parseFloat(price),
      listingType,
      listingType === 'auction' ? auctionDays : null
    ),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`${selectedNFT.name} listado com sucesso!`);
        queryClient.invalidateQueries(['marketplace-listings']);
        queryClient.invalidateQueries(['user-nfts-for-listing', userId]);
        queryClient.invalidateQueries(['user-listings', userId]);
        handleClose();
      } else {
        toast.error(result.error);
      }
    },
    onError: () => {
      toast.error('Erro ao listar NFT');
    },
  });

  const handleClose = () => {
    setStep(1);
    setSelectedNFT(null);
    setListingType('fixed');
    setPrice('');
    setAuctionDays(3);
    onClose();
  };

  const handleSelectNFT = (nft) => {
    setSelectedNFT(nft);
    setPrice(nft.price?.toString() || '100');
    setStep(2);
  };

  const handleList = () => {
    if (!price || parseFloat(price) <= 0) {
      toast.error('Insira um preço válido');
      return;
    }
    listMutation.mutate();
  };

  // Calculate fees preview
  const priceNum = parseFloat(price) || 0;
  const platformFee = priceNum * 0.025;
  const royaltyFee = priceNum * ((selectedNFT?.royalty_percentage || 5) / 100);
  const youReceive = priceNum - platformFee - royaltyFee;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Tag className="h-5 w-5 text-purple-400" />
            {step === 1 ? 'Selecione um NFT' : 'Configurar Listagem'}
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {/* Step 1: Select NFT */}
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
              ) : userNFTs.length === 0 ? (
                <div className="text-center py-12">
                  <Tag className="h-12 w-12 text-gray-700 mx-auto mb-3" />
                  <p className="text-gray-400">Nenhum NFT disponível para listar</p>
                  <p className="text-xs text-gray-600 mt-1">
                    NFTs em stake ou já listados não aparecem aqui
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {userNFTs.map((nft, idx) => (
                    <motion.button
                      key={nft.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => handleSelectNFT(nft)}
                      className="relative group overflow-hidden rounded-xl border border-white/10 hover:border-purple-500/50 transition-all text-left"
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
                        <p className={cn("text-xs", RARITY_TEXT[nft.rarity])}>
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

          {/* Step 2: Configure Listing */}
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
                  <p className={cn("text-sm", RARITY_TEXT[selectedNFT.rarity])}>
                    {selectedNFT.rarity}
                  </p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="text-xs text-gray-500 hover:text-white"
                >
                  Trocar
                </button>
              </div>

              {/* Listing Type */}
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Tipo de Venda</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setListingType('fixed')}
                    className={cn(
                      "flex items-center gap-2 p-3 rounded-xl border transition-all",
                      listingType === 'fixed'
                        ? "bg-purple-500/20 border-purple-500/50"
                        : "bg-white/[0.02] border-white/10 hover:border-white/20"
                    )}
                  >
                    <Tag className="h-5 w-5 text-purple-400" />
                    <span className="font-medium text-white">Preço Fixo</span>
                  </button>
                  <button
                    onClick={() => setListingType('auction')}
                    className={cn(
                      "flex items-center gap-2 p-3 rounded-xl border transition-all",
                      listingType === 'auction'
                        ? "bg-amber-500/20 border-amber-500/50"
                        : "bg-white/[0.02] border-white/10 hover:border-white/20"
                    )}
                  >
                    <Gavel className="h-5 w-5 text-amber-400" />
                    <span className="font-medium text-white">Leilão</span>
                  </button>
                </div>
              </div>

              {/* Price */}
              <div className="space-y-2">
                <label className="text-sm text-gray-400">
                  {listingType === 'auction' ? 'Lance Mínimo' : 'Preço'} (JestCoins)
                </label>
                <div className="relative">
                  <Coins className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-amber-400" />
                  <Input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="100"
                    className="pl-10 bg-white/5 border-white/10"
                  />
                </div>
              </div>

              {/* Auction Duration */}
              {listingType === 'auction' && (
                <div className="space-y-2">
                  <label className="text-sm text-gray-400">Duração do Leilão</label>
                  <div className="flex gap-2">
                    {[1, 3, 7, 14].map(days => (
                      <button
                        key={days}
                        onClick={() => setAuctionDays(days)}
                        className={cn(
                          "flex-1 py-2 rounded-lg border text-sm transition-all",
                          auctionDays === days
                            ? "bg-amber-500/20 border-amber-500/50 text-white"
                            : "bg-white/[0.02] border-white/10 text-gray-400 hover:border-white/20"
                        )}
                      >
                        {days} {days === 1 ? 'dia' : 'dias'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Fees Preview */}
              {priceNum > 0 && (
                <div className="p-4 rounded-xl bg-white/5 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Taxa da plataforma (2.5%)</span>
                    <span className="text-gray-300">-{platformFee.toFixed(2)} JC</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Royalty artista ({selectedNFT.royalty_percentage || 5}%)</span>
                    <span className="text-gray-300">-{royaltyFee.toFixed(2)} JC</span>
                  </div>
                  <div className="border-t border-white/10 pt-2 flex justify-between">
                    <span className="text-white font-medium">Você recebe</span>
                    <span className="text-green-400 font-bold">{youReceive.toFixed(2)} JC</span>
                  </div>
                </div>
              )}

              {/* Warning */}
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200">
                  Ao listar, seu NFT ficará disponível para compra. Você pode cancelar a listagem a qualquer momento.
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <JButton variant="ghost" onClick={() => setStep(1)} className="flex-1">
                  Voltar
                </JButton>
                <JButton 
                  onClick={handleList} 
                  disabled={listMutation.isPending || !price || parseFloat(price) <= 0}
                  className="flex-1 gap-2"
                  glow
                >
                  <Tag className="h-4 w-4" />
                  {listMutation.isPending ? 'Listando...' : 'Listar NFT'}
                </JButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}