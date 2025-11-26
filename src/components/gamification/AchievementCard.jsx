import React from 'react';
import { motion } from "framer-motion";
import { 
  Trophy, Star, Users, Coins, Flame, Target, Crown,
  Zap, Heart, MessageCircle, Disc3, Lock, Check, Gift, Share2
} from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import ShareButton from "@/components/social/ShareButton";
import moment from 'moment';

const CATEGORY_CONFIG = {
  progression: { icon: TrendingUp, color: "text-blue-400", bg: "bg-blue-500/10" },
  community: { icon: Users, color: "text-pink-400", bg: "bg-pink-500/10" },
  collector: { icon: Disc3, color: "text-purple-400", bg: "bg-purple-500/10" },
  creator: { icon: Star, color: "text-amber-400", bg: "bg-amber-500/10" },
  special: { icon: Crown, color: "text-cyan-400", bg: "bg-cyan-500/10" }
};

const TIER_STYLES = {
  bronze: { border: "border-amber-700/50", bg: "from-amber-900/20 to-orange-900/10", icon: "text-amber-600" },
  silver: { border: "border-slate-400/50", bg: "from-slate-400/10 to-slate-600/5", icon: "text-slate-400" },
  gold: { border: "border-yellow-500/50", bg: "from-yellow-500/15 to-amber-500/5", icon: "text-yellow-500" },
  platinum: { border: "border-cyan-400/50", bg: "from-cyan-400/15 to-blue-500/5", icon: "text-cyan-400" },
  diamond: { border: "border-purple-400/50", bg: "from-purple-400/15 to-pink-500/5", icon: "text-purple-400" }
};

const ICON_MAP = {
  trophy: Trophy,
  star: Star,
  users: Users,
  coins: Coins,
  flame: Flame,
  target: Target,
  crown: Crown,
  zap: Zap,
  heart: Heart,
  message: MessageCircle,
  disc: Disc3
};

import { TrendingUp } from "lucide-react";

export default function AchievementCard({ 
  achievement, 
  earned = false, 
  earnedAt = null,
  progress = 0, 
  compact = false,
  onClaim
}) {
  const categoryConfig = CATEGORY_CONFIG[achievement.category] || CATEGORY_CONFIG.progression;
  const tierStyle = TIER_STYLES[achievement.tier] || TIER_STYLES.bronze;
  const Icon = ICON_MAP[achievement.icon] || categoryConfig.icon;
  
  const progressPercent = Math.min((progress / (achievement.requirement_value || 1)) * 100, 100);
  const isSecret = achievement.is_secret && !earned;

  if (compact) {
    return (
      <div className={cn(
        "flex items-center gap-3 p-3 rounded-lg border transition-all",
        earned 
          ? `bg-gradient-to-r ${tierStyle.bg} ${tierStyle.border}` 
          : "bg-surface/30 border-borderSubtle opacity-60"
      )}>
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center",
          earned ? tierStyle.icon : "text-textSecondary",
          categoryConfig.bg
        )}>
          {isSecret ? <Lock className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm font-medium truncate",
            earned ? "text-textPrimary" : "text-textSecondary"
          )}>
            {isSecret ? "???" : achievement.name}
          </p>
          {earned && earnedAt && (
            <p className="text-xs text-textSecondary">
              {moment(earnedAt).format('DD MMM YYYY')}
            </p>
          )}
        </div>
        {earned && <Check className="h-4 w-4 text-emerald-400" />}
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: earned ? 1.02 : 1 }}
      className={cn(
        "rounded-xl border p-4 transition-all",
        earned 
          ? `bg-gradient-to-br ${tierStyle.bg} ${tierStyle.border}` 
          : "bg-surface/50 border-borderSubtle"
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center",
          earned ? `${categoryConfig.bg} ${tierStyle.icon}` : "bg-surface text-textSecondary"
        )}>
          {isSecret ? <Lock className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className={cn(
              "font-semibold truncate",
              earned ? "text-textPrimary" : "text-textSecondary"
            )}>
              {isSecret ? "Conquista Secreta" : achievement.name}
            </h4>
            <span className={cn(
              "text-[10px] px-1.5 py-0.5 rounded uppercase font-medium",
              tierStyle.bg, tierStyle.icon
            )}>
              {achievement.tier}
            </span>
          </div>
          <p className="text-sm text-textSecondary line-clamp-2 mt-0.5">
            {isSecret ? "Continue jogando para descobrir" : achievement.description}
          </p>
        </div>
      </div>

      {/* Progress or Earned Status */}
      {earned ? (
        <div className="flex items-center justify-between pt-2 border-t border-borderSubtle/50">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <Check className="h-4 w-4" />
            <span className="text-sm font-medium">Conquistado</span>
          </div>
          <div className="flex items-center gap-2">
            {earnedAt && (
              <span className="text-xs text-textSecondary">
                {moment(earnedAt).format('DD/MM/YYYY')}
              </span>
            )}
            <ShareButton
              title={`Desbloqueei "${achievement.name}" na Jestfly!`}
              description={achievement.description}
              type="achievement"
            />
          </div>
        </div>
      ) : (
        !isSecret && (
          <div className="pt-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-textSecondary">Progresso</span>
              <span className="text-xs text-textPrimary">
                {progress} / {achievement.requirement_value}
              </span>
            </div>
            <div className="h-1.5 bg-background rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                className={cn("h-full rounded-full", categoryConfig.color.replace('text', 'bg'))}
              />
            </div>
          </div>
        )
      )}

      {/* Rewards */}
      {(achievement.xp_reward || achievement.jestcoin_reward) && (
        <div className="flex items-center gap-3 mt-3 pt-3 border-t border-borderSubtle/50">
          <Gift className="h-4 w-4 text-textSecondary" />
          <div className="flex gap-2">
            {achievement.xp_reward > 0 && (
              <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                +{achievement.xp_reward} XP
              </span>
            )}
            {achievement.jestcoin_reward > 0 && (
              <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-400">
                +{achievement.jestcoin_reward} JC
              </span>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}