import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Bell, Calendar, Gift, Coins, ShoppingBag, Sparkles, 
  MessageCircle, AtSign, Check, CheckCheck, Trash2, X
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import JButton from "@/components/ui/JButton";
import { formatDistanceToNow } from "date-fns";

const iconMap = {
  Calendar, Gift, Coins, ShoppingBag, Sparkles, 
  MessageCircle, AtSign, Bell, Check
};

const typeColors = {
  booking: "text-blue-400 bg-blue-400/10",
  airdrop: "text-purple-400 bg-purple-400/10",
  transaction: "text-amber-400 bg-amber-400/10",
  store: "text-emerald-400 bg-emerald-400/10",
  nft: "text-pink-400 bg-pink-400/10",
  community: "text-cyan-400 bg-cyan-400/10",
  system: "text-gray-400 bg-gray-400/10"
};

const NotificationItem = ({ notification, onMarkRead, onDelete }) => {
  const Icon = iconMap[notification.icon] || Bell;
  const colorClass = typeColors[notification.type] || typeColors.system;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 50 }}
      className={cn(
        "p-3 border-b border-borderSubtle hover:bg-surface/50 transition-colors group cursor-pointer",
        !notification.is_read && "bg-primary/5"
      )}
      onClick={() => !notification.is_read && onMarkRead(notification.id)}
    >
      <div className="flex items-start gap-3">
        <div className={cn("p-2 rounded-lg", colorClass)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className={cn(
              "text-sm font-medium truncate",
              notification.is_read ? "text-textSecondary" : "text-textPrimary"
            )}>
              {notification.title}
            </p>
            {!notification.is_read && (
              <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
            )}
          </div>
          <p className="text-xs text-textSecondary mt-0.5 line-clamp-2">
            {notification.message}
          </p>
          <p className="text-[10px] text-textSecondary/60 mt-1">
            {formatDistanceToNow(new Date(notification.created_date), { addSuffix: true })}
          </p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(notification.id); }}
          className="opacity-0 group-hover:opacity-100 p-1 text-textSecondary hover:text-red-400 transition-all"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      {notification.action_url && (
        <Link 
          to={createPageUrl(notification.action_url)}
          className="mt-2 text-xs text-primary hover:underline block"
        >
          View details →
        </Link>
      )}
    </motion.div>
  );
};

const NotificationDropdown = ({ userId }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => base44.entities.Notification.filter({ user_id: userId }, '-created_date', 20),
    enabled: !!userId,
    refetchInterval: 30000 // Poll every 30 seconds
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const markReadMutation = useMutation({
    mutationFn: (id) => base44.entities.Notification.update(id, { is_read: true }),
    onSuccess: () => queryClient.invalidateQueries(['notifications'])
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter(n => !n.is_read);
      await Promise.all(unread.map(n => 
        base44.entities.Notification.update(n.id, { is_read: true })
      ));
    },
    onSuccess: () => queryClient.invalidateQueries(['notifications'])
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Notification.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['notifications'])
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-2 rounded-lg text-textSecondary hover:text-textPrimary hover:bg-surface transition-colors">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute top-1 right-1 h-4 w-4 bg-primary rounded-full text-[10px] font-medium flex items-center justify-center text-white"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </motion.span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent 
        className="w-80 p-0 bg-background border-borderSubtle shadow-xl"
        align="end"
        sideOffset={8}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-borderSubtle">
          <h3 className="font-semibold text-textPrimary">Notifications</h3>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllReadMutation.mutate()}
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              <CheckCheck className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>

        {/* Notifications List */}
        <ScrollArea className="h-[360px]">
          {isLoading ? (
            <div className="p-4 text-center text-textSecondary text-sm">
              Loading...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-10 w-10 text-textSecondary/30 mx-auto mb-3" />
              <p className="text-sm text-textSecondary">No notifications yet</p>
            </div>
          ) : (
            <AnimatePresence>
              {notifications.map(notification => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onMarkRead={(id) => markReadMutation.mutate(id)}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              ))}
            </AnimatePresence>
          )}
        </ScrollArea>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="p-2 border-t border-borderSubtle">
            <Link 
              to={createPageUrl("FanProfile")} 
              onClick={() => setOpen(false)}
              className="block text-center text-xs text-textSecondary hover:text-primary py-1"
            >
              View all notifications
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default NotificationDropdown;