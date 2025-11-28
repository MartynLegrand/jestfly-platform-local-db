import React from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Target, Gift, Check, Clock, Zap, Heart, Share2, 
  MessageCircle, ShoppingBag, Eye, LogIn, Users
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Progress } from '@/components/ui/progress';
import { gamificationEngine } from './GamificationEngine';

const ACTION_ICONS = {
  login: LogIn,
  post: MessageCircle,
  like: Heart,
  comment: MessageCircle,
  share: Share2,
  purchase: ShoppingBag,
  visit_page: Eye,
  watch_content: Eye,
  interact_nft: Zap,
  refer_friend: Users,
};

const ACTION_COLORS = {
  login: 'text-blue-400 bg-blue-500/20',
  post: 'text-purple-400 bg-purple-500/20',
  like: 'text-pink-400 bg-pink-500/20',
  comment: 'text-emerald-400 bg-emerald-500/20',
  share: 'text-cyan-400 bg-cyan-500/20',
  purchase: 'text-amber-400 bg-amber-500/20',
  visit_page: 'text-gray-400 bg-gray-500/20',
  watch_content: 'text-indigo-400 bg-indigo-500/20',
  interact_nft: 'text-orange-400 bg-orange-500/20',
  refer_friend: 'text-green-400 bg-green-500/20',
};

export default function DailyMissionsCard({ userId, compact = false }) {
  const queryClient = useQueryClient();

  const { data: progress, isLoading } = useQuery({
    queryKey: ['daily-missions', userId],
    queryFn: () => gamificationEngine.getDailyMissions(userId),
    enabled: !!userId,
    staleTime: 30000,
  });

  const claimMutation = useMutation({
    mutationFn: (missionId) => gamificationEngine.claimMissionReward(userId, missionId),
    onSuccess: ({ rewards }) => {
      queryClient.invalidateQueries(['daily-missions']);
      queryClient.invalidateQueries(['user-level']);
      queryClient.invalidateQueries(['wallet-stats']);
      toast.success(`Recompensa resgatada! +${rewards.xp || 0} XP, +${rewards.jestcoin || 0} JC`);
    },
    onError: (err) => toast.error(err.message),
  });

  const missions = progress?.missions || [];
  const allCompleted = missions.every(m => m.status !== 'pending');
  const allClaimed = missions.every(m => m.status === 'claimed');

  if (isLoading) {
    return (
      <GlassCard className="animate-pulse">
        <div className="h-32 bg-white/5 rounded-lg" />
      </GlassCard>
    );
  }

  return (
    <GlassCard className={cn("overflow-hidden", compact && "p-3")}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-purple-500/20">
            <Target className="h-5 w-5 text-purple-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Missões Diárias</h3>
            {!compact && (
              <p className="text-xs text-gray-500">Renova em {getTimeUntilReset()}</p>
            )}
          </div>
        </div>
        <JBadge variant={allClaimed ? 'success' : allCompleted ? 'warning' : 'secondary'}>
          {missions.filter(m => m.status !== 'pending').length}/{missions.length}
        </JBadge>
      </div>

      {/* Missions List */}
      <div className="space-y-3">
        {missions.map((mission, idx) => {
          const Icon = ACTION_ICONS[mission.action] || Target;
          const colorClass = ACTION_COLORS[mission.action] || 'text-gray-400 bg-gray-500/20';
          const progress = (mission.current_count / mission.target_count) * 100;
          const isCompleted = mission.status === 'completed';
          const isClaimed = mission.status === 'claimed';

          return (
            <motion.div
              key={mission.mission_id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={cn(
                "flex items-center gap-3 p-3 rounded-xl",
                "bg-white/[0.02] border border-white/5",
                isClaimed && "opacity-60"
              )}
            >
              {/* Icon */}
              <div className={cn("p-2 rounded-lg shrink-0", colorClass.split(' ')[1])}>
                <Icon className={cn("h-4 w-4", colorClass.split(' ')[0])} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={cn(
                    "text-sm font-medium truncate",
                    isClaimed ? "text-gray-500 line-through" : "text-white"
                  )}>
                    {mission.title}
                  </p>
                </div>

                {!isClaimed && (
                  <div className="mt-1">
                    <Progress value={progress} className="h-1.5" />
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      {mission.current_count}/{mission.target_count}
                    </p>
                  </div>
                )}
              </div>

              {/* Rewards & Status */}
              <div className="shrink-0">
                {isClaimed ? (
                  <div className="flex items-center gap-1 text-emerald-400">
                    <Check className="h-4 w-4" />
                  </div>
                ) : isCompleted ? (
                  <JButton
                    size="sm"
                    onClick={() => claimMutation.mutate(mission.mission_id)}
                    disabled={claimMutation.isPending}
                    className="h-7 text-xs"
                  >
                    <Gift className="h-3 w-3 mr-1" />
                    Resgatar
                  </JButton>
                ) : (
                  <div className="flex items-center gap-1">
                    {mission.rewards?.xp > 0 && (
                      <JBadge variant="info" size="sm">+{mission.rewards.xp} XP</JBadge>
                    )}
                    {mission.rewards?.jestcoin > 0 && (
                      <JBadge variant="success" size="sm">+{mission.rewards.jestcoin} JC</JBadge>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bonus for completing all */}
      {allCompleted && !progress?.bonus_claimed && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 rounded-lg bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-amber-400" />
              <span className="text-sm text-white">Bônus: Todas completas!</span>
            </div>
            <JBadge variant="warning">+50 XP</JBadge>
          </div>
        </motion.div>
      )}
    </GlassCard>
  );
}

function getTimeUntilReset() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const diff = tomorrow - now;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
}