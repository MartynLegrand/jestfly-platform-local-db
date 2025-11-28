import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Flame, Gift, Calendar, Zap, CheckCircle, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { gamificationEngine } from './GamificationEngine';

const STREAK_MILESTONES = [
  { days: 7, reward: 50, label: '1 Semana' },
  { days: 14, reward: 100, label: '2 Semanas' },
  { days: 30, reward: 250, label: '1 Mês' },
  { days: 60, reward: 500, label: '2 Meses' },
  { days: 100, reward: 1000, label: '100 Dias' },
  { days: 365, reward: 5000, label: '1 Ano' },
];

export default function StreakCard({ userId }) {
  const [showCelebration, setShowCelebration] = useState(false);
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ['user-profile-streak', userId],
    queryFn: async () => {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      return profiles[0] || null;
    },
    enabled: !!userId,
  });

  const claimDailyMutation = useMutation({
    mutationFn: () => gamificationEngine.updateLoginStreak(userId),
    onSuccess: ({ streak, isNew, bonusXP }) => {
      if (isNew) {
        queryClient.invalidateQueries(['user-profile-streak']);
        queryClient.invalidateQueries(['user-level']);
        setShowCelebration(true);
        toast.success(`Login diário! +${10 + bonusXP} XP (Streak: ${streak} dias)`);
        setTimeout(() => setShowCelebration(false), 3000);
      }
    },
  });

  const streak = profile?.login_streak || 0;
  const lastLogin = profile?.last_daily_login;
  const today = new Date().toISOString().split('T')[0];
  const canClaim = !lastLogin || lastLogin.split('T')[0] !== today;

  const nextMilestone = STREAK_MILESTONES.find(m => m.days > streak);
  const daysToMilestone = nextMilestone ? nextMilestone.days - streak : 0;

  // Generate flame size based on streak
  const flameSize = Math.min(streak * 2 + 20, 80);

  return (
    <GlassCard className="overflow-hidden relative">
      {/* Celebration overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gradient-to-br from-orange-500/20 to-amber-500/20 z-10 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              className="text-center"
            >
              <Sparkles className="h-12 w-12 text-amber-400 mx-auto mb-2" />
              <p className="text-xl font-bold text-white">Streak mantido!</p>
              <p className="text-amber-400">{streak} dias seguidos</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-orange-500/20">
            <Flame className="h-5 w-5 text-orange-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Login Streak</h3>
            <p className="text-xs text-gray-500">Mantenha seu progresso!</p>
          </div>
        </div>
        <JBadge variant={streak >= 7 ? 'warning' : 'secondary'}>
          {streak} {streak === 1 ? 'dia' : 'dias'}
        </JBadge>
      </div>

      {/* Streak Visualization */}
      <div className="flex justify-center my-6">
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ 
            scale: [1, 1.05, 1],
            transition: { repeat: Infinity, duration: 2 }
          }}
          className="relative"
        >
          <div 
            className={cn(
              "rounded-full flex items-center justify-center",
              "bg-gradient-to-br from-orange-500/30 to-red-500/30",
              "border-2 border-orange-500/50"
            )}
            style={{ width: flameSize + 40, height: flameSize + 40 }}
          >
            <Flame 
              className="text-orange-400" 
              style={{ width: flameSize, height: flameSize }}
            />
          </div>
          {/* Glow */}
          <div 
            className="absolute inset-0 rounded-full blur-2xl opacity-40 bg-orange-500 -z-10"
          />
        </motion.div>
      </div>

      {/* Week Progress */}
      <div className="flex justify-center gap-1 mb-4">
        {[0, 1, 2, 3, 4, 5, 6].map(day => {
          const isActive = day < (streak % 7) || streak >= 7;
          return (
            <motion.div
              key={day}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: day * 0.05 }}
              className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center",
                isActive 
                  ? "bg-gradient-to-br from-orange-500 to-amber-500" 
                  : "bg-white/5 border border-white/10"
              )}
            >
              {isActive ? (
                <CheckCircle className="h-4 w-4 text-white" />
              ) : (
                <span className="text-xs text-gray-600">{day + 1}</span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Next Milestone */}
      {nextMilestone && (
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="h-4 w-4 text-amber-400" />
              <span className="text-sm text-gray-400">
                {nextMilestone.label} em {daysToMilestone} dias
              </span>
            </div>
            <JBadge variant="success" size="sm">
              +{nextMilestone.reward} JC
            </JBadge>
          </div>
        </div>
      )}

      {/* Claim Button */}
      {canClaim ? (
        <JButton
          glow
          className="w-full"
          onClick={() => claimDailyMutation.mutate()}
          disabled={claimDailyMutation.isPending}
        >
          <Calendar className="h-4 w-4 mr-2" />
          {claimDailyMutation.isPending ? 'Registrando...' : 'Registrar Login Diário'}
        </JButton>
      ) : (
        <div className="text-center py-2">
          <div className="flex items-center justify-center gap-2 text-emerald-400">
            <CheckCircle className="h-4 w-4" />
            <span className="text-sm">Login de hoje registrado!</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Volte amanhã para manter seu streak
          </p>
        </div>
      )}
    </GlassCard>
  );
}