import React, { useState, useMemo } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  ArrowLeft, Grid3X3, LayoutGrid, Filter, SlidersHorizontal,
  Sparkles, Users, Clock, TrendingUp, ExternalLink, Heart,
  Share2, Verified, MoreHorizontal
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import moment from "moment";

import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import PageShell from "@/components/ui/PageShell";
import NFTCardRenderer from "@/components/nft/NFTCardRenderer";

const rarityColors = {
  common: 'text-gray-400 border-gray-400/30 bg-gray-400/10',
  uncommon: 'text-green-400 border-green-400/30 bg-green-400/10',
  rare: 'text-blue-400 border-blue-400/30 bg-blue-400/10',
  epic: 'text-purple-400 border-purple-400/30 bg-purple-400/10',
  legendary: 'text-amber-400 border-amber-400/30 bg-amber-400/10',
};

export default function NFTCollection() {
  const urlParams = new URLSearchParams(window.location.search);
  const collectionId = urlParams.get('id');
  
  const [viewMode, setViewMode] = useState('grid'); // grid, list
  const [sortBy, setSortBy] = useState('newest');
  const [filterRarity, setFilterRarity] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch collection
  const { data: collection, isLoading: loadingCollection } = useQuery({
    queryKey: ['nft-collection', collectionId],
    queryFn: async () => {
      if (!collectionId) return null;
      const collections = await base44.entities.NFTCollection.filter({ id: collectionId });
      return collections[0] || null;
    },
    enabled: !!collectionId,
  });

  // Fetch NFTs in collection
  const { data: nfts = [], isLoading: loadingNFTs } = useQuery({
    queryKey: ['collection-nfts', collectionId],
    queryFn: () => base44.entities.JestToken.filter({ collection_id: collectionId }, '-created_date'),
    enabled: !!collectionId,
  });

  // Fetch creator profile
  const { data: creatorProfile } = useQuery({
    queryKey: ['creator-profile', collection?.creator_id],
    queryFn: async () => {
      if (!collection?.creator_id) return null;
      const profiles = await base44.entities.Profile.filter({ created_by: collection.creator_id });
      return profiles[0] || null;
    },
    enabled: !!collection?.creator_id,
  });

  // Stats
  const stats = useMemo(() => ({
    totalItems: nfts.length,
    owners: [...new Set(nfts.map(n => n.owner_id))].length,
    floorPrice: nfts.length > 0 ? Math.min(...nfts.filter(n => n.price > 0).map(n => n.price)) || 0 : 0,
    totalVolume: nfts.reduce((sum, n) => sum + (n.total_sales || 0), 0),
  }), [nfts]);

  // Filter and sort NFTs
  const filteredNFTs = useMemo(() => {
    let result = [...nfts];

    // Search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(n => 
        n.name?.toLowerCase().includes(query) ||
        n.description?.toLowerCase().includes(query)
      );
    }

    // Filter by rarity
    if (filterRarity !== 'all') {
      result = result.filter(n => n.rarity === filterRarity);
    }

    // Sort
    switch (sortBy) {
      case 'newest':
        result.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
        break;
      case 'price_low':
        result.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price_high':
        result.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'rarity':
        const rarityOrder = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
        result.sort((a, b) => rarityOrder.indexOf(a.rarity) - rarityOrder.indexOf(b.rarity));
        break;
    }

    return result;
  }, [nfts, searchQuery, filterRarity, sortBy]);

  if (!collectionId) {
    return (
      <PageShell title="Coleção não encontrada">
        <GlassCard padding="lg" className="text-center">
          <Sparkles className="h-12 w-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">Coleção não especificada</h3>
          <p className="text-gray-500 mb-4">O ID da coleção não foi informado na URL</p>
          <Link to={createPageUrl("NFTMarketplace")}>
            <JButton>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar ao Marketplace
            </JButton>
          </Link>
        </GlassCard>
      </PageShell>
    );
  }

  if (loadingCollection || loadingNFTs) {
    return (
      <PageShell>
        <div className="space-y-6">
          <div className="h-48 bg-white/5 animate-pulse rounded-xl" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-white/5 animate-pulse rounded-xl" />
            ))}
          </div>
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="h-72 bg-white/5 animate-pulse rounded-xl" />
            ))}
          </div>
        </div>
      </PageShell>
    );
  }

  if (!collection) {
    return (
      <PageShell title="Coleção não encontrada">
        <GlassCard padding="lg" className="text-center">
          <Sparkles className="h-12 w-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">Coleção não encontrada</h3>
          <p className="text-gray-500 mb-4">Esta coleção pode ter sido removida ou não existe</p>
          <Link to={createPageUrl("NFTMarketplace")}>
            <JButton>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar ao Marketplace
            </JButton>
          </Link>
        </GlassCard>
      </PageShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509]">
      {/* Banner */}
      <div className="relative h-48 md:h-64 overflow-hidden">
        {collection.banner_url ? (
          <img 
            src={collection.banner_url} 
            alt={collection.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-500/30 via-blue-500/20 to-transparent" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050509] via-transparent to-transparent" />
        
        {/* Back button */}
        <Link 
          to={createPageUrl("NFTMarketplace")}
          className="absolute top-4 left-4 p-2 rounded-lg bg-black/50 backdrop-blur-sm border border-white/10 hover:bg-black/70 transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-white" />
        </Link>
      </div>

      {/* Collection Info */}
      <div className="max-w-7xl mx-auto px-4 -mt-16 relative z-10">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Avatar */}
          <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-[#050509] bg-surface">
            {collection.image_url ? (
              <img 
                src={collection.image_url} 
                alt={collection.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                <Sparkles className="h-10 w-10 text-white/50" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl md:text-3xl font-bold text-white">{collection.name}</h1>
              {collection.is_verified && (
                <Verified className="h-6 w-6 text-blue-400" />
              )}
            </div>

            {/* Creator */}
            {creatorProfile && (
              <div className="flex items-center gap-2 mb-3">
                <span className="text-gray-400">por</span>
                <Link 
                  to={createPageUrl(`PublicProfile?id=${collection.creator_id}`)}
                  className="flex items-center gap-2 text-purple-400 hover:text-purple-300"
                >
                  {creatorProfile.avatar_url && (
                    <img 
                      src={creatorProfile.avatar_url}
                      alt={creatorProfile.display_name}
                      className="w-5 h-5 rounded-full"
                    />
                  )}
                  {creatorProfile.display_name}
                  {creatorProfile.is_verified && (
                    <Verified className="h-4 w-4 text-blue-400" />
                  )}
                </Link>
              </div>
            )}

            {collection.description && (
              <p className="text-gray-400 text-sm mb-4 max-w-2xl">{collection.description}</p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2">
              <JButton variant="secondary" size="sm">
                <Heart className="h-4 w-4 mr-2" />
                Favoritar
              </JButton>
              <JButton variant="ghost" size="sm">
                <Share2 className="h-4 w-4 mr-2" />
                Compartilhar
              </JButton>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <JButton variant="ghost" size="sm">
                    <MoreHorizontal className="h-4 w-4" />
                  </JButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                  <DropdownMenuItem>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Ver no Etherscan
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          <GlassCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Grid3X3 className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalItems}</p>
                <p className="text-xs text-gray-400">Itens</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Users className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.owners}</p>
                <p className="text-xs text-gray-400">Donos</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <TrendingUp className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.floorPrice} JC</p>
                <p className="text-xs text-gray-400">Floor Price</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <Clock className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalVolume} JC</p>
                <p className="text-xs text-gray-400">Volume Total</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mt-8 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nesta coleção..."
              className="bg-white/5 border-white/10 text-white pl-10"
            />
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          </div>

          <Select value={filterRarity} onValueChange={setFilterRarity}>
            <SelectTrigger className="w-36 bg-white/5 border-white/10 text-white">
              <SelectValue placeholder="Raridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="common">Comum</SelectItem>
              <SelectItem value="uncommon">Incomum</SelectItem>
              <SelectItem value="rare">Raro</SelectItem>
              <SelectItem value="epic">Épico</SelectItem>
              <SelectItem value="legendary">Lendário</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-40 bg-white/5 border-white/10 text-white">
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Mais Recentes</SelectItem>
              <SelectItem value="oldest">Mais Antigos</SelectItem>
              <SelectItem value="price_low">Menor Preço</SelectItem>
              <SelectItem value="price_high">Maior Preço</SelectItem>
              <SelectItem value="rarity">Raridade</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex rounded-lg bg-white/5 p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                "p-2 rounded transition-colors",
                viewMode === 'grid' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                "p-2 rounded transition-colors",
                viewMode === 'list' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
              )}
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* NFTs Grid */}
        {filteredNFTs.length === 0 ? (
          <GlassCard padding="lg" className="text-center">
            <Sparkles className="h-12 w-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum NFT encontrado</h3>
            <p className="text-gray-500">
              {searchQuery || filterRarity !== 'all' 
                ? 'Tente ajustar os filtros de busca' 
                : 'Esta coleção ainda não possui NFTs'}
            </p>
          </GlassCard>
        ) : (
          <div className={cn(
            viewMode === 'grid' 
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              : "space-y-4"
          )}>
            {filteredNFTs.map((nft, idx) => (
              <motion.div
                key={nft.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Link to={createPageUrl(`NFTMarketplace?nft=${nft.id}`)}>
                  <GlassCard hover className={cn(
                    "overflow-hidden group cursor-pointer",
                    viewMode === 'list' && "flex items-center gap-4 p-4"
                  )}>
                    {/* Image */}
                    <div className={cn(
                      "relative overflow-hidden bg-gradient-to-br from-purple-500/10 to-blue-500/10",
                      viewMode === 'grid' ? "aspect-square" : "w-24 h-24 rounded-lg flex-shrink-0"
                    )}>
                      {nft.image_url ? (
                        <img 
                          src={nft.image_url}
                          alt={nft.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Sparkles className="h-8 w-8 text-white/30" />
                        </div>
                      )}

                      {/* Rarity Badge */}
                      {nft.rarity && (
                        <div className="absolute top-2 left-2">
                          <JBadge size="sm" className={rarityColors[nft.rarity]}>
                            {nft.rarity}
                          </JBadge>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className={cn(viewMode === 'grid' && "p-4")}>
                      <h3 className="font-semibold text-white truncate group-hover:text-purple-400 transition-colors">
                        {nft.name}
                      </h3>
                      <p className="text-sm text-gray-400 mt-1">
                        #{nft.edition || nft.token_id || idx + 1}
                      </p>
                      
                      {nft.price > 0 && (
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                          <span className="text-xs text-gray-500">Preço</span>
                          <span className="font-bold text-white">{nft.price} JC</span>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Spacing bottom */}
      <div className="h-24" />
    </div>
  );
}