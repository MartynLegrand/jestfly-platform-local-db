import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Coins, Clock, TrendingUp, Eye, Heart, Gavel, HandCoins } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import JButton from '@/components/ui/JButton';
import JAvatar from '@/components/ui/JAvatar';

const RARITY_STYLES = {
  common: 'border-gray-500/30 from-gray-500/10',
  uncommon: 'border-green-500/30 from-green-500/10',
  rare: 'border-blue-500/30 from-blue-500/10',
  epic: 'border-purple-500/30 from-purple-500/10',
  legendary: 'border-amber-500/30 from-amber-500/10',
  mythic: 'border-red-500/30 from-red-500/10',
};

const RARITY_TEXT = {
  common: 'text-gray-400',
  uncommon: 'text-green-400',
  rare: 'text-blue-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
  mythic: 'text-red-400',
};

const RARITY_LABELS = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Lendário',
  mythic: 'Mítico',
};

export default function NFTListingCard({ 
  listing, 
  onBuy, 
  onBid,
  onMakeOffer,
  isOwner = false,
  compact = false 
}) {
  const isAuction = listing.listing_type === 'auction';
  const auctionEnded = isAuction && new Date(listing.auction_end) < new Date();
  const timeLeft = isAuction && !auctionEnded
    ? formatDistanceToNow(new Date(listing.auction_end), { locale: ptBR })
    : null;

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all">
        <img
          src={listing.token_image || `https://api.dicebear.com/7.x/shapes/svg?seed=${listing.token_id}`}
          alt={listing.token_name}
          className="w-12 h-12 rounded-lg object-cover"
        />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-white text-sm truncate">{listing.token_name}</p>
          <p className={cn("text-xs", RARITY_TEXT[listing.token_rarity])}>
            {RARITY_LABELS[listing.token_rarity]}
          </p>
        </div>
        <div className="text-right">
          <p className="text-amber-400 font-bold flex items-center gap-1">
            <Coins className="h-3 w-3" />
            {listing.price.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500">JC</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <GlassCard 
        padding="none"
        className={cn(
          "overflow-hidden border-2 transition-all duration-300",
          RARITY_STYLES[listing.token_rarity] || RARITY_STYLES.common,
          "bg-gradient-to-br to-transparent",
          "hover:shadow-lg hover:shadow-purple-500/10"
        )}
      >
        {/* Image */}
        <Link to={createPageUrl(`NFTMarketplace?listing=${listing.id}`)}>
          <div className="relative aspect-square overflow-hidden">
            <img
              src={listing.token_image || `https://api.dicebear.com/7.x/shapes/svg?seed=${listing.token_id}`}
              alt={listing.token_name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

            {/* Badges */}
            <div className="absolute top-3 left-3 flex gap-2">
              <JBadge className={cn("gap-1", RARITY_TEXT[listing.token_rarity])}>
                {RARITY_LABELS[listing.token_rarity]}
              </JBadge>
              {isAuction && (
                <JBadge variant="warning" className="gap-1">
                  <Gavel className="h-3 w-3" />
                  Leilão
                </JBadge>
              )}
            </div>

            {/* Views */}
            <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-black/50 text-white text-xs">
              <Eye className="h-3 w-3" />
              {listing.views_count || 0}
            </div>

            {/* Auction timer */}
            {isAuction && timeLeft && (
              <div className="absolute bottom-3 left-3 right-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 text-white text-sm">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <span>Termina em {timeLeft}</span>
                </div>
              </div>
            )}
          </div>
        </Link>

        {/* Info */}
        <div className="p-4 space-y-3">
          {/* Title & Collection */}
          <div>
            <Link 
              to={createPageUrl(`NFTMarketplace?listing=${listing.id}`)}
              className="font-semibold text-white hover:text-purple-400 transition-colors line-clamp-1"
            >
              {listing.token_name}
            </Link>
            {listing.collection_name && (
              <p className="text-xs text-gray-500">{listing.collection_name}</p>
            )}
          </div>

          {/* Seller */}
          <div className="flex items-center gap-2">
            <JAvatar 
              src={listing.seller_avatar} 
              fallback={listing.seller_name} 
              size="sm" 
            />
            <span className="text-xs text-gray-400 truncate">{listing.seller_name}</span>
          </div>

          {/* Price */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">
                {isAuction ? (listing.highest_bid > 0 ? 'Lance Atual' : 'Lance Mínimo') : 'Preço'}
              </p>
              <p className="text-lg font-bold text-white flex items-center gap-1">
                <Coins className="h-4 w-4 text-amber-400" />
                {(isAuction && listing.highest_bid > 0 ? listing.highest_bid : listing.price).toLocaleString()}
                <span className="text-xs text-gray-500">JC</span>
              </p>
            </div>

            {isAuction && listing.bids_count > 0 && (
              <div className="text-right">
                <p className="text-xs text-gray-500">Lances</p>
                <p className="font-medium text-purple-400">{listing.bids_count}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          {!isOwner && (
            <div className="flex gap-2">
              <JButton 
                className="flex-1 gap-2" 
                onClick={() => isAuction ? onBid?.(listing) : onBuy?.(listing)}
                disabled={auctionEnded}
                glow
              >
                {isAuction ? (
                  <>
                    <Gavel className="h-4 w-4" />
                    {auctionEnded ? 'Encerrado' : 'Lance'}
                  </>
                ) : (
                  <>
                    <Coins className="h-4 w-4" />
                    Comprar
                  </>
                )}
              </JButton>
              {!isAuction && (
                <JButton 
                  variant="outline"
                  onClick={() => onMakeOffer?.(listing)}
                  className="gap-1"
                  title="Fazer Oferta"
                >
                  <HandCoins className="h-4 w-4" />
                </JButton>
              )}
            </div>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}