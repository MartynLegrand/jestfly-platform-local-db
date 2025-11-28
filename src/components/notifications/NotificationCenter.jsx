import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Bell, Trophy, Zap, Target, Gift, Coins, Users, Sparkles,
  Image, MessageCircle, UserPlus, Heart, MessageSquare, AtSign,
  Calendar, Radio, Megaphone, Check, CheckCheck, Trash2, X,
  ChevronRight, Settings, Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import GlassCard from '@/components/ui/GlassCard';
import { NotificationService } from './NotificationService';

// Icon mapping
const ICON_MAP = {
  Bell, Trophy, Zap, Target, Gift, Coins, Users, Sparkles,
  Image, MessageCircle, UserPlus, Heart, MessageSquare, AtSign,
  Calendar, Radio, Megaphone,
};

// Color mapping
const COLOR_MAP = {
  gray: 'text-gray-400 bg-gray-500/20',
  amber: 'text-amber-400 bg-amber-500/20',
  purple: 'text-purple-400 bg-purple-500/20',
  blue: 'text-blue-400 bg-blue-500/20',
  emerald: 'text-emerald-400 bg-emerald-500/20',
  green: 'text-green-400 bg-green-500/20',
  pink: 'text-pink-400 bg-pink-500/20',
  cyan: 'text-cyan-400 bg-cyan-500/20',
  violet: 'text-violet-400 bg-violet-500/20',
  red: 'text-red-400 bg-red-500/20',
  orange: 'text-orange-400 bg-orange-500/20',
};

const NotificationItem = ({ notification, onMarkRead, onDismiss }) => {
  const Icon = ICON_MAP[notification.icon] || Bell;
  const colorClass = COLOR_MAP[notification.color] || COLOR_MAP.gray;
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = () => {
    if (!notification.is_read) {
      onMarkRead(notification.id);
    }
  };

  const content = (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
      className={cn(
        "relative flex gap-3 p-3 rounded-xl cursor-pointer transition-all",
        notification.is_read 
          ? "bg-white/[0.02] opacity-70" 
          : "bg-white/[0.05] border-l-2 border-purple-500",
        "hover:bg-white/[0.08]"
      )}
    >
      {/* Icon */}
      <div className={cn("p-2 rounded-lg shrink-0", colorClass.split(' ')[1])}>
        {notification.sender_avatar ? (
          <img 
            src={notification.sender_avatar} 
            alt="" 
            className="w-5 h-5 rounded-full"
          />
        ) : (
          <Icon className={cn("h-5 w-5", colorClass.split(' ')[0])} />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-sm font-medium",
          notification.is_read ? "text-gray-400" : "text-white"
        )}>
          {notification.title}
        </p>
        <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
          {notification.message}
        </p>
        <p className="text-[10px] text-gray-600 mt-1">
          {notification.created_date && formatDistanceToNow(new Date(notification.created_date), {
            addSuffix: true,
            locale: ptBR,
          })}
        </p>
      </div>

      {/* Actions */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute right-2 top-2 flex gap-1"
          >
            {!notification.is_read && (
              <button
                onClick={(e) => { e.stopPropagation(); onMarkRead(notification.id); }}
                className="p-1 rounded bg-white/10 hover:bg-white/20 transition-colors"
                title="Marcar como lida"
              >
                <Check className="h-3 w-3 text-gray-400" />
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onDismiss(notification.id); }}
              className="p-1 rounded bg-white/10 hover:bg-red-500/20 transition-colors"
              title="Remover"
            >
              <X className="h-3 w-3 text-gray-400 hover:text-red-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Priority indicator */}
      {notification.priority === 'urgent' && (
        <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
      )}
    </motion.div>
  );

  if (notification.action_url) {
    return (
      <Link to={createPageUrl(notification.action_url)}>
        {content}
      </Link>
    );
  }

  return content;
};

export default function NotificationCenter({ userId, trigger }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => NotificationService.getNotifications(userId, 100),
    enabled: !!userId && open,
    refetchInterval: open ? 30000 : false,
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-count', userId],
    queryFn: () => NotificationService.getUnreadCount(userId),
    enabled: !!userId,
    refetchInterval: 30000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => NotificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['notifications-count']);
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => NotificationService.markAllAsRead(userId),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['notifications-count']);
    },
  });

  const dismissMutation = useMutation({
    mutationFn: (id) => NotificationService.dismiss(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const dismissAllMutation = useMutation({
    mutationFn: () => NotificationService.dismissAll(userId),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
      queryClient.invalidateQueries(['notifications-count']);
    },
  });

  // Filter notifications
  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.is_read;
    if (filter === 'social') return ['follow', 'like', 'comment', 'mention'].includes(n.type);
    if (filter === 'rewards') return ['achievement', 'level_up', 'challenge', 'reward', 'transaction'].includes(n.type);
    return true;
  });

  // Group by date
  const groupedNotifications = groupByDate(filteredNotifications);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <button className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
            <Bell className="h-5 w-5 text-gray-400" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        )}
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md bg-[#0a0a12] border-white/10 p-0">
        <SheetHeader className="p-4 border-b border-white/5">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-white flex items-center gap-2">
              <Bell className="h-5 w-5 text-purple-400" />
              Notificações
              {unreadCount > 0 && (
                <JBadge variant="danger" size="sm">{unreadCount}</JBadge>
              )}
            </SheetTitle>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <JButton 
                  variant="ghost" 
                  size="sm"
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending}
                >
                  <CheckCheck className="h-4 w-4" />
                </JButton>
              )}
              <JButton 
                variant="ghost" 
                size="sm"
                onClick={() => dismissAllMutation.mutate()}
                disabled={dismissAllMutation.isPending}
              >
                <Trash2 className="h-4 w-4" />
              </JButton>
            </div>
          </div>
        </SheetHeader>

        {/* Filters */}
        <div className="p-3 border-b border-white/5">
          <div className="flex gap-1 overflow-x-auto">
            {[
              { id: 'all', label: 'Todas' },
              { id: 'unread', label: 'Não lidas' },
              { id: 'social', label: 'Social' },
              { id: 'rewards', label: 'Recompensas' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                  filter === f.id 
                    ? "bg-purple-500 text-white" 
                    : "bg-white/5 text-gray-400 hover:bg-white/10"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4" style={{ maxHeight: 'calc(100vh - 180px)' }}>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 rounded-xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="h-12 w-12 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500">Nenhuma notificação</p>
            </div>
          ) : (
            Object.entries(groupedNotifications).map(([date, items]) => (
              <div key={date}>
                <p className="text-[10px] uppercase tracking-wider text-gray-600 mb-2 px-1">
                  {date}
                </p>
                <div className="space-y-2">
                  <AnimatePresence>
                    {items.map(notification => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                        onMarkRead={(id) => markReadMutation.mutate(id)}
                        onDismiss={(id) => dismissMutation.mutate(id)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Helper to group notifications by date
function groupByDate(notifications) {
  const groups = {};
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  notifications.forEach(n => {
    const date = new Date(n.created_date).toDateString();
    let label;
    
    if (date === today) label = 'Hoje';
    else if (date === yesterday) label = 'Ontem';
    else label = new Date(n.created_date).toLocaleDateString('pt-BR', { 
      day: 'numeric', 
      month: 'short' 
    });

    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  });

  return groups;
}