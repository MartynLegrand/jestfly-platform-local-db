import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Flame, ThumbsUp, Sparkles, HandMetal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { PostInteractionService } from './PostInteractionService';

const REACTIONS = [
  { type: 'like', icon: ThumbsUp, label: 'Curtir', color: 'text-blue-400' },
  { type: 'love', icon: Heart, label: 'Amei', color: 'text-red-400' },
  { type: 'fire', icon: Flame, label: 'Fogo', color: 'text-orange-400' },
  { type: 'clap', icon: HandMetal, label: 'Aplaudir', color: 'text-amber-400' },
  { type: 'mind_blown', icon: Sparkles, label: 'Incrível', color: 'text-purple-400' },
];

export default function LikeButton({ postId, userId, initialCount = 0, size = 'default' }) {
  const [showReactions, setShowReactions] = useState(false);
  const queryClient = useQueryClient();

  const { data: userReaction } = useQuery({
    queryKey: ['user-reaction', postId, userId],
    queryFn: () => PostInteractionService.getUserReaction(postId, userId),
    enabled: !!userId,
  });

  const { data: likesCount = initialCount } = useQuery({
    queryKey: ['likes-count', postId],
    queryFn: () => PostInteractionService.getLikesCount(postId),
    initialData: initialCount,
  });

  const likeMutation = useMutation({
    mutationFn: (reactionType) => PostInteractionService.toggleLike(postId, userId, reactionType),
    onSuccess: () => {
      queryClient.invalidateQueries(['user-reaction', postId, userId]);
      queryClient.invalidateQueries(['likes-count', postId]);
    },
  });

  const handleReaction = (reactionType) => {
    if (!userId) {
      toast.error('Faça login para curtir');
      return;
    }
    likeMutation.mutate(reactionType);
    setShowReactions(false);
  };

  const currentReaction = REACTIONS.find(r => r.type === userReaction);
  const Icon = currentReaction?.icon || Heart;
  const isLiked = !!userReaction;

  const sizeClasses = {
    sm: 'text-xs gap-1',
    default: 'text-sm gap-1.5',
    lg: 'text-base gap-2',
  };

  const iconSizes = {
    sm: 'h-3.5 w-3.5',
    default: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  return (
    <Popover open={showReactions} onOpenChange={setShowReactions}>
      <PopoverTrigger asChild>
        <button
          onClick={() => !isLiked && handleReaction('like')}
          onMouseEnter={() => setShowReactions(true)}
          className={cn(
            "flex items-center transition-all",
            sizeClasses[size],
            isLiked ? currentReaction?.color : "text-gray-500 hover:text-red-400",
            likeMutation.isPending && "opacity-50"
          )}
          disabled={likeMutation.isPending}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={userReaction || 'none'}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              <Icon 
                className={cn(
                  iconSizes[size],
                  isLiked && "fill-current"
                )} 
              />
            </motion.div>
          </AnimatePresence>
          <span>{likesCount > 0 ? likesCount : ''}</span>
        </button>
      </PopoverTrigger>

      <PopoverContent 
        className="w-auto p-2 bg-surface border-borderSubtle"
        onMouseLeave={() => setShowReactions(false)}
      >
        <div className="flex gap-1">
          {REACTIONS.map((reaction, idx) => {
            const ReactionIcon = reaction.icon;
            return (
              <motion.button
                key={reaction.type}
                initial={{ scale: 0, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => handleReaction(reaction.type)}
                className={cn(
                  "p-2 rounded-full transition-all hover:scale-125",
                  "hover:bg-white/10",
                  userReaction === reaction.type && "bg-white/10"
                )}
                title={reaction.label}
              >
                <ReactionIcon className={cn("h-5 w-5", reaction.color)} />
              </motion.button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}