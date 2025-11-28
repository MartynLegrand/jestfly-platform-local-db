import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { 
  Users, Clock, Check, X, Gift, AlertCircle 
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import { referralService } from './ReferralService';

const STATUS_CONFIG = {
  pending: { 
    label: 'Pendente', 
    color: 'warning', 
    icon: Clock,
    description: 'Aguardando ação do indicado'
  },
  completed: { 
    label: 'Completo', 
    color: 'success', 
    icon: Check,
    description: 'Indicação completada'
  },
  rewarded: { 
    label: 'Recompensado', 
    color: 'info', 
    icon: Gift,
    description: 'Recompensas concedidas'
  },
  expired: { 
    label: 'Expirado', 
    color: 'secondary', 
    icon: AlertCircle,
    description: 'Prazo expirado'
  },
  cancelled: { 
    label: 'Cancelado', 
    color: 'danger', 
    icon: X,
    description: 'Indicação cancelada'
  },
};

export default function ReferralHistory({ userId, limit }) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['referral-stats', userId],
    queryFn: () => referralService.getReferralStats(userId),
    enabled: !!userId,
  });

  const referrals = limit 
    ? (stats?.referrals || []).slice(0, limit)
    : (stats?.referrals || []);

  if (isLoading) {
    return (
      <GlassCard className="animate-pulse">
        <div className="h-48 bg-white/5 rounded-lg" />
      </GlassCard>
    );
  }

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Users className="h-5 w-5 text-pink-400" />
          Histórico de Indicações
        </h3>
        <JBadge variant="outline">{stats?.totalReferrals || 0} total</JBadge>
      </div>

      {referrals.length === 0 ? (
        <div className="text-center py-8">
          <Users className="h-10 w-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">Você ainda não indicou ninguém</p>
          <p className="text-xs text-gray-600 mt-1">
            Compartilhe seu código e ganhe recompensas!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {referrals.map((referral, idx) => {
            const statusConfig = STATUS_CONFIG[referral.status] || STATUS_CONFIG.pending;
            const StatusIcon = statusConfig.icon;

            return (
              <motion.div
                key={referral.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-colors"
              >
                {/* Avatar */}
                <img
                  src={referral.referred_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${referral.referred_id}`}
                  alt={referral.referred_name}
                  className="w-10 h-10 rounded-full border border-white/10"
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {referral.referred_name || referral.referred_id.split('@')[0]}
                  </p>
                  <p className="text-xs text-gray-500">
                    {referral.created_date && formatDistanceToNow(new Date(referral.created_date), { 
                      addSuffix: true, 
                      locale: ptBR 
                    })}
                  </p>
                </div>

                {/* Status */}
                <div className="flex items-center gap-2">
                  <JBadge variant={statusConfig.color} size="sm">
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {statusConfig.label}
                  </JBadge>
                </div>

                {/* Reward */}
                {referral.referrer_reward?.claimed && (
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-400">
                      +{referral.referrer_reward.jestcoin} JC
                    </p>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}