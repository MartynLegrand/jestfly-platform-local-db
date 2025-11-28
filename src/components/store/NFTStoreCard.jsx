import React, { useState, useRef } from 'react';
import { motion } from "framer-motion";
import { Sparkles, ShoppingCart, Package, Loader2, Star, Eye } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Cards para renderização
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

const CARD_COMPONENTS = {
  basic: BasicCard,
  holographic: HolographicCard,
  premium: PremiumCard,
  traditional: TraditionalCard,
  pass: PassTicket,
};

const RARITY_CONFIG = {
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.4)", gradient: "from-gray-500/30", accent: "#6B7280" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.5)", gradient: "from-emerald-500/30", accent: "#10B981" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.6)", gradient: "from-blue-500/30", accent: "#3B82F6" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.6)", gradient: "from-purple-500/30", accent: "#8B5CF6" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.7)", gradient: "from-amber-500/30", accent: "#F59E0B" },
};

export default function NFTStoreCard({
  item,
  cardDesign,
  onPurchase,
  onOpenDetail,
  isPurchasing,
}) {
  const cardRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const cardData = cardDesign?.card_data || item.metadata?.card_data || {};
  const templateId = cardDesign?.template_id || item.metadata?.card_template || 'basic';
  const CardComponent = CARD_COMPONENTS[templateId] || BasicCard;
  const rarity = (cardData.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
  const hasPhysical = item.metadata?.has_physical;

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative group"
    >
      {/* Ambient glow - suave e sem flicker */}
      <div 
        className="absolute -inset-6 rounded-[32px] blur-2xl pointer-events-none transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse at 50% 40%, ${rarityStyle.glow}, transparent 70%)`,
          opacity: isHovered ? 0.8 : 0.3,
        }}
      />

      {/* Main Card Container */}
      <div 
        className="relative rounded-2xl overflow-hidden cursor-pointer"
        onClick={() => onOpenDetail?.(item)}
        style={{
          background: `linear-gradient(180deg, rgba(20,20,30,0.95) 0%, rgba(10,10,18,0.98) 100%)`,
        }}
      >
        {/* Top border accent */}
        <div 
          className="absolute top-0 left-0 right-0 h-[2px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${rarityStyle.accent}, transparent)`,
            opacity: isHovered ? 1 : 0.5,
            transition: 'opacity 0.3s',
          }}
        />

        {/* NFT Card Display Area */}
        <div className="relative pt-6 pb-4 px-4 flex items-center justify-center">
          {/* Ground glow */}
          <div 
            className="absolute bottom-0 left-1/2 w-40 h-16 rounded-full blur-2xl pointer-events-none transition-all duration-500"
            style={{
              background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent)`,
              opacity: isHovered ? 0.6 : 0.25,
              transform: `translateX(-50%) scaleX(${isHovered ? 1.2 : 1})`,
            }}
          />

          {/* NFT Card with smooth hover */}
          <div
            className="relative z-10 transition-transform duration-300 ease-out"
            style={{
              transform: isHovered ? 'translateY(-12px) scale(1.02)' : 'translateY(0) scale(1)',
            }}
          >
            <div className="transform scale-[0.68] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>

          {/* Badges overlay */}
          <div className="absolute top-4 left-4 z-20">
            <div className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold backdrop-blur-sm",
              rarityStyle.bg, rarityStyle.text
            )}
            style={{ border: `1px solid ${rarityStyle.accent}30` }}
            >
              <Star className="h-3 w-3 fill-current" />
              <span className="uppercase tracking-wide">{rarity}</span>
            </div>
          </div>

          <div className="absolute top-4 right-4 z-20 flex flex-col gap-1.5">
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-purple-500/20 text-purple-300 backdrop-blur-sm border border-purple-500/20">
              <Sparkles className="h-3 w-3" />
              NFT
            </div>
            {hasPhysical && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-300 backdrop-blur-sm border border-emerald-500/20">
                <Package className="h-3 w-3" />
                +Físico
              </div>
            )}
          </div>

          {/* View hint on hover */}
          <div 
            className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 transition-all duration-300"
            style={{
              opacity: isHovered ? 1 : 0,
              transform: `translateX(-50%) translateY(${isHovered ? 0 : 8}px)`,
            }}
          >
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-white/90 text-xs font-medium">
              <Eye className="h-3.5 w-3.5" />
              Ver detalhes
            </div>
          </div>
        </div>

        {/* Info Section - Clean Design */}
        <div 
          className="relative px-5 pb-5 pt-3"
          style={{
            background: `linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.4) 100%)`,
          }}
        >
          {/* Separator line */}
          <div 
            className="absolute top-0 left-5 right-5 h-px"
            style={{
              background: `linear-gradient(90deg, transparent, ${rarityStyle.accent}40, transparent)`,
            }}
          />

          {/* Title & Collection */}
          <div className="mb-4">
            <h3 className="font-bold text-white text-lg leading-tight truncate">
              {item.title || cardData.name}
            </h3>
            <p className="text-sm text-gray-500 truncate mt-0.5">
              {cardData.collection || item.artist_name || 'Exclusive Collection'}
            </p>
          </div>

          {/* Price & Action Row */}
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-600 mb-0.5">Preço</p>
              <div className="flex items-baseline gap-1">
                <span 
                  className="text-2xl font-bold"
                  style={{ color: rarityStyle.accent }}
                >
                  {item.price}
                </span>
                <span className="text-sm font-medium text-gray-400">JC</span>
              </div>
            </div>
            
            <JButton
              onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
              disabled={isPurchasing}
              glow
              size="sm"
              className="px-4"
            >
              {isPurchasing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4 mr-1.5" />
                  Comprar
                </>
              )}
            </JButton>
          </div>

          {/* Stock indicator */}
          {item.stock > 0 && item.stock < 50 && (
            <div className="mt-4 pt-3 border-t border-white/5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-600">Edição limitada</span>
                <span className={cn("font-semibold", rarityStyle.text)}>{item.stock} restantes</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${Math.min(100, item.stock * 2)}%`,
                    background: `linear-gradient(90deg, ${rarityStyle.accent}, transparent)`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}