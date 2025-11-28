import React, { useState, useRef } from 'react';
import { Sparkles, ShoppingCart, Package, Loader2, Star } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.5)", color: "#6B7280" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.5)", color: "#10B981" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.6)", color: "#3B82F6" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.6)", color: "#8B5CF6" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.7)", color: "#F59E0B" },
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
  const rarityStyle = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
  const hasPhysical = item.metadata?.has_physical;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setRotateX((y - 0.5) * -12);
    setRotateY((x - 0.5) * 12);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  return (
    <div className="space-y-2">
      {/* Título acima do container */}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-white text-base truncate flex-1 mr-2">
          {item.title || cardData.name}
        </h3>
        <div className="flex gap-1.5 flex-shrink-0">
          <JBadge variant="default" size="sm" className="text-[10px]">
            <Sparkles className="h-2.5 w-2.5 mr-0.5" />
            NFT
          </JBadge>
          {hasPhysical && (
            <JBadge variant="success" size="sm" className="text-[10px]">
              <Package className="h-2.5 w-2.5" />
            </JBadge>
          )}
        </div>
      </div>

      {/* Container principal - mais compacto */}
      <div 
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        onClick={() => onOpenDetail?.(item)}
        className="relative rounded-xl overflow-hidden cursor-pointer transition-all duration-300"
        style={{
          background: '#0c0c12',
          border: `1px solid ${isHovered ? rarityStyle.color + '40' : 'rgba(255,255,255,0.08)'}`,
          boxShadow: isHovered ? `0 8px 30px -10px ${rarityStyle.glow}` : 'none',
        }}
      >
        {/* Área do NFT - container cinza interno */}
        <div 
          className="relative mx-3 mt-3 rounded-lg overflow-hidden"
          style={{ 
            background: '#1a1a24',
            height: '260px',
            perspective: '1000px',
          }}
        >
          {/* Badge de raridade */}
          <div className="absolute top-2 left-2 z-10">
            <div className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase",
              rarityStyle.bg, rarityStyle.text
            )}>
              <Star className="h-2.5 w-2.5 fill-current" />
              {rarity}
            </div>
          </div>

          {/* Card NFT 3D com parallax */}
          <div 
            className="absolute inset-0 flex items-center justify-center transition-transform duration-150 ease-out"
            style={{
              transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            <div className="transform scale-[0.38] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>
        </div>

        {/* Texto: clique para certificado */}
        <div className="text-center py-2">
          <p className="text-[10px] text-gray-600">
            Clique para ver • Vira para certificado
          </p>
        </div>

        {/* Footer: Info básica + Preço */}
        <div className="flex items-center justify-between px-3 pb-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 truncate">
              {cardData.collection || item.artist_name || 'Collection'}
            </p>
          </div>
          
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-lg font-bold text-white">{item.price}</span>
            <span className="text-xs text-gray-500">JC</span>
            <JButton
              onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
              disabled={isPurchasing}
              size="sm"
              className="ml-1"
              glow
            >
              {isPurchasing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
            </JButton>
          </div>
        </div>
      </div>
    </div>
  );
}