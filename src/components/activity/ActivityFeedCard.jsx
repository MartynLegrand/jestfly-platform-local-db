import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  UserPlus, UserMinus, LogIn, User, PenSquare, Heart, MessageCircle,
  Sparkles, ShoppingBag, DollarSign, Lock, Unlock, ShoppingCart,
  Gift, Trophy, TrendingUp, Target, CheckCircle, Users, Calendar,
  CalendarCheck, Radio, Video, Activity, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import { ActivityService } from './ActivityService';

// Icon mapping
const ICON_MAP = {
  UserPlus, UserMinus, LogIn, User, PenSquare, Heart, MessageCircle,
  Sparkles, ShoppingBag, DollarSign, Lock, Unlock, ShoppingCart,
  Gift, Trophy, TrendingUp, Target, CheckCircle, Users, Calendar,
  CalendarCheck, Radio, Video, Activity
};

// Color mapping
const COLOR_MAP = {
  emerald: 'text-emerald-400 bg-emerald-500/20',
  blue: 'text-blue-400 bg-blue-500/20',
  purple: 'text-purple-400 bg-purple-500/20',
  pink: 'text-pink-400 bg-pink-500/20',
  gray: 'text-gray-400 bg-gray-500/20',
  red: 'text-red-400 bg-red-500/20',
  violet: 'text-violet-400 bg-violet-500/20',
  amber: 'text-amber-400 bg-amber-500/20',
  green: 'text-green-400 bg-green-500/20',
  cyan: 'text-cyan-400 bg-cyan-500/20',
  orange: 'text-orange-400 bg-orange-500/20',
};

export default function ActivityFeedCard({ activity, showAvatar = true, compact = false }) {
  const config = ActivityService.getActionConfig(activity.action);
  const Icon = ICON_MAP[config.icon] || Activity;
  const colorClass = COLOR_MAP[config.color] || COLOR_MAP.gray;

  const renderContent = () => (
    <div className={cn(
      "flex items-start gap-3",
      compact ? "p-2" : "p-3"
    )}>
      {/* User Avatar */}
      {showAvatar && (
        <Link to={createPageUrl(`PublicProfile?id=${activity.user_id}`)}>
          <img
            src={activity.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.user_id}`}
            alt={activity.user_name}
            className={cn(
              "rounded-full border border-white/10 shrink-0",
              compact ? "w-8 h-8" : "w-10 h-10"
            )}
          />
        </Link>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2">
          {/* Action Icon */}
          <div className={cn(
            "rounded-lg shrink-0",
            colorClass.split(' ')[1],
            compact ? "p-1" : "p-1.5"
          )}>
            <Icon className={cn(
              colorClass.split(' ')[0],
              compact ? "h-3 w-3" : "h-4 w-4"
            )} />
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className={cn(
              "text-gray-300",
              compact ? "text-xs" : "text-sm"
            )}>
              <Link 
                to={createPageUrl(`PublicProfile?id=${activity.user_id}`)}
                className="font-semibold text-white hover:text-purple-400 transition-colors"
              >
                {activity.user_name}
              </Link>
              {' '}
              <span className="text-gray-500">{config.verb}</span>
              {' '}
              {activity.target_user_name && (
                <Link 
                  to={createPageUrl(`PublicProfile?id=${activity.target_user_id}`)}
                  className="font-semibold text-white hover:text-purple-400 transition-colors"
                >
                  {activity.target_user_name}
                </Link>
              )}
              {activity.target_name && !activity.target_user_name && (
                <span className="font-medium text-white">{activity.target_name}</span>
              )}
            </p>

            {/* Timestamp */}
            <p className={cn(
              "text-gray-600 mt-0.5",
              compact ? "text-[10px]" : "text-xs"
            )}>
              {activity.created_date && formatDistanceToNow(new Date(activity.created_date), {
                addSuffix: true,
                locale: ptBR,
              })}
            </p>
          </div>
        </div>

        {/* Target Preview (for NFTs, items, etc) */}
        {activity.target_image && !compact && (
          <div className="mt-3 flex items-center gap-3 p-2 rounded-lg bg-white/[0.03] border border-white/5">
            <img
              src={activity.target_image}
              alt={activity.target_name}
              className="w-12 h-12 rounded-lg object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{activity.target_name}</p>
              {activity.metadata?.rarity && (
                <JBadge variant="outline" size="sm" className="mt-1">
                  {activity.metadata.rarity}
                </JBadge>
              )}
            </div>
            {activity.metadata?.amount && (
              <div className="text-right">
                <p className="text-sm font-bold text-amber-400">
                  {activity.metadata.amount} JC
                </p>
              </div>
            )}
          </div>
        )}

        {/* XP/Rewards earned */}
        {activity.metadata?.xp_earned > 0 && !compact && (
          <div className="mt-2 flex items-center gap-2">
            <JBadge variant="success" size="sm">
              +{activity.metadata.xp_earned} XP
            </JBadge>
            {activity.metadata?.jestcoin_earned > 0 && (
              <JBadge variant="warning" size="sm">
                +{activity.metadata.jestcoin_earned} JC
              </JBadge>
            )}
          </div>
        )}
      </div>

      {/* Featured badge */}
      {activity.is_featured && (
        <JBadge variant="info" size="sm">
          <Sparkles className="h-3 w-3 mr-1" />
          Destaque
        </JBadge>
      )}
    </div>
  );

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="hover:bg-white/[0.03] rounded-lg transition-colors"
      >
        {renderContent()}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <GlassCard padding="none" hover>
        {renderContent()}
      </GlassCard>
    </motion.div>
  );
}