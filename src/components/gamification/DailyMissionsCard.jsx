import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { Target, CheckCircle, Coins, Zap, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Progress } from '@/components/ui/progress';

export default function DailyMissionsCard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar missões do dia
  const { data: missions = [] } = useQuery({
    queryKey: ['daily-missions'],
    queryFn: async () => {
      // Buscar todas as missões ativas
      const allMissions = await base44.entities.DailyMission.filter({ is_active: true });
      
      // Selecionar 3 aleatórias (simulando rotação diária)
      const shuffled = allMissions.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, 3);
    },
  });

  // Buscar progresso do usuário
  const { data: progress = [] } = useQuery({
    queryKey: ['mission-progress', user?.email],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      return base44.entities.UserMissionProgress.filter({
        user_id: user.email,
        date: today,
      });
    },
    enabled: !!user?.email,
  });

  // Claim mission reward
  const claimMutation = useMutation({
    mutationFn: async (mission) => {
      // Verificar se já claimou
      const missionProgress = progress.find(p => p.mission_id === mission.id);
      if (!missionProgress || missionProgress.claimed) {
        throw new Error('Missão já resgatada');
      }

      // Dar rewards
      const wallet = await base44.entities.Wallet.filter({ user_id: user.email });
      if (wallet[0]) {
        await base44.entities.Wallet.update(wallet[0].id, {
          jestcoin_balance: (wallet[0].jestcoin_balance || 0) + (mission.rewards?.jestcoin || 0),
        });
      }

      // Marcar como claimed
      await base44.entities.UserMissionProgress.update(missionProgress.id, {
        claimed: true,
        claimed_at: new Date().toISOString(),
      });

      return mission;
    },
    onSuccess: (mission) => {
      queryClient.invalidateQueries(['mission-progress']);
      queryClient.invalidateQueries(['wallet']);
      toast.success(`Coletou ${mission.rewards?.jestcoin || 0} JC + ${mission.rewards?.xp || 0} XP!`);
    },
  });

  const getMissionProgress = (mission) => {
    const missionProgress = progress.find(p => p.mission_id === mission.id);
    return {
      current: missionProgress?.current_count || 0,
      target: mission.target_count || 1,
      completed: missionProgress?.completed || false,
      claimed: missionProgress?.claimed || false,
    };
  };

  const completedCount = missions.filter(m => getMissionProgress(m).completed).length;

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-textPrimary flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-400" />
          Missões Diárias
        </h3>
        <JBadge variant="info" size="sm">
          {completedCount}/{missions.length}
        </JBadge>
      </div>

      <div className="space-y-3">
        {missions.map((mission, idx) => {
          const prog = getMissionProgress(mission);
          const progressPercent = (prog.current / prog.target) * 100;

          return (
            <motion.div
              key={mission.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={cn(
                "p-3 rounded-lg border transition-all",
                prog.completed 
                  ? "bg-emerald-500/10 border-emerald-500/30" 
                  : "bg-surface border-borderSubtle"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center text-xl shrink-0",
                  prog.completed ? "bg-emerald-500/20" : "bg-surface"
                )}>
                  {prog.completed ? '✓' : mission.icon || '🎯'}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-textPrimary">{mission.title}</h4>
                  <p className="text-xs text-textSecondary line-clamp-1">
                    {mission.description}
                  </p>
                  
                  {/* Progress */}
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-textSecondary">
                        {prog.current}/{prog.target}
                      </span>
                      <span className={cn(
                        "font-medium",
                        prog.completed ? "text-emerald-400" : "text-textSecondary"
                      )}>
                        {progressPercent.toFixed(0)}%
                      </span>
                    </div>
                    <Progress value={progressPercent} className="h-1" />
                  </div>

                  {/* Rewards */}
                  <div className="flex items-center gap-2 mt-2">
                    {mission.rewards?.jestcoin > 0 && (
                      <JBadge variant="warning" size="sm">
                        <Coins className="w-3 h-3 mr-1" />
                        {mission.rewards.jestcoin} JC
                      </JBadge>
                    )}
                    {mission.rewards?.xp > 0 && (
                      <JBadge variant="info" size="sm">
                        <Zap className="w-3 h-3 mr-1" />
                        {mission.rewards.xp} XP
                      </JBadge>
                    )}
                  </div>
                </div>

                {/* Claim button */}
                {prog.completed && !prog.claimed && (
                  <JButton
                    size="sm"
                    variant="success"
                    onClick={() => claimMutation.mutate(mission)}
                    disabled={claimMutation.isPending}
                  >
                    <CheckCircle className="w-4 h-4" />
                  </JButton>
                )}
                {prog.claimed && (
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {completedCount === missions.length && (
        <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-center">
          <p className="text-sm font-medium text-emerald-400">
            🎉 Todas as missões completadas!
          </p>
          <p className="text-xs text-emerald-300 mt-1">
            Volte amanhã para novas missões
          </p>
        </div>
      )}
    </GlassCard>
  );
}