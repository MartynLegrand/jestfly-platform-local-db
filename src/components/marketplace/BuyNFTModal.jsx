import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { ShoppingBag, Coins, AlertTriangle, Check, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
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
import { MarketplaceService } from './MarketplaceService';
import { walletService } from '@/components/wallet/WalletService';

const RARITY_TEXT = {
  common: 'text-gray-400',
  uncommon: 'text-green-400',
  rare: 'text-blue-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
  mythic: 'text-red-400',
};

const RARITY_LABELS = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Lendário',
  mythic: 'Mítico',
};

export default function BuyNFTModal({ isOpen, onClose, listing, userId }) {
  const [purchased, setPurchased] = useState(false);
  const queryClient = useQueryClient();

  // Get user balance
  const { data: wallet } = useQuery({
    queryKey: ['user-wallet', userId],
    queryFn: () => walletService.getOrCreateWallet(userId),
    enabled: !!userId && isOpen,
  });

  const balance = wallet?.jestcoin_balance || 0;
  const hasEnough = balance >= (listing?.price || 0);

  // Buy mutation
  const buyMutation = useMutation({
    mutationFn: () => MarketplaceService.buyNFT(userId, listing.id),
    onSuccess: (result) => {
      if (result.success) {
        setPurchased(true);
        queryClient.invalidateQueries(['marketplace-listings']);
        queryClient.invalidateQueries(['user-wallet', userId]);
        queryClient.invalidateQueries(['user-nfts', userId]);
      } else {
        toast.error(result.error);
      }
    },
    onError: () => {
      toast.error('Erro ao comprar NFT');
    },
  });

  const handleClose = () => {
    setPurchased(false);
    onClose();
  };

  if (!listing) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-surface border-borderSubtle max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            {purchased ? (
              <>
                <Check className="h-5 w-5 text-green-400" />
                Compra Realizada!
              </>
            ) : (
              <>
                <ShoppingBag className="h-5 w-5 text-purple-400" />
                Confirmar Compra
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        {purchased ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="w-32 h-32 mx-auto mb-4 relative"
            >
              <img
                src={listing.token_image}
                alt={listing.token_name}
                className="w-full h-full rounded-2xl object-cover"
              />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.4 }}
                className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-green-500 flex items-center justify-center"
              >
                <Check className="h-6 w-6 text-white" />
              </motion.div>
            </motion.div>

            <h3 className="text-xl font-bold text-white mb-2">
              {listing.token_name} é seu!
            </h3>
            <p className="text-gray-400 mb-6">
              O NFT foi transferido para sua coleção
            </p>

            <div className="flex gap-2">
              <JButton variant="ghost" onClick={handleClose} className="flex-1">
                Fechar
              </JButton>
              <JButton onClick={handleClose} className="flex-1" glow>
                Ver Minha Coleção
              </JButton>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {/* NFT Preview */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-white/5">
              <img
                src={listing.token_image || `https://api.dicebear.com/7.x/shapes/svg?seed=${listing.token_id}`}
                alt={listing.token_name}
                className="w-20 h-20 rounded-xl object-cover"
              />
              <div className="flex-1">
                <h4 className="font-semibold text-white">{listing.token_name}</h4>
                {listing.collection_name && (
                  <p className="text-xs text-gray-500">{listing.collection_name}</p>
                )}
                <JBadge className={cn("mt-2", RARITY_TEXT[listing.token_rarity])}>
                  {RARITY_LABELS[listing.token_rarity]}
                </JBadge>
              </div>
            </div>

            {/* Price Details */}
            <div className="p-4 rounded-xl bg-white/5 space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Preço</span>
                <span className="text-white font-bold flex items-center gap-1">
                  <Coins className="h-4 w-4 text-amber-400" />
                  {listing.price.toLocaleString()} JC
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Seu saldo</span>
                <span className={hasEnough ? 'text-green-400' : 'text-red-400'}>
                  {balance.toLocaleString()} JC
                </span>
              </div>
              {hasEnough && (
                <div className="flex justify-between text-sm border-t border-white/10 pt-2">
                  <span className="text-gray-500">Saldo após compra</span>
                  <span className="text-white">
                    {(balance - listing.price).toLocaleString()} JC
                  </span>
                </div>
              )}
            </div>

            {/* Warning if not enough balance */}
            {!hasEnough && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-red-200 font-medium">Saldo insuficiente</p>
                  <p className="text-xs text-red-300/70">
                    Você precisa de mais {(listing.price - balance).toLocaleString()} JC
                  </p>
                </div>
              </div>
            )}

            {/* Seller info */}
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span>Vendido por</span>
              <span className="text-white">{listing.seller_name}</span>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <JButton variant="ghost" onClick={handleClose} className="flex-1">
                Cancelar
              </JButton>
              <JButton 
                onClick={() => buyMutation.mutate()} 
                disabled={!hasEnough || buyMutation.isPending}
                className="flex-1 gap-2"
                glow
              >
                <Sparkles className="h-4 w-4" />
                {buyMutation.isPending ? 'Comprando...' : 'Confirmar Compra'}
              </JButton>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}