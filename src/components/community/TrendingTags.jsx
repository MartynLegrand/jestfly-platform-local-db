import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Hash, TrendingUp, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import { CommunityService } from './CommunityService';

export default function TrendingTags({ onTagClick, limit = 8, className }) {
  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['trending-tags', limit],
    queryFn: () => CommunityService.getTrendingTags(limit),
    refetchInterval: 300000, // 5 min
  });

  if (isLoading) {
    return (
      <GlassCard className={cn("animate-pulse", className)}>
        <div className="h-6 bg-white/5 rounded mb-3" />
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-8 bg-white/5 rounded" />
          ))}
        </div>
      </GlassCard>
    );
  }

  if (tags.length === 0) return null;

  return (
    <GlassCard className={className}>
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-pink-500/20">
          <TrendingUp className="h-4 w-4 text-pink-400" />
        </div>
        <h3 className="font-semibold text-white text-sm">Em Alta</h3>
      </div>

      <div className="space-y-2">
        {tags.map((item, idx) => (
          <motion.button
            key={item.tag}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.03 }}
            onClick={() => onTagClick?.(item.tag)}
            className={cn(
              "w-full flex items-center gap-3 p-2 rounded-lg",
              "hover:bg-white/5 transition-colors text-left group"
            )}
          >
            <span className="text-xs text-gray-600 w-4">{idx + 1}</span>
            <Hash className="h-3.5 w-3.5 text-purple-400" />
            <span className="flex-1 text-sm text-gray-300 group-hover:text-white">
              {item.tag}
            </span>
            <span className="text-xs text-gray-600">{item.count} posts</span>
          </motion.button>
        ))}
      </div>
    </GlassCard>
  );
}