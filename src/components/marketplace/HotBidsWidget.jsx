/**
 * HotBidsWidget - Mostra leilões mais ativos com mais lances
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Flame, Users, Coins } from 'lucide-react';
import { motion } from 'framer-motion';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import AuctionTimer from './AuctionTimer';

export default function HotBidsWidget({ limit = 5, onSelectListing }) {
  const { data: hotAuctions = [], isLoading } = useQuery({
    queryKey: ['hot-auctions', limit],
    queryFn: async () => {
      const auctions = await base44.entities.NFTListing.filter({
        status: 'active',
        listing_type: 'auction',
      });

      // Filter ongoing auctions and sort by bids
      const ongoing = auctions.filter(a => 
        a.auction_end && new Date(a.auction_end) > new Date()
      );

      return ongoing
        .sort((a, b) => (b.bids_count || 0) - (a.bids_count || 0))
        .slice(0, limit);
    },
    refetchInterval: 30000, // Refresh every 30s
  });

  if (isLoading) {
    return (
      <GlassCard>
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Flame className="h-4 w-4 text-orange-400" />
          Leilões Quentes
        </h3>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-white/5 animate-pulse rounded-lg" />
          ))}
        </div>
      </GlassCard>
    );
  }

  if (hotAuctions.length === 0) {
    return null;
  }

  return (
    <GlassCard>
      <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
        <Flame className="h-4 w-4 text-orange-400" />
        Leilões Quentes
      </h3>

      <div className="space-y-3">
        {hotAuctions.map((auction, idx) => (
          <motion.button
            key={auction.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => onSelectListing?.(auction)}
            className="w-full text-left p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-orange-500/30 hover:bg-orange-500/5 transition-all group"
          >
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <img 
                  src={auction.token_image} 
                  alt={auction.token_name}
                  className="w-14 h-14 rounded-lg object-cover"
                />
                {idx === 0 && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center">
                    <Flame className="h-3 w-3 text-white" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-medium text-white text-sm truncate group-hover:text-orange-400 transition-colors">
                  {auction.token_name}
                </p>
                
                <div className="flex items-center gap-2 mt-1 mb-2">
                  <JBadge variant="warning" size="sm">
                    <Users className="h-3 w-3 mr-1" />
                    {auction.bids_count || 0} {auction.bids_count === 1 ? 'lance' : 'lances'}
                  </JBadge>
                  <AuctionTimer endDate={auction.auction_end} size="sm" showIcon={false} />
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    Lance atual:
                  </p>
                  <p className="text-sm font-bold text-amber-400 flex items-center gap-1">
                    <Coins className="h-3 w-3" />
                    {auction.highest_bid || auction.reserve_price} JC
                  </p>
                </div>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </GlassCard>
  );
}