import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

import { ActivityService } from './ActivityService';

/**
 * A horizontal scrolling bar showing recent platform activity
 * Great for dashboards and landing pages
 */
export default function RecentActivityBar({ limit = 15, className }) {
  const { data: activities = [] } = useQuery({
    queryKey: ['recent-activity-bar', limit],
    queryFn: () => ActivityService.getPublicFeed(limit),
    refetchInterval: 30000,
  });

  if (activities.length === 0) return null;

  return (
    <div className={cn(
      "relative overflow-hidden py-2 bg-gradient-to-r from-purple-500/5 via-transparent to-pink-500/5",
      "border-y border-white/5",
      className
    )}>
      {/* Fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-background to-transparent z-10" />
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-background to-transparent z-10" />

      {/* Scrolling content */}
      <motion.div
        className="flex gap-6 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        {/* Duplicate for seamless loop */}
        {[...activities, ...activities].map((activity, idx) => {
          const config = ActivityService.getActionConfig(activity.action);
          
          return (
            <div
              key={`${activity.id}-${idx}`}
              className="flex items-center gap-2 text-sm"
            >
              <img
                src={activity.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.user_id}`}
                alt=""
                className="w-5 h-5 rounded-full"
              />
              <span className="text-white font-medium">{activity.user_name}</span>
              <span className="text-gray-500">{config.verb}</span>
              {activity.target_name && (
                <span className="text-purple-400">{activity.target_name}</span>
              )}
              {activity.target_user_name && (
                <span className="text-pink-400">{activity.target_user_name}</span>
              )}
              <span className="text-gray-600 text-xs">
                {formatDistanceToNow(new Date(activity.created_date), { locale: ptBR })}
              </span>
              
              {/* Separator */}
              <Sparkles className="h-3 w-3 text-purple-500/50 mx-2" />
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}