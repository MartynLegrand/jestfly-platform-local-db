import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Star, Zap, Sparkles, Award, Crown, Shield, Diamond,
  Heart, MessageCircle, UserPlus, Image, Music, ShoppingBag,
  Gift, Target, Calendar, Users, CheckCircle, Lock, ArrowRight
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";
import { UserSealBadge } from "@/components/ui/UserSeal";
import { SEAL_POINTS, SEAL_LEVELS, calculateProgress } from "@/components/gamification/SealService";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

// Ícones para cada tipo de ação
const ACTION_ICONS = {
  create_post: MessageCircle,
  upload_media: Image,
  like_post: Heart,
  comment_post: MessageCircle,
  receive_like: Heart,
  receive_comment: MessageCircle,
  follow_user: UserPlus,
  get_follower: Users,
  complete_bio: CheckCircle,
  add_avatar: Image,
  add_cover: Image,
  add_social_link: Zap,
  create_nft: Sparkles,
  buy_nft: ShoppingBag,
  sell_nft: ShoppingBag,
  stake_nft: Lock,
  complete_daily_mission: Target,
  complete_challenge: Award,
  claim_airdrop: Gift,
  daily_login: Calendar,
  streak_bonus_7days: Zap,
  streak_bonus_30days: Crown,
  invite_user: Users,
};

// Categorias de ações
const ACTION_CATEGORIES = [
  {
    name: "Conteúdo",
    icon: MessageCircle,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    actions: ['create_post', 'upload_media']
  },
  {
    name: "Interações",
    icon: Heart,
    color: "text-rose-400",
    bgColor: "bg-rose-500/10",
    actions: ['like_post', 'comment_post', 'receive_like', 'receive_comment']
  },
  {
    name: "Conexões",
    icon: Users,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    actions: ['follow_user', 'get_follower', 'invite_user']
  },
  {
    name: "Perfil",
    icon: CheckCircle,
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    actions: ['complete_bio', 'add_avatar', 'add_cover', 'add_social_link']
  },
  {
    name: "NFTs",
    icon: Sparkles,
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
    actions: ['create_nft', 'buy_nft', 'sell_nft', 'stake_nft']
  },
  {
    name: "Missões & Desafios",
    icon: Target,
    color: "text-primary",
    bgColor: "bg-primary/10",
    actions: ['complete_daily_mission', 'complete_challenge', 'claim_airdrop']
  },
  {
    name: "Streak & Bônus",
    icon: Zap,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/10",
    actions: ['daily_login', 'streak_bonus_7days', 'streak_bonus_30days']
  },
];

// Labels legíveis para ações
const ACTION_LABELS = {
  create_post: 'Criar um post',
  upload_media: 'Enviar mídia (foto/vídeo)',
  like_post: 'Curtir um post',
  comment_post: 'Comentar em um post',
  receive_like: 'Receber uma curtida',
  receive_comment: 'Receber um comentário',
  follow_user: 'Seguir um usuário',
  get_follower: 'Ganhar um seguidor',
  complete_bio: 'Completar sua bio (20+ chars)',
  add_avatar: 'Adicionar foto de perfil',
  add_cover: 'Adicionar foto de capa',
  add_social_link: 'Adicionar link social',
  create_nft: 'Criar um NFT',
  buy_nft: 'Comprar um NFT',
  sell_nft: 'Vender um NFT',
  stake_nft: 'Fazer stake de NFT',
  complete_daily_mission: 'Completar missão diária',
  complete_challenge: 'Completar um desafio',
  claim_airdrop: 'Resgatar airdrop',
  daily_login: 'Login diário',
  streak_bonus_7days: 'Streak de 7 dias',
  streak_bonus_30days: 'Streak de 30 dias',
  invite_user: 'Convidar um amigo',
};

// Ícones dos selos
const SEAL_ICONS = {
  newcomer: Star,
  active: Zap,
  engaged: Sparkles,
  contributor: Award,
  influencer: Crown,
  ambassador: Shield,
  legend: Diamond,
};

