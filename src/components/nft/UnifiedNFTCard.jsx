import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';
import { 
  Heart, Eye, ShoppingCart, Sparkles, 
  Play, Clock, Verified, MoreHorizontal
} from 'lucide-react';
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";

/**
 * UnifiedNFTCard - Card unificado para NFTs em toda a plataforma
 * Substitui múltiplas implementações inconsistentes
 */

const RARITY_CONFIG = {
  common: { color: 'text-gray-400', bg: 'bg-gray-500/20', border: 'border-gray-500/30' },
  uncommon: { color: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500/30' },
  rare: { color: 'text-blue-400', bg: 'bg-blue-500/20', border: 'border-blue-500/30' },
  epic: { color: 'text-purple-400', bg: 'bg-purple-500/20', border: 'border-purple-500/30' },
  legendary: { color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/30' },
};

export default function UnifiedNFTCard({
  nft,
  variant = 'default', // default, compact, detailed, grid
  showPrice = true,
  showOwner = true,
  showRarity = true,
  showActions = false,
  showLikes = false,
  isLiked = false,
  onLike,
  onBuy,
  onView,
  linkTo,
  className,
}) {
  if (!nft) return null;

  const rarity = RARITY_CONFIG[nft.rarity?.toLowerCase()] || RARITY_CONFIG.common;
  const hasVideo = nft.video_url || nft.animation_url;
  const isAuction = nft.sale_type === 'auction';
  const isOnSale = nft.is_for_sale || nft.price > 0;

  const CardWrapper = linkTo ? Link : 'div';
  const cardProps = linkTo ? { to: linkTo } : {};

  // Compact variant (for lists, sidebars)
  if (variant === 'compact') {
    return (
      <CardWrapper {...cardProps}>
        <GlassCard 
          hover 
          className={cn("flex items-center gap-3 p-3 cursor-pointer group", className)}
        >
          {/* Thumbnail */}
          <div className="w-14 h-14 rounded-lg overflow-hidden bg-white/5 shrink-0">
            {nft.image_url ? (
              <img 
                src={nft.image_url} 
                alt={nft.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-gray-600" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-white truncate group-hover:text-purple-400 transition-colors">
              {nft.name}
            </h4>
            <div className="flex items-center gap-2 mt-1">
              {showRarity && nft.rarity && (
                <span className={cn("text-xs", rarity.color)}>{nft.rarity}</span>
              )}
              {showPrice && nft.price > 0 && (
                <span className="text-xs text-gray-400">{nft.price} JC</span>
              )}
            </div>
          </div>

          {showActions && (
            <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <MoreHorizontal className="w-4 h-4 text-gray-500" />
            </button>
          )}
        </GlassCard>
      </CardWrapper>
    );
  }

  // Grid variant (for marketplace grids)
  if (variant === 'grid') {
    return (
      <CardWrapper {...cardProps}>
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.2 }}
        >
          <GlassCard 
            hover 
            glow
            glowColor="purple"
            className={cn("overflow-hidden cursor-pointer group", className)}
            padding="none"
          >
            {/* Image */}
            <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-purple-500/10 to-blue-500/10">
              {nft.image_url ? (
                <>
                  <img 
                    src={nft.image_url} 
                    alt={nft.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {hasVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                        <Play className="w-5 h-5 text-white ml-0.5" />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-white/20" />
                </div>
              )}

              {/* Badges */}
              <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
                {showRarity && nft.rarity && (
                  <JBadge size="sm" className={cn(rarity.bg, rarity.color, rarity.border)}>
                    {nft.rarity}
                  </JBadge>
                )}
                {isAuction && (
                  <JBadge size="sm" variant="warning">
                    <Clock className="w-3 h-3 mr-1" />
                    Leilão
                  </JBadge>
                )}
              </div>

              {/* Like button */}
              {showLikes && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onLike?.(nft);
                  }}
                  className={cn(
                    "absolute bottom-2 right-2 p-2 rounded-full backdrop-blur-sm transition-all",
                    isLiked 
                      ? "bg-pink-500/80 text-white" 
                      : "bg-black/40 text-white/70 hover:text-white hover:bg-black/60"
                  )}
                >
                  <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
                </button>
              )}
            </div>

            {/* Info */}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-white truncate group-hover:text-purple-400 transition-colors">
                  {nft.name}
                </h3>
                {nft.is_verified && (
                  <Verified className="w-4 h-4 text-blue-400 shrink-0" />
                )}
              </div>

              {showOwner && nft.artist_name && (
                <p className="text-sm text-gray-400 truncate mb-3">
                  por {nft.artist_name}
                </p>
              )}

              {/* Price/Action */}
              {(showPrice && isOnSale) && (
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <div>
                    <p className="text-xs text-gray-500">
                      {isAuction ? 'Lance atual' : 'Preço'}
                    </p>
                    <p className="font-bold text-white">{nft.price} JC</p>
                  </div>
                  
                  {showActions && onBuy && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onBuy(nft);
                      }}
                      className="p-2 bg-purple-500 hover:bg-purple-600 rounded-lg transition-colors"
                    >
                      <ShoppingCart className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </GlassCard>
        </motion.div>
      </CardWrapper>
    );
  }

  // Detailed variant (for feature cards, spotlights)
  if (variant === 'detailed') {
    return (
      <CardWrapper {...cardProps}>
        <GlassCard 
          hover 
          className={cn("overflow-hidden cursor-pointer group", className)}
          padding="none"
        >
          {/* Large Image */}
          <div className="relative aspect-[4/3] overflow-hidden">
            {nft.image_url ? (
              <img 
                src={nft.image_url} 
                alt={nft.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                <Sparkles className="w-16 h-16 text-white/20" />
              </div>
            )}

            {/* Overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

            {/* Bottom info overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-5">
              {showRarity && nft.rarity && (
                <JBadge size="sm" className={cn(rarity.bg, rarity.color, rarity.border, "mb-2")}>
                  {nft.rarity}
                </JBadge>
              )}
              
              <h3 className="text-xl font-bold text-white mb-1">{nft.name}</h3>
              
              {nft.description && (
                <p className="text-sm text-gray-300 line-clamp-2 mb-3">{nft.description}</p>
              )}

              <div className="flex items-center justify-between">
                {showOwner && nft.artist_name && (
                  <div className="flex items-center gap-2">
                    {nft.artist_avatar && (
                      <img 
                        src={nft.artist_avatar}
                        alt={nft.artist_name}
                        className="w-8 h-8 rounded-full border-2 border-white/20"
                      />
                    )}
                    <span className="text-sm text-gray-300">{nft.artist_name}</span>
                  </div>
                )}

                {showPrice && nft.price > 0 && (
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Preço</p>
                    <p className="font-bold text-white text-lg">{nft.price} JC</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Stats bar */}
          {(nft.views_count !== undefined || nft.likes_count !== undefined) && (
            <div className="flex items-center justify-between px-5 py-3 bg-white/5">
              <div className="flex items-center gap-4 text-sm text-gray-400">
                {nft.views_count !== undefined && (
                  <span className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    {nft.views_count}
                  </span>
                )}
                {nft.likes_count !== undefined && (
                  <span className="flex items-center gap-1">
                    <Heart className="w-4 h-4" />
                    {nft.likes_count}
                  </span>
                )}
              </div>

              {showActions && onView && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    onView(nft);
                  }}
                  className="text-sm text-purple-400 hover:text-purple-300 font-medium"
                >
                  Ver detalhes →
                </button>
              )}
            </div>
          )}
        </GlassCard>
      </CardWrapper>
    );
  }

  // Default variant
  return (
    <CardWrapper {...cardProps}>
      <GlassCard 
        hover 
        className={cn("overflow-hidden cursor-pointer group", className)}
        padding="none"
      >
        {/* Image */}
        <div className="relative aspect-square overflow-hidden">
          {nft.image_url ? (
            <img 
              src={nft.image_url} 
              alt={nft.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-500/10 to-blue-500/10 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-white/20" />
            </div>
          )}

          {showRarity && nft.rarity && (
            <div className="absolute top-2 left-2">
              <JBadge size="sm" className={cn(rarity.bg, rarity.color, rarity.border)}>
                {nft.rarity}
              </JBadge>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="font-medium text-white truncate group-hover:text-purple-400 transition-colors">
            {nft.name}
          </h3>
          
          {showOwner && nft.artist_name && (
            <p className="text-sm text-gray-500 mt-1">{nft.artist_name}</p>
          )}

          {showPrice && nft.price > 0 && (
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
              <span className="text-xs text-gray-500">Preço</span>
              <span className="font-bold text-white">{nft.price} JC</span>
            </div>
          )}
        </div>
      </GlassCard>
    </CardWrapper>
  );
}