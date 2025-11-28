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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.4)", gradient: "from-gray-500/30" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.5)", gradient: "from-emerald-500/30" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.6)", gradient: "from-blue-500/30" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.6)", gradient: "from-purple-500/30" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.7)", gradient: "from-amber-500/30" },
};

export default function NFTStoreCard({
  item,
  cardDesign,
  onPurchase,
  onOpenDetail,
  isPurchasing,
}) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState({ rotateX: 0, rotateY: 0, isHovered: false });

  const cardData = cardDesign?.card_data || item.metadata?.card_data || {};
  const templateId = cardDesign?.template_id || item.metadata?.card_template || 'basic';
  const CardComponent = CARD_COMPONENTS[templateId] || BasicCard;
  const rarity = (cardData.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
  const hasPhysical = item.metadata?.has_physical;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setTransform(prev => ({
      ...prev,
      rotateX: (y - 0.5) * -15,
      rotateY: (x - 0.5) * 15,
    }));
  };

  const handleMouseLeave = () => {
    setTransform({ rotateX: 0, rotateY: 0, isHovered: false });
  };
  
  const handleMouseEnter = () => {
    setTransform(prev => ({ ...prev, isHovered: true }));
  };

  const { rotateX, rotateY, isHovered } = transform;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative group"
      style={{ perspective: '1200px' }}
    >
      {/* Ambient glow */}
      <div 
        className="absolute -inset-8 rounded-[40px] blur-3xl -z-10 transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse at 50% 30%, ${rarityStyle.glow}, transparent 70%)`,
          opacity: isHovered ? 1 : 0.4,
        }}
      />

      {/* Main container */}
      <div className="relative">
        
        {/* 3D NFT Card - Large and floating */}
        <div 
          className="relative flex items-center justify-center cursor-pointer"
          onClick={() => onOpenDetail?.(item)}
          style={{ minHeight: '380px' }}
        >
          {/* Ground reflection */}
          <div 
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-12 rounded-full blur-2xl transition-opacity duration-500"
            style={{
              background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent)`,
              opacity: isHovered ? 0.8 : 0.4,
            }}
          />

          {/* Floating NFT Card with 3D tilt - CSS transitions instead of framer-motion */}
          <div
            className="transform-gpu relative z-10 transition-transform duration-200 ease-out"
            style={{ 
              transformStyle: 'preserve-3d',
              transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(${isHovered ? -20 : 0}px) scale(${isHovered ? 1.03 : 1})`,
            }}
          >
            {/* Card at larger scale */}
            <div className="transform scale-[0.68] sm:scale-[0.72] lg:scale-[0.75] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>

          {/* Badges overlay - top corners */}
          <div className="absolute top-2 left-2 z-20">
            <div className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold backdrop-blur-md border",
              rarityStyle.bg, rarityStyle.text, "border-white/10"
            )}>
              <Star className="h-3.5 w-3.5 fill-current" />
              <span className="uppercase tracking-wide">{rarity}</span>
            </div>
          </div>

          <div className="absolute top-2 right-2 z-20 flex flex-col gap-1.5">
            <JBadge variant="default" size="sm" className="backdrop-blur-md border border-white/10">
              <Sparkles className="h-3 w-3 mr-1" />
              NFT
            </JBadge>
            {hasPhysical && (
              <JBadge variant="success" size="sm" className="backdrop-blur-md border border-white/10">
                <Package className="h-3 w-3 mr-1" />
                +Físico
              </JBadge>
            )}
          </div>

          {/* View details hint */}
          <div 
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 transition-all duration-300"
            style={{ 
              opacity: isHovered ? 1 : 0, 
              transform: `translateX(-50%) translateY(${isHovered ? 0 : 10}px)` 
            }}
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-white text-sm">
              <Eye className="h-4 w-4" />
              Ver detalhes
            </div>
          </div>
        </div>

        {/* Minimal info bar at bottom */}
        <div 
          className="relative mt-2 p-4 rounded-2xl border backdrop-blur-sm"
          style={{
            background: 'rgba(10,10,18,0.8)',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <div className="flex items-center justify-between gap-4">
            {/* Left: Title and collection */}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-white text-lg truncate">
                {item.title || cardData.name}
              </h3>
              <p className="text-sm text-gray-400 truncate">
                {cardData.collection || item.artist_name || 'Exclusive'}
              </p>
            </div>

            {/* Right: Price and buy */}
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="text-right">
                <p className="text-xs text-gray-500">Preço</p>
                <p className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                  {item.price} JC
                </p>
              </div>
              
              <JButton
                onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
                disabled={isPurchasing}
                glow
                size="sm"
              >
                {isPurchasing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShoppingCart className="h-4 w-4" />
                )}
              </JButton>
            </div>
          </div>

          {/* Stock indicator - only if limited */}
          {item.stock > 0 && item.stock < 50 && (
            <div className="mt-3 pt-3 border-t border-white/5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Edição limitada</span>
                <span className={cn("font-bold", rarityStyle.text)}>{item.stock} restantes</span>
              </div>
              <div className="mt-1.5 h-1 bg-gray-800 rounded-full overflow-hidden">
                <motion.div 
                  className={cn("h-full rounded-full bg-gradient-to-r", rarityStyle.gradient, "to-transparent")}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, item.stock * 2)}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}