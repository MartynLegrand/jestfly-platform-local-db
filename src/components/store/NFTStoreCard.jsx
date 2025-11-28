import React, { useState, useRef } from 'react';
import { motion } from "framer-motion";
import { Sparkles, ShoppingCart, Package, Loader2, Star } from "lucide-react";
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

const RARITY_COLORS = {
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.3)" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.4)" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.5)" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.5)" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.6)" },
};

export default function NFTStoreCard({
  item,
  cardDesign,
  onPurchase,
  onOpenDetail,
  isPurchasing,
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const cardData = cardDesign?.card_data || item.metadata?.card_data || {};
  const templateId = cardDesign?.template_id || item.metadata?.card_template || 'basic';
  const CardComponent = CARD_COMPONENTS[templateId] || BasicCard;
  const rarity = (cardData.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_COLORS[rarity] || RARITY_COLORS.common;
  const hasPhysical = item.metadata?.has_physical;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -15);
    setRotateY((x - 0.5) * 15);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative group cursor-pointer"
      onClick={() => onOpenDetail?.(item)}
      style={{ perspective: '1000px' }}
    >
      {/* Glow effect behind card */}
      <div 
        className="absolute -inset-4 rounded-3xl blur-2xl transition-opacity duration-500 -z-10"
        style={{
          background: `radial-gradient(circle, ${rarityStyle.glow}, transparent 70%)`,
          opacity: isHovered ? 0.8 : 0.3,
        }}
      />

      {/* Main container */}
      <div className="relative bg-[#0a0a12] border border-gray-800/50 rounded-2xl overflow-visible">
        
        {/* 3D NFT Card floating above */}
        <div 
          className="relative h-[280px] flex items-center justify-center overflow-visible"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(79,70,229,0.08) 0%, transparent 70%)',
          }}
        >
          {/* Floating platform / reflection */}
          <div 
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-8 rounded-full blur-xl transition-all duration-300"
            style={{
              background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent)`,
              opacity: isHovered ? 0.6 : 0.3,
              transform: `translateX(-50%) scale(${isHovered ? 1.2 : 1})`,
            }}
          />

          {/* 3D Card with tilt effect */}
          <motion.div
            animate={{
              rotateX,
              rotateY,
              y: isHovered ? -15 : 0,
            }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="transform-gpu"
            style={{
              transformStyle: 'preserve-3d',
            }}
          >
            <div className="transform scale-[0.55] origin-center">
              <CardComponent {...cardData} />
            </div>
          </motion.div>

          {/* Badges */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-20">
            <JBadge variant="info" size="sm" className="backdrop-blur-sm">
              <Sparkles className="h-3 w-3 mr-1" />
              NFT
            </JBadge>
            {hasPhysical && (
              <JBadge variant="success" size="sm" className="backdrop-blur-sm">
                <Package className="h-3 w-3 mr-1" />
                +Físico
              </JBadge>
            )}
          </div>

          {/* Rarity indicator */}
          <div className="absolute top-3 left-3 z-20">
            <div className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium backdrop-blur-sm",
              rarityStyle.bg, rarityStyle.text
            )}>
              <Star className="h-3 w-3 fill-current" />
              <span className="capitalize">{rarity}</span>
            </div>
          </div>
        </div>

        {/* Info section */}
        <div className="p-4 pt-2 border-t border-gray-800/50">
          <h3 className="font-bold text-white text-lg truncate mb-1">
            {item.title}
          </h3>
          <p className="text-sm text-gray-400 truncate mb-3">
            {item.artist_name || cardData.collection || 'Exclusive Collection'}
          </p>

          {/* Price and action */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-gray-500">Preço</p>
              <p className="text-xl font-bold text-emerald-400">
                {item.price} <span className="text-sm text-gray-500">JC</span>
              </p>
            </div>
            
            <JButton
              onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
              disabled={isPurchasing}
              glow
              className="flex-shrink-0"
            >
              {isPurchasing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4 mr-1" />
                  Comprar
                </>
              )}
            </JButton>
          </div>

          {/* Stock indicator */}
          {item.stock > 0 && item.stock < 100 && (
            <div className="mt-3 pt-3 border-t border-gray-800/50">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Restam</span>
                <span className="text-amber-400 font-medium">{item.stock} unidades</span>
              </div>
              <div className="mt-1.5 h-1 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                  style={{ width: `${Math.min(100, item.stock)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hover effect lines */}
      <div 
        className="absolute inset-0 rounded-2xl pointer-events-none transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `linear-gradient(135deg, transparent 40%, ${rarityStyle.glow} 50%, transparent 60%)`,
          backgroundSize: '200% 200%',
          animation: isHovered ? 'shimmer 2s linear infinite' : 'none',
        }}
      />

      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 200%; }
          100% { background-position: -200% -200%; }
        }
      `}</style>
    </motion.div>
  );
}