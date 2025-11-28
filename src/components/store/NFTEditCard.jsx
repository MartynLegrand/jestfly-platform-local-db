import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Sparkles, Package, Star, Edit, Trash2, Eye, MoreVertical } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.4)", accent: "#6B7280" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.5)", accent: "#10B981" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.6)", accent: "#3B82F6" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.6)", accent: "#8B5CF6" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.7)", accent: "#F59E0B" },
};

const STATUS_CONFIG = {
  draft: { text: "text-gray-400", bg: "bg-gray-500/20", label: "Rascunho" },
  active: { text: "text-emerald-400", bg: "bg-emerald-500/20", label: "Ativo" },
  sold_out: { text: "text-red-400", bg: "bg-red-500/20", label: "Esgotado" },
  archived: { text: "text-gray-500", bg: "bg-gray-600/20", label: "Arquivado" },
};

export default function NFTEditCard({
  item,
  cardDesign,
  onEdit,
  onDelete,
  onPreview,
}) {
  const [isHovered, setIsHovered] = useState(false);

  const cardData = cardDesign?.card_data || item.metadata?.card_data || {};
  const templateId = cardDesign?.template_id || item.metadata?.card_template || 'basic';
  const CardComponent = CARD_COMPONENTS[templateId] || BasicCard;
  const rarity = (cardData.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
  const hasPhysical = item.metadata?.has_physical || cardData.hasPhysicalProduct;
  const status = item.status || 'draft';
  const statusStyle = STATUS_CONFIG[status] || STATUS_CONFIG.draft;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative group"
    >
      {/* Ambient glow */}
      <div 
        className="absolute -inset-4 rounded-[28px] blur-2xl pointer-events-none transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse at 50% 40%, ${rarityStyle.glow}, transparent 70%)`,
          opacity: isHovered ? 0.6 : 0.2,
        }}
      />

      {/* Main Container */}
      <div className="relative">
        {/* NFT Card Display */}
        <div className="relative flex items-center justify-center pb-3">
          {/* Ground glow */}
          <div 
            className="absolute bottom-0 left-1/2 w-48 h-16 rounded-full blur-2xl pointer-events-none transition-all duration-500"
            style={{
              background: `radial-gradient(ellipse, ${rarityStyle.glow}, transparent)`,
              opacity: isHovered ? 0.5 : 0.2,
              transform: `translateX(-50%) scaleX(${isHovered ? 1.2 : 1})`,
            }}
          />

          {/* NFT Card - LARGE */}
          <div
            className="relative z-10 transition-transform duration-300 ease-out"
            style={{
              transform: isHovered ? 'translateY(-10px) scale(1.02)' : 'translateY(0) scale(1)',
            }}
          >
            <div className="transform scale-[0.82] origin-center">
              <CardComponent {...cardData} />
            </div>
          </div>

          {/* Status Badge - Top Left */}
          <div className="absolute top-2 left-0 z-20">
            <div className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold",
              statusStyle.bg, statusStyle.text
            )}>
              {statusStyle.label}
            </div>
          </div>

          {/* Badges - Top Right */}
          <div className="absolute top-2 right-0 z-20 flex flex-col gap-1.5">
            <div className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold backdrop-blur-sm",
              rarityStyle.bg, rarityStyle.text
            )}
            style={{ border: `1px solid ${rarityStyle.accent}30` }}
            >
              <Star className="h-3 w-3 fill-current" />
              {rarity}
            </div>
            {hasPhysical && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/20">
                <Package className="h-3 w-3" />
                +Físico
              </div>
            )}
          </div>

          {/* Edit Controls Overlay - Show on hover */}
          <div 
            className="absolute inset-0 flex items-center justify-center z-30 transition-opacity duration-300"
            style={{ opacity: isHovered ? 1 : 0, pointerEvents: isHovered ? 'auto' : 'none' }}
          >
            <div className="flex gap-2">
              <JButton
                size="sm"
                onClick={() => onEdit?.(item)}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md"
              >
                <Edit className="h-4 w-4 mr-1" />
                Editar
              </JButton>
              <JButton
                size="sm"
                variant="ghost"
                onClick={() => onPreview?.(item)}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md"
              >
                <Eye className="h-4 w-4" />
              </JButton>
            </div>
          </div>
        </div>

        {/* Info Bar */}
        <div className="relative mt-1 mx-auto max-w-[280px]">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-white text-sm leading-tight truncate">
                {item.title || cardData.name}
              </h3>
              <p className="text-xs text-gray-500 truncate">
                {cardData.collection || 'Exclusive'}
              </p>
            </div>
            
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="text-right">
                <span 
                  className="text-lg font-bold"
                  style={{ color: rarityStyle.accent }}
                >
                  {item.price}
                </span>
                <span className="text-xs text-gray-500 ml-0.5">JC</span>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                    <MoreVertical className="h-4 w-4 text-gray-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                  <DropdownMenuItem onClick={() => onEdit?.(item)} className="text-white hover:bg-white/10">
                    <Edit className="h-4 w-4 mr-2" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onPreview?.(item)} className="text-white hover:bg-white/10">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDelete?.(item)} className="text-red-400 hover:bg-red-500/10">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex items-center justify-between mt-2 px-1 pt-2 border-t border-white/5">
            <span className="text-[10px] text-gray-600">{item.sold || 0} vendidos</span>
            <span className="text-[10px] text-gray-600">
              {item.stock === -1 ? 'Ilimitado' : `${item.stock} em estoque`}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}