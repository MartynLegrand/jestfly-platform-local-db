import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Trophy, Star, Lock, Check, Gift, Sparkles, 
  Image, Users, Zap, Target, ShoppingBag, Heart,
  Calendar, Award, Crown, Filter, Search
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const CATEGORY_CONFIG = {
  collector: { icon: Image, color: 'text-purple-400', bg: 'bg-purple-500/20', label: 'Colecionador' },
  social: { icon: Users, color: 'text-pink-400', bg: 'bg-pink-500/20', label: 'Social' },
  creator: { icon: Sparkles, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Criador' },
  explorer: { icon: Target, color: 'text-emerald-400', bg: 'bg-emerald-500/20', label: 'Explorador' },
  trader: { icon: ShoppingBag, color: 'text-amber-400', bg: 'bg-amber-500/20', label: 'Trader' },
  supporter: { icon: Heart, color: 'text-red-400', bg: 'bg-red-500/20', label: 'Apoiador' },
  veteran: { icon: Calendar, color: 'text-cyan-400', bg: 'bg-cyan-500/20', label: 'Veterano' },
  special: { icon: Crown, color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'Especial' },
};

const TIER_CONFIG = {
  bronze: { color: 'from-amber-700 to-amber-900', border: 'border-amber-700/50', text: 'text-amber-600' },
  silver: { color: 'from-gray-400 to-gray-600', border: 'border-gray-400/50', text: 'text-gray-400' },
  gold: { color: 'from-yellow-400 to-amber-500', border: 'border-yellow-400/50', text: 'text-yellow-400' },
  platinum: { color: 'from-cyan-300 to-cyan-500', border: 'border-cyan-400/50', text: 'text-cyan-400' },
  diamond: { color: 'from-purple-400 to-pink-500', border: 'border-purple-400/50', text: 'text-purple-400' },
};

export default function Achievements() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyUnlocked, setShowOnlyUnlocked] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState(null);

  const queryClient = useQueryClient();

  // Buscar usuário
  const { data: currentUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Buscar achievements
  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => base44.entities.Achievement.filter({ is_active: true }),
  });

  // Buscar progresso do usuário
  const { data: userAchievements = [] } = useQuery({
    queryKey: ['user-achievements', currentUser?.email],
    queryFn: () => base44.entities.UserAchievement.filter({ user_id: currentUser?.email }),
    enabled: !!currentUser,
  });

  // Mutation para resgatar recompensa
  const claimMutation = useMutation({
    mutationFn: async (userAchId) => {
      const userAch = userAchievements.find(ua => ua.id === userAchId);
      if (!userAch || userAch.is_claimed) throw new Error('Já resgatado');

      const achievement = achievements.find(a => a.id === userAch.achievement_id);
      const rewards = achievement?.rewards || {};

      // Atualizar para claimed
      await base44.entities.UserAchievement.update(userAchId, {
        is_claimed: true,
        claimed_at: new Date().toISOString()
      });

      // Conceder recompensas
      if (rewards.jestcoin > 0) {
        const profiles = await base44.entities.Profile.filter({ created_by: currentUser.email });
        if (profiles[0]) {
          await base44.entities.Profile.update(profiles[0].id, {
            jestcoin_balance: (profiles[0].jestcoin_balance || 0) + rewards.jestcoin
          });
        }
      }

      return { achievement, rewards };
    },
    onSuccess: ({ achievement, rewards }) => {
      queryClient.invalidateQueries(['user-achievements']);
      toast.success(`Recompensa resgatada! +${rewards.jestcoin || 0} JC`);
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  // Mapear achievements com progresso do usuário
  const achievementsWithProgress = achievements.map(ach => {
    const userAch = userAchievements.find(ua => ua.achievement_id === ach.id);
    return {
      ...ach,
      userProgress: userAch?.progress || 0,
      isUnlocked: userAch?.is_unlocked || false,
      isClaimed: userAch?.is_claimed || false,
      unlockedAt: userAch?.unlocked_at,
      userAchId: userAch?.id,
    };
  });

  // Filtrar
  const filteredAchievements = achievementsWithProgress.filter(ach => {
    if (selectedCategory !== 'all' && ach.category !== selectedCategory) return false;
    if (showOnlyUnlocked && !ach.isUnlocked) return false;
    if (searchQuery && !ach.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (ach.is_secret && !ach.isUnlocked) return false; // Ocultar secretos não desbloqueados
    return true;
  });

  // Estatísticas
  const stats = {
    total: achievements.length,
    unlocked: userAchievements.filter(ua => ua.is_unlocked).length,
    claimed: userAchievements.filter(ua => ua.is_claimed).length,
    points: userAchievements
      .filter(ua => ua.is_unlocked)
      .reduce((sum, ua) => {
        const ach = achievements.find(a => a.id === ua.achievement_id);
        return sum + (ach?.points || 0);
      }, 0),
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Trophy}
          title="Conquistas"
          subtitle="Desbloqueie conquistas e ganhe recompensas exclusivas"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard padding="md" className="text-center">
            <Award className="h-6 w-6 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{stats.unlocked}/{stats.total}</p>
            <p className="text-xs text-gray-500">Desbloqueadas</p>
          </GlassCard>
          <GlassCard padding="md" className="text-center">
            <Star className="h-6 w-6 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{stats.points}</p>
            <p className="text-xs text-gray-500">Pontos</p>
          </GlassCard>
          <GlassCard padding="md" className="text-center">
            <Gift className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{stats.claimed}</p>
            <p className="text-xs text-gray-500">Resgatadas</p>
          </GlassCard>
          <GlassCard padding="md" className="text-center">
            <Zap className="h-6 w-6 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">
              {stats.total > 0 ? Math.round((stats.unlocked / stats.total) * 100) : 0}%
            </p>
            <p className="text-xs text-gray-500">Progresso</p>
          </GlassCard>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar conquista..."
              className="pl-10 bg-white/5 border-white/10 text-white"
            />
          </div>

          <JButton
            variant={showOnlyUnlocked ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setShowOnlyUnlocked(!showOnlyUnlocked)}
          >
            <Check className="h-4 w-4 mr-1" />
            Só desbloqueadas
          </JButton>
        </div>

        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-white/5 border border-white/10 p-1 flex-wrap h-auto gap-1">
            <TabsTrigger 
              value="all" 
              className="data-[state=active]:bg-purple-500 rounded-lg"
            >
              Todas
            </TabsTrigger>
            {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
              <TabsTrigger 
                key={key}
                value={key}
                className="data-[state=active]:bg-purple-500 rounded-lg"
              >
                <config.icon className="h-3.5 w-3.5 mr-1" />
                {config.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Achievements Grid */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredAchievements.map((ach, index) => {
                const catConfig = CATEGORY_CONFIG[ach.category] || CATEGORY_CONFIG.explorer;
                const tierConfig = TIER_CONFIG[ach.tier] || TIER_CONFIG.bronze;
                const CatIcon = catConfig.icon;
                const progress = ach.requirements?.target 
                  ? Math.min((ach.userProgress / ach.requirements.target) * 100, 100)
                  : ach.isUnlocked ? 100 : 0;

                return (
                  <motion.div
                    key={ach.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <GlassCard
                      hover
                      onClick={() => setSelectedAchievement(ach)}
                      className={cn(
                        "relative overflow-hidden cursor-pointer",
                        ach.isUnlocked && `border ${tierConfig.border}`,
                        !ach.isUnlocked && "opacity-60"
                      )}
                    >
                      {/* Tier gradient overlay */}
                      {ach.isUnlocked && (
                        <div 
                          className={cn(
                            "absolute top-0 right-0 w-20 h-20 opacity-20",
                            `bg-gradient-to-bl ${tierConfig.color}`
                          )}
                          style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }}
                        />
                      )}

                      <div className="relative flex items-start gap-3">
                        {/* Icon */}
                        <div className={cn(
                          "relative p-3 rounded-xl shrink-0",
                          ach.isUnlocked ? catConfig.bg : "bg-gray-800"
                        )}>
                          {ach.isUnlocked ? (
                            <CatIcon className={cn("h-6 w-6", catConfig.color)} />
                          ) : (
                            <Lock className="h-6 w-6 text-gray-600" />
                          )}
                          
                          {/* Tier badge */}
                          <div className={cn(
                            "absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
                            `bg-gradient-to-br ${tierConfig.color}`
                          )}>
                            {ach.tier?.[0]?.toUpperCase()}
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className={cn(
                              "font-semibold truncate",
                              ach.isUnlocked ? "text-white" : "text-gray-500"
                            )}>
                              {ach.title}
                            </h4>
                            {ach.isUnlocked && !ach.isClaimed && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            )}
                          </div>
                          <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                            {ach.description}
                          </p>

                          {/* Progress bar */}
                          {!ach.isUnlocked && ach.requirements?.target && (
                            <div className="mt-2">
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-gray-600">Progresso</span>
                                <span className="text-gray-500">
                                  {ach.userProgress}/{ach.requirements.target}
                                </span>
                              </div>
                              <Progress value={progress} className="h-1.5" />
                            </div>
                          )}

                          {/* Rewards preview */}
                          {ach.rewards && (
                            <div className="flex items-center gap-2 mt-2">
                              {ach.rewards.xp > 0 && (
                                <JBadge variant="info" size="sm">+{ach.rewards.xp} XP</JBadge>
                              )}
                              {ach.rewards.jestcoin > 0 && (
                                <JBadge variant="success" size="sm">+{ach.rewards.jestcoin} JC</JBadge>
                              )}
                              {ach.points > 0 && (
                                <JBadge variant="secondary" size="sm">{ach.points} pts</JBadge>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Claimed check */}
                        {ach.isClaimed && (
                          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                            <Check className="h-4 w-4 text-white" />
                          </div>
                        )}
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredAchievements.length === 0 && (
          <GlassCard className="text-center py-12">
            <Trophy className="h-12 w-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500">Nenhuma conquista encontrada</p>
          </GlassCard>
        )}

        {/* Achievement Detail Modal */}
        <Dialog open={!!selectedAchievement} onOpenChange={() => setSelectedAchievement(null)}>
          <DialogContent className="bg-[#0a0a12] border-white/10 text-white max-w-md">
            {selectedAchievement && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    {(() => {
                      const catConfig = CATEGORY_CONFIG[selectedAchievement.category];
                      const CatIcon = catConfig?.icon || Trophy;
                      return (
                        <div className={cn("p-3 rounded-xl", catConfig?.bg)}>
                          <CatIcon className={cn("h-6 w-6", catConfig?.color)} />
                        </div>
                      );
                    })()}
                    <div>
                      <p className="text-lg font-bold">{selectedAchievement.title}</p>
                      <p className={cn("text-sm", TIER_CONFIG[selectedAchievement.tier]?.text)}>
                        {selectedAchievement.tier?.charAt(0).toUpperCase() + selectedAchievement.tier?.slice(1)}
                      </p>
                    </div>
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 mt-4">
                  <p className="text-gray-400">{selectedAchievement.description}</p>

                  {/* Progress */}
                  {selectedAchievement.requirements?.target && (
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-gray-500">Progresso</span>
                        <span className="text-white font-medium">
                          {selectedAchievement.userProgress}/{selectedAchievement.requirements.target}
                        </span>
                      </div>
                      <Progress 
                        value={(selectedAchievement.userProgress / selectedAchievement.requirements.target) * 100} 
                        className="h-2" 
                      />
                    </div>
                  )}

                  {/* Rewards */}
                  {selectedAchievement.rewards && (
                    <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                      <p className="text-sm font-semibold text-white mb-3">Recompensas</p>
                      <div className="space-y-2">
                        {selectedAchievement.rewards.xp > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">XP</span>
                            <span className="text-purple-400 font-bold">+{selectedAchievement.rewards.xp}</span>
                          </div>
                        )}
                        {selectedAchievement.rewards.jestcoin > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">JestCoin</span>
                            <span className="text-emerald-400 font-bold">+{selectedAchievement.rewards.jestcoin}</span>
                          </div>
                        )}
                        {selectedAchievement.rewards.seal_points > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400">Pontos de Selo</span>
                            <span className="text-blue-400 font-bold">+{selectedAchievement.rewards.seal_points}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>{selectedAchievement.unlock_count || 0} usuários desbloquearam</span>
                    <span>{selectedAchievement.points || 0} pontos</span>
                  </div>

                  {/* Claim Button */}
                  {selectedAchievement.isUnlocked && !selectedAchievement.isClaimed && (
                    <JButton
                      glow
                      className="w-full"
                      onClick={() => {
                        claimMutation.mutate(selectedAchievement.userAchId);
                        setSelectedAchievement(null);
                      }}
                      disabled={claimMutation.isPending}
                    >
                      <Gift className="h-4 w-4 mr-2" />
                      Resgatar Recompensa
                    </JButton>
                  )}

                  {selectedAchievement.isClaimed && (
                    <div className="text-center text-emerald-400 py-2">
                      <Check className="h-5 w-5 inline mr-2" />
                      Recompensa já resgatada
                    </div>
                  )}

                  {!selectedAchievement.isUnlocked && (
                    <div className="text-center text-gray-500 py-2">
                      <Lock className="h-5 w-5 inline mr-2" />
                      Continue progredindo para desbloquear
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}