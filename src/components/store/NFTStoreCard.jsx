import React, { useState, useRef } from 'react';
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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.5)" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.5)" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.6)" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.6)" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.7)" },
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
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative pt-[200px]" // Espaço para o card flutuar
      style={{ perspective: '1000px' }}
    >
      {/* NFT Card flutuando ACIMA do container de compra */}
      <div 
        className="absolute top-0 left-1/2 z-20 cursor-pointer"
        onClick={() => onOpenDetail?.(item)}
        style={{
          transform: `translateX(-50%) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(${isHovered ? -10 : 0}px) scale(${isHovered ? 1.02 : 1})`,
          transition: 'transform 0.15s ease-out',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Glow atrás do card */}
        <div 
          className="absolute inset-0 -z-10 blur-3xl rounded-3xl transition-opacity duration-300"
          style={{
            background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent 70%)`,
            opacity: isHovered ? 1 : 0.5,
            transform: 'scale(1.3) translateY(20px)',
          }}
        />
        
        {/* Card NFT */}
        <div className="transform scale-[0.52] origin-top">
          <CardComponent {...cardData} />
        </div>
      </div>

      {/* Sombra/reflexo no chão */}
      <div 
        className="absolute top-[195px] left-1/2 -translate-x-1/2 w-32 h-6 rounded-full blur-xl z-10 transition-all duration-300"
        style={{
          background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent)`,
          opacity: isHovered ? 0.7 : 0.4,
          transform: `translateX(-50%) scaleX(${isHovered ? 1.2 : 1})`,
        }}
      />

      {/* Container de compra */}
      <div 
        className="relative bg-[#0c0c14] border border-gray-800/60 rounded-2xl overflow-hidden"
        style={{
          boxShadow: isHovered ? `0 0 40px ${rarityStyle.glow}` : 'none',
          transition: 'box-shadow 0.3s ease',
        }}
      >
        {/* Badges no topo do container */}
        <div className="absolute top-3 left-3 z-10 flex gap-2">
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold backdrop-blur-md border border-white/10",
            rarityStyle.bg, rarityStyle.text
          )}>
            <Star className="h-3 w-3 fill-current" />
            {rarity.toUpperCase()}
          </div>
        </div>

        <div className="absolute top-3 right-3 z-10 flex gap-1.5">
          <JBadge variant="default" size="sm" className="text-[10px] backdrop-blur-md">
            <Sparkles className="h-2.5 w-2.5 mr-0.5" />
            NFT
          </JBadge>
          {hasPhysical && (
            <JBadge variant="success" size="sm" className="text-[10px] backdrop-blur-md">
              <Package className="h-2.5 w-2.5" />
            </JBadge>
          )}
        </div>

        {/* Área vazia onde o card "encaixa" visualmente */}
        <div 
          className="h-[60px] cursor-pointer relative"
          onClick={() => onOpenDetail?.(item)}
        >
          {/* Hint de clique */}
          <div 
            className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 backdrop-blur text-white/60 text-xs transition-opacity duration-200"
            style={{ opacity: isHovered ? 1 : 0 }}
          >
            <Eye className="h-3 w-3" />
            Ver detalhes
          </div>
        </div>

        {/* Info e ação */}
        <div className="p-4 pt-2 space-y-3">
          <div>
            <h3 className="font-bold text-white text-base truncate">
              {item.title || cardData.name}
            </h3>
            <p className="text-xs text-gray-500 truncate">
              {cardData.collection || item.artist_name || 'Exclusive Collection'}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-gray-600 uppercase">Preço</p>
              <p className="text-lg font-bold text-emerald-400">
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
                <>
                  <ShoppingCart className="h-3.5 w-3.5 mr-1" />
                  Comprar
                </>
              )}
            </JButton>
          </div>

          {/* Stock */}
          {item.stock > 0 && item.stock < 50 && (
            <div className="pt-2 border-t border-gray-800/50">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-gray-600">Edição limitada</span>
                <span className={cn("font-bold", rarityStyle.text)}>{item.stock} restantes</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}