import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Sparkles, Star, Shield, Music, Ticket, Crown } from "lucide-react";

// Configurações de raridade
const RARITY_CONFIG = {
  common: {
    gradient: "from-slate-600 to-slate-800",
    border: "border-slate-500/30",
    glow: "",
    label: "Comum",
    icon: null,
  },
  uncommon: {
    gradient: "from-emerald-600 to-emerald-900",
    border: "border-emerald-500/50",
    glow: "shadow-emerald-500/20",
    label: "Incomum",
    icon: null,
  },
  rare: {
    gradient: "from-blue-500 to-indigo-800",
    border: "border-blue-400/50",
    glow: "shadow-blue-500/30",
    label: "Raro",
    icon: Star,
  },
  epic: {
    gradient: "from-purple-500 to-purple-900",
    border: "border-purple-400/50",
    glow: "shadow-purple-500/40",
    label: "Épico",
    icon: Sparkles,
  },
  legendary: {
    gradient: "from-amber-400 via-orange-500 to-red-600",
    border: "border-amber-400/70",
    glow: "shadow-amber-500/50",
    label: "Lendário",
    icon: Crown,
  },
};

// Ícones por tipo
const TYPE_ICONS = {
  artwork: Sparkles,
  music: Music,
  collectible: Star,
  access_pass: Ticket,
  membership: Shield,
};

// Formatar preço em JestCoin
export const formatJestCoin = (amount) => {
  if (amount >= 1) {
    return `${amount.toFixed(2)} JC`;
  }
  return `${(amount * 1000).toFixed(0)} mJC`;
};

// Converter para BRL
export const jestCoinToBRL = (amount) => {
  const brl = amount * 1000;
  return brl.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

// Converter para USD (taxa aproximada)
export const jestCoinToUSD = (amount) => {
  const usd = (amount * 1000) / 5.5; // Taxa aproximada BRL/USD
  return usd.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

export default function NFTCardRenderer({ 
  nft, 
  template = null,
  size = "default",
  showPrice = true,
  showRarity = true,
  interactive = true,
  onClick = null,
}) {
  const rarity = RARITY_CONFIG[nft.rarity] || RARITY_CONFIG.common;
  const TypeIcon = TYPE_ICONS[nft.token_type] || Sparkles;
  const RarityIcon = rarity.icon;

  const sizes = {
    sm: "w-48",
    default: "w-64",
    lg: "w-80",
    xl: "w-96",
  };

  // Template padrão se não houver um específico
  const config = template?.template_config || {
    layout: "portrait",
    background: { type: "gradient" },
    border: { width: 2, radius: 16 },
    effects: ["glow"],
  };

  const hasGlow = config.effects?.includes("glow");
  const hasHolographic = config.effects?.includes("holographic");

  return (
    <motion.div
      whileHover={interactive ? { scale: 1.02, y: -4 } : {}}
      whileTap={interactive ? { scale: 0.98 } : {}}
      onClick={onClick}
      className={cn(
        sizes[size],
        "relative rounded-2xl overflow-hidden cursor-pointer",
        "bg-gradient-to-br",
        rarity.gradient,
        rarity.border,
        "border-2",
        hasGlow && `shadow-xl ${rarity.glow}`,
        interactive && "transition-all duration-300"
      )}
    >
      {/* Efeito holográfico */}
      {hasHolographic && (
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-white/10 pointer-events-none z-10" />
      )}

      {/* Header com tipo e raridade */}
      <div className="relative z-20 flex items-center justify-between p-3 bg-black/30">
        <div className="flex items-center gap-1.5">
          <TypeIcon className="h-4 w-4 text-white/80" />
          <span className="text-xs text-white/80 uppercase tracking-wider font-medium">
            {nft.token_type?.replace('_', ' ')}
          </span>
        </div>
        {showRarity && (
          <div className="flex items-center gap-1">
            {RarityIcon && <RarityIcon className="h-3.5 w-3.5 text-white" />}
            <span className="text-xs text-white font-bold uppercase">
              {rarity.label}
            </span>
          </div>
        )}
      </div>

      {/* Imagem principal */}
      <div className="relative aspect-square overflow-hidden">
        {nft.image_url ? (
          <img 
            src={nft.image_url} 
            alt={nft.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-black/30">
            <TypeIcon className="h-16 w-16 text-white/30" />
          </div>
        )}
        
        {/* Overlay com edição */}
        {nft.edition && nft.total_editions && (
          <div className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/60 backdrop-blur-sm">
            <span className="text-xs text-white font-mono">
              #{nft.edition}/{nft.total_editions}
            </span>
          </div>
        )}
      </div>

      {/* Informações */}
      <div className="relative z-20 p-4 bg-black/40 backdrop-blur-sm">
        <h3 className="font-bold text-white text-lg truncate mb-1">
          {nft.name}
        </h3>
        
        {nft.artist_name && (
          <p className="text-sm text-white/70 truncate mb-2">
            por {nft.artist_name}
          </p>
        )}

        {/* Atributos */}
        {nft.metadata?.attributes && nft.metadata.attributes.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {nft.metadata.attributes.slice(0, 3).map((attr, i) => (
              <span 
                key={i}
                className="px-2 py-0.5 rounded-full bg-white/10 text-xs text-white/80"
              >
                {attr.trait}: {attr.value}
              </span>
            ))}
          </div>
        )}

        {/* Preço */}
        {showPrice && nft.price !== undefined && (
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold text-white">
                  {formatJestCoin(nft.price)}
                </p>
                <p className="text-xs text-white/50">
                  ≈ {jestCoinToBRL(nft.price)}
                </p>
              </div>
              {nft.is_for_sale && (
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-medium">
                  À Venda
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Borda brilhante para lendários */}
      {nft.rarity === 'legendary' && (
        <div className="absolute inset-0 rounded-2xl border-2 border-amber-400/50 pointer-events-none animate-pulse" />
      )}
    </motion.div>
  );
}