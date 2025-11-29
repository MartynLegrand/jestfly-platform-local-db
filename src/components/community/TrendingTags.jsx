import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { Hash, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';

export default function TrendingTags() {
  const { data: tags = [] } = useQuery({
    queryKey: ['trending-tags'],
    queryFn: async () => {
      // Buscar posts recentes e extrair tags
      const posts = await base44.entities.CommunityPost.list('-created_date', 100);
      
      // Contar tags
      const tagCounts = {};
      posts.forEach(post => {
        (post.tags || []).forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });

      // Ordenar por frequência
      return Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag, count]) => ({ tag, count }));
    },
  });

  if (tags.length === 0) return null;

  return (
    <GlassCard>
      <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-emerald-400" />
        Tags em Alta
      </h3>
      <div className="flex flex-wrap gap-2">
        {tags.map((item, idx) => (
          <motion.div
            key={item.tag}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
          >
            <JBadge 
              variant="secondary" 
              className="cursor-pointer hover:bg-primary/20 hover:text-primary transition-colors"
            >
              <Hash className="w-3 h-3 mr-1" />
              {item.tag}
              <span className="ml-1 text-xs opacity-60">({item.count})</span>
            </JBadge>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}