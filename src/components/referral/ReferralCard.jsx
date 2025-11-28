import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, Copy, Check, Share2, Gift, ChevronRight, 
  Trophy, TrendingUp, QrCode, Twitter, MessageCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Progress } from '@/components/ui/progress';
import { referralService } from './ReferralService';

const TIER_COLORS = {
  1: 'from-gray-500 to-gray-600',
  5: 'from-emerald-500 to-teal-500',
  10: 'from-blue-500 to-cyan-500',
  25: 'from-purple-500 to-pink-500',
  50: 'from-amber-500 to-orange-500',
  100: 'from-red-500 to-rose-500',
};

export default function ReferralCard({ userId, compact = false }) {
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();

  const { data: referralCode } = useQuery({
    queryKey: ['referral-code', userId],
    queryFn: () => referralService.getUserReferralCode(userId),
    enabled: !!userId,
  });

  const { data: stats } = useQuery({
    queryKey: ['referral-stats', userId],
    queryFn: () => referralService.getReferralStats(userId),
    enabled: !!userId,
  });

  const copyLink = async () => {
    if (!referralCode) return;
    await referralService.copyReferralLink(referralCode);
    setCopied(true);
    toast.success('Link copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnTwitter = () => {
    const link = referralService.getReferralLink(referralCode);
    const text = `Junte-se a mim na Jestfly! Use meu código ${referralCode} e ganhe bônus de boas-vindas. 🎵✨`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`, '_blank');
  };

  const shareOnWhatsApp = () => {
    const link = referralService.getReferralLink(referralCode);
    const text = `Junte-se a mim na Jestfly! Use meu código ${referralCode} e ganhe bônus de boas-vindas. 🎵✨ ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const currentTier = stats?.currentTier;
  const nextTier = stats?.nextTier;
  const completedCount = stats?.completedReferrals || 0;
  const progressToNext = nextTier 
    ? ((completedCount - (currentTier?.count || 0)) / (nextTier.count - (currentTier?.count || 0))) * 100 
    : 100;

  if (compact) {
    return (
      <Link to={createPageUrl('Referral')}>
        <GlassCard hover className="p-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-pink-500/20">
              <Users className="h-5 w-5 text-pink-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">{completedCount} indicações</p>
              <p className="text-xs text-gray-500">Ganhe até {currentTier?.jestcoin || 50} JC por indicação</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-500" />
          </div>
        </GlassCard>
      </Link>
    );
  }

  return (
    <GlassCard className="overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-pink-500/20">
            <Users className="h-5 w-5 text-pink-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Convide Amigos</h3>
            <p className="text-xs text-gray-500">Ganhe recompensas por cada indicação</p>
          </div>
        </div>
        <JBadge variant="success">
          +{currentTier?.jestcoin || 50} JC/indicação
        </JBadge>
      </div>

      {/* Referral Code */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 mb-4">
        <p className="text-xs text-gray-400 mb-2">Seu código de indicação</p>
        <div className="flex items-center gap-3">
          <div className="flex-1 font-mono text-2xl font-bold text-white tracking-wider">
            {referralCode || '...'}
          </div>
          <JButton 
            variant="outline" 
            size="sm" 
            onClick={copyLink}
            className="shrink-0"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </JButton>
        </div>
      </div>

      {/* Share Buttons */}
      <div className="flex gap-2 mb-4">
        <JButton 
          variant="outline" 
          className="flex-1" 
          onClick={copyLink}
        >
          <Copy className="h-4 w-4 mr-2" />
          Copiar Link
        </JButton>
        <JButton 
          variant="ghost" 
          onClick={shareOnTwitter}
          className="shrink-0"
        >
          <Twitter className="h-4 w-4" />
        </JButton>
        <JButton 
          variant="ghost" 
          onClick={shareOnWhatsApp}
          className="shrink-0"
        >
          <MessageCircle className="h-4 w-4" />
        </JButton>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
          <p className="text-xl font-bold text-white">{stats?.totalReferrals || 0}</p>
          <p className="text-[10px] text-gray-500">Total</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
          <p className="text-xl font-bold text-emerald-400">{completedCount}</p>
          <p className="text-[10px] text-gray-500">Completas</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
          <p className="text-xl font-bold text-amber-400">{stats?.totalEarned?.jestcoin || 0}</p>
          <p className="text-[10px] text-gray-500">JC Ganhos</p>
        </div>
      </div>

      {/* Tier Progress */}
      {nextTier && (
        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">Próximo nível</span>
            <span className="text-sm text-white font-medium">
              {completedCount}/{nextTier.count} indicações
            </span>
          </div>
          <Progress value={progressToNext} className="h-2 mb-2" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Atual: {currentTier?.jestcoin || 50} JC</span>
            <span className="text-emerald-400">Próximo: {nextTier.jestcoin} JC</span>
          </div>
        </div>
      )}

      {/* Rewards Info */}
      <div className="mt-4 p-3 rounded-lg bg-gradient-to-r from-amber-500/5 to-orange-500/5 border border-amber-500/10">
        <div className="flex items-center gap-2">
          <Gift className="h-4 w-4 text-amber-400" />
          <span className="text-sm text-gray-400">
            Seu amigo também ganha <span className="text-amber-400 font-semibold">{currentTier?.referredBonus || 25} JC</span> de boas-vindas!
          </span>
        </div>
      </div>
    </GlassCard>
  );
}