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
    setRotateX((y - 0.5) * -10);
    setRotateY((x - 0.5) * 10);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative group cursor-pointer"
      onClick={() => onOpenDetail?.(item)}
    >
      {/* Título acima do card */}
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-bold text-white text-sm truncate flex-1 mr-2">
          {item.title || cardData.name}
        </h3>
        <div className="flex gap-1">
          <JBadge variant="default" size="sm" className="text-[9px]">
            <Sparkles className="h-2.5 w-2.5 mr-0.5" />
            NFT
          </JBadge>
          {hasPhysical && (
            <JBadge variant="success" size="sm" className="text-[9px]">
              <Package className="h-2.5 w-2.5" />
            </JBadge>
          )}
        </div>
      </div>

      {/* Container principal */}
      <div 
        className="relative rounded-2xl overflow-hidden transition-all duration-300"
        style={{
          background: '#0a0a0f',
          border: `1px solid ${isHovered ? rarityStyle.color + '50' : 'rgba(255,255,255,0.1)'}`,
          boxShadow: isHovered 
            ? `0 20px 50px -15px ${rarityStyle.glow}`
            : '0 4px 20px -5px rgba(0,0,0,0.4)',
        }}
      >
        {/* Área do NFT Card 3D com parallax */}
        <div 
          className="relative bg-gray-900/50 p-4 flex items-center justify-center"
          style={{ perspective: '1000px' }}
        >
          {/* Card NFT com efeito 3D */}
          <div 
            className="transition-transform duration-150 ease-out"
            style={{
              transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${isHovered ? 1.02 : 1})`,
              transformStyle: 'preserve-3d',
            }}
          >
            <div className="transform scale-[0.42] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>

          {/* Badge de raridade */}
          <div className="absolute top-3 left-3">
            <div className={cn(
              "flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold",
              rarityStyle.bg, rarityStyle.text
            )}>
              <Star className="h-2.5 w-2.5 fill-current" />
              {rarity.toUpperCase()}
            </div>
          </div>

          {/* Texto de ação */}
          <div className="absolute bottom-2 left-0 right-0 text-center">
            <p className="text-[10px] text-gray-500">
              Clique para ver • Vira para certificado
            </p>
          </div>
        </div>

        {/* Footer: Infos básicas + Preço */}
        <div className="flex items-center justify-between p-3 bg-black/50 border-t border-white/5">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-gray-500 truncate">
              {cardData.collection || item.artist_name || 'Collection'}
            </p>
            {item.stock > 0 && item.stock < 50 && (
              <p className={cn("text-[9px] font-medium", rarityStyle.text)}>
                {item.stock} restantes
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-lg font-bold text-white">
                {item.price} <span className="text-xs text-gray-500">JC</span>
              </p>
            </div>
            <JButton
              onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
              disabled={isPurchasing}
              size="sm"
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