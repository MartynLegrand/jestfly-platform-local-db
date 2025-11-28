import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  Bell, Trophy, Zap, Target, Gift, Coins, Users, Sparkles,
  Image, MessageCircle, UserPlus, Heart, MessageSquare, AtSign,
  Calendar, Radio, Megaphone, X, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Icon mapping
const ICON_MAP = {
  Bell, Trophy, Zap, Target, Gift, Coins, Users, Sparkles,
  Image, MessageCircle, UserPlus, Heart, MessageSquare, AtSign,
  Calendar, Radio, Megaphone,
};

// Color mapping
const COLOR_MAP = {
  gray: 'from-gray-500/20 to-gray-600/10 border-gray-500/30',
  amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/30',
  purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
  blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30',
  emerald: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30',
  green: 'from-green-500/20 to-green-600/10 border-green-500/30',
  pink: 'from-pink-500/20 to-pink-600/10 border-pink-500/30',
  cyan: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30',
  violet: 'from-violet-500/20 to-violet-600/10 border-violet-500/30',
  red: 'from-red-500/20 to-red-600/10 border-red-500/30',
  orange: 'from-orange-500/20 to-orange-600/10 border-orange-500/30',
};

const ICON_COLOR_MAP = {
  gray: 'text-gray-400',
  amber: 'text-amber-400',
  purple: 'text-purple-400',
  blue: 'text-blue-400',
  emerald: 'text-emerald-400',
  green: 'text-green-400',
  pink: 'text-pink-400',
  cyan: 'text-cyan-400',
  violet: 'text-violet-400',
  red: 'text-red-400',
  orange: 'text-orange-400',
};

export default function NotificationToast({ notification, onDismiss }) {
  const Icon = ICON_MAP[notification.icon] || Bell;
  const colorClass = COLOR_MAP[notification.color] || COLOR_MAP.gray;
  const iconColor = ICON_COLOR_MAP[notification.color] || 'text-gray-400';

  const content = (
    <motion.div
      initial={{ opacity: 0, y: -50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.9 }}
      className={cn(
        "relative flex items-start gap-3 p-4 rounded-2xl",
        "bg-gradient-to-r border backdrop-blur-xl",
        "shadow-xl shadow-black/20",
        colorClass
      )}
    >
      {/* Icon */}
      <div className={cn("p-2 rounded-xl bg-white/10")}>
        {notification.sender_avatar ? (
          <img 
            src={notification.sender_avatar} 
            alt="" 
            className="w-6 h-6 rounded-full"
          />
        ) : (
          <Icon className={cn("h-6 w-6", iconColor)} />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white">
          {notification.title}
        </p>
        <p className="text-xs text-gray-300 line-clamp-2 mt-0.5">
          {notification.message}
        </p>
        {notification.action_label && (
          <div className="flex items-center gap-1 mt-2 text-xs text-white/70">
            <span>{notification.action_label}</span>
            <ChevronRight className="h-3 w-3" />
          </div>
        )}
      </div>

      {/* Dismiss */}
      <button
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDismiss(); }}
        className="p-1 rounded-lg hover:bg-white/10 transition-colors"
      >
        <X className="h-4 w-4 text-gray-400" />
      </button>

      {/* Priority glow */}
      {notification.priority === 'urgent' && (
        <div className="absolute inset-0 rounded-2xl border-2 border-red-500/50 animate-pulse pointer-events-none" />
      )}
    </motion.div>
  );

  if (notification.action_url) {
    return (
      <Link to={createPageUrl(notification.action_url)} onClick={onDismiss}>
        {content}
      </Link>
    );
  }

  return content;
}