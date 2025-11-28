import React, { useState } from 'react';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  X, Star, Sparkles, ShoppingCart, Package, Award, RotateCw,
  BookOpen, Zap, Info, ChevronLeft, ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";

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
  common: { text: "text-gray-400", bg: "bg-gray-500/20", color: "#6B7280" },
  uncommon: { text: "text-emerald-400", bg: "bg-emerald-500/20", color: "#10B981" },
  rare: { text: "text-blue-400", bg: "bg-blue-500/20", color: "#3B82F6" },
  epic: { text: "text-purple-400", bg: "bg-purple-500/20", color: "#8B5CF6" },
  legendary: { text: "text-amber-400", bg: "bg-amber-500/20", color: "#F59E0B" },
};

export default function ProductDetailModal({ 
  product, 
  isOpen, 
  onClose, 
  onPurchase, 
  onAddToCart,
  userBalance = 0,
  isPurchasing = false 
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [physicalSlide, setPhysicalSlide] = useState(0);

  if (!product) return null;

  const isNFT = product.type === 'nft';
  const linkedCardId = product.metadata?.linked_card_design_id;

  const { data: cardDesign, isLoading: loadingCard } = useQuery({
    queryKey: ['card-design-modal', linkedCardId],
    queryFn: () => base44.entities.CardDesign.filter({ id: linkedCardId }),
    enabled: !!linkedCardId && isNFT,
    select: (data) => data?.[0],
  });

  const cardData = cardDesign?.card_data || product.metadata?.card_data || {};
  const templateId = cardDesign?.template_id || product.metadata?.card_template || 'basic';
  const CardComponent = CARD_COMPONENTS[templateId] || BasicCard;
  const rarity = (cardData.rarity || 'common').toLowerCase();
  const rarityStyle = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;

  const lore = cardData.lore || product.metadata?.lore || '';
  const utility = cardData.utility || product.metadata?.utility || '';
  const hasPhysical = product.metadata?.has_physical;
  const physicalImages = product.metadata?.physical_images || [];

  const canAfford = userBalance >= product.price;

  const handleMouseMove = (e) => {
    if (isFlipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setRotateX((y - 0.5) * -12);
    setRotateY((x - 0.5) * 12);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl bg-[#08080c] border-gray-800/50 p-0 overflow-hidden">
        <button 
          onClick={onClose}
          className="absolute top-3 right-3 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        >
          <X className="w-4 h-4 text-white" />
        </button>

        <div className="flex flex-col lg:flex-row min-h-[500px]">
          {/* Left - NFT Card com parallax 3D */}
          <div 
            className="relative lg:w-[420px] flex-shrink-0 bg-[#0a0a10] flex items-center justify-center p-6"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            {/* Glow de fundo */}
            <div 
              className="absolute inset-0 pointer-events-none opacity-40"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, ${rarityStyle.color}40, transparent 70%)`,
              }}
            />

            {isNFT && cardDesign ? (
              <div className="relative flex flex-col items-center" style={{ perspective: '1200px' }}>
                {/* Card container com flip */}
                <div
                  className="relative cursor-pointer transition-transform duration-500"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: `rotateX(${isFlipped ? 0 : rotateX}deg) rotateY(${isFlipped ? 180 : rotateY}deg)`,
                  }}
                  onClick={() => setIsFlipped(!isFlipped)}
                >
                  {/* Frente - NFT */}
                  <div 
                    className="backface-hidden"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    {loadingCard ? (
                      <div className="w-[280px] h-[380px] bg-surface/50 rounded-xl flex items-center justify-center">
                        <Sparkles className="w-8 h-8 text-purple-500 animate-pulse" />
                      </div>
                    ) : (
                      <div className="transform scale-[0.78] origin-center">
                        <CardComponent {...cardData} />
                      </div>
                    )}
                  </div>

                  {/* Verso - Certificado */}
                  <div 
                    className="absolute inset-0 backface-hidden flex items-center justify-center"
                    style={{ 
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <div className="w-[280px] h-[380px] bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5 border border-gray-700">
                      <div className="h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-700">
                          <Award className="w-5 h-5 text-amber-400" />
                          <h3 className="text-white font-bold">Certificado de Autenticidade</h3>
                        </div>
                        
                        <div className="flex-1 space-y-3 text-sm">
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Nome</p>
                            <p className="text-white font-medium">{cardData.name || product.title}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Coleção</p>
                            <p className="text-white">{cardData.collection || 'Exclusive'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Raridade</p>
                              <div className={cn("flex items-center gap-1 font-bold capitalize", rarityStyle.text)}>
                                <Star className="w-3 h-3 fill-current" />
                                {rarity}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Edição</p>
                              <p className="text-white">{cardData.edition || '1/1'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Blockchain</p>
                              <p className="text-white">Ethereum</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Token ID</p>
                              <p className="text-white font-mono text-xs">#00001</p>
                            </div>
                          </div>
                        </div>

                        {/* QR Code */}
                        <div className="flex justify-center mt-4">
                          <div className="w-16 h-16 bg-white rounded p-1">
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
                    </div>
                  </div>
                </div>

                {/* Botão de flip */}
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="mt-4 flex items-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white text-xs transition-colors"
                >
                  <RotateCw className="w-3 h-3" />
                  {isFlipped ? 'Ver Card' : 'Ver Certificado'}
                </button>
              </div>
            ) : (
              <img 
                src={product.image_url} 
                alt={product.title}
                className="max-w-full max-h-[400px] object-contain rounded-xl"
              />
            )}
          </div>

          {/* Right - Informações */}
          <div className="flex-1 p-6 overflow-y-auto max-h-[600px] bg-[#0c0c12]">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white mb-1">
                  {product.title || cardData.name}
                </h2>
                <p className="text-sm text-gray-400">
                  {cardData.collection || product.artist_name || 'Exclusive Collection'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold" style={{ color: rarityStyle.color }}>
                  {product.price} <span className="text-sm text-gray-500">JC</span>
                </p>
                <p className={cn("text-xs", canAfford ? "text-emerald-400" : "text-red-400")}>
                  {canAfford ? 'Saldo suficiente' : 'Saldo insuficiente'}
                </p>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
              <div className={cn("flex items-center gap-1 px-2 py-1 rounded text-xs font-bold", rarityStyle.bg, rarityStyle.text)}>
                <Star className="h-3 w-3 fill-current" />
                {rarity.toUpperCase()}
              </div>
              <JBadge variant="default" size="sm">
                <Sparkles className="h-3 w-3 mr-1" />
                NFT Digital
              </JBadge>
              {hasPhysical && (
                <JBadge variant="success" size="sm">
                  <Package className="h-3 w-3 mr-1" />
                  Produto Físico
                </JBadge>
              )}
            </div>

            {/* Descrição */}
            {product.description && (
              <div className="mb-4 p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-gray-400" />
                  <span className="text-xs text-gray-400 uppercase font-medium">Descrição</span>
                </div>
                <p className="text-sm text-gray-300">{product.description}</p>
              </div>
            )}

            {/* Lore */}
            {lore && (
              <div className="mb-4 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-purple-400" />
                  <span className="text-xs text-purple-400 uppercase font-medium">Lore</span>
                </div>
                <p className="text-sm text-gray-300">{lore}</p>
              </div>
            )}

            {/* Utilidade */}
            {utility && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs text-emerald-400 uppercase font-medium">Utilidade</span>
                </div>
                <p className="text-sm text-gray-300">{utility}</p>
              </div>
            )}

            {/* Produto Físico */}
            {hasPhysical && physicalImages.length > 0 && (
              <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-center gap-2 mb-3">
                  <Package className="w-4 h-4 text-amber-400" />
                  <span className="text-xs text-amber-400 uppercase font-medium">Produto Físico Incluído</span>
                </div>
                <div className="relative">
                  <div className="aspect-video rounded-lg overflow-hidden bg-black/30">
                    <img 
                      src={physicalImages[physicalSlide]} 
                      alt="Produto físico"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {physicalImages.length > 1 && (
                    <>
                      <button
                        onClick={() => setPhysicalSlide(prev => prev > 0 ? prev - 1 : physicalImages.length - 1)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/60 hover:bg-black/80"
                      >
                        <ChevronLeft className="w-4 h-4 text-white" />
                      </button>
                      <button
                        onClick={() => setPhysicalSlide(prev => prev < physicalImages.length - 1 ? prev + 1 : 0)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/60 hover:bg-black/80"
                      >
                        <ChevronRight className="w-4 h-4 text-white" />
                      </button>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                        {physicalImages.map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setPhysicalSlide(i)}
                            className={cn("w-1.5 h-1.5 rounded-full", i === physicalSlide ? "bg-white" : "bg-white/40")}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Informações Adicionais */}
            <div className="mb-6 p-3 rounded-lg bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4 text-gray-400" />
                <span className="text-xs text-gray-400 uppercase font-medium">Informações Adicionais</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-gray-500">Tipo</p>
                  <p className="text-white">{product.type === 'nft' ? 'NFT Digital' : product.type}</p>
                </div>
                <div>
                  <p className="text-gray-500">Estoque</p>
                  <p className="text-white">{product.stock === -1 ? 'Ilimitado' : `${product.stock} disponíveis`}</p>
                </div>
                {cardData.edition && (
                  <div>
                    <p className="text-gray-500">Edição</p>
                    <p className="text-white">{cardData.edition}</p>
                  </div>
                )}
                {product.artist_name && (
                  <div>
                    <p className="text-gray-500">Artista</p>
                    <p className="text-white">{product.artist_name}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Ações */}
            <div className="flex gap-3 pt-4 border-t border-white/10">
              <JButton
                onClick={() => onAddToCart?.(product)}
                variant="outline"
                className="flex-1"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Adicionar ao Carrinho
              </JButton>
              <JButton
                onClick={() => onPurchase?.(product)}
                disabled={isPurchasing || !canAfford}
                className="flex-1"
                glow
              >
                {isPurchasing ? (
                  <span className="animate-pulse">Processando...</span>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Comprar Agora
                  </>
                )}
              </JButton>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}