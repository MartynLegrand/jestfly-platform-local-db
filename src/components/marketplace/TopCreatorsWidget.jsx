/**
 * TopCreatorsWidget - Widget mostrando top artistas por volume de vendas
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Trophy, TrendingUp, Coins } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JAvatar from '@/components/ui/JAvatar';
import JBadge from '@/components/ui/JBadge';
import ArtistBadge from '@/components/ui/ArtistBadge';

export default function TopCreatorsWidget({ limit = 5 }) {
  const { data: topCreators = [], isLoading } = useQuery({
    queryKey: ['top-creators', limit],
    queryFn: async () => {
      // Get all sold listings
      const soldListings = await base44.entities.NFTListing.filter({ 
        status: 'sold' 
      });

      // Group by seller
      const creatorStats = {};
      soldListings.forEach(listing => {
        const sellerId = listing.seller_id;
        if (!creatorStats[sellerId]) {
          creatorStats[sellerId] = {
            sellerId,
            sellerName: listing.seller_name,
            sellerAvatar: listing.seller_avatar,
            sales: 0,
            volume: 0,
          };
        }
        creatorStats[sellerId].sales += 1;
        creatorStats[sellerId].volume += listing.final_price || 0;
      });

      // Sort by volume
      const sorted = Object.values(creatorStats)
        .sort((a, b) => b.volume - a.volume)
        .slice(0, limit);

      // Enrich with profiles
      const profiles = await base44.entities.Profile.list();
      const profileMap = {};
      profiles.forEach(p => { profileMap[p.created_by] = p; });

      return sorted.map(creator => ({
        ...creator,
        isOfficialArtist: profileMap[creator.sellerId]?.is_official_artist || false,
        persona: profileMap[creator.sellerId]?.persona_type,
      }));
    },
  });

  if (isLoading) {
    return (
      <GlassCard>
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          Top Creators
        </h3>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-12 bg-white/5 animate-pulse rounded-lg" />
          ))}
        </div>
      </GlassCard>
    );
  }

  if (topCreators.length === 0) {
    return null;
  }

  return (
    <GlassCard>
      <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
        <Trophy className="h-4 w-4 text-amber-400" />
        Top Creators
      </h3>

      <div className="space-y-3">
        {topCreators.map((creator, idx) => (
          <Link
            key={creator.sellerId}
            to={createPageUrl(`PublicProfile?user=${creator.sellerId}`)}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-all group"
          >
            <div className={cn(
              "w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0",
              idx === 0 ? "bg-amber-500/20 text-amber-400" :
              idx === 1 ? "bg-gray-500/20 text-gray-300" :
              idx === 2 ? "bg-amber-600/20 text-amber-600" :
              "bg-white/5 text-gray-500"
            )}>
              {idx + 1}
            </div>

            <JAvatar
              src={creator.sellerAvatar}
              fallback={creator.sellerName}
              size="sm"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-medium text-white text-sm truncate group-hover:text-primary transition-colors">
                  {creator.sellerName}
                </p>
                {creator.isOfficialArtist && <ArtistBadge size="sm" />}
              </div>
              <p className="text-xs text-gray-500">
                {creator.sales} vendas
              </p>
            </div>

            <div className="text-right">
              <p className="text-sm font-bold text-amber-400 flex items-center gap-1">
                <Coins className="h-3 w-3" />
                {creator.volume.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500">volume</p>
            </div>
          </Link>
        ))}
      </div>
    </GlassCard>
  );
}