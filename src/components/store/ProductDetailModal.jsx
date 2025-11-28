import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, ShoppingCart, Sparkles, RotateCw, Award, Package, 
  ChevronLeft, ChevronRight, Loader2, Plus, Star, BookOpen, Zap, Info
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Cards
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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", glow: "rgba(107,114,128,0.4)" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", glow: "rgba(16,185,129,0.4)" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", glow: "rgba(59,130,246,0.5)" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", glow: "rgba(139,92,246,0.5)" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", glow: "rgba(245,158,11,0.6)" },
};

export default function ProductDetailModal({ 
  product, 
  isOpen, 
  onClose, 
  onPurchase, 
  onAddToCart,
  userBalance = 0,
  isPurchasing = false,
  isAddingToCart = false,
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  // Buscar CardDesign se for NFT
  const { data: cardDesign, isLoading: loadingCard } = useQuery({
    queryKey: ['card-design', product?.metadata?.linked_nft_id],
    queryFn: async () => {
      if (!product?.metadata?.linked_nft_id) return null;
      const designs = await base44.entities.CardDesign.filter({ id: product.metadata.linked_nft_id });
      return designs[0] || null;
    },
    enabled: isOpen && !!product?.metadata?.linked_nft_id,
  });

  if (!product) return null;

  const isNFT = product.type === 'nft' && product.metadata?.linked_nft_id;
  const hasPhysical = product.metadata?.has_physical || cardDesign?.card_data?.hasPhysicalProduct;
  const physicalImages = product.metadata?.physical_images || cardDesign?.card_data?.productImages || [];
  const physicalDescription = product.metadata?.physical_description || cardDesign?.card_data?.productDescription || '';
  
  const canAfford = userBalance >= product.price;
  const rarity = (cardDesign?.card_data?.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_COLORS[rarity] || RARITY_COLORS.common;
  const CardComponent = CARD_COMPONENTS[cardDesign?.template_id] || BasicCard;

  const certificate = cardDesign?.card_data?.certificate || {
    tokenId: '#00001',
    blockchain: 'Polygon',
    createdAt: new Date().getFullYear().toString(),
  };

  const lore = cardDesign?.card_data?.lore || '';
  const utility = cardDesign?.card_data?.utility || '';

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % physicalImages.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + physicalImages.length) % physicalImages.length);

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
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl bg-[#0a0a0f] border-gray-800/50 p-0 overflow-hidden">
        <button 
          onClick={onClose}
          className="absolute top-3 right-3 z-50 p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4 text-white" />
        </button>

        <div className="flex flex-col lg:flex-row max-h-[90vh]">
          {/* Left Side - NFT Card 3D com Parallax */}
          <div 
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative lg:w-[380px] flex-shrink-0 bg-gray-900/50 flex flex-col items-center justify-center p-6 min-h-[450px] cursor-pointer"
            onClick={() => isNFT && setIsFlipped(!isFlipped)}
            style={{ perspective: '1200px' }}
          >
            {/* Glow ambiente */}
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, ${rarityStyle.glow}, transparent 70%)`,
              }}
            />

            {isNFT && cardDesign ? (
              <>
                <AnimatePresence mode="wait">
                  {!isFlipped ? (
                    <motion.div
                      key="front"
                      initial={{ rotateY: 180 }}
                      animate={{ rotateY: 0 }}
                      exit={{ rotateY: -180 }}
                      transition={{ duration: 0.6 }}
                      className="relative"
                      style={{
                        transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                        transformStyle: 'preserve-3d',
                        transition: 'transform 0.1s ease-out',
                      }}
                    >
                      {loadingCard ? (
                        <div className="w-64 h-[340px] bg-white/5 rounded-xl flex items-center justify-center">
                          <Sparkles className="w-8 h-8 text-purple-500 animate-pulse" />
                        </div>
                      ) : (
                        <div className="transform scale-[0.65] origin-center">
                          <CardComponent {...(cardDesign.card_data || {})} />
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="back"
                      initial={{ rotateY: -180 }}
                      animate={{ rotateY: 0 }}
                      exit={{ rotateY: 180 }}
                      transition={{ duration: 0.6 }}
                      className="w-[220px] h-[310px] bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-4 border border-gray-700"
                    >
                      <div className="h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-3">
                          <Award className="w-4 h-4 text-amber-400" />
                          <h3 className="text-white font-bold text-xs">Certificado de Autenticidade</h3>
                        </div>
                        
                        <div className="flex-1 space-y-2 text-[11px]">
                          <div>
                            <p className="text-[9px] text-gray-500 uppercase">Nome</p>
                            <p className="text-white font-medium truncate">{cardDesign.card_data?.name || product.title}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-gray-500 uppercase">Coleção</p>
                            <p className="text-white truncate">{cardDesign.card_data?.collection || 'Exclusive'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-[9px] text-gray-500 uppercase">Raridade</p>
                              <div className={cn("flex items-center gap-1 font-bold capitalize", rarityStyle.text)}>
                                <Star className="w-2.5 h-2.5 fill-current" />
                                {rarity}
                              </div>
                            </div>
                            <div>
                              <p className="text-[9px] text-gray-500 uppercase">Edição</p>
                              <p className="text-white">{cardDesign.card_data?.edition || 'Única'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-[9px] text-gray-500 uppercase">Blockchain</p>
                              <p className="text-white">{certificate.blockchain}</p>
                            </div>
                            <div>
                              <p className="text-[9px] text-gray-500 uppercase">Criado</p>
                              <p className="text-white">{certificate.createdAt}</p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto flex justify-center pt-2">
                          <div className="w-12 h-12 bg-white rounded p-0.5">
                            <div 
                              className="w-full h-full"
                              style={{
                                background: `repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                                             repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)`,
                                backgroundBlendMode: 'difference',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Hint de flip */}
                <div className="mt-4 flex items-center gap-2 text-gray-500 text-xs">
                  <RotateCw className="w-3 h-3" />
                  <span>{isFlipped ? 'Clique para ver card' : 'Clique para ver certificado'}</span>
                </div>
              </>
            ) : (
              <img 
                src={product.image_url} 
                alt={product.title}
                className="max-w-full max-h-[350px] object-contain rounded-xl"
              />
            )}
          </div>

          {/* Right Side - Informações */}
          <div className="flex-1 flex flex-col bg-black max-h-[90vh]">
            {/* Header: Título + Preço */}
            <div className="flex items-start justify-between p-5 border-b border-gray-800/50">
              <div className="flex-1 min-w-0 mr-4">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  {isNFT && (
                    <JBadge variant="info" size="sm" className="text-[10px]">
                      <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                      NFT
                    </JBadge>
                  )}
                  {hasPhysical && (
                    <JBadge variant="success" size="sm" className="text-[10px]">
                      <Package className="w-2.5 h-2.5 mr-0.5" />
                      +Físico
                    </JBadge>
                  )}
                  {rarity && isNFT && (
                    <JBadge variant="outline" size="sm" className={cn("text-[10px]", rarityStyle.text, rarityStyle.bg)}>
                      <Star className="w-2.5 h-2.5 mr-0.5 fill-current" />
                      {rarity}
                    </JBadge>
                  )}
                </div>
                <h2 className="text-xl font-bold text-white truncate">{product.title}</h2>
                {product.artist_name && (
                  <p className="text-gray-500 text-sm">por {product.artist_name}</p>
                )}
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-2xl font-bold text-white">{product.price}</p>
                <p className="text-sm text-purple-400">JestCoin</p>
              </div>
            </div>

            {/* Content scrollable */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* INFORMAÇÕES */}
              {product.description && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-gray-400" />
                    <h4 className="text-sm font-semibold text-white uppercase tracking-wide">Informações</h4>
                  </div>
                  <p className="text-gray-400 text-sm leading-relaxed">{product.description}</p>
                </div>
              )}

              {/* LORE */}
              {lore && (
                <div className="p-4 bg-purple-900/10 rounded-xl border border-purple-500/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-purple-400" />
                    <h4 className="text-sm font-semibold text-white uppercase tracking-wide">Lore</h4>
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed">{lore}</p>
                </div>
              )}

              {/* UTILIDADE */}
              {utility && (
                <div className="p-4 bg-emerald-900/10 rounded-xl border border-emerald-500/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-sm font-semibold text-white uppercase tracking-wide">Utilidade</h4>
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed">{utility}</p>
                </div>
              )}

              {/* INFOS ADICIONAIS - Produto Físico */}
              {hasPhysical && physicalImages.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-sm font-semibold text-white uppercase tracking-wide">Infos Adicionais</h4>
                  </div>
                  
                  {physicalDescription && (
                    <p className="text-sm text-gray-400">{physicalDescription}</p>
                  )}

                  {/* Image Slider */}
                  <div className="relative">
                    <div className="aspect-video rounded-lg overflow-hidden bg-gray-900">
                      <img 
                        src={physicalImages[currentImageIndex]} 
                        alt={`Produto ${currentImageIndex + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    {physicalImages.length > 1 && (
                      <>
                        <button
                          onClick={prevImage}
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/60 hover:bg-black/80 rounded-full"
                        >
                          <ChevronLeft className="w-4 h-4 text-white" />
                        </button>
                        <button
                          onClick={nextImage}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/60 hover:bg-black/80 rounded-full"
                        >
                          <ChevronRight className="w-4 h-4 text-white" />
                        </button>
                        
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                          {physicalImages.map((_, idx) => (
                            <button
                              key={idx}
                              onClick={() => setCurrentImageIndex(idx)}
                              className={cn(
                                "w-1.5 h-1.5 rounded-full transition-colors",
                                idx === currentImageIndex ? "bg-white" : "bg-white/40"
                              )}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Stock */}
              {product.stock > 0 && product.stock < 100 && (
                <p className="text-sm text-amber-400">
                  ⚡ Apenas {product.stock} unidades restantes!
                </p>
              )}
            </div>

            {/* Footer: Preço e Botões de ação */}
            <div className="p-5 border-t border-gray-800/50 bg-black/50 space-y-3">
              {/* Saldo */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Seu saldo:</span>
                <span className={cn("font-semibold", canAfford ? "text-emerald-400" : "text-red-400")}>
                  {userBalance} JC
                </span>
              </div>

              {/* Botões */}
              <div className="flex gap-3">
                <JButton
                  className="flex-1"
                  glow={canAfford}
                  onClick={() => onPurchase?.(product)}
                  disabled={!canAfford || isPurchasing}
                >
                  {isPurchasing ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <ShoppingCart className="w-4 h-4 mr-2" />
                  )}
                  {canAfford ? 'Comprar Agora' : 'Saldo Insuficiente'}
                </JButton>

                <Button
                  variant="outline"
                  className="px-4 border-gray-700 hover:bg-gray-800"
                  onClick={() => onAddToCart?.(product)}
                  disabled={isAddingToCart}
                >
                  {isAddingToCart ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </Button>
              </div>

              {!canAfford && (
                <p className="text-xs text-gray-500 text-center">
                  Você precisa de mais {product.price - userBalance} JC
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}