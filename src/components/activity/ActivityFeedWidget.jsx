import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { 
  Activity, Heart, MessageSquare, Sparkles, ShoppingBag,
  UserPlus, Trophy, Gift, Lock, Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';
import moment from 'moment';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JAvatar from '@/components/ui/JAvatar';
import JBadge from '@/components/ui/JBadge';
import { ActivityService } from './ActivityService';

const ACTION_CONFIG = {
  follow: { icon: UserPlus, color: 'text-blue-400', label: 'seguiu' },
  post_create: { icon: MessageSquare, color: 'text-purple-400', label: 'postou' },
  post_like: { icon: Heart, color: 'text-pink-400', label: 'curtiu' },
  nft_mint: { icon: Sparkles, color: 'text-cyan-400', label: 'mintou' },
  nft_purchase: { icon: ShoppingBag, color: 'text-emerald-400', label: 'comprou' },
  nft_stake: { icon: Lock, color: 'text-purple-400', label: 'fez stake de' },
  achievement_unlock: { icon: Trophy, color: 'text-amber-400', label: 'desbloqueou' },
  airdrop_claim: { icon: Gift, color: 'text-emerald-400', label: 'resgatou' },
  booking_create: { icon: Calendar, color: 'text-cyan-400', label: 'reservou' },
};

export default function ActivityFeedWidget({ userId, limit = 10, following = false }) {
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
  }, []);

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ['activity-feed', userId, following, limit],
    queryFn: () => ActivityService.getFeed(
      userId || currentUser?.email,
      limit,
      userId ? { user_id: userId } : following ? { following: true } : {}
    ),
    enabled: !!currentUser?.email,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 bg-surface animate-pulse rounded-xl" />
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <GlassCard className="text-center py-8">
        <Activity className="w-8 h-8 text-gray-600 mx-auto mb-2" />
        <p className="text-textSecondary text-sm">Nenhuma atividade recente</p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-2">
      {activities.map((activity, idx) => (
        <ActivityItem key={activity.id} activity={activity} index={idx} />
      ))}
    </div>
  );
}

function ActivityItem({ activity, index }) {
  const config = ACTION_CONFIG[activity.action] || { 
    icon: Activity, 
    color: 'text-gray-400', 
    label: activity.action 
  };
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <GlassCard padding="sm" hover>
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <JAvatar
            src={activity.user_avatar}
            fallback={activity.user_name}
            size="sm"
          />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2">
              <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", config.color)} />
              <div className="flex-1">
                <p className="text-sm text-textPrimary">
                  <span className="font-medium">{activity.user_name}</span>
                  {' '}{config.label}{' '}
                  {activity.target_name && (
                    <span className="font-medium">{activity.target_name}</span>
                  )}
                  {activity.target_user_name && (
                    <span className="font-medium">{activity.target_user_name}</span>
                  )}
                </p>
                <p className="text-xs text-textSecondary">
                  {moment(activity.created_date).fromNow()}
                </p>
              </div>
            </div>

            {/* Metadata */}
            {activity.metadata?.amount && (
              <JBadge variant="success" size="sm" className="mt-2">
                +{activity.metadata.amount} JC
              </JBadge>
            )}
            {activity.metadata?.xp_earned && (
              <JBadge variant="info" size="sm" className="mt-2">
                +{activity.metadata.xp_earned} XP
              </JBadge>
            )}
            {activity.metadata?.rarity && (
              <JBadge variant="outline" size="sm" className="mt-2">
                {activity.metadata.rarity}
              </JBadge>
            )}
          </div>

          {/* Target image */}
          {activity.target_image && (
            <div className="w-12 h-12 rounded-lg bg-surface overflow-hidden shrink-0">
              <img src={activity.target_image} alt="" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}