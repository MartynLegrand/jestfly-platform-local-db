/**
 * ChallengeCard - Card de challenge/quest
 * Integrado ao DB
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Target, Trophy, Coins, Sparkles, Clock, Users, Check,
  ChevronRight, Lock, Gift, Zap, Star
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow, isPast, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import questEngine from './QuestEngine';

const DIFFICULTY_CONFIG = {
  easy: { label: 'Fácil', color: 'emerald', icon: Zap },
  medium: { label: 'Médio', color: 'amber', icon: Target },
  hard: { label: 'Difícil', color: 'orange', icon: Star },
  extreme: { label: 'Extremo', color: 'red', icon: Trophy },
};

const CATEGORY_CONFIG = {
  social: { label: 'Social', icon: Users, color: 'blue' },
  purchase: { label: 'Compras', icon: Coins, color: 'emerald' },
  nft: { label: 'NFT', icon: Sparkles, color: 'purple' },
  community: { label: 'Comunidade', icon: Users, color: 'cyan' },
  referral: { label: 'Indicação', icon: Gift, color: 'pink' },
  engagement: { label: 'Engajamento', icon: Target, color: 'amber' },
  creator: { label: 'Criador', icon: Star, color: 'orange' },
  exploration: { label: 'Exploração', icon: ChevronRight, color: 'indigo' },
};

export default function ChallengeCard({
  challenge,
  userProgress,
  userId,
  onJoin,
  onUpdate,
  variant = 'default', // default, compact, detailed
  className = '',
}) {
  const [loading, setLoading] = useState(false);

  const difficulty = DIFFICULTY_CONFIG[challenge.difficulty] || DIFFICULTY_CONFIG.medium;
  const category = CATEGORY_CONFIG[challenge.category] || CATEGORY_CONFIG.engagement;
  const DifficultyIcon = difficulty.icon;
  const CategoryIcon = category.icon;

  const isJoined = !!userProgress;
  const isCompleted = userProgress?.status === 'completed';
  const progressPercent = userProgress 
    ? Math.min(100, Math.round((userProgress.current_progress / userProgress.target_progress) * 100))
    : 0;

  const startDate = challenge.start_date ? new Date(challenge.start_date) : null;
  const endDate = challenge.end_date ? new Date(challenge.end_date) : null;
  const isActive = challenge.is_active && (!endDate || isAfter(endDate, new Date()));
  const isExpired = endDate && isPast(endDate);
  const hasStarted = !startDate || isPast(startDate);

  // Join challenge
  const handleJoin = async () => {
    if (!userId || isJoined || loading) return;
    setLoading(true);
    try {
      const result = await questEngine.joinChallenge(challenge.id, userId);
      if (result.success) {
        onJoin?.(result.progress);
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Error joining challenge:', error);
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'compact') {
    return (
      <motion.div whileHover={{ scale: 1.02 }} className={className}>
        <GlassCard padding="sm" hover glow={isActive && !isCompleted} glowColor={category.color}>
          <div className="flex items-center gap-3">
            {/* Icon */}
            <div 
              className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                `bg-${category.color}-500/20`
              )}
              style={{ backgroundColor: `var(--${category.color}-500, #8B5CF6)20` }}
            >
              {challenge.icon ? (
                <span className="text-xl">{challenge.icon}</span>
              ) : (
                <CategoryIcon className={`h-5 w-5 text-${category.color}-400`} />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-medium text-sm truncate">{challenge.title}</h4>
                {isCompleted && <Check className="h-4 w-4 text-emerald-400" />}
              </div>
              
              {isJoined && !isCompleted && (
                <div className="flex items-center gap-2 mt-1">
                  <Progress value={progressPercent} className="h-1 flex-1" />
                  <span className="text-xs text-gray-500">{progressPercent}%</span>
                </div>
              )}
              
              {!isJoined && (
                <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                  {challenge.rewards?.xp > 0 && (
                    <span className="flex items-center gap-0.5">
                      <Zap className="h-3 w-3 text-purple-400" />
                      {challenge.rewards.xp}
                    </span>
                  )}
                  {challenge.rewards?.jestcoin > 0 && (
                    <span className="flex items-center gap-0.5">
                      <Coins className="h-3 w-3 text-amber-400" />
                      {challenge.rewards.jestcoin}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Action */}
            {!isJoined && isActive && hasStarted && (
              <Button size="sm" variant="outline" onClick={handleJoin} disabled={loading}>
                {loading ? '...' : 'Entrar'}
              </Button>
            )}
          </div>
        </GlassCard>
      </motion.div>
    );
  }

  // Default / Detailed variant
  return (
    <motion.div 
      whileHover={{ scale: 1.01 }} 
      className={className}
    >
      <GlassCard 
        padding="default" 
        hover 
        glow={isActive && !isCompleted} 
        glowColor={category.color}
        className={cn(
          isCompleted && "border-emerald-500/30",
          isExpired && "opacity-60"
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3">
            {/* Icon */}
            <div 
              className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center",
                `bg-${category.color}-500/20`
              )}
              style={{ backgroundColor: `var(--${category.color}-500, #8B5CF6)20` }}
            >
              {challenge.icon ? (
                <span className="text-2xl">{challenge.icon}</span>
              ) : (
                <CategoryIcon className={`h-6 w-6 text-${category.color}-400`} />
              )}
            </div>

            {/* Title + badges */}
            <div>
              <h3 className="font-semibold text-white">{challenge.title}</h3>
              <div className="flex items-center gap-2 mt-1">
                <JBadge variant={difficulty.color === 'emerald' ? 'success' : 'warning'} size="sm">
                  <DifficultyIcon className="h-3 w-3 mr-1" />
                  {difficulty.label}
                </JBadge>
                <JBadge variant="secondary" size="sm">
                  {category.label}
                </JBadge>
                {challenge.type !== 'permanent' && (
                  <JBadge variant="outline" size="sm">
                    {challenge.type}
                  </JBadge>
                )}
              </div>
            </div>
          </div>

          {/* Status */}
          {isCompleted && (
            <div className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
              <Check className="h-4 w-4" />
              <span className="text-sm font-medium">Completo</span>
            </div>
          )}
        </div>

        {/* Description */}
        <p className="text-sm text-gray-400 mb-4">
          {challenge.description || challenge.short_description}
        </p>

        {/* Progress (if joined) */}
        {isJoined && !isCompleted && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-400">Progresso</span>
              <span className="text-white font-medium">
                {userProgress.current_progress} / {userProgress.target_progress}
              </span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        )}

        {/* Rewards */}
        <div className="flex items-center gap-4 mb-4">
          <span className="text-xs text-gray-500">Recompensas:</span>
          {challenge.rewards?.xp > 0 && (
            <span className="flex items-center gap-1 text-sm">
              <Zap className="h-4 w-4 text-purple-400" />
              <span className="text-purple-300">{challenge.rewards.xp} XP</span>
            </span>
          )}
          {challenge.rewards?.jestcoin > 0 && (
            <span className="flex items-center gap-1 text-sm">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="text-amber-300">{challenge.rewards.jestcoin} JC</span>
            </span>
          )}
          {challenge.rewards?.badge_id && (
            <span className="flex items-center gap-1 text-sm">
              <Trophy className="h-4 w-4 text-cyan-400" />
              <span className="text-cyan-300">Badge</span>
            </span>
          )}
        </div>

        {/* Time / Participants */}
        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
          <div className="flex items-center gap-4">
            {endDate && !isExpired && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Termina {formatDistanceToNow(endDate, { locale: ptBR, addSuffix: true })}
              </span>
            )}
            {isExpired && (
              <span className="text-red-400">Expirado</span>
            )}
          </div>
          
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {challenge.current_completions || 0} completaram
          </span>
        </div>

        {/* Action button */}
        {!isJoined && isActive && hasStarted && (
          <Button 
            onClick={handleJoin} 
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90"
          >
            {loading ? 'Entrando...' : 'Participar do Desafio'}
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        )}

        {!hasStarted && startDate && (
          <div className="text-center text-sm text-gray-500">
            <Lock className="h-4 w-4 inline mr-1" />
            Começa {format(startDate, "dd/MM 'às' HH:mm")}
          </div>
        )}

        {isJoined && !isCompleted && (
          <div className="text-center text-sm text-gray-400">
            Continue progredindo para ganhar as recompensas!
          </div>
        )}
      </GlassCard>
    </motion.div>
  );
}