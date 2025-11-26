import React from 'react';
import { motion } from "framer-motion";
import { Clock, Trophy, Users, Zap, Check, Gift } from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import moment from 'moment';

const categoryConfig = {
  planner: { icon: '⚡', color: 'from-blue-500 to-cyan-500', label: 'Planner' },
  nft: { icon: '✨', color: 'from-purple-500 to-pink-500', label: 'NFT' },
  store: { icon: '🛍️', color: 'from-amber-500 to-orange-500', label: 'Loja' },
  community: { icon: '💬', color: 'from-green-500 to-emerald-500', label: 'Comunidade' },
  engagement: { icon: '🔥', color: 'from-red-500 to-orange-500', label: 'Engajamento' },
};

const goalTypeLabels = {
  flow_runs: 'execuções de fluxo',
  flow_create: 'fluxos criados',
  nft_create: 'NFTs criados',
  nft_sell: 'NFTs vendidos',
  post_create: 'posts criados',
  jestcoin_earn: 'JestCoin ganhos',
  purchases: 'compras',
};

export default function ChallengeCard({ 
  challenge, 
  progress,
  onJoin,
  onClaimReward,
  isJoined = false,
  compact = false,
}) {
  const config = categoryConfig[challenge.category] || categoryConfig.engagement;
  const progressValue = progress?.current_value || 0;
  const goalValue = challenge.goal_value || 1;
  const percentage = Math.min((progressValue / goalValue) * 100, 100);
  const isCompleted = progress?.is_completed;
  const canClaim = isCompleted && !progress?.reward_claimed;
  
  const timeLeft = challenge.end_date 
    ? moment(challenge.end_date).fromNow(true)
    : null;

  const isActive = challenge.status === 'active';
  const isEnded = challenge.status === 'ended';

  if (compact) {
    return (
      <div className={cn(
        "p-3 rounded-xl border transition-all",
        isCompleted ? "bg-emerald-500/10 border-emerald-500/30" : "bg-surface border-borderSubtle"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{config.icon}</span>
            <div>
              <p className="font-medium text-sm text-textPrimary">{challenge.title}</p>
              <p className="text-xs text-textSecondary">{progressValue}/{goalValue}</p>
            </div>
          </div>
          {isCompleted ? (
            <Check className="h-5 w-5 text-emerald-400" />
          ) : (
            <div className="w-16 h-2 bg-backgroundAlt rounded-full overflow-hidden">
              <div 
                className={`h-full bg-gradient-to-r ${config.color}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="relative"
    >
      <JCard className={cn(
        "overflow-hidden",
        isCompleted && "ring-2 ring-emerald-500/50"
      )}>
        {/* Header gradient */}
        <div className={`h-2 bg-gradient-to-r ${config.color}`} />
        
        <div className="p-5">
          {/* Top row */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${config.color} flex items-center justify-center`}>
                <span className="text-2xl">{config.icon}</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <JBadge size="sm" variant="outline">{config.label}</JBadge>
                  <JBadge size="sm" variant={challenge.type === 'weekly' ? 'info' : 'warning'}>
                    {challenge.type === 'weekly' ? 'Semanal' : challenge.type === 'monthly' ? 'Mensal' : 'Especial'}
                  </JBadge>
                </div>
                <h3 className="font-semibold text-textPrimary mt-1">{challenge.title}</h3>
              </div>
            </div>
            
            {isCompleted && (
              <div className="p-2 rounded-full bg-emerald-500/20">
                <Trophy className="h-5 w-5 text-emerald-400" />
              </div>
            )}
          </div>

          {/* Description */}
          <p className="text-sm text-textSecondary mb-4">{challenge.description}</p>

          {/* Goal */}
          <div className="bg-surface/50 rounded-xl p-3 mb-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-textSecondary flex items-center gap-1">
                <Zap className="h-4 w-4" />
                Meta: {goalValue} {goalTypeLabels[challenge.goal_type]}
              </span>
              <span className="font-medium text-textPrimary">{progressValue}/{goalValue}</span>
            </div>
            <div className="h-3 bg-backgroundAlt rounded-full overflow-hidden">
              <motion.div
                className={`h-full bg-gradient-to-r ${config.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* Reward */}
          <div className="flex items-center justify-between p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 mb-4">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-amber-400" />
              <span className="text-sm text-amber-300">Recompensa</span>
            </div>
            <span className="font-semibold text-amber-400">
              {challenge.reward_type === 'jestcoin' && `${challenge.reward_value} JC`}
              {challenge.reward_type === 'badge' && '🏆 Emblema'}
              {challenge.reward_type === 'nft' && '✨ NFT'}
            </span>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-textSecondary">
              {timeLeft && isActive && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeLeft} restantes
                </span>
              )}
              {challenge.participants_count > 0 && (
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {challenge.participants_count} participantes
                </span>
              )}
            </div>

            {canClaim ? (
              <JButton size="sm" onClick={onClaimReward} glow>
                <Gift className="h-4 w-4 mr-1" />
                Resgatar
              </JButton>
            ) : isCompleted ? (
              <JBadge variant="success">Completo ✓</JBadge>
            ) : isJoined ? (
              <JBadge variant="info">Participando</JBadge>
            ) : isActive ? (
              <JButton size="sm" onClick={onJoin}>
                Participar
              </JButton>
            ) : isEnded ? (
              <JBadge variant="outline">Encerrado</JBadge>
            ) : (
              <JBadge variant="outline">Em breve</JBadge>
            )}
          </div>
        </div>
      </JCard>
    </motion.div>
  );
}