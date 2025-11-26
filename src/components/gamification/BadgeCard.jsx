import React from 'react';
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import JBadge from "@/components/ui/JBadge";

const rarityConfig = {
  common: { color: 'from-gray-400 to-gray-600', glow: 'shadow-gray-500/20', label: 'Comum' },
  uncommon: { color: 'from-green-400 to-green-600', glow: 'shadow-green-500/30', label: 'Incomum' },
  rare: { color: 'from-blue-400 to-blue-600', glow: 'shadow-blue-500/40', label: 'Raro' },
  epic: { color: 'from-purple-400 to-purple-600', glow: 'shadow-purple-500/50', label: 'Épico' },
  legendary: { color: 'from-amber-400 to-orange-600', glow: 'shadow-amber-500/60', label: 'Lendário' },
};

const categoryIcons = {
  planner: '⚡',
  nft: '✨',
  store: '🛍️',
  community: '💬',
  engagement: '🔥',
  special: '🌟',
};

export default function BadgeCard({ 
  badge, 
  earned = false, 
  earnedAt,
  compact = false,
  onClick,
  showProgress,
  progress = 0,
  goal = 100,
}) {
  const rarity = rarityConfig[badge.rarity] || rarityConfig.common;

  if (compact) {
    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        className={cn(
          "relative w-12 h-12 rounded-xl flex items-center justify-center cursor-pointer transition-all",
          earned 
            ? `bg-gradient-to-br ${rarity.color} shadow-lg ${rarity.glow}` 
            : "bg-surface border border-borderSubtle opacity-40 grayscale"
        )}
        onClick={onClick}
        title={badge.name}
      >
        <span className="text-2xl">{badge.icon || categoryIcons[badge.category]}</span>
        {!earned && (
          <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
            <span className="text-lg">🔒</span>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      className={cn(
        "relative rounded-2xl p-4 transition-all cursor-pointer overflow-hidden",
        earned 
          ? `bg-gradient-to-br ${rarity.color} shadow-xl ${rarity.glow}` 
          : "bg-surface border border-borderSubtle"
      )}
      onClick={onClick}
    >
      {/* Shimmer effect for legendary */}
      {earned && badge.rarity === 'legendary' && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          animate={{ x: ['-100%', '100%'] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
        />
      )}

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center",
            earned ? "bg-white/20" : "bg-surface border border-borderSubtle"
          )}>
            {badge.image_url ? (
              <img src={badge.image_url} alt="" className="w-10 h-10 object-contain" />
            ) : (
              <span className="text-3xl">{badge.icon || categoryIcons[badge.category]}</span>
            )}
          </div>
          <JBadge 
            variant={earned ? "default" : "outline"} 
            size="sm"
            className={earned ? "bg-white/20 text-white border-white/30" : ""}
          >
            {rarity.label}
          </JBadge>
        </div>

        <h3 className={cn(
          "font-semibold mb-1",
          earned ? "text-white" : "text-textPrimary"
        )}>
          {badge.name}
        </h3>
        
        <p className={cn(
          "text-sm mb-3",
          earned ? "text-white/80" : "text-textSecondary"
        )}>
          {badge.description}
        </p>

        {/* Progress bar */}
        {showProgress && !earned && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-textSecondary">Progresso</span>
              <span className="text-textPrimary">{progress}/{goal}</span>
            </div>
            <div className="h-2 bg-backgroundAlt rounded-full overflow-hidden">
              <motion.div
                className={`h-full bg-gradient-to-r ${rarity.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((progress / goal) * 100, 100)}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}

        {/* Earned info */}
        {earned && earnedAt && (
          <p className="text-xs text-white/60 mt-2">
            Conquistado em {new Date(earnedAt).toLocaleDateString('pt-BR')}
          </p>
        )}

        {/* Reward info */}
        {badge.jestcoin_reward > 0 && !earned && (
          <div className="flex items-center gap-1 mt-2 text-xs text-amber-400">
            <span>🪙</span>
            <span>+{badge.jestcoin_reward} JC</span>
          </div>
        )}

        {/* Lock overlay */}
        {!earned && !showProgress && (
          <div className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center">
            <div className="text-center">
              <span className="text-4xl">🔒</span>
              <p className="text-sm text-white/80 mt-2">Bloqueado</p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}