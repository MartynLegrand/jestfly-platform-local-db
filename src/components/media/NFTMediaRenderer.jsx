import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Sparkles, Award, ImageOff } from "lucide-react";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import { mediaLibraryQueryKeys } from "./MediaLibraryService";

// Cards para renderização interativa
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

// Renderiza um NFT como componente de mídia reutilizável
// Pode ser usado em banners, cards, loja, etc.

const RARITY_COLORS = {
  common: { bg: "from-slate-600/20 to-slate-800/20", border: "border-slate-500/30", text: "text-slate-400" },
  uncommon: { bg: "from-emerald-600/20 to-emerald-800/20", border: "border-emerald-500/30", text: "text-emerald-400" },
  rare: { bg: "from-blue-600/20 to-blue-800/20", border: "border-blue-500/30", text: "text-blue-400" },
  epic: { bg: "from-purple-600/20 to-purple-800/20", border: "border-purple-500/30", text: "text-purple-400" },
  legendary: { bg: "from-amber-600/20 to-amber-800/20", border: "border-amber-500/30", text: "text-amber-400" },
};

const SIZE_CLASSES = {
  sm: "w-32 h-44",
  md: "w-48 h-64",
  lg: "w-64 h-80",
  xl: "w-80 h-96",
  full: "w-full aspect-[3/4]",
  banner: "w-full h-48 md:h-64",
};

