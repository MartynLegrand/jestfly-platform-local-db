import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { Sparkles, Eye } from "lucide-react";

const RARITY_COLORS = {
  common: 'from-gray-400/20 to-gray-600/20 border-gray-500/30',
  uncommon: 'from-green-400/20 to-green-600/20 border-green-500/30',
  rare: 'from-blue-400/20 to-blue-600/20 border-blue-500/30',
  epic: 'from-purple-400/20 to-purple-600/20 border-purple-500/30',
  legendary: 'from-amber-400/20 to-orange-600/20 border-amber-500/30',
  mythic: 'from-pink-400/20 to-red-600/20 border-pink-500/30'
};

const RARITY_GLOW = {
  common: 'shadow-gray-500/20',
  uncommon: 'shadow-green-500/30',
  rare: 'shadow-blue-500/40',
  epic: 'shadow-purple-500/50',
  legendary: 'shadow-amber-500/50',
  mythic: 'shadow-pink-500/60'
};

export default function NFTVisualAsset({ 
  nftId, 
  nft: providedNft,
  className,
  showEffects = false,
  interactive = false,
  animation = 'none', // none, float, pulse, rotate, parallax
  animationSpeed = 1,
  link,
  aspectRatio = 'square', // square, portrait, landscape, auto
  showDetails = true,
  showRarity = true,
  onClick
}) {
  // Fetch NFT data if not provided
  const { data: fetchedNft, isLoading } = useQuery({
    queryKey: ['nft-visual', nftId],
    queryFn: async () => {
      const results = await base44.entities.JestToken.filter({ id: nftId });
      return results?.[0];
    },
    enabled: !!nftId && !providedNft
  });

  const nft = providedNft || fetchedNft;

  if (isLoading) {
    return (
      <div className={cn("animate-pulse bg-white/5 rounded-xl", aspectRatioClass(aspectRatio), className)} />
    );
  }

  if (!nft) {
    return null;
  }

  const rarityClass = RARITY_COLORS[nft.rarity] || RARITY_COLORS.common;
  const glowClass = showEffects ? RARITY_GLOW[nft.rarity] || '' : '';

  const animationProps = getAnimationProps(animation, animationSpeed);

  const content = (
    <motion.div
      className={cn(
        "relative rounded-xl overflow-hidden bg-gradient-to-br border",
        rarityClass,
        glowClass && `shadow-lg ${glowClass}`,
        interactive && "cursor-pointer group",
        className
      )}
      onClick={onClick}
      {...animationProps}
      whileHover={interactive ? { scale: 1.02, y: -4 } : undefined}
      transition={{ duration: 0.3 }}
    >
      {/* Image */}
      <div className={cn("relative overflow-hidden", aspectRatioClass(aspectRatio))}>
        {nft.image_url ? (
          <img 
            src={nft.image_url} 
            alt={nft.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : nft.animation_url ? (
          <video 
            src={nft.animation_url}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center">
            <Sparkles className="h-12 w-12 text-white/30" />
          </div>
        )}

        {/* Rarity Badge */}
        {showRarity && nft.rarity && (
          <div className="absolute top-3 left-3">
            <JBadge 
              variant={getRarityVariant(nft.rarity)} 
              size="sm"
              className="capitalize"
            >
              {nft.rarity}
            </JBadge>
          </div>
        )}

        {/* Edition Badge */}
        {nft.edition && nft.total_editions && (
          <div className="absolute top-3 right-3">
            <JBadge variant="secondary" size="sm">
              #{nft.edition}/{nft.total_editions}
            </JBadge>
          </div>
        )}

        {/* Hover Overlay */}
        {interactive && (
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Eye className="h-8 w-8 text-white" />
          </div>
        )}

        {/* Holographic Effect */}
        {showEffects && (nft.rarity === 'legendary' || nft.rarity === 'mythic') && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer pointer-events-none" />
        )}
      </div>

      {/* Details */}
      {showDetails && (
        <div className="p-4 bg-black/30 backdrop-blur-sm">
          <h3 className="font-semibold text-white truncate">{nft.name}</h3>
          {nft.artist_name && (
            <p className="text-sm text-gray-400 truncate">por {nft.artist_name}</p>
          )}
          {nft.price && (
            <div className="mt-2 flex items-center gap-1">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span className="font-bold text-white">{nft.price.toLocaleString()}</span>
              <span className="text-xs text-gray-500">JC</span>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );

  if (link) {
    const isExternal = link.startsWith('http');
    if (isExternal) {
      return <a href={link} target="_blank" rel="noopener noreferrer">{content}</a>;
    }
    return <Link to={createPageUrl(link)}>{content}</Link>;
  }

  return content;
}

function aspectRatioClass(ratio) {
  switch (ratio) {
    case 'portrait': return 'aspect-[3/4]';
    case 'landscape': return 'aspect-[4/3]';
    case 'auto': return '';
    default: return 'aspect-square';
  }
}

function getRarityVariant(rarity) {
  switch (rarity) {
    case 'legendary': return 'warning';
    case 'mythic': return 'danger';
    case 'epic': return 'default';
    case 'rare': return 'info';
    default: return 'secondary';
  }
}

function getAnimationProps(animation, speed) {
  switch (animation) {
    case 'float':
      return {
        animate: { y: [-5, 5, -5] },
        transition: { duration: 3 / speed, repeat: Infinity, ease: "easeInOut" }
      };
    case 'pulse':
      return {
        animate: { scale: [1, 1.02, 1] },
        transition: { duration: 2 / speed, repeat: Infinity, ease: "easeInOut" }
      };
    case 'rotate':
      return {
        animate: { rotateY: [0, 5, 0, -5, 0] },
        transition: { duration: 4 / speed, repeat: Infinity, ease: "easeInOut" }
      };
    default:
      return {};
  }
}