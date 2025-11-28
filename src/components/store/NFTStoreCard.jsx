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
  const [isFlipped, setIsFlipped] = useState(false);

  const cardData = cardDesign?.card_data || item.metadata?.card_data || {};
  const templateId = cardDesign?.template_id || item.metadata?.card_template || 'basic';
  const CardComponent = CARD_COMPONENTS[templateId] || BasicCard;
  const rarity = (cardData.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
  const hasPhysical = item.metadata?.has_physical;

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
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

  const handleCardClick = (e) => {
    e.stopPropagation();
    setIsFlipped(!isFlipped);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative group"
    >
      {/* Container principal */}
      <div 
        className="relative rounded-2xl overflow-hidden transition-all duration-300"
        style={{
          background: '#0c0c14',
          border: `1px solid ${isHovered ? rarityStyle.color + '40' : 'rgba(255,255,255,0.08)'}`,
          boxShadow: isHovered ? `0 12px 40px -12px ${rarityStyle.glow}` : 'none',
        }}
      >
        {/* Header - Título */}
        <div className="p-3 pb-2 flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white text-sm truncate">
              {item.title || cardData.name}
            </h3>
            <p className="text-[10px] text-gray-500 truncate">
              {cardData.collection || item.artist_name || 'Collection'}
            </p>
          </div>
          <div className="flex gap-1 ml-2">
            <div className={cn(
              "flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold",
              rarityStyle.bg, rarityStyle.text
            )}>
              <Star className="h-2 w-2 fill-current" />
              {rarity.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Área do NFT Card 3D - Clicável para virar */}
        <div 
          className="relative mx-3 mb-3 rounded-xl overflow-hidden cursor-pointer"
          style={{ 
            perspective: '1000px',
            height: '280px',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(0,0,0,0.2) 100%)',
          }}
          onClick={handleCardClick}
        >
          {/* Container do flip */}
          <div
            className="relative w-full h-full transition-transform duration-500"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${isFlipped ? 0 : rotateX}deg) rotateY(${isFlipped ? 180 : rotateY}deg)`,
            }}
          >
            {/* Frente - NFT Card */}
            <div 
              className="absolute inset-0 flex items-center justify-center backface-hidden"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div className="transform scale-[0.52] origin-center">
                <CardComponent {...cardData} />
              </div>
            </div>

            {/* Verso - Certificado */}
            <div 
              className="absolute inset-0 flex items-center justify-center backface-hidden"
              style={{ 
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <div className="w-[90%] h-[90%] bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 border border-gray-700 flex flex-col">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-700">
                  <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <Star className="w-3 h-3 text-amber-400 fill-current" />
                  </div>
                  <span className="text-white text-xs font-bold">Certificado</span>
                </div>
                <div className="flex-1 space-y-2 text-[10px]">
                  <div>
                    <span className="text-gray-500">Nome:</span>
                    <span className="text-white ml-1">{cardData.name || item.title}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Coleção:</span>
                    <span className="text-white ml-1">{cardData.collection || 'Exclusive'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Edição:</span>
                    <span className="text-white ml-1">{cardData.edition || '1/1'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Raridade:</span>
                    <span className={cn("ml-1 font-bold capitalize", rarityStyle.text)}>{rarity}</span>
                  </div>
                </div>
                <p className="text-[8px] text-gray-600 text-center mt-2">Clique para voltar</p>
              </div>
            </div>
          </div>

          {/* Hint de clique */}
          <div 
            className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded-full bg-black/60 text-[9px] text-white/70 transition-opacity duration-200 pointer-events-none"
            style={{ opacity: isHovered && !isFlipped ? 0.8 : 0 }}
          >
            Clique para ver certificado
          </div>

          {/* Badges */}
          <div className="absolute top-2 right-2 flex flex-col gap-1">
            <JBadge variant="default" size="sm" className="text-[8px] backdrop-blur-sm">
              <Sparkles className="h-2 w-2 mr-0.5" />
              NFT
            </JBadge>
            {hasPhysical && (
              <JBadge variant="success" size="sm" className="text-[8px] backdrop-blur-sm">
                <Package className="h-2 w-2 mr-0.5" />
                +Físico
              </JBadge>
            )}
          </div>
        </div>

        {/* Footer - Infos e Preço */}
        <div className="px-3 pb-3">
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/30">
            <div className="flex-1 min-w-0">
              <p className="text-[9px] text-gray-500 uppercase">Preço</p>
              <p className="text-base font-bold" style={{ color: rarityStyle.color }}>
                {item.price} <span className="text-[10px] text-gray-500 font-normal">JC</span>
              </p>
            </div>
            
            <div className="flex gap-2">
              <JButton
                onClick={(e) => { e.stopPropagation(); onOpenDetail?.(item); }}
                variant="outline"
                size="sm"
                className="text-[10px] px-2"
              >
                Detalhes
              </JButton>
              <JButton
                onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
                disabled={isPurchasing}
                size="sm"
                className="text-[10px] px-2"
                glow
              >
                {isPurchasing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <>
                    <ShoppingCart className="h-3 w-3 mr-1" />
                    Comprar
                  </>
                )}
              </JButton>
            </div>
          </div>

          {/* Stock */}
          {item.stock > 0 && item.stock < 50 && (
            <p className="text-[9px] text-center text-gray-600 mt-2">
              <span className={rarityStyle.text}>{item.stock}</span> restantes
            </p>
          )}
        </div>
      </div>
    </div>
  );
}