export default function NFTMediaRenderer({
  // Pode receber diretamente um nft object ou um ID para buscar
  nft,
  nftId, // Agora também pode ser CardDesign ID
  mediaFileId,
  cardDesign: propCardDesign, // Pode receber CardDesign diretamente
  
  // Configurações de exibição
  size = "md",
  variant = "card", // card, banner, thumbnail, full, interactive
  interactive = true,
  showEffects = true,
  showPrice = false,
  showBadge = true,
  showCertificate = false,
  renderAsCard = false, // Renderizar como card interativo do Lab
  
  // Callbacks
  onClick,
  
  // Estilo customizado
  className,
  style,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });

  // Buscar CardDesign se ID foi fornecido
  const { data: fetchedCardDesign, isLoading: loadingCardDesign } = useQuery({
    queryKey: ['card-design-renderer', nftId],
    queryFn: async () => {
      if (!nftId) return null;
      const designs = await base44.entities.CardDesign.filter({ id: nftId });
      return designs[0] || null;
    },
    enabled: !propCardDesign && !!nftId,
    staleTime: 60000,
  });

  // Buscar NFT se apenas ID foi fornecido (fallback)
  const { data: fetchedNft, isLoading: loadingNft } = useQuery({
    queryKey: mediaLibraryQueryKeys.nft(nftId),
    queryFn: async () => {
      if (!nftId) return null;
      const tokens = await base44.entities.JestToken.filter({ id: nftId });
      return tokens[0] || null;
    },
    enabled: !nft && !!nftId && !fetchedCardDesign,
    staleTime: 60000,
  });

  const cardDesign = propCardDesign || fetchedCardDesign;

  // Buscar MediaFile se foi fornecido
  const { data: mediaFile, isLoading: loadingMedia } = useQuery({
    queryKey: mediaLibraryQueryKeys.file(mediaFileId),
    queryFn: async () => {
      if (!mediaFileId) return null;
      const files = await base44.entities.MediaFile.filter({ id: mediaFileId });
      return files[0] || null;
    },
    enabled: !!mediaFileId,
    staleTime: 60000,
  });

  // Determinar qual NFT usar
  const displayNft = nft || fetchedNft || null;
  
  // Se temos um mediaFile com NFT linkado, buscar
  const { data: linkedNft, isLoading: loadingLinked } = useQuery({
    queryKey: mediaLibraryQueryKeys.nft(mediaFile?.linked_nft_id),
    queryFn: async () => {
      if (!mediaFile?.linked_nft_id) return null;
      const tokens = await base44.entities.JestToken.filter({ id: mediaFile.linked_nft_id });
      return tokens[0] || null;
    },
    enabled: !!mediaFile?.linked_nft_id && !displayNft,
    staleTime: 60000,
  });

  const isLoading = loadingNft || loadingMedia || loadingLinked || loadingCardDesign;

  const finalNft = displayNft || linkedNft;
  const nftConfig = mediaFile?.nft_config || {};

  // Estado de loading
  if (isLoading) {
    return (
      <div className={cn(
        SIZE_CLASSES[size],
        "bg-surface/50 rounded-xl border border-borderSubtle flex items-center justify-center",
        className
      )}>
        <Sparkles className="h-8 w-8 text-textSecondary animate-pulse" />
      </div>
    );
  }

  // Se temos um CardDesign, renderizar como card interativo
  if (cardDesign && (interactive || renderAsCard || variant === 'interactive')) {
    const CardComponent = CARD_COMPONENTS[cardDesign.template_id] || BasicCard;
    const cardData = cardDesign.card_data || {};
    
    return (
      <div 
        className={cn(
          "flex items-center justify-center",
          SIZE_CLASSES[size],
          className
        )}
        onClick={onClick}
        style={style}
      >
        <div className="transform scale-[0.55] md:scale-[0.65] origin-center">
          <CardComponent {...cardData} />
        </div>
      </div>
    );
  }

  // Estado vazio
  if (!finalNft && !mediaFile && !cardDesign) {
    return (
      <div className={cn(
        SIZE_CLASSES[size],
        "bg-surface/50 rounded-xl border border-borderSubtle flex flex-col items-center justify-center gap-2",
        className
      )}>
        <ImageOff className="h-8 w-8 text-textSecondary/50" />
        <span className="text-xs text-textSecondary/50">Sem mídia</span>
      </div>
    );
  }

  const rawRarity = cardDesign?.card_data?.rarity || finalNft?.rarity || nftConfig?.rarity || "common";
  const rarity = typeof rawRarity === 'string' ? rawRarity.toLowerCase() : 'common';
  const colors = RARITY_COLORS[rarity] || RARITY_COLORS.common;
  
  // Use image from cardDesign if available
  const imageUrl = cardDesign?.card_data?.imageUrl || cardDesign?.thumbnail_url || finalNft?.image_url || mediaFile?.url;

  // Mouse tracking para efeito 3D
  const handleMouseMove = (e) => {
    if (!interactive || !showEffects) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setRotation({ x: y * 20, y: -x * 20 });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotation({ x: 0, y: 0 });
  };

  // Variante de Banner
  if (variant === "banner") {
    return (
      <motion.div
        className={cn(
          SIZE_CLASSES.banner,
          "relative rounded-2xl overflow-hidden cursor-pointer group",
          colors.border,
          "border",
          className
        )}
        onClick={onClick}
        whileHover={interactive ? { scale: 1.02 } : {}}
        style={style}
      >
        {/* Background com gradiente */}
        <div className={cn("absolute inset-0 bg-gradient-to-r", colors.bg)} />
        
        {/* Imagem */}
        <img
          src={imageUrl}
          alt={cardDesign?.card_data?.name || finalNft?.name || mediaFile?.name}
          className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
        />
        
        {/* Overlay com info */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        
        <div className="absolute bottom-0 left-0 right-0 p-6">
          <div className="flex items-end justify-between">
            <div>
              {showBadge && (
                <JBadge variant="default" size="sm" className={cn("mb-2", colors.text)}>
                  <Sparkles className="h-3 w-3 mr-1" />
                  {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                </JBadge>
              )}
              <h3 className="text-xl font-bold text-white">{cardDesign?.card_data?.name || finalNft?.name || mediaFile?.name}</h3>
              {finalNft?.artist_name && (
                <p className="text-sm text-white/70">por {finalNft.artist_name}</p>
              )}
            </div>
            {showPrice && finalNft?.price && (
              <div className="text-right">
                <p className="text-2xl font-bold text-amber-400">{finalNft.price} JC</p>
                <p className="text-xs text-white/50">≈ R$ {(finalNft.price * 1000).toLocaleString()}</p>
              </div>
            )}
          </div>
        </div>

        {/* Efeito de brilho */}
        {showEffects && (
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-pulse" />
          </div>
        )}
      </motion.div>
    );
  }

  // Variante de Card (padrão)
  return (
    <motion.div
      className={cn(
        SIZE_CLASSES[size],
        "relative rounded-xl overflow-hidden cursor-pointer",
        colors.border,
        "border",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      animate={showEffects && interactive ? {
        rotateX: rotation.x,
        rotateY: rotation.y,
      } : {}}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      style={{
        transformStyle: "preserve-3d",
        perspective: 1000,
        ...style
      }}
    >
      {/* Background gradiente */}
      <div className={cn("absolute inset-0 bg-gradient-to-br", colors.bg)} />
      
      {/* Imagem principal */}
      <div className="absolute inset-2 rounded-lg overflow-hidden">
        <img
          src={imageUrl}
          alt={cardDesign?.card_data?.name || finalNft?.name || mediaFile?.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Overlay de info */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 hover:opacity-100 transition-opacity">
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <p className="text-sm font-semibold text-white truncate">{cardDesign?.card_data?.name || finalNft?.name || mediaFile?.name}</p>
          {showPrice && (cardDesign?.card_data?.price || finalNft?.price) && (
            <p className="text-xs text-amber-400">{cardDesign?.card_data?.price || finalNft?.price}</p>
          )}
        </div>
      </div>

      {/* Badge de raridade */}
      {showBadge && (
        <div className="absolute top-2 right-2">
          <JBadge variant="default" size="sm" className={cn("backdrop-blur-sm", colors.text, colors.bg)}>
            <Sparkles className="h-3 w-3" />
          </JBadge>
        </div>
      )}

      {/* Efeito holográfico */}
      {showEffects && isHovered && (
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(
              ${45 + rotation.y * 2}deg, 
              transparent 20%, 
              rgba(255,255,255,0.1) 40%, 
              rgba(255,255,255,0.2) 50%, 
              rgba(255,255,255,0.1) 60%, 
              transparent 80%
            )`,
          }}
        />
      )}

      {/* Certificado badge */}
      {showCertificate && (
        <div className="absolute bottom-2 left-2">
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 backdrop-blur-sm">
            <Award className="h-3 w-3 text-amber-400" />
            <span className="text-[10px] text-white">Certificado</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// Componente auxiliar para grids de NFTs
export function NFTMediaGrid({ 
  nfts = [], 
  columns = 4, 
  size = "md", 
  onItemClick,
  className 
}) {
  const gridCols = {
    2: "grid-cols-2",
    3: "grid-cols-2 md:grid-cols-3",
    4: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    5: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
    6: "grid-cols-2 md:grid-cols-3 lg:grid-cols-6",
  };

  return (
    <div className={cn("grid gap-4", gridCols[columns], className)}>
      {nfts.map((nft) => (
        <NFTMediaRenderer
          key={nft.id}
          nft={nft}
          size={size}
          onClick={() => onItemClick?.(nft)}
        />
      ))}
    </div>
  );
}