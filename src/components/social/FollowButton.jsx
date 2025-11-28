import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, UserMinus, UserCheck, Bell, BellOff, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import JButton from '@/components/ui/JButton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FollowService } from './FollowService';

export default function FollowButton({ 
  currentUserId, 
  targetUserId, 
  size = 'default',
  showDropdown = true,
  className 
}) {
  const queryClient = useQueryClient();

  const { data: followState, isLoading } = useQuery({
    queryKey: ['follow-state', currentUserId, targetUserId],
    queryFn: () => FollowService.getFollowState(currentUserId, targetUserId),
    enabled: !!currentUserId && !!targetUserId && currentUserId !== targetUserId,
  });

  const { data: followRecord } = useQuery({
    queryKey: ['follow-record', currentUserId, targetUserId],
    queryFn: async () => {
      const follows = await FollowService.getFollowing(currentUserId);
      return follows.find(f => f.following_id === targetUserId);
    },
    enabled: !!followState?.isFollowing,
  });

  const toggleMutation = useMutation({
    mutationFn: () => FollowService.toggleFollow(currentUserId, targetUserId),
    onSuccess: (result) => {
      queryClient.invalidateQueries(['follow-state', currentUserId, targetUserId]);
      queryClient.invalidateQueries(['follow-record', currentUserId, targetUserId]);
      queryClient.invalidateQueries(['follow-counts']);
      
      if (result.success) {
        if (followState?.isFollowing) {
          toast.success('Deixou de seguir');
        } else {
          toast.success(result.isMutual ? 'Vocês agora se seguem!' : 'Seguindo!');
        }
      }
    },
  });

  const toggleNotificationsMutation = useMutation({
    mutationFn: (enabled) => FollowService.toggleNotifications(currentUserId, targetUserId, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries(['follow-record', currentUserId, targetUserId]);
    },
  });

  const toggleCloseFriendMutation = useMutation({
    mutationFn: (isClose) => FollowService.toggleCloseFriend(currentUserId, targetUserId, isClose),
    onSuccess: () => {
      queryClient.invalidateQueries(['follow-record', currentUserId, targetUserId]);
      toast.success('Atualizado!');
    },
  });

  if (!currentUserId || !targetUserId || currentUserId === targetUserId) {
    return null;
  }

  if (isLoading) {
    return (
      <JButton variant="outline" size={size} disabled className={className}>
        <span className="animate-pulse">...</span>
      </JButton>
    );
  }

  const isFollowing = followState?.isFollowing;
  const isMutual = followState?.isMutual;

  // Simple button without dropdown
  if (!showDropdown || !isFollowing) {
    return (
      <JButton
        variant={isFollowing ? 'secondary' : 'default'}
        size={size}
        onClick={() => toggleMutation.mutate()}
        disabled={toggleMutation.isPending}
        className={cn(
          "transition-all",
          isFollowing && "hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30",
          className
        )}
      >
        <AnimatePresence mode="wait">
          {toggleMutation.isPending ? (
            <motion.span
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            </motion.span>
          ) : isFollowing ? (
            <motion.span
              key="following"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-2"
            >
              {isMutual ? (
                <UserCheck className="h-4 w-4" />
              ) : (
                <UserMinus className="h-4 w-4" />
              )}
              {isMutual ? 'Amigos' : 'Seguindo'}
            </motion.span>
          ) : (
            <motion.span
              key="follow"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {followState?.isFollowedBy ? 'Seguir de volta' : 'Seguir'}
            </motion.span>
          )}
        </AnimatePresence>
      </JButton>
    );
  }

  // Button with dropdown for followed users
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <JButton
          variant="secondary"
          size={size}
          className={cn(
            "transition-all",
            className
          )}
        >
          {isMutual ? (
            <>
              <UserCheck className="h-4 w-4 mr-2" />
              Amigos
            </>
          ) : (
            <>
              <UserMinus className="h-4 w-4 mr-2" />
              Seguindo
            </>
          )}
        </JButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 bg-surface border-borderSubtle">
        <DropdownMenuItem 
          onClick={() => toggleNotificationsMutation.mutate(!followRecord?.notifications_enabled)}
          className="flex items-center gap-2"
        >
          {followRecord?.notifications_enabled ? (
            <>
              <BellOff className="h-4 w-4" />
              Silenciar
            </>
          ) : (
            <>
              <Bell className="h-4 w-4" />
              Ativar notificações
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => toggleCloseFriendMutation.mutate(!followRecord?.close_friend)}
          className="flex items-center gap-2"
        >
          <Star className={cn("h-4 w-4", followRecord?.close_friend && "fill-amber-400 text-amber-400")} />
          {followRecord?.close_friend ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-borderSubtle" />
        <DropdownMenuItem 
          onClick={() => toggleMutation.mutate()}
          className="flex items-center gap-2 text-red-400 focus:text-red-400"
        >
          <UserMinus className="h-4 w-4" />
          Deixar de seguir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}