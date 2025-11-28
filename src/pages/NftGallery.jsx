import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, Filter, Grid, List, Sparkles, Eye, Copy, Download, 
  Trash2, X, ChevronDown, SlidersHorizontal, Library, Check,
  RotateCw, Award, Package, ChevronLeft, ChevronRight, Store
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { MediaLibraryService } from "@/components/media";
import JBadge from "@/components/ui/JBadge";
import SendToStoreModal from "@/components/store/SendToStoreModal";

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
  Common: '#6B7280',
  Uncommon: '#10B981',
  Rare: '#3B82F6',
  Epic: '#8B5CF6',
  Legendary: '#F59E0B',
};

const NftGallery = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [styleFilter, setStyleFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedCard, setSelectedCard] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [importingId, setImportingId] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentProductImage, setCurrentProductImage] = useState(0);
  const [sendToStoreCard, setSendToStoreCard] = useState(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: designs = [], isLoading, refetch } = useQuery({
    queryKey: ['card-designs', user?.email],
    queryFn: () => base44.entities.CardDesign.filter({ artist_id: user?.email }),
    enabled: !!user?.email,
  });

  // Buscar quais designs já foram importados para a biblioteca
  const { data: mediaFiles = [], refetch: refetchMedia } = useQuery({
    queryKey: ['media-files-linked'],
    queryFn: () => MediaLibraryService.getMediaFiles(true),
  });

  const importedDesignIds = new Set(
    mediaFiles
      .filter(m => m.linked_card_design_id)
      .map(m => m.linked_card_design_id)
  );

  const handleImportToLibrary = async (design) => {
    setImportingId(design.id);
    try {
      await MediaLibraryService.importNFTToLibrary({
        id: design.id,
        name: design.card_data?.name || design.name,
        image_url: design.thumbnail_url,
        rarity: design.card_data?.rarity || 'Common',
        template_id: design.template_id,
        card_data: design.card_data,
      });
      toast.success("Card importado para a biblioteca de mídia!");
      refetchMedia();
    } catch (err) {
      toast.error("Erro ao importar para biblioteca");
    } finally {
      setImportingId(null);
    }
  };

  // Filter and sort
  const filteredDesigns = designs
    .filter(d => {
      const data = d.card_data || {};
      const matchesSearch = !searchQuery || 
        (data.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (data.collection?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (d.name?.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesRarity = rarityFilter === 'all' || data.rarity === rarityFilter;
      const matchesStyle = styleFilter === 'all' || d.template_id === styleFilter;
      return matchesSearch && matchesRarity && matchesStyle;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.created_date) - new Date(a.created_date);
      if (sortBy === 'oldest') return new Date(a.created_date) - new Date(b.created_date);
      if (sortBy === 'name') return (a.card_data?.name || '').localeCompare(b.card_data?.name || '');
      return 0;
    });

  const handleDuplicate = async (design) => {
    try {
      await base44.entities.CardDesign.create({
        ...design,
        name: `${design.name} (Cópia)`,
        id: undefined,
        created_date: undefined,
      });
      toast.success("Card duplicado!");
      refetch();
    } catch (err) {
      toast.error("Erro ao duplicar");
    }
  };

  const handleDelete = async (design) => {
    if (!confirm("Tem certeza que deseja excluir este card?")) return;
    try {
      await base44.entities.CardDesign.delete(design.id);
      toast.success("Card excluído!");
      setSelectedCard(null);
      refetch();
    } catch (err) {
      toast.error("Erro ao excluir");
    }
  };

  const handleExport = (design, resolution = '1080p') => {
    const data = {
      ...design,
      exportedAt: new Date().toISOString(),
      resolution,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${design.card_data?.name || 'nft-card'}-${resolution}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exportado em ${resolution}!`);
  };

  const CardPreview = ({ design, onClick }) => {
    const data = design.card_data || {};
    const CardComponent = CARD_COMPONENTS[design.template_id] || BasicCard;
    const isImported = importedDesignIds.has(design.id);
    const isImporting = importingId === design.id;
    const hasPhysical = data.hasPhysicalProduct;
    const hasVideo = !!data.videoUrl;
    
    // Use thumbnail or image for preview
    const thumbnailUrl = design.thumbnail_url || data.imageUrl;
    
    return (
      <div 
        onClick={onClick}
        className="group relative bg-[#111118] border border-gray-800 rounded-xl p-4 cursor-pointer hover:border-purple-500/50 transition-all hover:shadow-lg hover:shadow-purple-500/10"
      >
        <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          {/* Send to Store Button */}
          <Button 
            size="icon" 
            variant="ghost" 
            className="h-8 w-8 bg-black/50 text-emerald-400 hover:bg-emerald-500/20" 
            onClick={(e) => { e.stopPropagation(); setSendToStoreCard(design); }}
            title="Enviar para Loja"
          >
            <Store className="w-4 h-4" />
          </Button>
          {isImported ? (
            <div className="h-8 px-2 bg-emerald-500/20 border border-emerald-500/30 rounded-md flex items-center gap-1">
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] text-emerald-400">Na Biblioteca</span>
            </div>
          ) : (
            <Button 
              size="icon" 
              variant="ghost" 
              className="h-8 w-8 bg-black/50 text-amber-400 hover:bg-amber-500/20" 
              onClick={(e) => { e.stopPropagation(); handleImportToLibrary(design); }}
              disabled={isImporting}
            >
              {isImporting ? (
                <Sparkles className="w-4 h-4 animate-spin" />
              ) : (
                <Library className="w-4 h-4" />
              )}
            </Button>
          )}
          <Button size="icon" variant="ghost" className="h-8 w-8 bg-black/50" onClick={(e) => { e.stopPropagation(); handleDuplicate(design); }}>
            <Copy className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 bg-black/50 text-red-400" onClick={(e) => { e.stopPropagation(); handleDelete(design); }}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        {/* Badges for physical/video */}
        <div className="absolute top-2 left-2 z-10 flex gap-1">
          {hasPhysical && (
            <div className="h-6 px-2 bg-emerald-500/20 border border-emerald-500/30 rounded-md flex items-center">
              <Package className="w-3 h-3 text-emerald-400" />
            </div>
          )}
          {hasVideo && (
            <div className="h-6 px-2 bg-blue-500/20 border border-blue-500/30 rounded-md flex items-center">
              <Eye className="w-3 h-3 text-blue-400" />
            </div>
          )}
        </div>

        <div className="flex justify-center mb-4 transform scale-[0.6] origin-top -my-16">
          <CardComponent {...data} />
        </div>

        <div className="mt-4 space-y-2">
          <h3 className="font-bold text-white truncate">{data.name || design.name}</h3>
          <p className="text-sm text-gray-400 truncate">{data.collection || 'Sem coleção'}</p>
          <div className="flex items-center justify-between">
            <span 
              className="text-xs font-medium px-2 py-1 rounded-full"
              style={{ 
                backgroundColor: `${RARITY_COLORS[data.rarity] || '#6B7280'}20`,
                color: RARITY_COLORS[data.rarity] || '#6B7280'
              }}
            >
              {data.rarity || 'Common'}
            </span>
            <span className="text-xs text-gray-500">
              {new Date(design.created_date).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-purple-500" />
              Minha Galeria
            </h1>
            <p className="text-gray-400 mt-1">{filteredDesigns.length} cards salvos</p>
          </div>

          <div className="flex gap-2">
            <Link to={createPageUrl("NftCardLab")}>
              <Button className="bg-purple-600 hover:bg-purple-700">
                <Sparkles className="w-4 h-4 mr-2" />
                Criar Novo Card
              </Button>
            </Link>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-[#111118] border border-gray-800 rounded-xl p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
              <Input
                placeholder="Buscar por nome ou coleção..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-[#0a0a0f] border-gray-700"
              />
            </div>

            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowFilters(!showFilters)}
                className={cn(showFilters && "bg-purple-500/20 border-purple-500")}
              >
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                Filtros
                <ChevronDown className={cn("w-4 h-4 ml-2 transition-transform", showFilters && "rotate-180")} />
              </Button>

              <div className="flex border border-gray-700 rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewMode('grid')}
                  className={cn("rounded-none", viewMode === 'grid' && "bg-purple-500/20")}
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewMode('list')}
                  className={cn("rounded-none", viewMode === 'list' && "bg-purple-500/20")}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-800">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Raridade</label>
                <Select value={rarityFilter} onValueChange={setRarityFilter}>
                  <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {Object.keys(RARITY_COLORS).map(r => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Estilo</label>
                <Select value={styleFilter} onValueChange={setStyleFilter}>
                  <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="basic">Básico</SelectItem>
                    <SelectItem value="holographic">Holográfico</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="traditional">Baralho</SelectItem>
                    <SelectItem value="pass">Pass VIP</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Ordenar por</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Mais recentes</SelectItem>
                    <SelectItem value="oldest">Mais antigos</SelectItem>
                    <SelectItem value="name">Nome (A-Z)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        {/* Gallery Grid */}
        {isLoading ? (
          <div className="text-center py-20">
            <Sparkles className="w-12 h-12 text-purple-500 mx-auto mb-4 animate-pulse" />
            <p className="text-gray-400">Carregando galeria...</p>
          </div>
        ) : filteredDesigns.length === 0 ? (
          <div className="text-center py-20 bg-[#111118] border border-gray-800 rounded-xl">
            <Sparkles className="w-16 h-16 text-gray-700 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Nenhum card encontrado</h3>
            <p className="text-gray-400 mb-6">
              {searchQuery || rarityFilter !== 'all' || styleFilter !== 'all' 
                ? "Tente ajustar os filtros de busca"
                : "Comece criando seu primeiro NFT Card!"
              }
            </p>
            <Link to={createPageUrl("NftCardLab")}>
              <Button className="bg-purple-600 hover:bg-purple-700">
                Criar Primeiro Card
              </Button>
            </Link>
          </div>
        ) : (
          <div className={cn(
            "grid gap-6",
            viewMode === 'grid' ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"
          )}>
            {filteredDesigns.map((design) => (
              <CardPreview 
                key={design.id} 
                design={design} 
                onClick={() => setSelectedCard(design)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal - Enhanced with Flip & Physical Product */}
      <Dialog open={!!selectedCard} onOpenChange={() => { setSelectedCard(null); setIsFlipped(false); setCurrentProductImage(0); }}>
        <DialogContent className="max-w-5xl bg-[#0a0a0f] border-gray-800 p-0 overflow-hidden">
          <button 
            onClick={() => { setSelectedCard(null); setIsFlipped(false); }}
            className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          {selectedCard && (() => {
            const CardComponent = CARD_COMPONENTS[selectedCard.template_id] || BasicCard;
            const cardData = selectedCard.card_data || {};
            const hasPhysical = cardData.hasPhysicalProduct;
            const productImages = cardData.productImages || [];
            const certificate = cardData.certificate || {
              tokenId: '#00001',
              blockchain: 'Polygon',
              createdAt: new Date(selectedCard.created_date).getFullYear().toString(),
            };
            const rarity = (cardData.rarity || 'common').toLowerCase();

            return (
              <div className="grid md:grid-cols-2 gap-0 max-h-[90vh] overflow-y-auto">
                {/* Left - Card with Flip */}
                <div className="relative bg-gradient-to-br from-purple-900/20 via-black to-blue-900/20 p-6 md:p-8 flex items-center justify-center min-h-[450px]">
                  <div className="relative" style={{ perspective: '1000px' }}>
                    <AnimatePresence mode="wait">
                      {!isFlipped ? (
                        <motion.div
                          key="front"
                          initial={{ rotateY: 180 }}
                          animate={{ rotateY: 0 }}
                          exit={{ rotateY: -180 }}
                          transition={{ duration: 0.6 }}
                          className="transform scale-90 md:scale-100"
                        >
                          <CardComponent {...cardData} />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="back"
                          initial={{ rotateY: -180 }}
                          animate={{ rotateY: 0 }}
                          exit={{ rotateY: 180 }}
                          transition={{ duration: 0.6 }}
                          className="w-64 h-80 md:w-72 md:h-96 bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-6 border border-gray-700"
                        >
                          <div className="h-full flex flex-col">
                            <div className="flex items-center gap-2 mb-4">
                              <Award className="w-5 h-5 text-amber-400" />
                              <h3 className="text-white font-bold">Certificado</h3>
                            </div>
                            <div className="flex-1 space-y-3">
                              <div>
                                <p className="text-xs text-gray-500">Nome</p>
                                <p className="text-white font-medium">{cardData.name || selectedCard.name}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Coleção</p>
                                <p className="text-white font-medium">{cardData.collection || 'N/A'}</p>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <p className="text-xs text-gray-500">Raridade</p>
                                  <p className="text-white font-medium capitalize">{rarity}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-500">Edição</p>
                                  <p className="text-white font-medium">{cardData.edition || 'Única'}</p>
                                </div>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Blockchain</p>
                                <p className="text-white font-medium">{certificate.blockchain}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Criado em</p>
                                <p className="text-white font-medium">{certificate.createdAt}</p>
                              </div>
                            </div>
                            <div className="mt-4 flex justify-center">
                              <div className="w-14 h-14 bg-white/10 rounded-lg flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-purple-400" />
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      onClick={() => setIsFlipped(!isFlipped)}
                      className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-full text-white text-sm transition-colors"
                    >
                      <RotateCw className="w-4 h-4" />
                      {isFlipped ? 'Ver Card' : 'Ver Certificado'}
                    </button>
                  </div>
                </div>

                {/* Right - Details */}
                <div className="p-6 md:p-8 space-y-5 bg-[#111118]">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <JBadge variant="info" size="sm">
                        <Sparkles className="w-3 h-3 mr-1" />
                        NFT
                      </JBadge>
                      {hasPhysical && (
                        <JBadge variant="success" size="sm">
                          <Package className="w-3 h-3 mr-1" />
                          + Produto Físico
                        </JBadge>
                      )}
                    </div>
                    <h2 className="text-2xl font-bold text-white">{cardData.name || selectedCard.name}</h2>
                    <p className="text-gray-400 mt-1">{cardData.collection || 'Sem coleção'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-black/30 rounded-lg">
                      <p className="text-xs text-gray-500">Raridade</p>
                      <p className="text-white font-medium capitalize">{rarity}</p>
                    </div>
                    <div className="p-3 bg-black/30 rounded-lg">
                      <p className="text-xs text-gray-500">Preço</p>
                      <p className="text-white font-medium">{cardData.price || '-'}</p>
                    </div>
                    <div className="p-3 bg-black/30 rounded-lg">
                      <p className="text-xs text-gray-500">Edição</p>
                      <p className="text-white font-medium">{cardData.edition || 'Única'}</p>
                    </div>
                    <div className="p-3 bg-black/30 rounded-lg">
                      <p className="text-xs text-gray-500">Criado</p>
                      <p className="text-white font-medium">{new Date(selectedCard.created_date).toLocaleDateString()}</p>
                    </div>
                  </div>

                  {/* Physical Product Images */}
                  {hasPhysical && productImages.length > 0 && (
                    <div className="space-y-3 p-4 bg-black/30 rounded-xl border border-gray-800">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-emerald-400" />
                        <h4 className="font-semibold text-white text-sm">Produto Físico</h4>
                      </div>
                      {cardData.productDescription && (
                        <p className="text-xs text-gray-400">{cardData.productDescription}</p>
                      )}
                      <div className="relative">
                        <div className="aspect-video rounded-lg overflow-hidden bg-black/50">
                          <img 
                            src={productImages[currentProductImage]} 
                            alt={`Produto ${currentProductImage + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {productImages.length > 1 && (
                          <>
                            <button
                              onClick={() => setCurrentProductImage((prev) => (prev - 1 + productImages.length) % productImages.length)}
                              className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-black/60 hover:bg-black/80 rounded-full"
                            >
                              <ChevronLeft className="w-4 h-4 text-white" />
                            </button>
                            <button
                              onClick={() => setCurrentProductImage((prev) => (prev + 1) % productImages.length)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-black/60 hover:bg-black/80 rounded-full"
                            >
                              <ChevronRight className="w-4 h-4 text-white" />
                            </button>
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                              {productImages.map((_, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => setCurrentProductImage(idx)}
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full transition-colors",
                                    idx === currentProductImage ? "bg-white" : "bg-white/40"
                                  )}
                                />
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Export */}
                  <div className="pt-4 border-t border-gray-800">
                    <label className="text-sm text-gray-400 mb-2 block">Exportar</label>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleExport(selectedCard, '720p')}>
                        <Download className="w-4 h-4 mr-1" />
                        720p
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleExport(selectedCard, '1080p')}>
                        <Download className="w-4 h-4 mr-1" />
                        1080p
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleExport(selectedCard, '4K')}>
                        <Download className="w-4 h-4 mr-1" />
                        4K
                      </Button>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 flex-wrap">
                    {/* Send to Store - Primary Action */}
                    <Button 
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700" 
                      onClick={() => { setSelectedCard(null); setSendToStoreCard(selectedCard); }}
                    >
                      <Store className="w-4 h-4 mr-2" />
                      Enviar para Loja
                    </Button>
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    {!importedDesignIds.has(selectedCard.id) ? (
                      <Button 
                        variant="outline"
                        className="flex-1" 
                        onClick={() => handleImportToLibrary(selectedCard)}
                        disabled={importingId === selectedCard.id}
                      >
                        {importingId === selectedCard.id ? (
                          <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Library className="w-4 h-4 mr-2" />
                        )}
                        Importar para Biblioteca
                      </Button>
                    ) : (
                      <div className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500/20 border border-emerald-500/30 rounded-md">
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400 text-sm">Na Biblioteca</span>
                      </div>
                    )}
                    <Button variant="outline" size="sm" onClick={() => handleDuplicate(selectedCard)}>
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(selectedCard)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Send to Store Modal */}
      <SendToStoreModal
        cardDesign={sendToStoreCard}
        isOpen={!!sendToStoreCard}
        onClose={() => setSendToStoreCard(null)}
        onSuccess={() => {
          refetch();
          queryClient.invalidateQueries(['artist-products']);
        }}
      />
    </div>
  );
};

export default NftGallery;