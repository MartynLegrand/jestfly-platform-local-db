import React from 'react';
import { motion } from "framer-motion";
import { Star, Zap, TrendingUp, Gift, Lock, Unlock } from "lucide-react";
import { cn } from "@/lib/utils";
import { LEVEL_CONFIG, getLevelConfig, getNextLevelXP } from "./XPService";

const TIER_STYLES = {
  bronze: {
    bg: "from-amber-900/30 to-orange-900/20",
    border: "border-amber-700/50",
    text: "text-amber-500",
    glow: "shadow-amber-500/20"
  },
  silver: {
    bg: "from-slate-400/20 to-slate-600/10",
    border: "border-slate-400/50",
    text: "text-slate-300",
    glow: "shadow-slate-400/20"
  },
  gold: {
    bg: "from-yellow-500/20 to-amber-600/10",
    border: "border-yellow-500/50",
    text: "text-yellow-400",
    glow: "shadow-yellow-500/30"
  },
  platinum: {
    bg: "from-cyan-400/20 to-blue-500/10",
    border: "border-cyan-400/50",
    text: "text-cyan-400",
    glow: "shadow-cyan-400/30"
  },
  diamond: {
    bg: "from-purple-400/20 to-pink-500/10",
    border: "border-purple-400/50",
    text: "text-purple-400",
    glow: "shadow-purple-400/40"
  }
};

export default function LevelProgress({ userLevel, compact = false }) {
  const level = userLevel?.level || 1;
  const totalXP = userLevel?.total_xp || 0;
  const tier = userLevel?.tier || 'bronze';
  const perks = userLevel?.perks || {};
  
  const levelConfig = getLevelConfig(level);
  const nextLevelXP = getNextLevelXP(level);
  const currentLevelXP = levelConfig.xp;
  const xpInLevel = totalXP - currentLevelXP;
  const xpNeeded = nextLevelXP - currentLevelXP;
  const progress = Math.min((xpInLevel / xpNeeded) * 100, 100);

  const tierStyle = TIER_STYLES[tier];

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg",
          "bg-gradient-to-br border",
          tierStyle.bg, tierStyle.border, tierStyle.text
        )}>
          {level}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-textSecondary uppercase tracking-wide">{tier}</span>
            <span className="text-xs text-textSecondary">{xpInLevel}/{xpNeeded} XP</span>
          </div>
          <div className="h-1.5 bg-surface rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className={cn("h-full rounded-full", tierStyle.text.replace('text', 'bg'))}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "rounded-xl p-5 bg-gradient-to-br border",
      tierStyle.bg, tierStyle.border, tierStyle.glow
    )}>
      {/* Level Badge */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center font-bold text-2xl",
            "bg-gradient-to-br border shadow-lg",
            tierStyle.bg, tierStyle.border, tierStyle.text
          )}>
            {level}
          </div>
          <div>
            <p className={cn("text-sm font-medium uppercase tracking-wider", tierStyle.text)}>
              {tier}
            </p>
            <p className="text-textPrimary font-semibold">Level {level}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-textSecondary">Total XP</p>
          <p className={cn("font-bold", tierStyle.text)}>{totalXP.toLocaleString()}</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm text-textSecondary">Próximo nível</span>
          <span className="text-sm text-textPrimary">{xpInLevel.toLocaleString()} / {xpNeeded.toLocaleString()} XP</span>
        </div>
        <div className="h-2.5 bg-background/50 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={cn(
              "h-full rounded-full bg-gradient-to-r",
              tier === 'bronze' && "from-amber-600 to-orange-500",
              tier === 'silver' && "from-slate-400 to-slate-300",
              tier === 'gold' && "from-yellow-500 to-amber-400",
              tier === 'platinum' && "from-cyan-500 to-blue-400",
              tier === 'diamond' && "from-purple-500 to-pink-400"
            )}
          />
        </div>
      </div>

      {/* Active Perks */}
      <div>
        <p className="text-xs text-textSecondary uppercase tracking-wide mb-2">Benefícios Ativos</p>
        <div className="flex flex-wrap gap-2">
          {perks.daily_bonus_multiplier > 1 && (
            <PerkBadge 
              icon={Zap} 
              label={`${perks.daily_bonus_multiplier}x Bônus`}
              active
            />
          )}
          {perks.early_access && (
            <PerkBadge icon={Unlock} label="Acesso Antecipado" active />
          )}
          {perks.exclusive_drops && (
            <PerkBadge icon={Gift} label="Drops Exclusivos" active />
          )}
          {perks.stake_bonus > 0 && (
            <PerkBadge icon={TrendingUp} label={`+${perks.stake_bonus}% Stake`} active />
          )}
          {perks.max_daily_posts && (
            <PerkBadge icon={Star} label={`${perks.max_daily_posts} Posts/dia`} active />
          )}
        </div>
      </div>
    </div>
  );
}

function PerkBadge({ icon: Icon, label, active, locked }) {
  return (
    <div className={cn(
      "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium",
      active && "bg-primary/20 text-primary border border-primary/30",
      locked && "bg-surface text-textSecondary border border-borderSubtle opacity-60"
    )}>
      <Icon className="h-3 w-3" />
      {label}
    </div>
  );
}

// Next tier preview
export function NextTierPreview({ userLevel }) {
  const currentLevel = userLevel?.level || 1;
  const currentTier = userLevel?.tier || 'bronze';
  
  // Find next tier
  const tiers = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
  const currentTierIndex = tiers.indexOf(currentTier);
  if (currentTierIndex >= tiers.length - 1) return null;

  const nextTier = tiers[currentTierIndex + 1];
  const nextTierConfig = LEVEL_CONFIG.find(c => c.tier === nextTier);
  if (!nextTierConfig) return null;

  const tierStyle = TIER_STYLES[nextTier];
  const levelsNeeded = nextTierConfig.level - currentLevel;

  return (
    <div className={cn(
      "rounded-xl p-4 bg-gradient-to-br border opacity-70 hover:opacity-100 transition-opacity",
      tierStyle.bg, tierStyle.border
    )}>
      <div className="flex items-center gap-3 mb-3">
        <Lock className={cn("h-5 w-5", tierStyle.text)} />
        <div>
          <p className="text-textSecondary text-sm">Próximo tier</p>
          <p className={cn("font-semibold uppercase", tierStyle.text)}>{nextTier}</p>
        </div>
      </div>
      <p className="text-xs text-textSecondary">
        Faltam <span className="text-textPrimary font-medium">{levelsNeeded} níveis</span> para desbloquear
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {nextTierConfig.perks.early_access && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-background/50 text-textSecondary">
            Acesso Antecipado
          </span>
        )}
        {nextTierConfig.perks.exclusive_drops && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-background/50 text-textSecondary">
            Drops Exclusivos
          </span>
        )}
        {nextTierConfig.perks.stake_bonus > 0 && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-background/50 text-textSecondary">
            +{nextTierConfig.perks.stake_bonus}% Stake
          </span>
        )}
      </div>
    </div>
  );
}