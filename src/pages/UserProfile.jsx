import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  User, Trophy, Zap, Coins, Star, Calendar, TrendingUp,
  Edit2, Camera, Loader2, ExternalLink, Award, Target, ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import BadgeCard from "@/components/gamification/BadgeCard";
import ChallengeCard from "@/components/gamification/ChallengeCard";
import UserSeal, { UserSealBadge } from "@/components/ui/UserSeal";
import { calculateProgress } from "@/components/gamification/SealService";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import moment from 'moment';

export default function UserProfile() {
  const [activeTab, setActiveTab] = useState('badges');
  const queryClient = useQueryClient();

  // Fetch user data
  const { data: user, isLoading: loadingUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Fetch profile
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  // Fetch all badges
  const { data: allBadges = [] } = useQuery({
    queryKey: ['all-badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }),
  });

  // Fetch user's earned badges
  const { data: userBadges = [] } = useQuery({
    queryKey: ['user-badges', user?.email],
    queryFn: () => base44.entities.UserBadge.filter({ user_id: user?.email }),
    enabled: !!user?.email,
  });

  // Fetch active challenges
  const { data: challenges = [] } = useQuery({
    queryKey: ['active-challenges'],
    queryFn: () => base44.entities.Challenge.filter({ status: 'active' }),
  });

  // Fetch user's challenge progress
  const { data: challengeProgress = [] } = useQuery({
    queryKey: ['challenge-progress', user?.email],
    queryFn: () => base44.entities.ChallengeProgress.filter({ user_id: user?.email }),
    enabled: !!user?.email,
  });

  // Fetch activity stats
  const { data: flowExecutions = [] } = useQuery({
    queryKey: ['user-flow-executions', user?.email],
    queryFn: () => base44.entities.FlowExecution.filter({ created_by: user?.email }, '-created_date', 100),
    enabled: !!user?.email,
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['user-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 100),
    enabled: !!user?.email,
  });

  // Join challenge mutation
  const joinChallengeMutation = useMutation({
    mutationFn: async (challenge) => {
      await base44.entities.ChallengeProgress.create({
        user_id: user.email,
        challenge_id: challenge.id,
        challenge_title: challenge.title,
        current_value: 0,
        goal_value: challenge.goal_value,
      });
      await base44.entities.Challenge.update(challenge.id, {
        participants_count: (challenge.participants_count || 0) + 1
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['challenge-progress']);
      queryClient.invalidateQueries(['active-challenges']);
      toast.success('Você está participando do desafio!');
    }
  });

  // Claim reward mutation
  const claimRewardMutation = useMutation({
    mutationFn: async ({ challenge, progress }) => {
      // Update progress as claimed
      await base44.entities.ChallengeProgress.update(progress.id, { reward_claimed: true });
      
      // Give reward
      if (challenge.reward_type === 'jestcoin' && profile) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: (profile.jestcoin_balance || 0) + challenge.reward_value
        });
        await base44.entities.Transaction.create({
          user_id: user.email,
          amount: challenge.reward_value,
          type: 'earn',
          source: 'reward',
          description: `Desafio completado: ${challenge.title}`,
        });
      }
      
      // Create notification
      await base44.entities.Notification.create({
        user_id: user.email,
        type: 'system',
        title: 'Recompensa Resgatada!',
        message: `Você resgatou a recompensa do desafio "${challenge.title}"`,
        icon: 'gift',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['challenge-progress']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success('Recompensa resgatada!');
    }
  });

  // Calculate stats
  const earnedBadgeIds = new Set(userBadges.map(ub => ub.badge_id));
  const totalJestcoinEarned = transactions
    .filter(t => t.type === 'earn')
    .reduce((sum, t) => sum + (t.amount || 0), 0);
  const successfulFlows = flowExecutions.filter(f => f.status === 'completed').length;

  const stats = [
    { label: 'Emblemas', value: userBadges.length, icon: Trophy, color: 'text-amber-400' },
    { label: 'Fluxos Executados', value: successfulFlows, icon: Zap, color: 'text-blue-400' },
    { label: 'JestCoin Ganhos', value: totalJestcoinEarned, icon: Coins, color: 'text-emerald-400' },
    { label: 'Desafios Completos', value: challengeProgress.filter(p => p.is_completed).length, icon: Target, color: 'text-purple-400' },
  ];

  if (loadingUser) {
    return (
      <PageShell title="Perfil">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Meu Perfil"
      subtitle="Seus emblemas, conquistas e desafios"
    >
      {/* Profile Header */}
      <SectionBlock>
        <JCard className="overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-primary/30 via-purple-500/30 to-pink-500/30" />
          <div className="px-6 pb-6 -mt-16">
            <div className="flex flex-col md:flex-row md:items-end gap-4">
              <div className="relative">
                <div className="w-28 h-28 rounded-2xl bg-surface border-4 border-background overflow-hidden">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/20">
                      <User className="h-12 w-12 text-primary" />
                    </div>
                  )}
                </div>
                <button className="absolute bottom-0 right-0 p-2 rounded-full bg-primary text-white">
                  <Camera className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-textPrimary">
                  {profile?.display_name || user?.full_name || 'Usuário'}
                </h2>
                <p className="text-textSecondary">{user?.email}</p>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <JBadge variant={profile?.persona_type === 'artist' ? 'default' : 'outline'}>
                    {profile?.persona_type === 'artist' ? '🎵 Artista' : '🎧 Fã'}
                  </JBadge>
                  <UserSeal profile={profile} size="sm" showSealBadge={true} showOfficialBadge={true} />
                  <span className="text-sm text-textSecondary flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Membro desde {moment(user?.created_date).format('MMM YYYY')}
                  </span>
                </div>
              </div>

              {/* Seal Progress Card */}
              <Link 
                to={createPageUrl('SealProgress')}
                className="flex items-center gap-4 p-4 bg-surface rounded-xl hover:bg-surfaceAlt transition-colors group"
              >
                <div className="text-center">
                  <UserSealBadge 
                    sealType={profile?.seal_type || 'newcomer'} 
                    sealLevel={profile?.seal_level || 1}
                    size="lg"
                  />
                  <p className="text-xs text-textSecondary mt-1">{(profile?.seal_points || 0).toLocaleString()} pts</p>
                </div>
                <div className="w-px h-10 bg-borderSubtle" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-amber-400">
                    {(profile?.jestcoin_balance || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-textSecondary">JestCoin</p>
                </div>
                <ArrowRight className="h-4 w-4 text-textSecondary group-hover:text-primary transition-colors" />
              </Link>
            </div>

            {/* Featured Badges */}
            {userBadges.length > 0 && (
              <div className="mt-6">
                <p className="text-sm text-textSecondary mb-3">Emblemas em Destaque</p>
                <div className="flex gap-2">
                  {userBadges.slice(0, 5).map(ub => {
                    const badge = allBadges.find(b => b.id === ub.badge_id);
                    if (!badge) return null;
                    return (
                      <BadgeCard key={ub.id} badge={badge} earned compact />
                    );
                  })}
                  {userBadges.length > 5 && (
                    <div className="w-12 h-12 rounded-xl bg-surface border border-borderSubtle flex items-center justify-center text-textSecondary text-sm">
                      +{userBadges.length - 5}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </JCard>
      </SectionBlock>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, idx) => (
          <SlideUp key={stat.label} delay={idx * 0.05}>
            <JCard className="p-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg bg-surface`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-textPrimary">{stat.value}</p>
                  <p className="text-xs text-textSecondary">{stat.label}</p>
                </div>
              </div>
            </JCard>
          </SlideUp>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="badges" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Trophy className="h-4 w-4 mr-2" />
            Emblemas
          </TabsTrigger>
          <TabsTrigger value="challenges" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Target className="h-4 w-4 mr-2" />
            Desafios
          </TabsTrigger>
          <TabsTrigger value="activity" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <TrendingUp className="h-4 w-4 mr-2" />
            Atividade
          </TabsTrigger>
        </TabsList>

        <TabsContent value="badges">
          <div className="space-y-6">
            {/* Earned Badges */}
            <SectionBlock title="Conquistados" description={`${userBadges.length} emblemas`}>
              {userBadges.length === 0 ? (
                <JCard className="p-8 text-center">
                  <Trophy className="h-12 w-12 mx-auto mb-3 text-textSecondary opacity-50" />
                  <p className="text-textSecondary">Você ainda não conquistou nenhum emblema</p>
                  <p className="text-sm text-textSecondary mt-1">Complete desafios e ações para ganhar emblemas!</p>
                </JCard>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {userBadges.map(ub => {
                    const badge = allBadges.find(b => b.id === ub.badge_id);
                    if (!badge) return null;
                    return (
                      <SlideUp key={ub.id}>
                        <BadgeCard badge={badge} earned earnedAt={ub.earned_at} />
                      </SlideUp>
                    );
                  })}
                </div>
              )}
            </SectionBlock>

            {/* Available Badges */}
            <SectionBlock title="Disponíveis" description="Emblemas que você pode conquistar">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {allBadges
                  .filter(b => !earnedBadgeIds.has(b.id))
                  .map(badge => (
                    <SlideUp key={badge.id}>
                      <BadgeCard 
                        badge={badge} 
                        earned={false}
                        showProgress={badge.requirement_type !== 'manual'}
                        progress={0}
                        goal={badge.requirement_value || 1}
                      />
                    </SlideUp>
                  ))}
              </div>
            </SectionBlock>
          </div>
        </TabsContent>

        <TabsContent value="challenges">
          <div className="space-y-6">
            {/* Active Challenges */}
            <SectionBlock title="Desafios Ativos" description="Complete para ganhar recompensas">
              {challenges.length === 0 ? (
                <JCard className="p-8 text-center">
                  <Target className="h-12 w-12 mx-auto mb-3 text-textSecondary opacity-50" />
                  <p className="text-textSecondary">Nenhum desafio ativo no momento</p>
                </JCard>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {challenges.map(challenge => {
                    const progress = challengeProgress.find(p => p.challenge_id === challenge.id);
                    return (
                      <SlideUp key={challenge.id}>
                        <ChallengeCard
                          challenge={challenge}
                          progress={progress}
                          isJoined={!!progress}
                          onJoin={() => joinChallengeMutation.mutate(challenge)}
                          onClaimReward={() => claimRewardMutation.mutate({ challenge, progress })}
                        />
                      </SlideUp>
                    );
                  })}
                </div>
              )}
            </SectionBlock>

            {/* Completed Challenges */}
            <SectionBlock title="Completados">
              <div className="space-y-2">
                {challengeProgress
                  .filter(p => p.is_completed)
                  .map(progress => (
                    <ChallengeCard
                      key={progress.id}
                      challenge={{ title: progress.challenge_title, goal_value: progress.goal_value }}
                      progress={progress}
                      compact
                    />
                  ))}
                {challengeProgress.filter(p => p.is_completed).length === 0 && (
                  <p className="text-center text-textSecondary py-4">Nenhum desafio completado ainda</p>
                )}
              </div>
            </SectionBlock>
          </div>
        </TabsContent>

        <TabsContent value="activity">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Recent Flows */}
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-blue-400" />
                  Fluxos Recentes
                </JCardTitle>
              </JCardHeader>
              <JCardContent>
                <div className="space-y-2">
                  {flowExecutions.slice(0, 5).map(exec => (
                    <div key={exec.id} className="flex items-center justify-between p-2 rounded-lg bg-surface">
                      <div>
                        <p className="text-sm text-textPrimary">{exec.flow_title || 'Fluxo'}</p>
                        <p className="text-xs text-textSecondary">{moment(exec.created_date).fromNow()}</p>
                      </div>
                      <JBadge 
                        size="sm"
                        variant={exec.status === 'completed' ? 'success' : exec.status === 'failed' ? 'danger' : 'info'}
                      >
                        {exec.status}
                      </JBadge>
                    </div>
                  ))}
                  {flowExecutions.length === 0 && (
                    <p className="text-center text-textSecondary py-4">Nenhuma execução recente</p>
                  )}
                </div>
              </JCardContent>
            </JCard>

            {/* Recent Transactions */}
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <Coins className="h-5 w-5 text-amber-400" />
                  Transações Recentes
                </JCardTitle>
              </JCardHeader>
              <JCardContent>
                <div className="space-y-2">
                  {transactions.slice(0, 5).map(tx => (
                    <div key={tx.id} className="flex items-center justify-between p-2 rounded-lg bg-surface">
                      <div>
                        <p className="text-sm text-textPrimary">{tx.description || tx.source}</p>
                        <p className="text-xs text-textSecondary">{moment(tx.created_date).fromNow()}</p>
                      </div>
                      <span className={`font-medium ${tx.type === 'earn' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.type === 'earn' ? '+' : '-'}{tx.amount} JC
                      </span>
                    </div>
                  ))}
                  {transactions.length === 0 && (
                    <p className="text-center text-textSecondary py-4">Nenhuma transação recente</p>
                  )}
                </div>
              </JCardContent>
            </JCard>
          </div>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}