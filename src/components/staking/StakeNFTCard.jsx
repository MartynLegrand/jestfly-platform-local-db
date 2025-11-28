import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Unlock, Coins, Clock, TrendingUp } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { StakingService } from './StakingService';

const RARITY_COLORS = {
  common: 'border-gray-500/30 from-gray-500/10',
  uncommon: 'border-green-500/30 from-green-500/10',
  rare: 'border-blue-500/30 from-blue-500/10',
  epic: 'border-purple-500/30 from-purple-500/10',
  legendary: 'border-amber-500/30 from-amber-500/10',
  mythic: 'border-red-500/30 from-red-500/10',
};

const RARITY_TEXT = {
  common: 'text-gray-400',
  uncommon: 'text-green-400',
  rare: 'text-blue-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
  mythic: 'text-red-400',
};

export default function StakeNFTCard({ 
  stake, 
  onClaim, 
  onUnstake, 
  isLoading = false,
  compact = false 
}) {
  const lockInfo = StakingService.getLockTypeInfo(stake.stake_type);
  const rarityInfo = StakingService.getRarityInfo(stake.nft_rarity);
  
  const isLocked = stake.unlock_at && new Date(stake.unlock_at) > new Date();
  const canClaim = stake.pending_rewards >= 0.01;

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
        <img
          src={stake.nft_image || `https://api.dicebear.com/7.x/shapes/svg?seed=${stake.nft_id}`}
          alt={stake.nft_name}
          className="w-12 h-12 rounded-lg object-cover"
        />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-white text-sm truncate">{stake.nft_name}</p>
          <p className="text-xs text-gray-500">{stake.effective_daily_rate.toFixed(2)} JC/dia</p>
        </div>
        <div className="text-right">
          <p className="text-amber-400 font-bold">{stake.pending_rewards?.toFixed(2) || '0.00'}</p>
          <p className="text-xs text-gray-500">pendente</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="group"
    >
      <GlassCard 
        padding="none" 
        className={cn(
          "overflow-hidden border-2 transition-all duration-300",
          RARITY_COLORS[stake.nft_rarity] || RARITY_COLORS.common,
          "bg-gradient-to-br to-transparent"
        )}
      >
        {/* Image */}
        <div className="relative aspect-square">
          <img
            src={stake.nft_image || `https://api.dicebear.com/7.x/shapes/svg?seed=${stake.nft_id}`}
            alt={stake.nft_name}
            className="w-full h-full object-cover"
          />
          
          {/* Lock overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          {/* Status badges */}
          <div className="absolute top-3 left-3 flex gap-2">
            <JBadge className={cn("gap-1", RARITY_TEXT[stake.nft_rarity])}>
              {rarityInfo.label}
            </JBadge>
            {isLocked && (
              <JBadge variant="warning" className="gap-1">
                <Lock className="h-3 w-3" />
                {lockInfo.label}
              </JBadge>
            )}
          </div>

          {/* Pending rewards */}
          {canClaim && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute top-3 right-3 px-2 py-1 rounded-full bg-amber-500 text-black text-xs font-bold flex items-center gap-1"
            >
              <Coins className="h-3 w-3" />
              {stake.pending_rewards?.toFixed(2)}
            </motion.div>
          )}

          {/* Daily rate */}
          <div className="absolute bottom-3 left-3 right-3">
            <p className="text-lg font-bold text-white truncate">{stake.nft_name}</p>
            <div className="flex items-center gap-2 mt-1">
              <TrendingUp className="h-4 w-4 text-green-400" />
              <span className="text-green-400 font-medium">{stake.effective_daily_rate.toFixed(2)} JC/dia</span>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="p-4 space-y-3">
          {/* Multipliers */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Multiplicadores</span>
            <div className="flex gap-2">
              <span className={RARITY_TEXT[stake.nft_rarity]}>{rarityInfo.multiplier}</span>
              <span className="text-gray-600">×</span>
              <span className="text-purple-400">{lockInfo.bonus}</span>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="p-2 rounded-lg bg-white/5">
              <p className="text-xs text-gray-500">Total Ganho</p>
              <p className="text-sm font-bold text-white">{(stake.total_earned || 0).toFixed(1)} JC</p>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <p className="text-xs text-gray-500">Em Stake há</p>
              <p className="text-sm font-bold text-white">
                {formatDistanceToNow(new Date(stake.started_at), { locale: ptBR })}
              </p>
            </div>
          </div>

          {/* Lock info */}
          {isLocked && (
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-center">
              <p className="text-xs text-amber-400">
                <Clock className="h-3 w-3 inline mr-1" />
                Desbloqueia em {format(new Date(stake.unlock_at), "dd/MM/yyyy")}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <JButton
              variant={canClaim ? 'default' : 'ghost'}
              size="sm"
              className="flex-1 gap-1"
              onClick={() => onClaim?.(stake.id)}
              disabled={!canClaim || isLoading}
            >
              <Coins className="h-4 w-4" />
              Coletar
            </JButton>
            <JButton
              variant="outline"
              size="sm"
              className="flex-1 gap-1"
              onClick={() => onUnstake?.(stake.id)}
              disabled={isLocked || isLoading}
            >
              <Unlock className="h-4 w-4" />
              Retirar
            </JButton>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}