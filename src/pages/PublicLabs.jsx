import React, { useState } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Sparkles, Eye, Filter, Grid3X3, LayoutList, Search,
  Star, ArrowRight, Lock, Loader2, Palette, Wand2
} from "lucide-react";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import BackgroundRippleEffect from "@/components/ui/BackgroundRippleEffect";
import { SlideUp, FloatLoop } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import NFTMediaRenderer from "@/components/media/NFTMediaRenderer";
import { cn } from "@/lib/utils";

const RARITY_CONFIG = {
  common: { label: 'Comum', color: 'text-slate-400', bg: 'bg-slate-500/20' },
  uncommon: { label: 'Incomum', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  rare: { label: 'Raro', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  epic: { label: 'Épico', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  legendary: { label: 'Lendário', color: 'text-amber-400', bg: 'bg-amber-500/20' }
};

const TYPE_LABELS = {
  artwork: 'Artwork',
  music: 'Música',
  collectible: 'Colecionável',
  access_pass: 'Access Pass',
  membership: 'Membership'
};

const PublicLabs = () => {
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedNft, setSelectedNft] = useState(null);

  // Fetch public NFTs
  const { data: nfts = [], isLoading } = useQuery({
    queryKey: ['public-nfts'],
    queryFn: () => base44.entities.JestToken.filter({ is_for_sale: true }, '-created_date', 50),
  });

  // Fetch card designs
  const { data: designs = [] } = useQuery({
    queryKey: ['public-designs'],
    queryFn: () => base44.entities.CardDesign.filter({ status: 'published' }, '-created_date', 20),
  });

  // Filtered NFTs
  const filteredNfts = nfts.filter(nft => {
    const matchesSearch = search === '' || 
      nft.name?.toLowerCase().includes(search.toLowerCase()) ||
      nft.artist_name?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || nft.rarity === filter || nft.token_type === filter;
    return matchesSearch && matchesFilter;
  });

  // Stats
  const stats = {
    total: nfts.length,
    artists: [...new Set(nfts.map(n => n.artist_id))].length,
    legendary: nfts.filter(n => n.rarity === 'legendary').length
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="labs" />

      {/* Hero Section */}
      <section className="relative min-h-[60vh] flex items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-900/20 via-background to-background" />
        <BackgroundRippleEffect color="rgba(168, 85, 247, 0.08)" count={3} />
        
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <SlideUp delay={0.1}>
            <JBadge variant="outline" className="mb-6">
              <Sparkles className="h-3 w-3 mr-1" />
              NFT Gallery
            </JBadge>
          </SlideUp>
          
          <SlideUp delay={0.2}>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-textPrimary tracking-tight mb-6">
              Galeria de
              <span className="block bg-gradient-to-r from-purple-400 via-pink-400 to-amber-400 bg-clip-text text-transparent">
                JestTokens
              </span>
            </h1>
          </SlideUp>
          
          <SlideUp delay={0.3}>
            <p className="text-lg text-textSecondary max-w-2xl mx-auto mb-8">
              Explore colecionáveis digitais únicos criados por artistas na plataforma Jestfly. 
              Cada JestToken é uma obra de arte com utilidades exclusivas.
            </p>
          </SlideUp>

          <SlideUp delay={0.4}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <JButton size="lg" glow onClick={() => window.location.href = createPageUrl("Home")}>
                <Lock className="mr-2 h-5 w-5" />
                Entrar para Colecionar
              </JButton>
              <Link to={createPageUrl("About")}>
                <JButton size="lg" variant="outline">
                  Saiba Mais
                </JButton>
              </Link>
            </div>
          </SlideUp>

          {/* Stats */}
          <SlideUp delay={0.5}>
            <div className="flex items-center justify-center gap-8 mt-12 text-textSecondary">
              <div className="text-center">
                <p className="text-2xl font-bold text-white">{stats.total}</p>
                <p className="text-xs">JestTokens</p>
              </div>
              <div className="w-px h-8 bg-borderSubtle" />
              <div className="text-center">
                <p className="text-2xl font-bold text-white">{stats.artists}</p>
                <p className="text-xs">Artistas</p>
              </div>
              <div className="w-px h-8 bg-borderSubtle" />
              <div className="text-center">
                <p className="text-2xl font-bold text-amber-400">{stats.legendary}</p>
                <p className="text-xs">Lendários</p>
              </div>
            </div>
          </SlideUp>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Sparkles,
                title: 'Colecionáveis Únicos',
                description: 'Cada JestToken é único e verificado na blockchain',
                color: 'text-purple-400',
                bg: 'bg-purple-500/20'
              },
              {
                icon: Palette,
                title: 'Criados no NFT Lab',
                description: 'Designs exclusivos feitos com ferramentas profissionais',
                color: 'text-blue-400',
                bg: 'bg-blue-500/20'
              },
              {
                icon: Wand2,
                title: 'Utilidades Reais',
                description: 'Acesso a eventos, airdrops e benefícios exclusivos',
                color: 'text-amber-400',
                bg: 'bg-amber-500/20'
              }
            ].map((feature, idx) => (
              <SlideUp key={idx} delay={idx * 0.1}>
                <GlassCard padding="lg" hover>
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4", feature.bg)}>
                    <feature.icon className={cn("h-6 w-6", feature.color)} />
                  </div>
                  <h3 className="font-semibold text-white mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-400">{feature.description}</p>
                </GlassCard>
              </SlideUp>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="py-16 px-6 bg-backgroundAlt">
        <div className="max-w-7xl mx-auto">
          {/* Filters Header */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                placeholder="Buscar por nome ou artista..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-surface border-borderSubtle"
              />
            </div>

            <div className="flex items-center gap-3">
              <Tabs value={filter} onValueChange={setFilter}>
                <TabsList className="bg-surface border border-borderSubtle p-1">
                  <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg">
                    Todos
                  </TabsTrigger>
                  <TabsTrigger value="rare" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg">
                    Raros
                  </TabsTrigger>
                  <TabsTrigger value="epic" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg">
                    Épicos
                  </TabsTrigger>
                  <TabsTrigger value="legendary" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg">
                    Lendários
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="flex items-center bg-surface border border-borderSubtle rounded-lg overflow-hidden">
                <button 
                  onClick={() => setView('grid')} 
                  className={cn("p-2", view === 'grid' ? "bg-primary text-white" : "text-gray-400")}
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => setView('list')} 
                  className={cn("p-2", view === 'list' ? "bg-primary text-white" : "text-gray-400")}
                >
                  <LayoutList className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* NFT Grid */}
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
            </div>
          ) : filteredNfts.length === 0 ? (
            <GlassCard padding="lg" className="text-center">
              <Sparkles className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Nenhum JestToken encontrado</h3>
              <p className="text-gray-500">
                {search ? 'Tente uma busca diferente' : 'Em breve novos tokens serão adicionados'}
              </p>
            </GlassCard>
          ) : (
            <div className={cn(
              "grid gap-4",
              view === 'grid' 
                ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" 
                : "grid-cols-1"
            )}>
              {filteredNfts.map((nft, idx) => {
                const rarityConfig = RARITY_CONFIG[nft.rarity] || RARITY_CONFIG.common;
                
                return (
                  <SlideUp key={nft.id} delay={Math.min(idx * 0.03, 0.3)}>
                    {view === 'grid' ? (
                      <motion.div
                        whileHover={{ y: -4, scale: 1.02 }}
                        className="cursor-pointer"
                        onClick={() => setSelectedNft(nft)}
                      >
                        <GlassCard padding="none" hover className="overflow-hidden group">
                          <div className="aspect-[3/4] relative">
                            <NFTMediaRenderer
                              nft={nft}
                              size="full"
                              interactive={true}
                              showEffects={true}
                              showBadge={true}
                              className="w-full h-full"
                            />
                            
                            {/* Overlay on hover */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                              <JButton size="sm" className="w-full">
                                <Eye className="h-4 w-4 mr-1" />
                                Ver Detalhes
                              </JButton>
                            </div>
                          </div>
                          
                          <div className="p-3">
                            <p className="font-medium text-white text-sm truncate">{nft.name}</p>
                            <p className="text-xs text-gray-400 truncate">{nft.artist_name}</p>
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-sm text-amber-400 font-medium">{nft.price} JC</span>
                              <JBadge variant="outline" size="sm" className={rarityConfig.color}>
                                {rarityConfig.label}
                              </JBadge>
                            </div>
                          </div>
                        </GlassCard>
                      </motion.div>
                    ) : (
                      <GlassCard padding="default" hover className="cursor-pointer" onClick={() => setSelectedNft(nft)}>
                        <div className="flex items-center gap-4">
                          <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0">
                            <img src={nft.image_url} alt={nft.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-white truncate">{nft.name}</h4>
                              <JBadge variant="outline" size="sm" className={rarityConfig.color}>
                                {rarityConfig.label}
                              </JBadge>
                            </div>
                            <p className="text-sm text-gray-400">{nft.artist_name}</p>
                            <p className="text-xs text-gray-500 mt-1">{TYPE_LABELS[nft.token_type]}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-amber-400">{nft.price} JC</p>
                            <p className="text-xs text-gray-500">Edição {nft.edition}/{nft.total_editions}</p>
                          </div>
                        </div>
                      </GlassCard>
                    )}
                  </SlideUp>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <BackgroundRippleEffect color="rgba(168, 85, 247, 0.06)" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <SlideUp>
            <h2 className="text-3xl md:text-4xl font-bold text-textPrimary mb-6">
              Pronto para Criar Seu Próprio NFT?
            </h2>
            <p className="text-lg text-textSecondary mb-10 max-w-2xl mx-auto">
              Junte-se à Jestfly e use nosso NFT Lab para criar colecionáveis únicos. 
              Ganhe JestCoins e conecte-se com sua comunidade.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <JButton size="lg" glow onClick={() => window.location.href = createPageUrl("Home")}>
                Começar Agora
                <ArrowRight className="ml-2 h-5 w-5" />
              </JButton>
              <Link to={createPageUrl("About")}>
                <JButton size="lg" variant="ghost">
                  Saiba Mais
                </JButton>
              </Link>
            </div>
          </SlideUp>
        </div>
      </section>

      {/* NFT Detail Modal - simplified for public */}
      {selectedNft && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedNft(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-surface border border-borderSubtle rounded-2xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-square relative">
              <NFTMediaRenderer
                nft={selectedNft}
                size="full"
                interactive={true}
                showEffects={true}
                showBadge={true}
                showPrice={true}
                className="w-full h-full"
              />
            </div>
            
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedNft.name}</h3>
                  <p className="text-gray-400">{selectedNft.artist_name}</p>
                </div>
                <JBadge variant="outline" className={RARITY_CONFIG[selectedNft.rarity]?.color}>
                  {RARITY_CONFIG[selectedNft.rarity]?.label}
                </JBadge>
              </div>
              
              {selectedNft.description && (
                <p className="text-sm text-gray-400 mb-4">{selectedNft.description}</p>
              )}
              
              <div className="flex items-center justify-between p-4 rounded-lg bg-backgroundAlt mb-4">
                <div>
                  <p className="text-xs text-gray-500">Preço</p>
                  <p className="text-2xl font-bold text-amber-400">{selectedNft.price} JC</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Edição</p>
                  <p className="text-lg text-white">{selectedNft.edition} de {selectedNft.total_editions}</p>
                </div>
              </div>

              <JButton glow className="w-full" onClick={() => window.location.href = createPageUrl("Home")}>
                <Lock className="h-4 w-4 mr-2" />
                Entrar para Comprar
              </JButton>
            </div>
          </motion.div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
};

export default PublicLabs;