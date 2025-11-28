import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  X, Star, Sparkles, Package, ShoppingCart, 
  CreditCard, Award, ChevronDown, ChevronUp,
  Info, BookOpen, FileText
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import JButton from "@/components/ui/JButton";

import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

const CardDesign = base44.entities.CardDesign;

const CARD_COMPONENTS = {
  basic: BasicCard,
  holographic: HolographicCard,
  premium: PremiumCard,
  traditional: TraditionalCard,
  pass: PassTicket,
};

const RARITY_COLORS = {
  common: "text-gray-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400",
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
  const [cardDesign, setCardDesign] = useState(null);
  const [loadingCard, setLoadingCard] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [expandedSection, setExpandedSection] = useState('info');

  const isNFT = product?.type === 'nft' || product?.metadata?.linked_nft_id;
  const linkedNftId = product?.metadata?.linked_nft_id;
  const rarity = (cardDesign?.card_data?.rarity || product?.metadata?.rarity || 'common').toLowerCase();
  const CardComponent = CARD_COMPONENTS[cardDesign?.template_id] || BasicCard;

  useEffect(() => {
    const fetchCardDesign = async () => {
      if (!linkedNftId || !isOpen) return;
      setLoadingCard(true);
      try {
        const designs = await CardDesign.filter({ id: linkedNftId });
        if (designs.length > 0) {
          setCardDesign(designs[0]);
        }
      } catch (error) {
        console.error('Error fetching card design:', error);
      } finally {
        setLoadingCard(false);
      }
    };
    fetchCardDesign();
  }, [linkedNftId, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsFlipped(false);
      setExpandedSection('info');
    }
  }, [isOpen]);

  if (!product) return null;

  const canAfford = userBalance >= product.price;
  const certificate = {
    tokenId: cardDesign?.certificate?.tokenId || `#${String(cardDesign?.id || '00001').slice(-5)}`,
    blockchain: cardDesign?.certificate?.blockchain || 'Polygon',
    createdAt: cardDesign?.created_date ? new Date(cardDesign.created_date).toLocaleDateString() : '2025',
  };

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const sections = [
    { 
      id: 'info', 
      title: 'Informações', 
      icon: Info,
      content: product.description || cardDesign?.card_data?.description || 'Sem descrição disponível.'
    },
    { 
      id: 'lore', 
      title: 'Lore', 
      icon: BookOpen,
      content: cardDesign?.card_data?.lore || product.metadata?.lore || 'A história deste NFT ainda não foi revelada...'
    },
    { 
      id: 'additional', 
      title: 'Infos Adicionais', 
      icon: FileText,
      content: cardDesign?.card_data?.utility || product.metadata?.utility || 'Benefícios e utilidades serão revelados em breve.'
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl bg-[#0c0c14] border-gray-800 p-0 overflow-hidden max-h-[90vh]">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <div className="flex flex-col lg:flex-row h-full">
          {/* LEFT - Card 3D que vira ao clicar */}
          <div 
            className="relative lg:w-[420px] flex-shrink-0 bg-[#0a0a0f] flex items-center justify-center p-8 min-h-[450px] cursor-pointer"
            onClick={() => setIsFlipped(!isFlipped)}
            style={{ perspective: '1500px' }}
          >
            {/* Glow de fundo */}
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, ${
                  rarity === 'legendary' ? 'rgba(245,158,11,0.15)' : 
                  rarity === 'epic' ? 'rgba(139,92,246,0.15)' : 
                  'rgba(79,70,229,0.15)'
                }, transparent 70%)`,
              }}
            />

            {isNFT && cardDesign ? (
              <div className="relative">
                <AnimatePresence mode="wait">
                  {!isFlipped ? (
                    <motion.div
                      key="front"
                      initial={{ rotateY: 180 }}
                      animate={{ rotateY: 0 }}
                      exit={{ rotateY: -90 }}
                      transition={{ duration: 0.4 }}
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {loadingCard ? (
                        <div className="w-72 h-96 bg-white/5 rounded-xl flex items-center justify-center">
                          <Sparkles className="w-10 h-10 text-purple-500 animate-pulse" />
                        </div>
                      ) : (
                        <div className="transform scale-[0.72] origin-center">
                          <CardComponent {...(cardDesign.card_data || {})} />
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="back"
                      initial={{ rotateY: -180 }}
                      animate={{ rotateY: 0 }}
                      exit={{ rotateY: 90 }}
                      transition={{ duration: 0.4 }}
                      className="w-[255px] h-[360px] bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-5 border border-gray-700"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {/* Certificado */}
                      <div className="h-full flex flex-col">
                        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-700">
                          <Award className="w-5 h-5 text-amber-400" />
                          <h3 className="text-white font-bold text-sm">Certificado de Autenticidade</h3>
                        </div>
                        
                        <div className="flex-1 space-y-3">
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase tracking-wide">Nome</p>
                            <p className="text-white font-medium text-sm">{cardDesign.card_data?.name || product.title}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-500 uppercase tracking-wide">Coleção</p>
                            <p className="text-gray-300 text-sm">{cardDesign.card_data?.collection || 'Exclusive'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Raridade</p>
                              <div className={cn("flex items-center gap-1 font-bold capitalize text-sm", RARITY_COLORS[rarity])}>
                                <Star className="w-3 h-3 fill-current" />
                                {rarity}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Edição</p>
                              <p className="text-white text-sm">{cardDesign.card_data?.edition || '1/1'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Blockchain</p>
                              <p className="text-gray-300 text-sm">{certificate.blockchain}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Token ID</p>
                              <p className="text-gray-300 text-sm font-mono">{certificate.tokenId}</p>
                            </div>
                          </div>
                        </div>

                        {/* QR Code */}
                        <div className="mt-auto pt-3 flex justify-center border-t border-gray-700">
                          <div className="w-14 h-14 bg-white rounded p-1">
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

                {/* Hint para virar */}
                <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-xs text-gray-500 whitespace-nowrap">
                  Clique para {isFlipped ? 'ver o card' : 'ver certificado'}
                </p>
              </div>
            ) : (
              <img 
                src={product.image_url} 
                alt={product.title}
                className="max-w-full max-h-[350px] object-contain rounded-xl"
              />
            )}
          </div>

          {/* RIGHT - Informações */}
          <div className="flex-1 flex flex-col bg-[#111118] min-h-0">
            {/* Header fixo - Título e Preço */}
            <div className="p-6 pb-4 border-b border-gray-800">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {isNFT && (
                      <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-[10px] font-bold rounded">
                        NFT
                      </span>
                    )}
                    {product.metadata?.has_physical && (
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        +Físico
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-bold text-white">
                    {product.title || cardDesign?.card_data?.name}
                  </h2>
                  <p className="text-gray-400 text-sm mt-1">
                    {cardDesign?.card_data?.collection || product.artist_name || 'Exclusive Collection'}
                  </p>
                </div>
                
                <div className="text-right flex-shrink-0">
                  <p className="text-[10px] text-gray-500 uppercase tracking-wide">Preço</p>
                  <p className="text-3xl font-bold text-white">
                    {product.price} <span className="text-sm text-gray-500">JC</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Conteúdo rolável - Seções acordeão */}
            <ScrollArea className="flex-1 p-6">
              <div className="space-y-3">
                {sections.map((section) => (
                  <div 
                    key={section.id}
                    className="border border-gray-800 rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() => toggleSection(section.id)}
                      className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/8 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <section.icon className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-white">{section.title}</span>
                      </div>
                      {expandedSection === section.id ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                    
                    <AnimatePresence>
                      {expandedSection === section.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="p-4 pt-2 text-gray-300 text-sm leading-relaxed">
                            {section.content}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}

                {/* Stock info */}
                {product.stock > 0 && product.stock < 100 && (
                  <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <p className="text-amber-400 text-sm">
                      <span className="font-bold">{product.stock}</span> unidades restantes
                    </p>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Footer fixo - Botões de ação */}
            <div className="p-6 pt-4 border-t border-gray-800 bg-[#0a0a0f]">
              {/* Saldo do usuário */}
              <div className="flex items-center justify-between mb-4 text-sm">
                <span className="text-gray-500">Seu saldo:</span>
                <span className={cn("font-bold", canAfford ? "text-emerald-400" : "text-red-400")}>
                  {userBalance} JC
                </span>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 border-gray-700 hover:bg-white/5"
                  onClick={() => onAddToCart?.(product)}
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Adicionar ao Carrinho
                </Button>
                
                <JButton
                  className="flex-1"
                  disabled={!canAfford || isPurchasing}
                  onClick={() => onPurchase?.(product)}
                  glow
                >
                  {isPurchasing ? (
                    <span className="animate-pulse">Processando...</span>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      Comprar Agora
                    </>
                  )}
                </JButton>
              </div>

              {!canAfford && (
                <p className="text-red-400 text-xs text-center mt-3">
                  Saldo insuficiente. Você precisa de mais {product.price - userBalance} JC.
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}