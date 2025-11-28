import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, ShoppingCart, Sparkles, RotateCw, Award, Package, 
  ChevronLeft, ChevronRight, Loader2, Check, Plus, Star, BookOpen, Zap
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
  common: "text-gray-400 bg-gray-500/20",
  uncommon: "text-emerald-400 bg-emerald-500/20",
  rare: "text-blue-400 bg-blue-500/20",
  epic: "text-purple-400 bg-purple-500/20",
  legendary: "text-amber-400 bg-amber-500/20",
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
  const CardComponent = CARD_COMPONENTS[cardDesign?.template_id] || BasicCard;

  const certificate = cardDesign?.card_data?.certificate || {
    tokenId: '#00001',
    blockchain: 'Polygon',
    createdAt: new Date().getFullYear().toString(),
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % physicalImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + physicalImages.length) % physicalImages.length);
  };

  const lore = cardDesign?.card_data?.lore || '';
  const utility = cardDesign?.card_data?.utility || '';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl bg-transparent border-0 p-0 overflow-visible shadow-none">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/70 hover:bg-black/90 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <div className="flex flex-col lg:flex-row gap-0 max-h-[90vh]">
          {/* Left Side - NFT Card flutuando externamente */}
          <div className="relative flex items-center justify-center lg:w-[380px] flex-shrink-0 py-8 lg:py-0">
            {/* Glow ambiente atrás do card */}
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, ${RARITY_COLORS[rarity]?.includes('amber') ? 'rgba(245,158,11,0.25)' : RARITY_COLORS[rarity]?.includes('purple') ? 'rgba(139,92,246,0.25)' : 'rgba(79,70,229,0.25)'}, transparent 70%)`,
              }}
            />

            {isNFT && cardDesign ? (
              <div className="relative flex flex-col items-center lg:translate-x-8" style={{ perspective: '1200px' }}>
                <AnimatePresence mode="wait">
                  {!isFlipped ? (
                    <motion.div
                      key="front"
                      initial={{ rotateY: 180, scale: 0.9 }}
                      animate={{ rotateY: 0, scale: 1 }}
                      exit={{ rotateY: -180, scale: 0.9 }}
                      transition={{ duration: 0.6 }}
                      className="relative"
                    >
                      {/* Glow intenso atrás */}
                      <div 
                        className="absolute inset-0 blur-3xl -z-10"
                        style={{
                          background: `radial-gradient(ellipse, ${RARITY_COLORS[rarity]?.includes('amber') ? 'rgba(245,158,11,0.4)' : RARITY_COLORS[rarity]?.includes('purple') ? 'rgba(139,92,246,0.4)' : 'rgba(79,70,229,0.4)'}, transparent 70%)`,
                          transform: 'scale(1.5)',
                        }}
                      />
                      {loadingCard ? (
                        <div className="w-80 h-[420px] bg-surface/50 rounded-xl flex items-center justify-center">
                          <Sparkles className="w-10 h-10 text-purple-500 animate-pulse" />
                        </div>
                      ) : (
                        <div className="transform scale-[0.85]">
                          <CardComponent {...(cardDesign.card_data || {})} />
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="back"
                      initial={{ rotateY: -180, scale: 0.9 }}
                      animate={{ rotateY: 0, scale: 1 }}
                      exit={{ rotateY: 180, scale: 0.9 }}
                      transition={{ duration: 0.6 }}
                      className="w-[300px] h-[420px] bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 border border-gray-700"
                    >
                      {/* Certificate Back */}
                      <div className="h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-4">
                          <Award className="w-5 h-5 text-amber-400" />
                          <h3 className="text-white font-bold">Certificado de Autenticidade</h3>
                        </div>
                        
                        <div className="flex-1 space-y-3">
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Nome</p>
                            <p className="text-white font-medium">{cardDesign.card_data?.name || product.title}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase">Coleção</p>
                            <p className="text-white font-medium text-sm">{cardDesign.card_data?.collection || 'Exclusive'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Raridade</p>
                              <div className={cn("flex items-center gap-1 font-bold capitalize", RARITY_COLORS[rarity]?.split(' ')[0])}>
                                <Star className="w-3 h-3 fill-current" />
                                {rarity}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Edição</p>
                              <p className="text-white font-medium">{cardDesign.card_data?.edition || 'Única'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Blockchain</p>
                              <p className="text-white font-medium text-sm">{certificate.blockchain}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase">Criado em</p>
                              <p className="text-white font-medium text-sm">{certificate.createdAt}</p>
                            </div>
                          </div>
                        </div>

                        {/* QR Code */}
                        <div className="mt-auto flex justify-center">
                          <div className="w-16 h-16 bg-white rounded-lg p-1">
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

                {/* Flip Button */}
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="mt-4 flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-full text-white text-sm font-medium transition-colors"
                >
                  <RotateCw className="w-4 h-4" />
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

          {/* Right Side - Details */}
          <div className="flex-1 p-6 lg:p-8 space-y-5 bg-[#0a0a0f] rounded-2xl lg:rounded-l-none border border-gray-800/50 overflow-y-auto max-h-[90vh]">
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {isNFT && (
                  <JBadge variant="info" size="sm">
                    <Sparkles className="w-3 h-3 mr-1" />
                    NFT
                  </JBadge>
                )}
                {hasPhysical && (
                  <JBadge variant="success" size="sm">
                    <Package className="w-3 h-3 mr-1" />
                    +Físico
                  </JBadge>
                )}
                {rarity && isNFT && (
                  <JBadge variant="outline" size="sm" className={RARITY_COLORS[rarity]}>
                    <Star className="w-3 h-3 mr-1 fill-current" />
                    {rarity}
                  </JBadge>
                )}
              </div>
              <h2 className="text-2xl font-bold text-white mb-1">{product.title}</h2>
              {product.artist_name && (
                <p className="text-gray-400 text-sm">por {product.artist_name}</p>
              )}
            </div>

            {/* Lore Section */}
            {lore && (
              <div className="p-4 bg-gradient-to-br from-purple-900/20 to-transparent rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-purple-400" />
                  <h4 className="font-semibold text-white text-sm">História</h4>
                </div>
                <p className="text-gray-300 text-sm leading-relaxed">{lore}</p>
              </div>
            )}

            {/* Utility Section */}
            {utility && (
              <div className="p-4 bg-gradient-to-br from-emerald-900/20 to-transparent rounded-xl border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <h4 className="font-semibold text-white text-sm">Utilidade</h4>
                </div>
                <p className="text-gray-300 text-sm leading-relaxed">{utility}</p>
              </div>
            )}

            {/* Description */}
            {product.description && (
              <div>
                <p className="text-gray-400 text-sm">{product.description}</p>
              </div>
            )}

            {/* Physical Product Section */}
            {hasPhysical && physicalImages.length > 0 && (
              <div className="space-y-3 p-4 bg-black/30 rounded-xl border border-gray-800">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-400" />
                  <h4 className="font-semibold text-white">Produto Físico Incluído</h4>
                </div>
                
                {physicalDescription && (
                  <p className="text-sm text-gray-400">{physicalDescription}</p>
                )}

                {/* Image Slider */}
                <div className="relative">
                  <div className="aspect-video rounded-lg overflow-hidden bg-black/50">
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
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-black/60 hover:bg-black/80 rounded-full"
                      >
                        <ChevronLeft className="w-5 h-5 text-white" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-black/60 hover:bg-black/80 rounded-full"
                      >
                        <ChevronRight className="w-5 h-5 text-white" />
                      </button>
                      
                      {/* Dots */}
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                        {physicalImages.map((_, idx) => (
                          <button
                            key={idx}
                            onClick={() => setCurrentImageIndex(idx)}
                            className={cn(
                              "w-2 h-2 rounded-full transition-colors",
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

            {/* Price & Balance */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-xl border border-purple-500/20">
              <div>
                <p className="text-sm text-gray-400">Preço</p>
                <p className="text-3xl font-bold text-white">{product.price} <span className="text-lg text-purple-400">JC</span></p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">Seu saldo</p>
                <p className={cn("text-xl font-semibold", canAfford ? "text-emerald-400" : "text-red-400")}>
                  {userBalance} JC
                </p>
              </div>
            </div>

            {/* Stock Info */}
            {product.stock > 0 && product.stock < 100 && (
              <p className="text-sm text-amber-400">
                ⚡ Apenas {product.stock} unidades restantes!
              </p>
            )}

            {/* Action Buttons */}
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
              <p className="text-sm text-gray-500 text-center">
                Você precisa de mais {product.price - userBalance} JC para comprar este item.
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}