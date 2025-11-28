import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { 
  Users, Gift, Trophy, TrendingUp, Star, Zap,
  ChevronRight, Award, Target
} from 'lucide-react';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import ReferralCard from '@/components/referral/ReferralCard';
import ReferralHistory from '@/components/referral/ReferralHistory';
import ReferralLeaderboard from '@/components/referral/ReferralLeaderboard';
import { referralService } from '@/components/referral/ReferralService';

// Tier info for display
const TIERS = [
  { count: 1, jestcoin: 50, xp: 100, referredBonus: 25, color: 'from-gray-500 to-gray-600' },
  { count: 5, jestcoin: 75, xp: 150, referredBonus: 30, color: 'from-emerald-500 to-teal-500' },
  { count: 10, jestcoin: 100, xp: 200, referredBonus: 40, color: 'from-blue-500 to-cyan-500' },
  { count: 25, jestcoin: 150, xp: 300, referredBonus: 50, color: 'from-purple-500 to-pink-500' },
  { count: 50, jestcoin: 200, xp: 400, referredBonus: 75, color: 'from-amber-500 to-orange-500' },
  { count: 100, jestcoin: 300, xp: 500, referredBonus: 100, color: 'from-red-500 to-rose-500' },
];

export default function ReferralPage() {
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: stats } = useQuery({
    queryKey: ['referral-stats', user?.email],
    queryFn: () => referralService.getReferralStats(user?.email),
    enabled: !!user?.email,
  });

  const completedCount = stats?.completedReferrals || 0;
  const currentTier = stats?.currentTier;

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Users}
          title="Programa de Indicação"
          subtitle="Convide amigos e ganhe recompensas por cada indicação"
          gradient="from-pink-500/20 via-purple-500/10 to-transparent"
          iconColor="text-pink-400"
          iconBg="bg-pink-500/20"
        />

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard padding="default" className="text-center">
            <Users className="h-6 w-6 text-pink-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{stats?.totalReferrals || 0}</p>
            <p className="text-xs text-gray-500">Total Indicados</p>
          </GlassCard>
          <GlassCard padding="default" className="text-center">
            <Target className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{completedCount}</p>
            <p className="text-xs text-gray-500">Completas</p>
          </GlassCard>
          <GlassCard padding="default" className="text-center">
            <Gift className="h-6 w-6 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{stats?.totalEarned?.jestcoin || 0}</p>
            <p className="text-xs text-gray-500">JC Ganhos</p>
          </GlassCard>
          <GlassCard padding="default" className="text-center">
            <Zap className="h-6 w-6 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{stats?.totalEarned?.xp || 0}</p>
            <p className="text-xs text-gray-500">XP Ganhos</p>
          </GlassCard>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Referral Card */}
            <ReferralCard userId={user?.email} />

            {/* Tier Progress */}
            <GlassCard>
              <div className="flex items-center gap-2 mb-6">
                <Award className="h-5 w-5 text-amber-400" />
                <h3 className="font-semibold text-white">Níveis de Recompensa</h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {TIERS.map((tier, idx) => {
                  const isActive = completedCount >= tier.count;
                  const isCurrent = currentTier?.count === tier.count;

                  return (
                    <motion.div
                      key={tier.count}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      className={cn(
                        "relative p-4 rounded-xl border transition-all",
                        isActive 
                          ? "bg-gradient-to-br from-white/[0.06] to-white/[0.02] border-white/10"
                          : "bg-white/[0.02] border-white/5 opacity-60",
                        isCurrent && "ring-2 ring-purple-500"
                      )}
                    >
                      {/* Tier badge */}
                      <div className={cn(
                        "absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                        `bg-gradient-to-br ${tier.color}`
                      )}>
                        {tier.count}
                      </div>

                      {/* Content */}
                      <div className="space-y-2">
                        <p className="text-sm text-gray-400">{tier.count}+ indicações</p>
                        <div className="flex items-center gap-1">
                          <Gift className="h-4 w-4 text-amber-400" />
                          <span className="text-lg font-bold text-white">{tier.jestcoin} JC</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Zap className="h-3 w-3 text-purple-400" />
                          <span>+{tier.xp} XP</span>
                        </div>
                      </div>

                      {/* Active check */}
                      {isActive && (
                        <div className="absolute bottom-2 right-2">
                          <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                            <Star className="h-3 w-3 text-white" />
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </GlassCard>

            {/* History */}
            <ReferralHistory userId={user?.email} />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Leaderboard */}
            <ReferralLeaderboard userId={user?.email} limit={10} />

            {/* How it works */}
            <GlassCard>
              <h3 className="font-semibold text-white mb-4">Como Funciona</h3>
              <div className="space-y-4">
                {[
                  { step: 1, title: 'Compartilhe seu código', desc: 'Envie seu código único para amigos' },
                  { step: 2, title: 'Amigo se cadastra', desc: 'Seu amigo usa o código no cadastro' },
                  { step: 3, title: 'Ambos ganham!', desc: 'Você e seu amigo recebem recompensas' },
                ].map((item) => (
                  <div key={item.step} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-purple-400">{item.step}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{item.title}</p>
                      <p className="text-xs text-gray-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Tips */}
            <GlassCard className="bg-gradient-to-br from-amber-500/5 to-orange-500/5 border-amber-500/10">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-5 w-5 text-amber-400" />
                <h3 className="font-semibold text-white">Dicas</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-400">
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>Compartilhe nas redes sociais para mais alcance</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>Quanto mais indicações, maior sua recompensa por pessoa</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>Indicações expiram em 30 dias se não completadas</span>
                </li>
              </ul>
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
}

// cn helper inline
function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}