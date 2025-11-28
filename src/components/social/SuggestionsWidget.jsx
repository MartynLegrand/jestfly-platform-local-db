import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { motion } from 'framer-motion';
import { Users, Sparkles, ChevronRight, Music } from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import FollowButton from './FollowButton';
import { FollowService } from './FollowService';

export default function SuggestionsWidget({ 
  userId, 
  type = 'all', // 'all' or 'artists'
  limit = 5,
  className 
}) {
  const { data: suggestions = [], isLoading } = useQuery({
    queryKey: ['follow-suggestions', userId, type, limit],
    queryFn: () => type === 'artists' 
      ? FollowService.getArtistSuggestions(userId, limit)
      : FollowService.getSuggestions(userId, limit),
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <GlassCard className={cn("animate-pulse", className)}>
        <div className="h-8 bg-white/5 rounded mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-14 bg-white/5 rounded-lg" />
          ))}
        </div>
      </GlassCard>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <GlassCard className={className}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={cn(
            "p-2 rounded-lg",
            type === 'artists' ? "bg-pink-500/20" : "bg-purple-500/20"
          )}>
            {type === 'artists' ? (
              <Music className="h-4 w-4 text-pink-400" />
            ) : (
              <Users className="h-4 w-4 text-purple-400" />
            )}
          </div>
          <h3 className="font-semibold text-white">
            {type === 'artists' ? 'Artistas para Seguir' : 'Sugestões'}
          </h3>
        </div>
      </div>

      <div className="space-y-3">
        {suggestions.map((user, idx) => (
          <motion.div
            key={user.userId}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="flex items-center gap-3"
          >
            <Link to={createPageUrl(`PublicProfile?id=${user.userId}`)}>
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.userId}`}
                alt={user.displayName}
                className="w-10 h-10 rounded-full border border-white/10 hover:border-purple-500/50 transition-colors"
              />
            </Link>

            <div className="flex-1 min-w-0">
              <Link to={createPageUrl(`PublicProfile?id=${user.userId}`)}>
                <p className="text-sm font-medium text-white hover:text-purple-400 truncate">
                  {user.displayName}
                </p>
              </Link>
              <div className="flex items-center gap-2">
                {user.isArtist && (
                  <JBadge variant="info" size="sm">Artista</JBadge>
                )}
                <span className="text-xs text-gray-500">
                  {user.followers || 0} seguidores
                </span>
              </div>
            </div>

            <FollowButton
              currentUserId={userId}
              targetUserId={user.userId}
              size="sm"
              showDropdown={false}
            />
          </motion.div>
        ))}
      </div>

      {suggestions.length >= limit && (
        <Link 
          to={createPageUrl('FanCommunity')}
          className="flex items-center justify-center gap-1 mt-4 text-sm text-purple-400 hover:text-purple-300 transition-colors"
        >
          Ver mais
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </GlassCard>
  );
}