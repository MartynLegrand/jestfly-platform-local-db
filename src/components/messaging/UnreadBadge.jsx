import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { MessagingService } from './MessagingService';

export default function UnreadBadge({ userId, className }) {
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-messages', userId],
    queryFn: () => MessagingService.getUnreadCount(userId),
    enabled: !!userId,
    refetchInterval: 30000, // Refresh every 30s
  });

  if (unreadCount === 0) return null;

  return (
    <span className={cn(
      "absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1",
      "flex items-center justify-center",
      "text-[10px] font-bold text-white",
      "bg-red-500 rounded-full",
      className
    )}>
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  );
}