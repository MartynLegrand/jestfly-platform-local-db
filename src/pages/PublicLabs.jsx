import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Star, Filter, Grid3X3, LayoutList, Search, 
  ArrowRight, Lock, Eye, Heart, User, Palette
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JInput from "@/components/ui/JInput";
import GlassBanner from "@/components/ui/GlassBanner";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import DottedGlowBackground from "@/components/ui/DottedGlowBackground";
import BackgroundRippleEffect from "@/components/ui/BackgroundRippleEffect";
import { cn } from "@/lib/utils";

const CARD_STYLES = [
  { id: 'all', label: 'Todos' },
  { id: 'basic', label: 'Basic' },
  { id: 'holographic', label: 'Holográfico' },
  { id: 'premium', label: 'Premium' },
  { id: 'traditional', label: 'Traditional' },
  { id: 'pass', label: 'Pass/Ticket' },
];

const RARITIES = [
  { id: 'all', label: 'Todas', color: 'text-textSecondary' },
  { id: 'common', label: 'Comum', color: 'text-gray-400' },
  { id: 'uncommon', label: 'Incomum', color: 'text-emerald-400' },
  { id: 'rare', label: 'Raro', color: 'text-blue-400' },
  { id: 'epic', label: 'Épico', color: 'text-purple-400' },
  { id: 'legendary', label: 'Lendário', color: 'text-amber-400' },
];

