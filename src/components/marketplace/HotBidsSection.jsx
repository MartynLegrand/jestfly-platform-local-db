/**
 * HotBidsSection - Leilões mais ativos em tempo real
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Flame, Clock, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import moment from 'moment';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import JButton from '@/components/ui/JButton';
import { formatJestcoin } from '@/components/economy/jestcoinHelpers';

export default function HotBidsSection({ limit = 6, onViewListing }) {
  const { data: hotListings = [], isLoading } = useQuery({
    queryKey: ['hot-bids', limit],
    queryFn: async () => {
      const listings = await base44.entities.NFTListing.filter({
        status: 'active',
        listing_type: 'auction',
      });
      
      // Ordenar por número de bids e atividade recente
      return listings
        .filter(l => l.bids_count > 0)
        .sort((a, b) => {
          const scoreA = (a.bids_count || 0) * 10 + (a.views_count || 0);
          const scoreB = (b.bids_count || 0) * 10 + (b.views_count || 0);
          return scoreB - scoreA;
        })
        .slice(0, limit);
    },
    refetchInterval: 30000, // Atualizar a cada 30s
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[...Array(limit)].map((_, i) => (
          <div key={i} className="h-64 bg-surface animate-pulse rounded-xl" />
        ))}
      </div>
    );
  }

  if (hotListings.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Flame className="w-5 h-5 text-orange-500" />
        <h3 className="text-lg font-semibold text-textPrimary">Hot Bids</h3>
        <JBadge variant="warning" size="sm">
          {hotListings.length} ativos
        </JBadge>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {hotListings.map((listing, idx) => (
          <HotBidCard
            key={listing.id}
            listing={listing}
            index={idx}
            onClick={() => onViewListing?.(listing)}
          />
        ))}
      </div>
    </div>
  );
}

function HotBidCard({ listing, index, onClick }) {
  const timeLeft = listing.auction_end ? moment(listing.auction_end).fromNow() : null;
  const isEndingSoon = listing.auction_end && moment(listing.auction_end).diff(moment(), 'hours') < 24;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard
        hover
        className="cursor-pointer overflow-hidden"
        onClick={onClick}
      >
        {/* Image */}
        <div className="relative aspect-square bg-surface rounded-lg overflow-hidden mb-3">
          {listing.token_image ? (
            <img
              src={listing.token_image}
              alt={listing.token_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Flame className="w-8 h-8 text-gray-600" />
            </div>
          )}

          {/* Hot indicator */}
          <div className="absolute top-2 left-2">
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-orange-500/80 text-white text-xs font-medium">
              <Flame className="w-3 h-3" />
              {listing.bids_count} bids
            </div>
          </div>

          {/* Time left */}
          {timeLeft && (
            <div className={cn(
              "absolute bottom-2 right-2 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
              isEndingSoon ? "bg-red-500/80 text-white" : "bg-black/60 text-white"
            )}>
              <Clock className="w-3 h-3" />
              {timeLeft}
            </div>
          )}
        </div>

        {/* Info */}
        <h4 className="font-medium text-textPrimary text-sm truncate">
          {listing.token_name}
        </h4>

        {/* Current bid */}
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-textSecondary">Lance atual:</span>
          <span className="text-sm font-bold text-primary">
            {formatJestcoin(listing.highest_bid || listing.price)}
          </span>
        </div>

        {/* Bidder */}
        {listing.highest_bidder_name && (
          <p className="text-xs text-textSecondary mt-1 truncate">
            por {listing.highest_bidder_name}
          </p>
        )}
      </GlassCard>
    </motion.div>
  );
}