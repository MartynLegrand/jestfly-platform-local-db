import React, { useState, useRef } from 'react';
import { Sparkles, Package } from "lucide-react";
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
  common: { text: "text-gray-400", glow: "rgba(107,114,128,0.5)" },
  uncommon: { text: "text-emerald-400", glow: "rgba(16,185,129,0.5)" },
  rare: { text: "text-blue-400", glow: "rgba(59,130,246,0.6)" },
  epic: { text: "text-purple-400", glow: "rgba(139,92,246,0.6)" },
  legendary: { text: "text-amber-400", glow: "rgba(245,158,11,0.7)" },
};

export default function NFTStoreCard({
  item,
  cardDesign,
  onOpenDetail,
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
    setRotateX((y - 0.5) * -15);
    setRotateY((x - 0.5) * 15);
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
      onClick={() => onOpenDetail?.(item)}
      className="relative cursor-pointer group"
      style={{ perspective: '1000px' }}
    >
      {/* Container principal */}
      <div 
        className="relative rounded-2xl overflow-hidden transition-all duration-300"
        style={{
          background: '#1a1a24',
          border: isHovered ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.08)',
          boxShadow: isHovered 
            ? `0 25px 50px -12px ${rarityStyle.glow}`
            : '0 4px 20px rgba(0,0,0,0.3)',
        }}
      >
        {/* TÍTULO no topo */}
        <div className="p-4 pb-2">
          <h3 className="font-bold text-white text-base truncate">
            {item.title || cardData.name}
          </h3>
        </div>

        {/* Área do Card 3D - centralizado */}
        <div className="relative px-4 py-6 flex items-center justify-center min-h-[280px]">
          {/* Glow de fundo */}
          <div 
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              background: `radial-gradient(ellipse at 50% 50%, ${rarityStyle.glow}, transparent 70%)`,
              opacity: isHovered ? 0.6 : 0.2,
            }}
          />

          {/* Card 3D com parallax */}
          <div 
            className="relative transition-all duration-200 ease-out"
            style={{
              transform: `
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg) 
                scale(${isHovered ? 1.08 : 1})
                translateZ(${isHovered ? 40 : 0}px)
              `,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Sombra do card */}
            <div 
              className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-4/5 h-6 rounded-full blur-xl transition-all duration-300"
              style={{
                background: 'rgba(0,0,0,0.5)',
                opacity: isHovered ? 0.8 : 0.4,
                transform: `scaleX(${isHovered ? 1.1 : 1})`,
              }}
            />

            {/* Card NFT */}
            <div className="transform scale-[0.45] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>

          {/* Badges */}
          <div className="absolute top-2 right-2 flex flex-col gap-1">
            <JBadge variant="default" size="sm" className="text-[9px]">
              <Sparkles className="h-2.5 w-2.5 mr-0.5" />
              NFT
            </JBadge>
            {hasPhysical && (
              <JBadge variant="success" size="sm" className="text-[9px]">
                <Package className="h-2.5 w-2.5 mr-0.5" />
                Físico
              </JBadge>
            )}
          </div>
        </div>

        {/* Infos básicas e Preço - footer */}
        <div className="p-4 pt-2 flex items-end justify-between border-t border-white/5">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 truncate">
              {cardData.collection || item.artist_name || 'Exclusive'}
            </p>
            <p className={cn("text-xs font-medium capitalize", rarityStyle.text)}>
              {rarity}
            </p>
          </div>
          
          <div className="text-right">
            <p className="text-[10px] text-gray-600 uppercase">Preço</p>
            <p className="text-lg font-bold text-white">
              {item.price} <span className="text-xs text-gray-500">JC</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}