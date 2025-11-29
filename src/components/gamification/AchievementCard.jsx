/**
 * AchievementCard - Card de conquista
 * Mostra status de locked/unlocked
 */

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Trophy, Lock, Check, Zap, Coins, Star, Gift,
  Sparkles
} from 'lucide-react';
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const RARITY_CONFIG = {
  common: { label: 'Comum', color: 'gray', glow: false },
  uncommon: { label: 'Incomum', color: 'green', glow: false },
  rare: { label: 'Raro', color: 'blue', glow: true },
  epic: { label: 'Épico', color: 'purple', glow: true },
  legendary: { label: 'Lendário', color: 'amber', glow: true },
};

const CATEGORY_ICONS = {
  engagement: Zap,
  nft: Sparkles,
  community: Star,
  economy: Coins,
  special: Gift,
  planner: Trophy,
};

export default function AchievementCard({
  achievement,
  unlocked = false,
  unlockedAt,
  variant = 'default', // default, compact, showcase
  onClick,
  className = '',
}) {
  const rarity = RARITY_CONFIG[achievement.rarity] || RARITY_CONFIG.common;
  const CategoryIcon = CATEGORY_ICONS[achievement.category] || Trophy;

  if (variant === 'compact') {
    return (
      <motion.div
        whileHover={{ scale: 1.02 }}
        className={cn("cursor-pointer", className)}
        onClick={onClick}
      >
        <GlassCard 
          padding="sm" 
          hover
          glow={unlocked && rarity.glow}
          glowColor={rarity.color}
          className={cn(!unlocked && "opacity-60")}
        >
          <div className="flex items-center gap-3">
            {/* Icon */}
            <div className={cn(
              "w-10 h-10 rounded-lg flex items-center justify-center relative",
              unlocked 
                ? `bg-${rarity.color}-500/20` 
                : "bg-surface"
            )}>
              {achievement.icon ? (
                <span className="text-xl">{achievement.icon}</span>
              ) : (
                <Trophy className={cn(
                  "h-5 w-5",
                  unlocked ? `text-${rarity.color}-400` : "text-gray-600"
                )} />
              )}
              
              {!unlocked && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                  <Lock className="h-4 w-4 text-gray-400" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h4 className={cn(
                "font-medium text-sm truncate",
                !unlocked && "text-gray-500"
              )}>
                {achievement.name}
              </h4>
              <p className="text-xs text-gray-500 truncate">
                {achievement.description}
              </p>
            </div>

            {/* Status */}
            {unlocked && (
              <Check className="h-5 w-5 text-emerald-400 shrink-0" />
            )}
          </div>
        </GlassCard>
      </motion.div>
    );
  }

  if (variant === 'showcase') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={className}
      >
        <GlassCard 
          padding="lg" 
          glow={rarity.glow}
          glowColor={rarity.color}
          className="text-center"
        >
          {/* Large icon */}
          <div className={cn(
            "w-20 h-20 mx-auto rounded-2xl flex items-center justify-center mb-4",
            `bg-${rarity.color}-500/20`
          )}>
            {achievement.icon ? (
              <span className="text-4xl">{achievement.icon}</span>
            ) : (
              <Trophy className={cn("h-10 w-10", `text-${rarity.color}-400`)} />
            )}
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-white mb-2">{achievement.name}</h3>

          {/* Rarity badge */}
          <JBadge 
            variant={rarity.color === 'gray' ? 'secondary' : 'default'}
            className={cn(`bg-${rarity.color}-500/20 text-${rarity.color}-400 border-${rarity.color}-500/30`)}
          >
            {rarity.label}
          </JBadge>

          {/* Description */}
          <p className="text-sm text-gray-400 mt-4">{achievement.description}</p>

          {/* Rewards */}
          {(achievement.xp_reward > 0 || achievement.jestcoin_reward > 0) && (
            <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-borderSubtle">
              {achievement.xp_reward > 0 && (
                <span className="flex items-center gap-1">
                  <Zap className="h-4 w-4 text-purple-400" />
                  <span className="text-purple-300">{achievement.xp_reward} XP</span>
                </span>
              )}
              {achievement.jestcoin_reward > 0 && (
                <span className="flex items-center gap-1">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span className="text-amber-300">{achievement.jestcoin_reward} JC</span>
                </span>
              )}
            </div>
          )}

          {/* Unlocked date */}
          {unlockedAt && (
            <p className="text-xs text-gray-500 mt-4">
              Desbloqueado em {format(new Date(unlockedAt), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          )}
        </GlassCard>
      </motion.div>
    );
  }

  // Default variant
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={cn("cursor-pointer", className)}
      onClick={onClick}
    >
      <GlassCard 
        padding="default" 
        hover
        glow={unlocked && rarity.glow}
        glowColor={rarity.color}
        className={cn(!unlocked && "opacity-70")}
      >
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center relative shrink-0",
            unlocked 
              ? `bg-${rarity.color}-500/20` 
              : "bg-surface"
          )}>
            {achievement.icon ? (
              <span className="text-2xl">{achievement.icon}</span>
            ) : (
              <CategoryIcon className={cn(
                "h-7 w-7",
                unlocked ? `text-${rarity.color}-400` : "text-gray-600"
              )} />
            )}
            
            {!unlocked && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
            )}

            {/* Unlocked check */}
            {unlocked && (
              <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                <Check className="h-3 w-3 text-white" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className={cn(
                "font-semibold truncate",
                !unlocked && "text-gray-500"
              )}>
                {achievement.is_secret && !unlocked ? '???' : achievement.name}
              </h3>
              <JBadge 
                variant="secondary" 
                size="sm"
                className={cn(`bg-${rarity.color}-500/10 text-${rarity.color}-400`)}
              >
                {rarity.label}
              </JBadge>
            </div>

            <p className={cn(
              "text-sm mb-3 line-clamp-2",
              unlocked ? "text-gray-400" : "text-gray-600"
            )}>
              {achievement.is_secret && !unlocked 
                ? 'Conquista secreta - continue explorando para desbloquear!'
                : achievement.description
              }
            </p>

            {/* Rewards */}
            <div className="flex items-center gap-3">
              {achievement.xp_reward > 0 && (
                <span className={cn(
                  "flex items-center gap-1 text-xs",
                  unlocked ? "text-purple-400" : "text-gray-600"
                )}>
                  <Zap className="h-3 w-3" />
                  {achievement.xp_reward} XP
                </span>
              )}
              {achievement.jestcoin_reward > 0 && (
                <span className={cn(
                  "flex items-center gap-1 text-xs",
                  unlocked ? "text-amber-400" : "text-gray-600"
                )}>
                  <Coins className="h-3 w-3" />
                  {achievement.jestcoin_reward} JC
                </span>
              )}
              <JBadge variant="outline" size="sm">
                {achievement.category}
              </JBadge>
            </div>

            {/* Unlocked date */}
            {unlocked && unlockedAt && (
              <p className="text-xs text-emerald-400/70 mt-2">
                ✓ Desbloqueado em {format(new Date(unlockedAt), "dd/MM/yyyy")}
              </p>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}