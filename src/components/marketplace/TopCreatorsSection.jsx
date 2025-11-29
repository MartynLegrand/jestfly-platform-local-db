/**
 * TopCreatorsSection - Ranking de artistas com mais vendas
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Crown, TrendingUp, Coins, Image } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JAvatar from '@/components/ui/JAvatar';
import JBadge from '@/components/ui/JBadge';
import { formatJestcoin } from '@/components/economy/jestcoinHelpers';

export default function TopCreatorsSection({ limit = 10, period = 'all' }) {
  const { data: creators = [], isLoading } = useQuery({
    queryKey: ['top-creators', period, limit],
    queryFn: async () => {
      // Buscar vendas
      const sales = await base44.entities.NFTListing.filter({ status: 'sold' });
      
      // Agregar por vendedor
      const creatorStats = {};
      sales.forEach(sale => {
        const sellerId = sale.seller_id;
        if (!creatorStats[sellerId]) {
          creatorStats[sellerId] = {
            user_id: sellerId,
            user_name: sale.seller_name,
            user_avatar: sale.seller_avatar,
            total_sales: 0,
            total_volume: 0,
            nfts_sold: 0,
          };
        }
        creatorStats[sellerId].total_sales++;
        creatorStats[sellerId].total_volume += sale.final_price || sale.price || 0;
        creatorStats[sellerId].nfts_sold++;
      });

      // Buscar profiles para avatares atualizados
      const profiles = await base44.entities.Profile.filter({ persona_type: 'artist' });
      const profileMap = {};
      profiles.forEach(p => { profileMap[p.created_by] = p; });

      // Enriquecer com profile data
      Object.values(creatorStats).forEach(creator => {
        const profile = profileMap[creator.user_id];
        if (profile) {
          creator.user_name = profile.display_name || creator.user_name;
          creator.user_avatar = profile.avatar_url || creator.user_avatar;
          creator.is_verified = profile.is_official_artist;
        }
      });

      // Ordenar por volume
      return Object.values(creatorStats)
        .sort((a, b) => b.total_volume - a.total_volume)
        .slice(0, limit);
    },
    staleTime: 60000,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-16 bg-surface animate-pulse rounded-xl" />
        ))}
      </div>
    );
  }

  if (creators.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Crown className="w-5 h-5 text-amber-500" />
        <h3 className="text-lg font-semibold text-textPrimary">Top Creators</h3>
      </div>

      <div className="space-y-2">
        {creators.map((creator, idx) => (
          <CreatorRow
            key={creator.user_id}
            creator={creator}
            rank={idx + 1}
            index={idx}
          />
        ))}
      </div>
    </div>
  );
}

function CreatorRow({ creator, rank, index }) {
  const rankColors = {
    1: 'text-amber-400 bg-amber-500/20',
    2: 'text-gray-300 bg-gray-500/20',
    3: 'text-amber-600 bg-amber-600/20',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <Link to={createPageUrl(`PublicProfile?userId=${creator.user_id}`)}>
        <GlassCard hover padding="sm" className="flex items-center gap-3">
          {/* Rank */}
          <div className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm",
            rankColors[rank] || "text-textSecondary bg-surface"
          )}>
            {rank <= 3 ? (
              <Crown className="w-4 h-4" />
            ) : (
              rank
            )}
          </div>

          {/* Avatar */}
          <JAvatar
            src={creator.user_avatar}
            fallback={creator.user_name}
            size="default"
          />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-textPrimary truncate">
                {creator.user_name}
              </span>
              {creator.is_verified && (
                <JBadge variant="info" size="sm">✓</JBadge>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs text-textSecondary">
              <span className="flex items-center gap-1">
                <Image className="w-3 h-3" />
                {creator.nfts_sold} vendidos
              </span>
            </div>
          </div>

          {/* Volume */}
          <div className="text-right">
            <p className="font-bold text-primary">
              {formatJestcoin(creator.total_volume)}
            </p>
            <p className="text-xs text-textSecondary">volume</p>
          </div>
        </GlassCard>
      </Link>
    </motion.div>
  );
}