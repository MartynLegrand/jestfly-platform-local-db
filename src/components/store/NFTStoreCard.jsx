import React, { useState, useRef } from 'react';
import { Sparkles, ShoppingCart, Package, Loader2, Star, Eye } from "lucide-react";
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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.6)", color: "#6B7280" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.6)", color: "#10B981" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.7)", color: "#3B82F6" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.7)", color: "#8B5CF6" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.8)", color: "#F59E0B" },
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
    setRotateX((y - 0.5) * -8);
    setRotateY((x - 0.5) * 8);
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
      style={{ perspective: '1000px' }}
    >
      {/* Container principal com borda de rarity */}
      <div 
        className="relative rounded-2xl overflow-visible transition-all duration-300"
        style={{
          background: 'linear-gradient(180deg, #12121a 0%, #0a0a0f 100%)',
          border: `1px solid ${isHovered ? rarityStyle.color + '60' : 'rgba(255,255,255,0.08)'}`,
          boxShadow: isHovered 
            ? `0 20px 60px -20px ${rarityStyle.glow}, 0 0 0 1px ${rarityStyle.color}30`
            : '0 8px 32px -8px rgba(0,0,0,0.5)',
        }}
      >
        {/* Glow de fundo */}
        <div 
          className="absolute -inset-4 rounded-3xl blur-2xl transition-opacity duration-500 -z-10"
          style={{
            background: `radial-gradient(ellipse at 50% 20%, ${rarityStyle.glow}, transparent 70%)`,
            opacity: isHovered ? 0.8 : 0.3,
          }}
        />

        {/* Área do NFT - card sobressaindo para cima */}
        <div className="relative pt-4 px-4 pb-2">
          {/* NFT Card com efeito 3D */}
          <div 
            className="relative mx-auto transition-all duration-200 ease-out"
            style={{
              transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(${isHovered ? -12 : 0}px) translateZ(${isHovered ? 30 : 0}px)`,
              transformStyle: 'preserve-3d',
              marginTop: '-60px', // Faz o card "sair" do container
            }}
          >
            {/* Reflexo/sombra embaixo */}
            <div 
              className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-3/4 h-8 rounded-full blur-xl transition-all duration-300"
              style={{
                background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent)`,
                opacity: isHovered ? 0.9 : 0.5,
              }}
            />

            {/* Card NFT em escala menor */}
            <div className="transform scale-[0.48] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>

          {/* Badges flutuantes sobre o card */}
          <div className="absolute top-0 left-3 z-20 flex flex-col gap-1.5">
            <div className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold border",
              rarityStyle.bg, rarityStyle.text, "border-white/10 backdrop-blur-sm"
            )}>
              <Star className="h-2.5 w-2.5 fill-current" />
              {rarity.toUpperCase()}
            </div>
          </div>

          <div className="absolute top-0 right-3 z-20 flex flex-col gap-1">
            <JBadge variant="default" size="sm" className="text-[9px] backdrop-blur-sm border border-white/10">
              <Sparkles className="h-2.5 w-2.5 mr-0.5" />
              NFT
            </JBadge>
            {hasPhysical && (
              <JBadge variant="success" size="sm" className="text-[9px] backdrop-blur-sm border border-white/10">
                <Package className="h-2.5 w-2.5 mr-0.5" />
                +Físico
              </JBadge>
            )}
          </div>
        </div>

        {/* Linha divisória com gradiente */}
        <div 
          className="h-px mx-4 transition-all duration-300"
          style={{
            background: isHovered 
              ? `linear-gradient(90deg, transparent, ${rarityStyle.color}50, transparent)`
              : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)',
          }}
        />

        {/* Info e ação */}
        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-bold text-white text-sm truncate">
              {item.title || cardData.name}
            </h3>
            <p className="text-xs text-gray-500 truncate">
              {cardData.collection || item.artist_name || 'Exclusive Collection'}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[9px] text-gray-600 uppercase tracking-wide">Preço</p>
              <p className="text-lg font-bold text-white flex items-baseline gap-1">
                <span style={{ color: rarityStyle.color }}>{item.price}</span>
                <span className="text-[10px] text-gray-500 font-normal">JC</span>
              </p>
            </div>
            
            <JButton
              onClick={(e) => { e.stopPropagation(); onPurchase?.(item); }}
              disabled={isPurchasing}
              size="sm"
              className="flex-shrink-0"
              glow
            >
              {isPurchasing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5 mr-1" />
                  Comprar
                </>
              )}
            </JButton>
          </div>

          {/* Stock indicator */}
          {item.stock > 0 && item.stock < 50 && (
            <div className="pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-gray-600">Edição limitada</span>
                <span className={cn("font-bold", rarityStyle.text)}>{item.stock} restantes</span>
              </div>
            </div>
          )}
        </div>

        {/* Hover overlay com hint */}
        <div 
          className="absolute inset-0 rounded-2xl flex items-center justify-center bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 pointer-events-none"
          style={{ opacity: isHovered ? 1 : 0 }}
        >
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md text-white text-sm font-medium">
            <Eye className="h-4 w-4" />
            Ver detalhes
          </div>
        </div>
      </div>
    </div>
  );
}