export default function SealProgress() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['seal-progress-profile'],
    queryFn: async () => {
      const user = await base44.auth.me();
      const profiles = await base44.entities.Profile.filter({ created_by: user.email });
      return profiles[0] || null;
    },
  });

  if (isLoading) {
    return (
      <PageShell title="Progresso do Selo">
        <div className="animate-pulse space-y-6">
          <div className="h-40 bg-surface rounded-xl" />
          <div className="h-60 bg-surface rounded-xl" />
        </div>
      </PageShell>
    );
  }

  const totalPoints = profile?.seal_points || 0;
  const progressData = calculateProgress(totalPoints);

  return (
    <PageShell
      title="Progresso do Selo"
      subtitle="Suba de nível e desbloqueie benefícios exclusivos"
    >
      {/* Current Level Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <JCard className="p-6 mb-8" glow>
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            {/* Seal Icon */}
            <div className={cn(
              "w-24 h-24 rounded-2xl flex items-center justify-center",
              "bg-gradient-to-br from-primary/20 to-purple-500/20 border border-primary/30"
            )}>
              {(() => {
                const Icon = SEAL_ICONS[progressData.current.type] || Star;
                return <Icon className="h-12 w-12 text-primary" />;
              })()}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold text-textPrimary">
                  {progressData.current.name}
                </h2>
                <UserSealBadge 
                  sealType={progressData.current.type} 
                  sealLevel={progressData.current.level} 
                />
              </div>
              
              <p className="text-textSecondary mb-4">
                {totalPoints.toLocaleString()} pontos acumulados
              </p>

              {/* Progress to next */}
              {progressData.next ? (
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-textSecondary">
                      Próximo: {progressData.next.name}
                    </span>
                    <span className="text-primary font-medium">
                      {progressData.pointsToNext.toLocaleString()} pts restantes
                    </span>
                  </div>
                  <Progress value={progressData.progress} className="h-3" />
                </div>
              ) : (
                <JBadge variant="success" size="lg">
                  <Diamond className="h-4 w-4 mr-2" />
                  Nível Máximo Alcançado!
                </JBadge>
              )}
            </div>
          </div>
        </JCard>
      </motion.div>

      {/* Levels Roadmap */}
      <SectionBlock 
        title="Níveis e Benefícios" 
        description="Veja o que você desbloqueia em cada nível"
      >
        <div className="grid gap-3">
          {SEAL_LEVELS.map((level, idx) => {
            const Icon = SEAL_ICONS[level.type] || Star;
            const isCurrentLevel = level.level === progressData.current.level;
            const isUnlocked = totalPoints >= level.pointsRequired;
            
            return (
              <motion.div
                key={level.level}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <JCard 
                  className={cn(
                    "p-4",
                    isCurrentLevel && "border-primary/50 bg-primary/5",
                    !isUnlocked && "opacity-50"
                  )}
                  hover={false}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center",
                      isUnlocked ? "bg-primary/10" : "bg-surface"
                    )}>
                      <Icon className={cn(
                        "h-6 w-6",
                        isUnlocked ? "text-primary" : "text-textSecondary/30"
                      )} />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-textPrimary">
                          Nível {level.level}: {level.name}
                        </span>
                        {isCurrentLevel && (
                          <JBadge variant="default" size="sm">Atual</JBadge>
                        )}
                        {isUnlocked && !isCurrentLevel && (
                          <CheckCircle className="h-4 w-4 text-emerald-400" />
                        )}
                      </div>
                      <p className="text-sm text-textSecondary">
                        {level.pointsRequired.toLocaleString()} pontos necessários
                      </p>
                    </div>
                    
                    <div className="hidden md:flex flex-wrap gap-2 max-w-xs">
                      {level.perks.map((perk, i) => (
                        <JBadge key={i} variant="outline" size="sm">
                          {perk}
                        </JBadge>
                      ))}
                    </div>
                  </div>
                  
                  {/* Mobile perks */}
                  {level.perks.length > 0 && (
                    <div className="md:hidden flex flex-wrap gap-2 mt-3 ml-16">
                      {level.perks.map((perk, i) => (
                        <JBadge key={i} variant="outline" size="sm">
                          {perk}
                        </JBadge>
                      ))}
                    </div>
                  )}
                </JCard>
              </motion.div>
            );
          })}
        </div>
      </SectionBlock>

      {/* How to Earn Points */}
      <SectionBlock 
        title="Como Ganhar Pontos" 
        description="Todas as formas de subir de nível"
        className="mt-8"
      >
        <div className="grid md:grid-cols-2 gap-6">
          {ACTION_CATEGORIES.map((category, catIdx) => (
            <motion.div
              key={category.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: catIdx * 0.1 }}
            >
              <JCard className="p-5 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className={cn("p-2 rounded-lg", category.bgColor)}>
                    <category.icon className={cn("h-5 w-5", category.color)} />
                  </div>
                  <h3 className="font-semibold text-textPrimary">{category.name}</h3>
                </div>
                
                <div className="space-y-3">
                  {category.actions.map(action => {
                    const ActionIcon = ACTION_ICONS[action] || Star;
                    const points = SEAL_POINTS[action];
                    
                    return (
                      <div 
                        key={action}
                        className="flex items-center justify-between py-2 border-b border-borderSubtle last:border-0"
                      >
                        <div className="flex items-center gap-2">
                          <ActionIcon className="h-4 w-4 text-textSecondary" />
                          <span className="text-sm text-textPrimary">
                            {ACTION_LABELS[action]}
                          </span>
                        </div>
                        <JBadge variant="success" size="sm">
                          +{points} pts
                        </JBadge>
                      </div>
                    );
                  })}
                </div>
              </JCard>
            </motion.div>
          ))}
        </div>
      </SectionBlock>

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-8"
      >
        <JCard className="p-6 bg-gradient-to-r from-primary/5 to-purple-500/5 border-primary/20">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-primary/10">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-textPrimary mb-2">
                Dica para subir mais rápido
              </h3>
              <p className="text-textSecondary text-sm">
                Complete seu perfil para ganhar até <strong className="text-primary">70 pontos</strong> imediatamente! 
                Adicione foto, bio e links sociais. Depois, mantenha um streak de logins diários para 
                acumular pontos bônus.
              </p>
            </div>
          </div>
        </JCard>
      </motion.div>
    </PageShell>
  );
}