import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  ArrowLeft, Grid3X3, List, Filter, Search,
  Sparkles, Users, TrendingUp, Clock, ExternalLink
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import LoadingState from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";

export default function NFTCollection() {
  const urlParams = new URLSearchParams(window.location.search);
  const collectionId = urlParams.get('id');
  
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');

  // Buscar coleção
  const { data: collection, isLoading: loadingCollection } = useQuery({
    queryKey: ['nft-collection', collectionId],
    queryFn: async () => {
      if (!collectionId) return null;
      const collections = await base44.entities.NFTCollection.filter({ id: collectionId });
      return collections[0] || null;
    },
    enabled: !!collectionId,
  });

  // Buscar NFTs da coleção
  const { data: nfts = [], isLoading: loadingNFTs } = useQuery({
    queryKey: ['collection-nfts', collectionId, sortBy],
    queryFn: async () => {
      if (!collectionId) return [];
      const sortField = sortBy === 'newest' ? '-created_date' : 
                        sortBy === 'price_high' ? '-price' :
                        sortBy === 'price_low' ? 'price' : '-created_date';
      return await base44.entities.JestToken.filter({ collection_id: collectionId }, sortField);
    },
    enabled: !!collectionId,
  });

  // Filtrar por busca
  const filteredNFTs = nfts.filter(nft => 
    !searchQuery || 
    nft.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    nft.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Stats da coleção
  const stats = {
    items: nfts.length,
    owners: [...new Set(nfts.map(n => n.owner_id))].length,
    floorPrice: nfts.length > 0 ? Math.min(...nfts.filter(n => n.price).map(n => n.price)) : 0,
    totalVolume: nfts.reduce((sum, n) => sum + (n.price || 0), 0),
  };

  if (!collectionId) {
    return (
      <PageShell title="Coleções NFT">
        <EmptyState
          icon={Sparkles}
          title="Selecione uma coleção"
          description="Navegue pelo marketplace para ver coleções"
          action={
            <Link to={createPageUrl("NFTMarketplace")}>
              <JButton>Ver Marketplace</JButton>
            </Link>
          }
        />
      </PageShell>
    );
  }

  if (loadingCollection || loadingNFTs) {
    return <LoadingState message="Carregando coleção..." />;
  }

  if (!collection) {
    return (
      <PageShell title="Coleção não encontrada">
        <EmptyState
          icon={Sparkles}
          title="Coleção não encontrada"
          description="Esta coleção pode ter sido removida"
          action={
            <Link to={createPageUrl("NFTMarketplace")}>
              <JButton>Voltar ao Marketplace</JButton>
            </Link>
          }
        />
      </PageShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509]">
      {/* Hero Banner */}
      <div className="relative h-48 md:h-64 overflow-hidden">
        {collection.banner_url ? (
          <img 
            src={collection.banner_url} 
            alt={collection.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-purple-500/30 via-blue-500/20 to-pink-500/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050509] via-transparent to-transparent" />
      </div>

      {/* Collection Info */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 -mt-20 relative z-10">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Avatar */}
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl overflow-hidden border-4 border-[#050509] shadow-2xl">
            {collection.image_url ? (
              <img 
                src={collection.image_url} 
                alt={collection.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <Sparkles className="w-12 h-12 text-white" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 pt-4">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl md:text-3xl font-bold text-white">{collection.name}</h1>
              {collection.is_verified && (
                <JBadge variant="success" size="sm">Verificada</JBadge>
              )}
            </div>
            
            {collection.artist_name && (
              <p className="text-gray-400 mb-3">
                por <span className="text-purple-400 font-medium">{collection.artist_name}</span>
              </p>
            )}

            {collection.description && (
              <p className="text-gray-400 text-sm max-w-2xl mb-4">{collection.description}</p>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <GlassCard padding="sm" className="text-center">
                <p className="text-2xl font-bold text-white">{stats.items}</p>
                <p className="text-xs text-gray-500">Items</p>
              </GlassCard>
              <GlassCard padding="sm" className="text-center">
                <p className="text-2xl font-bold text-white">{stats.owners}</p>
                <p className="text-xs text-gray-500">Owners</p>
              </GlassCard>
              <GlassCard padding="sm" className="text-center">
                <p className="text-2xl font-bold text-purple-400">{stats.floorPrice || '-'}</p>
                <p className="text-xs text-gray-500">Floor Price (JC)</p>
              </GlassCard>
              <GlassCard padding="sm" className="text-center">
                <p className="text-2xl font-bold text-emerald-400">{stats.totalVolume}</p>
                <p className="text-xs text-gray-500">Volume Total</p>
              </GlassCard>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 mt-8 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nesta coleção..."
              className="pl-10 bg-white/5 border-white/10"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40 bg-white/5 border-white/10">
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Mais Recentes</SelectItem>
                <SelectItem value="price_high">Maior Preço</SelectItem>
                <SelectItem value="price_low">Menor Preço</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex bg-white/5 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  "p-2 rounded transition-colors",
                  viewMode === 'grid' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
                )}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  "p-2 rounded transition-colors",
                  viewMode === 'list' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* NFTs Grid */}
        {filteredNFTs.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="Nenhum NFT encontrado"
            description={searchQuery ? "Tente uma busca diferente" : "Esta coleção ainda não tem NFTs"}
          />
        ) : (
          <div className={cn(
            viewMode === 'grid' 
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" 
              : "space-y-3"
          )}>
            {filteredNFTs.map((nft, index) => (
              <motion.div
                key={nft.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link to={createPageUrl(`NFTMarketplace?nft=${nft.id}`)}>
                  <GlassCard 
                    hover 
                    glow 
                    glowColor="purple"
                    className={cn(
                      "overflow-hidden cursor-pointer group",
                      viewMode === 'list' && "flex items-center gap-4"
                    )}
                    padding="none"
                  >
                    {/* Image */}
                    <div className={cn(
                      "relative overflow-hidden",
                      viewMode === 'grid' ? "aspect-square" : "w-20 h-20 shrink-0"
                    )}>
                      {nft.image_url ? (
                        <img 
                          src={nft.image_url} 
                          alt={nft.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                          <Sparkles className="w-8 h-8 text-white/30" />
                        </div>
                      )}
                      
                      {nft.rarity && (
                        <div className="absolute top-2 left-2">
                          <JBadge 
                            variant={
                              nft.rarity === 'legendary' ? 'warning' :
                              nft.rarity === 'epic' ? 'info' :
                              nft.rarity === 'rare' ? 'success' : 'secondary'
                            }
                            size="sm"
                          >
                            {nft.rarity}
                          </JBadge>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className={cn(
                      viewMode === 'grid' ? "p-3" : "flex-1 py-2"
                    )}>
                      <h3 className="font-medium text-white truncate">{nft.name}</h3>
                      
                      <div className="flex items-center justify-between mt-2">
                        <div>
                          <p className="text-xs text-gray-500">Preço</p>
                          <p className="font-bold text-purple-400">{nft.price || '-'} JC</p>
                        </div>
                        
                        {nft.edition && (
                          <JBadge variant="outline" size="sm">
                            {nft.edition}
                          </JBadge>
                        )}
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        {/* Back button */}
        <div className="mt-8 mb-12">
          <Link to={createPageUrl("NFTMarketplace")}>
            <JButton variant="ghost">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao Marketplace
            </JButton>
          </Link>
        </div>
      </div>
    </div>
  );
}