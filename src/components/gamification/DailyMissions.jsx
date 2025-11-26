import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Zap, Gift, CheckCircle, Star, MessageSquare, Heart,
  ShoppingBag, Eye, Coins, Flame, Trophy
} from "lucide-react";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import moment from 'moment';
import { addXP, updateStreak, checkAchievements, XP_VALUES } from "./XPService";

const MISSION_ICONS = {
  post: MessageSquare,
  like: Heart,
  comment: MessageSquare,
  share: Zap,
  visit: Eye,
  claim: Gift,
  purchase: ShoppingBag,
};

export default function DailyMissions({ user, profile, compact = false }) {
  const queryClient = useQueryClient();
  const today = moment().format('YYYY-MM-DD');

  // Fetch daily missions
  const { data: missions = [] } = useQuery({
    queryKey: ['daily-missions'],
    queryFn: () => base44.entities.DailyMission.filter({ is_active: true }),
  });

  // Fetch user progress for today
  const { data: progress = [] } = useQuery({
    queryKey: ['mission-progress', user?.email, today],
    queryFn: () => base44.entities.UserMissionProgress.filter({ 
      user_id: user?.email,
      date: today
    }),
    enabled: !!user?.email,
  });

  // Fetch user level
  const { data: userLevels = [] } = useQuery({
    queryKey: ['user-level', user?.email],
    queryFn: () => base44.entities.UserLevel.filter({ user_id: user?.email }),
    enabled: !!user?.email,
  });
  const userLevel = userLevels[0];

  // Claim reward mutation
  const claimReward = useMutation({
    mutationFn: async ({ mission, missionProgress }) => {
      // Mark as claimed
      await base44.entities.UserMissionProgress.update(missionProgress.id, {
        reward_claimed: true
      });

      // Update JestCoin balance
      if (profile) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: (profile.jestcoin_balance || 0) + mission.reward_jc
        });
      }

      // Add XP using XPService
      const result = await addXP(user.email, mission.xp_reward || XP_VALUES.mission_complete, 'mission_complete');
      
      if (result.leveledUp) {
        toast.success(`Level Up! Você agora é nível ${result.newLevel}!`);
      }

      // Check for new achievements
      await checkAchievements(user.email);

      // Create transaction
      await base44.entities.Transaction.create({
        user_id: user.email,
        amount: mission.reward_jc,
        type: 'earn',
        source: 'mission',
        description: `Missão diária: ${mission.title}`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['mission-progress']);
      queryClient.invalidateQueries(['user-profile']);
      queryClient.invalidateQueries(['user-level']);
      queryClient.invalidateQueries(['user-achievements']);
      toast.success('Recompensa resgatada!');
    }
  });

  const getMissionProgress = (missionId) => {
    return progress.find(p => p.mission_id === missionId);
  };

  const completedCount = progress.filter(p => p.is_completed).length;

  if (compact) {
    return (
      <JCard className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            <span className="font-medium text-textPrimary">Missões Diárias</span>
          </div>
          <JBadge variant="success" size="sm">
            {completedCount}/{missions.length}
          </JBadge>
        </div>
        <Progress value={(completedCount / Math.max(missions.length, 1)) * 100} className="h-2" />
      </JCard>
    );
  }

  return (
    <JCard>
      <JCardHeader>
        <div className="flex items-center justify-between">
          <JCardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            Missões Diárias
          </JCardTitle>
          {userLevel && (
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-500" />
              <span className="text-sm text-textSecondary">
                {userLevel.streak_days || 0} dias
              </span>
            </div>
          )}
        </div>
      </JCardHeader>

      <div className="space-y-3">
        {missions.map(mission => {
          const missionProgress = getMissionProgress(mission.id);
          const currentCount = missionProgress?.current_count || 0;
          const isCompleted = missionProgress?.is_completed || false;
          const isClaimed = missionProgress?.reward_claimed || false;
          const progressPercent = (currentCount / mission.target_count) * 100;
          const Icon = MISSION_ICONS[mission.action_type] || Star;

          return (
            <div 
              key={mission.id}
              className={cn(
                "flex items-center gap-4 p-3 rounded-xl transition-all",
                isCompleted ? "bg-emerald-500/10" : "bg-surface"
              )}
            >
              <div className={cn(
                "p-2 rounded-lg",
                isCompleted ? "bg-emerald-500/20" : "bg-primary/10"
              )}>
                {isClaimed ? (
                  <CheckCircle className="h-5 w-5 text-emerald-400" />
                ) : (
                  <Icon className={cn(
                    "h-5 w-5",
                    isCompleted ? "text-emerald-400" : "text-primary"
                  )} />
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-textPrimary">{mission.title}</p>
                  <div className="flex items-center gap-1 text-amber-400">
                    <Coins className="h-4 w-4" />
                    <span className="text-sm font-medium">+{mission.reward_jc}</span>
                  </div>
                </div>
                <p className="text-xs text-textSecondary mt-0.5">{mission.description}</p>
                
                {!isClaimed && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs text-textSecondary mb-1">
                      <span>{currentCount}/{mission.target_count}</span>
                      <span>+{mission.xp_reward || 10} XP</span>
                    </div>
                    <Progress value={progressPercent} className="h-1.5" />
                  </div>
                )}
              </div>

              {isCompleted && !isClaimed && (
                <JButton 
                  size="sm"
                  onClick={() => claimReward.mutate({ mission, missionProgress })}
                  disabled={claimReward.isPending}
                >
                  <Gift className="h-4 w-4 mr-1" />
                  Resgatar
                </JButton>
              )}
            </div>
          );
        })}

        {missions.length === 0 && (
          <p className="text-center text-textSecondary py-4">
            Nenhuma missão disponível hoje
          </p>
        )}
      </div>

      {/* Level Progress */}
      {userLevel && (
        <div className="mt-4 pt-4 border-t border-borderSubtle">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-400" />
              <span className="font-medium text-textPrimary">Nível {userLevel.level || 1}</span>
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded uppercase font-medium",
                userLevel.tier === 'bronze' && "bg-amber-900/30 text-amber-600",
                userLevel.tier === 'silver' && "bg-slate-400/20 text-slate-400",
                userLevel.tier === 'gold' && "bg-yellow-500/20 text-yellow-500",
                userLevel.tier === 'platinum' && "bg-cyan-400/20 text-cyan-400",
                userLevel.tier === 'diamond' && "bg-purple-400/20 text-purple-400"
              )}>
                {userLevel.tier || 'bronze'}
              </span>
            </div>
            <span className="text-sm text-textSecondary">
              {userLevel.xp || 0}/{userLevel.xp_to_next || 100} XP
            </span>
          </div>
          <Progress 
            value={((userLevel.xp || 0) / (userLevel.xp_to_next || 100)) * 100} 
            className="h-2"
          />
          
          <Link 
            to={createPageUrl('Achievements')}
            className="mt-3 flex items-center justify-center gap-2 p-2 rounded-lg bg-surface hover:bg-surfaceAlt transition-colors text-textSecondary hover:text-primary"
          >
            <Trophy className="h-4 w-4" />
            <span className="text-sm font-medium">Ver Conquistas</span>
          </Link>
        </div>
      )}
    </JCard>
  );
}