import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import NotificationCenter from './NotificationCenter';
import { NotificationService } from './NotificationService';

export default function NotificationBell({ userId, className }) {
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-count', userId],
    queryFn: () => NotificationService.getUnreadCount(userId),
    enabled: !!userId,
    refetchInterval: 30000,
  });

  return (
    <NotificationCenter
      userId={userId}
      trigger={
        <button 
          className={cn(
            "relative p-2 rounded-xl transition-all",
            "hover:bg-white/5 group",
            className
          )}
        >
          <Bell className="h-5 w-5 text-gray-400 group-hover:text-white transition-colors" />
          
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className={cn(
                  "absolute -top-1 -right-1 flex items-center justify-center",
                  "min-w-[18px] h-[18px] rounded-full",
                  "bg-red-500 text-white text-[10px] font-bold",
                  "shadow-lg shadow-red-500/30"
                )}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </motion.span>
            )}
          </AnimatePresence>

          {/* Pulse animation for new notifications */}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-[18px] h-[18px] rounded-full bg-red-500 animate-ping opacity-50" />
          )}
        </button>
      }
    />
  );
}