export default function PublicLabs() {
  const [styleFilter, setStyleFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedNft, setSelectedNft] = useState(null);

  // Fetch public NFTs
  const { data: nfts = [], isLoading } = useQuery({
    queryKey: ['public-nfts-gallery'],
    queryFn: () => base44.entities.JestToken.filter({ is_for_sale: true }, '-created_date', 50),
  });

  // Fetch featured designs
  const { data: designs = [] } = useQuery({
    queryKey: ['public-card-designs'],
    queryFn: () => base44.entities.CardDesign.filter({ status: 'published' }, '-created_date', 6),
  });

  // Filter and sort
  const filteredNfts = nfts
    .filter(nft => {
      if (styleFilter !== 'all' && nft.card_style !== styleFilter) return false;
      if (rarityFilter !== 'all' && nft.rarity !== rarityFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return nft.name?.toLowerCase().includes(query) || 
               nft.artist_name?.toLowerCase().includes(query);
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price_low': return (a.price || 0) - (b.price || 0);
        case 'price_high': return (b.price || 0) - (a.price || 0);
        case 'rarity': {
          const order = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
          return order.indexOf(a.rarity) - order.indexOf(b.rarity);
        }
        default: return 0;
      }
    });

  const getRarityColor = (rarity) => {
    return RARITIES.find(r => r.id === rarity)?.color || 'text-gray-400';
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="labs" />

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        <BackgroundRippleEffect color="rgba(79, 70, 229, 0.08)" count={3} />
        
        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
          <SlideUp>
            <JBadge variant="info" className="mb-6">
              <Sparkles className="h-3 w-3 mr-1" />
              NFT Gallery
            </JBadge>
          </SlideUp>
          
          <SlideUp delay={0.1}>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-textPrimary tracking-tight mb-6">
              Jestfly
              <span className="block bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent">
                NFT Lab Gallery
              </span>
            </h1>
          </SlideUp>
          
          <SlideUp delay={0.2}>
            <p className="text-lg md:text-xl text-textSecondary max-w-2xl mx-auto mb-10">
              Explore criações únicas de artistas Jestfly. Cards colecionáveis com designs exclusivos, 
              efeitos 3D interativos e certificados de autenticidade.
            </p>
          </SlideUp>
        </div>
      </section>

      {/* Featured Designs */}
      {designs.length > 0 && (
        <section className="py-12 bg-backgroundAlt">
          <div className="max-w-6xl mx-auto px-6">
            <SlideUp>
              <h2 className="text-2xl font-bold text-textPrimary mb-6">
                <Palette className="h-6 w-6 inline mr-2 text-primary" />
                Designs em Destaque
              </h2>
            </SlideUp>
            
            <div className="flex gap-4 overflow-x-auto pb-4 -mx-6 px-6 scrollbar-hide">
              {designs.map((design, idx) => (
                <SlideUp key={design.id} delay={idx * 0.1}>
                  <motion.div
                    whileHover={{ scale: 1.02, y: -5 }}
                    className="flex-shrink-0 w-64"
                  >
                    <JCard className="overflow-hidden">
                      <div className="aspect-[3/4] bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
                        {design.preview_url ? (
                          <img src={design.preview_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Sparkles className="h-12 w-12 text-primary/50" />
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-medium text-textPrimary truncate">{design.name}</h3>
                        <JBadge size="sm" variant="outline" className="mt-2">
                          {design.card_style || 'basic'}
                        </JBadge>
                      </div>
                    </JCard>
                  </motion.div>
                </SlideUp>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gallery Section */}
      <section className="py-12">
        <div className="max-w-6xl mx-auto px-6">
          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            <div className="flex-1">
              <JInput
                icon={Search}
                placeholder="Buscar NFTs, artistas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              {/* Style Filter */}
              <Tabs value={styleFilter} onValueChange={setStyleFilter}>
                <TabsList className="bg-surface border border-borderSubtle">
                  {CARD_STYLES.slice(0, 4).map(style => (
                    <TabsTrigger 
                      key={style.id} 
                      value={style.id}
                      className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs"
                    >
                      {style.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              {/* Rarity Filter */}
              <Select value={rarityFilter} onValueChange={setRarityFilter}>
                <SelectTrigger className="w-32 bg-surface border-borderSubtle">
                  <SelectValue placeholder="Raridade" />
                </SelectTrigger>
                <SelectContent className="bg-surface border-borderSubtle">
                  {RARITIES.map(rarity => (
                    <SelectItem key={rarity.id} value={rarity.id}>
                      <span className={rarity.color}>{rarity.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-36 bg-surface border-borderSubtle">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface border-borderSubtle">
                  <SelectItem value="recent">Mais Recentes</SelectItem>
                  <SelectItem value="price_low">Menor Preço</SelectItem>
                  <SelectItem value="price_high">Maior Preço</SelectItem>
                  <SelectItem value="rarity">Por Raridade</SelectItem>
                </SelectContent>
              </Select>

              {/* View Mode */}
              <div className="hidden md:flex items-center border border-borderSubtle rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "p-2 transition-colors",
                    viewMode === "grid" ? "bg-primary text-white" : "bg-surface text-textSecondary hover:text-textPrimary"
                  )}
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "p-2 transition-colors",
                    viewMode === "list" ? "bg-primary text-white" : "bg-surface text-textSecondary hover:text-textPrimary"
                  )}
                >
                  <LayoutList className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-textSecondary">
              {filteredNfts.length} NFT{filteredNfts.length !== 1 ? 's' : ''} encontrado{filteredNfts.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* NFT Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-surface animate-pulse rounded-xl" />
              ))}
            </div>
          ) : filteredNfts.length === 0 ? (
            <JCard className="p-12 text-center">
              <Sparkles className="h-16 w-16 mx-auto mb-4 text-textSecondary/30" />
              <h3 className="text-lg font-medium text-textPrimary mb-2">
                Nenhum NFT encontrado
              </h3>
              <p className="text-textSecondary">
                {searchQuery 
                  ? `Sem resultados para "${searchQuery}"`
                  : "Tente ajustar os filtros"}
              </p>
            </JCard>
          ) : (
            <div className={cn(
              viewMode === 'grid' 
                ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
                : "space-y-4"
            )}>
              <AnimatePresence>
                {filteredNfts.map((nft, idx) => (
                  <SlideUp key={nft.id} delay={Math.min(idx * 0.05, 0.3)}>
                    <motion.div
                      whileHover={{ y: -8 }}
                      onClick={() => setSelectedNft(nft)}
                      className="cursor-pointer group"
                    >
                      <JCard className={cn(
                        "overflow-hidden",
                        viewMode === 'list' && "flex items-center p-4"
                      )}>
                        {/* Image */}
                        <div className={cn(
                          "relative overflow-hidden bg-gradient-to-br from-primary/10 to-purple-500/10",
                          viewMode === 'grid' ? "aspect-[3/4]" : "w-24 h-24 rounded-lg flex-shrink-0"
                        )}>
                          {nft.image_url ? (
                            <img 
                              src={nft.image_url} 
                              alt={nft.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Sparkles className="h-12 w-12 text-primary/30" />
                            </div>
                          )}
                          
                          {/* Rarity Badge */}
                          <div className="absolute top-2 right-2">
                            <JBadge 
                              size="sm" 
                              className={cn("bg-black/50 backdrop-blur-sm", getRarityColor(nft.rarity))}
                            >
                              <Star className="h-3 w-3 mr-1 fill-current" />
                              {nft.rarity}
                            </JBadge>
                          </div>

                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <JButton size="sm" variant="outline" className="bg-white/10 backdrop-blur border-white/20">
                              <Eye className="h-4 w-4 mr-2" />
                              Ver Detalhes
                            </JButton>
                          </div>
                        </div>

                        {/* Info */}
                        <div className={cn(
                          viewMode === 'grid' ? "p-4" : "flex-1 ml-4"
                        )}>
                          <h3 className="font-semibold text-textPrimary truncate">{nft.name}</h3>
                          <p className="text-sm text-textSecondary truncate">{nft.artist_name || 'Jestfly Artist'}</p>
                          
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-primary font-bold">{nft.price || 0} JC</span>
                            {nft.edition && nft.total_editions && (
                              <span className="text-xs text-textSecondary">
                                #{nft.edition}/{nft.total_editions}
                              </span>
                            )}
                          </div>

                          {viewMode === 'grid' && (
                            <Link to={createPageUrl("Landing")}>
                              <JButton size="sm" variant="outline" className="w-full mt-3">
                                <Lock className="h-3 w-3 mr-1" />
                                Login para Comprar
                              </JButton>
                            </Link>
                          )}
                        </div>

                        {viewMode === 'list' && (
                          <Link to={createPageUrl("Landing")}>
                            <JButton size="sm" variant="outline">
                              <Lock className="h-3 w-3 mr-1" />
                              Login
                            </JButton>
                          </Link>
                        )}
                      </JCard>
                    </motion.div>
                  </SlideUp>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <DottedGlowBackground className="absolute inset-0" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <SlideUp>
            <h2 className="text-3xl md:text-4xl font-bold text-textPrimary mb-6">
              Crie Seu Próprio NFT
            </h2>
            <p className="text-lg text-textSecondary mb-10 max-w-2xl mx-auto">
              Use nosso NFT Lab para criar cards únicos com efeitos holográficos, 
              animações 3D e certificados de autenticidade.
            </p>
            <Link to={createPageUrl("Landing")}>
              <JButton size="lg" glow>
                <Sparkles className="mr-2 h-5 w-5" />
                Começar a Criar
                <ArrowRight className="ml-2 h-5 w-5" />
              </JButton>
            </Link>
          </SlideUp>
        </div>
      </section>

      {/* NFT Detail Modal */}
      <Dialog open={!!selectedNft} onOpenChange={() => setSelectedNft(null)}>
        <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
          {selectedNft && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Image */}
              <div className="aspect-[3/4] rounded-xl overflow-hidden bg-gradient-to-br from-primary/10 to-purple-500/10">
                {selectedNft.image_url ? (
                  <img 
                    src={selectedNft.image_url} 
                    alt={selectedNft.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Sparkles className="h-16 w-16 text-primary/30" />
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="space-y-4">
                <div>
                  <JBadge className={getRarityColor(selectedNft.rarity)}>
                    <Star className="h-3 w-3 mr-1 fill-current" />
                    {selectedNft.rarity}
                  </JBadge>
                </div>

                <h2 className="text-2xl font-bold text-textPrimary">{selectedNft.name}</h2>
                
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary">Criado por</p>
                    <p className="text-sm font-medium text-textPrimary">
                      {selectedNft.artist_name || 'Jestfly Artist'}
                    </p>
                  </div>
                </div>

                {selectedNft.description && (
                  <p className="text-textSecondary">{selectedNft.description}</p>
                )}

                <div className="grid grid-cols-2 gap-4 py-4 border-t border-b border-borderSubtle">
                  <div>
                    <p className="text-xs text-textSecondary">Preço</p>
                    <p className="text-xl font-bold text-primary">{selectedNft.price || 0} JC</p>
                  </div>
                  {selectedNft.edition && (
                    <div>
                      <p className="text-xs text-textSecondary">Edição</p>
                      <p className="text-lg font-medium text-textPrimary">
                        #{selectedNft.edition} / {selectedNft.total_editions}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-textSecondary">Tipo</span>
                    <JBadge variant="outline">{selectedNft.token_type || 'collectible'}</JBadge>
                  </div>
                  {selectedNft.card_style && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-textSecondary">Estilo</span>
                      <JBadge variant="outline">{selectedNft.card_style}</JBadge>
                    </div>
                  )}
                </div>

                <Link to={createPageUrl("Landing")} className="block">
                  <JButton glow className="w-full">
                    <Lock className="h-4 w-4 mr-2" />
                    Login para Comprar
                  </JButton>
                </Link>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <PublicFooter />
    </div>
  );
}