import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ChevronRight, Sparkles, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import JButton from '@/components/ui/JButton';
import ActivityFeedCard from './ActivityFeedCard';
import { ActivityService } from './ActivityService';

export default function ActivityFeedWidget({ 
  userId, 
  feedType = 'public', // 'public', 'following', 'user', 'featured'
  limit = 10,
  showHeader = true,
  compact = false,
  className 
}) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ['activity-feed', feedType, userId, limit],
    queryFn: async () => {
      switch (feedType) {
        case 'following':
          return ActivityService.getFollowingFeed(userId, limit);
        case 'user':
          return ActivityService.getUserFeed(userId, limit);
        case 'featured':
          return ActivityService.getFeaturedFeed(limit);
        default:
          return ActivityService.getPublicFeed(limit);
      }
    },
    enabled: feedType !== 'following' || !!userId,
    refetchInterval: 60000, // Refresh every minute
  });

  const titles = {
    public: 'Atividade Global',
    following: 'Seguindo',
    user: 'Sua Atividade',
    featured: 'Destaques',
  };

  const icons = {
    public: Activity,
    following: Users,
    user: Activity,
    featured: Sparkles,
  };

  const TitleIcon = icons[feedType] || Activity;

  if (isLoading) {
    return (
      <GlassCard className={cn("animate-pulse", className)}>
        {showHeader && <div className="h-8 bg-white/5 rounded mb-4" />}
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 bg-white/5 rounded-lg" />
          ))}
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard className={className} padding={compact ? "sm" : "default"}>
      {showHeader && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <TitleIcon className="h-4 w-4 text-purple-400" />
            </div>
            <h3 className="font-semibold text-white">{titles[feedType]}</h3>
          </div>
          <Link to={createPageUrl('FanCommunity')}>
            <JBadge variant="outline" className="cursor-pointer hover:bg-white/5">
              Ver Todos <ChevronRight className="h-3 w-3 ml-1" />
            </JBadge>
          </Link>
        </div>
      )}

      {activities.length === 0 ? (
        <div className="text-center py-8">
          <Activity className="h-10 w-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">
            {feedType === 'following' 
              ? 'Siga pessoas para ver atividades aqui'
              : 'Nenhuma atividade ainda'}
          </p>
        </div>
      ) : (
        <div className={cn("space-y-2", compact && "space-y-1")}>
          <AnimatePresence>
            {activities.map((activity, idx) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
              >
                <ActivityFeedCard 
                  activity={activity} 
                  compact={compact}
                  showAvatar={!compact}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </GlassCard>
  );
}