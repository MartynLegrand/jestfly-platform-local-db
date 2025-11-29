import React from 'react';
import { motion } from 'framer-motion';
import { Check, X, Clock, User } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const STATUS_CONFIG = {
  pending: { label: 'Pendente', color: 'bg-amber-500/20 text-amber-400' },
  accepted: { label: 'Aceita', color: 'bg-green-500/20 text-green-400' },
  rejected: { label: 'Rejeitada', color: 'bg-red-500/20 text-red-400' },
  expired: { label: 'Expirada', color: 'bg-gray-500/20 text-gray-400' },
};

export default function NFTOfferCard({ 
  offer, 
  isOwner = false, 
  onAccept, 
  onReject, 
  onCancel 
}) {
  const statusConfig = STATUS_CONFIG[offer.status] || STATUS_CONFIG.pending;
  const isExpired = offer.expires_at && new Date(offer.expires_at) < new Date();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <GlassCard hover className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
              <User className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="font-medium text-white">{offer.buyer_name || 'Anônimo'}</p>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Clock className="h-3 w-3" />
                {offer.expires_at 
                  ? `Expira ${format(new Date(offer.expires_at), 'dd/MM HH:mm')}`
                  : 'Sem expiração'}
              </div>
            </div>
          </div>

          <div className="text-right">
            <p className="text-lg font-bold text-white">{offer.amount?.toLocaleString()} JC</p>
            <JBadge className={statusConfig.color}>{statusConfig.label}</JBadge>
          </div>
        </div>

        {/* Actions for owner */}
        {isOwner && offer.status === 'pending' && !isExpired && (
          <div className="flex gap-2 mt-4 pt-4 border-t border-white/10">
            <JButton
              size="sm"
              variant="success"
              onClick={() => onAccept?.(offer)}
              className="flex-1 gap-1"
            >
              <Check className="h-4 w-4" />
              Aceitar
            </JButton>
            <JButton
              size="sm"
              variant="danger"
              onClick={() => onReject?.(offer)}
              className="flex-1 gap-1"
            >
              <X className="h-4 w-4" />
              Recusar
            </JButton>
          </div>
        )}

        {/* Cancel for buyer */}
        {!isOwner && offer.status === 'pending' && !isExpired && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <JButton
              size="sm"
              variant="secondary"
              onClick={() => onCancel?.(offer)}
              className="w-full"
            >
              Cancelar Oferta
            </JButton>
          </div>
        )}
      </GlassCard>
    </motion.div>
  );
}