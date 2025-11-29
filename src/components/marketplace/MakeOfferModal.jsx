import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DollarSign, Clock, Send } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const EXPIRY_OPTIONS = [
  { value: '1h', label: '1 hora', hours: 1 },
  { value: '6h', label: '6 horas', hours: 6 },
  { value: '24h', label: '24 horas', hours: 24 },
  { value: '3d', label: '3 dias', hours: 72 },
  { value: '7d', label: '7 dias', hours: 168 },
  { value: 'none', label: 'Sem expiração', hours: null },
];

export default function MakeOfferModal({ 
  open, 
  onClose, 
  token, 
  listing,
  userBalance = 0 
}) {
  const [amount, setAmount] = useState('');
  const [expiry, setExpiry] = useState('24h');

  const queryClient = useQueryClient();

  const offerMutation = useMutation({
    mutationFn: async () => {
      const user = await base44.auth.me();
      if (!user) throw new Error('Faça login para fazer ofertas');

      const offerAmount = parseInt(amount);
      if (!offerAmount || offerAmount <= 0) throw new Error('Valor inválido');
      if (offerAmount > userBalance) throw new Error('Saldo insuficiente');

      const expiryOption = EXPIRY_OPTIONS.find(e => e.value === expiry);
      const expiresAt = expiryOption?.hours 
        ? new Date(Date.now() + expiryOption.hours * 60 * 60 * 1000).toISOString()
        : null;

      // Create offer
      await base44.entities.NFTOffer.create({
        token_id: token.id,
        listing_id: listing?.id,
        buyer_id: user.email,
        buyer_name: user.full_name,
        amount: offerAmount,
        expires_at: expiresAt,
        status: 'pending',
      });

      // Notify seller
      await base44.entities.Notification.create({
        user_id: token.owner_id || listing?.seller_id,
        type: 'nft',
        title: 'Nova Oferta!',
        message: `${user.full_name} fez uma oferta de ${offerAmount} JC no seu NFT "${token.name}"`,
        icon: 'DollarSign',
        color: 'green',
        action_url: `/NFTMarketplace?token=${token.id}`,
      });

      return { amount: offerAmount };
    },
    onSuccess: ({ amount }) => {
      queryClient.invalidateQueries({ queryKey: ['nft-offers'] });
      toast.success(`Oferta de ${amount} JC enviada!`);
      onClose();
      setAmount('');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const suggestedPrices = listing?.price ? [
    Math.floor(listing.price * 0.8),
    Math.floor(listing.price * 0.9),
    listing.price,
  ] : [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-surface border-white/10 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-400" />
            Fazer Oferta
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Token Preview */}
          <GlassCard className="flex items-center gap-4 p-4">
            {token?.image_url && (
              <img 
                src={token.image_url} 
                alt={token.name}
                className="w-16 h-16 rounded-lg object-cover"
              />
            )}
            <div>
              <p className="font-medium text-white">{token?.name}</p>
              <p className="text-sm text-gray-400">{token?.collection}</p>
              {listing?.price && (
                <p className="text-sm text-purple-400 mt-1">
                  Preço: {listing.price.toLocaleString()} JC
                </p>
              )}
            </div>
          </GlassCard>

          {/* Amount Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Valor da Oferta</Label>
              <span className="text-xs text-gray-500">
                Saldo: {userBalance.toLocaleString()} JC
              </span>
            </div>
            <div className="relative">
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="bg-white/5 border-white/10 pr-12"
                placeholder="0"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                JC
              </span>
            </div>
          </div>

          {/* Suggested Prices */}
          {suggestedPrices.length > 0 && (
            <div className="flex gap-2">
              {suggestedPrices.map((price, idx) => (
                <button
                  key={idx}
                  onClick={() => setAmount(price.toString())}
                  className={cn(
                    "flex-1 py-2 rounded-lg text-sm font-medium transition-colors",
                    amount === price.toString()
                      ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                      : "bg-white/5 text-gray-400 hover:bg-white/10"
                  )}
                >
                  {price.toLocaleString()}
                </button>
              ))}
            </div>
          )}

          {/* Expiry */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-500" />
              Validade da Oferta
            </Label>
            <Select value={expiry} onValueChange={setExpiry}>
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPIRY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <JButton variant="secondary" onClick={onClose} className="flex-1">
              Cancelar
            </JButton>
            <JButton
              onClick={() => offerMutation.mutate()}
              disabled={offerMutation.isPending || !amount}
              className="flex-1 gap-2"
            >
              <Send className="h-4 w-4" />
              Enviar Oferta
            </JButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}