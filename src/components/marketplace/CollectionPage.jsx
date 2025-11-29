/**
 * CollectionPage - Página dedicada para uma coleção NFT
 */

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { 
  Grid, List, Filter, TrendingUp, Users, Image,
  ArrowUpDown, Clock, Coins
} from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import GlassBanner from '@/components/ui/GlassBanner';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatJestcoin } from '@/components/economy/jestcoinHelpers';
import NFTListingCard from './NFTListingCard';

export default function CollectionPage({ collectionId, onViewListing }) {
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('price_asc');
  const [filterRarity, setFilterRarity] = useState('all');

  // Buscar coleção
  const { data: collection } = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: async () => {
      const collections = await base44.entities.NFTCollection.filter({ id: collectionId });
      return collections[0];
    },
    enabled: !!collectionId,
  });

  // Buscar NFTs da coleção
  const { data: nfts = [], isLoading } = useQuery({
    queryKey: ['collection-nfts', collectionId],
    queryFn: () => base44.entities.JestToken.filter({ collection_id: collectionId }),
    enabled: !!collectionId,
  });

  // Buscar listings ativos
  const { data: listings = [] } = useQuery({
    queryKey: ['collection-listings', collectionId],
    queryFn: () => base44.entities.NFTListing.filter({ 
      collection_id: collectionId,
      status: 'active',
    }),
    enabled: !!collectionId,
  });

  // Calcular stats
  const stats = React.useMemo(() => {
    const listedNfts = listings.filter(l => l.status === 'active');
    const prices = listedNfts.map(l => l.price).filter(p => p > 0);
    
    return {
      totalItems: nfts.length,
      listedItems: listedNfts.length,
      floorPrice: prices.length > 0 ? Math.min(...prices) : 0,
      owners: new Set(nfts.map(n => n.owner_id)).size,
      totalVolume: listings
        .filter(l => l.status === 'sold')
        .reduce((sum, l) => sum + (l.final_price || 0), 0),
    };
  }, [nfts, listings]);

  // Filtrar e ordenar
  const filteredNfts = React.useMemo(() => {
    let result = [...nfts];

    // Filter by rarity
    if (filterRarity !== 'all') {
      result = result.filter(n => n.rarity === filterRarity);
    }

    // Sort
    switch (sortBy) {
      case 'price_asc':
        result.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price_desc':
        result.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'recent':
        result.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
        break;
      case 'rarity':
        const rarityOrder = ['mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common'];
        result.sort((a, b) => rarityOrder.indexOf(a.rarity) - rarityOrder.indexOf(b.rarity));
        break;
    }

    return result;
  }, [nfts, filterRarity, sortBy]);

  if (!collection) {
    return (
      <div className="p-8 text-center text-textSecondary">
        Coleção não encontrada
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative h-48 md:h-64 rounded-2xl overflow-hidden">
        {collection.banner_url ? (
          <img 
            src={collection.banner_url} 
            alt="" 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        
        {/* Collection Info */}
        <div className="absolute bottom-0 left-0 right-0 p-6">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-xl border-4 border-background overflow-hidden bg-surface">
              {collection.image_url ? (
                <img src={collection.image_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Image className="w-8 h-8 text-gray-600" />
                </div>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-textPrimary">{collection.name}</h1>
              <p className="text-textSecondary">
                por <span className="text-primary">{collection.artist_name}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <GlassCard className="text-center">
          <p className="text-2xl font-bold text-textPrimary">{stats.totalItems}</p>
          <p className="text-xs text-textSecondary">Itens</p>
        </GlassCard>
        <GlassCard className="text-center">
          <p className="text-2xl font-bold text-textPrimary">{stats.owners}</p>
          <p className="text-xs text-textSecondary">Donos</p>
        </GlassCard>
        <GlassCard className="text-center">
          <p className="text-2xl font-bold text-primary">{formatJestcoin(stats.floorPrice)}</p>
          <p className="text-xs text-textSecondary">Floor</p>
        </GlassCard>
        <GlassCard className="text-center">
          <p className="text-2xl font-bold text-emerald-400">{formatJestcoin(stats.totalVolume)}</p>
          <p className="text-xs text-textSecondary">Volume</p>
        </GlassCard>
        <GlassCard className="text-center">
          <p className="text-2xl font-bold text-textPrimary">{stats.listedItems}</p>
          <p className="text-xs text-textSecondary">À Venda</p>
        </GlassCard>
      </div>

      {/* Description */}
      {collection.description && (
        <GlassCard>
          <p className="text-textSecondary">{collection.description}</p>
        </GlassCard>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-40">
            <ArrowUpDown className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Ordenar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="price_asc">Menor Preço</SelectItem>
            <SelectItem value="price_desc">Maior Preço</SelectItem>
            <SelectItem value="recent">Mais Recentes</SelectItem>
            <SelectItem value="rarity">Raridade</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterRarity} onValueChange={setFilterRarity}>
          <SelectTrigger className="w-40">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Raridade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="common">Comum</SelectItem>
            <SelectItem value="uncommon">Incomum</SelectItem>
            <SelectItem value="rare">Raro</SelectItem>
            <SelectItem value="epic">Épico</SelectItem>
            <SelectItem value="legendary">Lendário</SelectItem>
            <SelectItem value="mythic">Mítico</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex-1" />

        <div className="flex gap-1">
          <JButton
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => setViewMode('grid')}
          >
            <Grid className="w-4 h-4" />
          </JButton>
          <JButton
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => setViewMode('list')}
          >
            <List className="w-4 h-4" />
          </JButton>
        </div>
      </div>

      {/* NFTs Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-64 bg-surface animate-pulse rounded-xl" />
          ))}
        </div>
      ) : filteredNfts.length === 0 ? (
        <GlassCard className="text-center py-12">
          <Image className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-textSecondary">Nenhum NFT encontrado</p>
        </GlassCard>
      ) : (
        <div className={cn(
          viewMode === 'grid' 
            ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
            : "space-y-3"
        )}>
          {filteredNfts.map((nft, idx) => {
            const listing = listings.find(l => l.token_id === nft.id && l.status === 'active');
            return (
              <motion.div
                key={nft.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
              >
                <NFTListingCard
                  listing={listing}
                  nft={nft}
                  onClick={() => onViewListing?.(listing || nft)}
                  viewMode={viewMode}
                />
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}