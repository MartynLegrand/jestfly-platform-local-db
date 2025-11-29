import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  ShoppingBag, Plus, Search, Filter, LayoutGrid, List,
  TrendingUp, Coins, Tag, Sparkles, Flame, Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import NFTListingCard from '@/components/marketplace/NFTListingCard';
import ListNFTModal from '@/components/marketplace/ListNFTModal';
import BuyNFTModal from '@/components/marketplace/BuyNFTModal';
import MakeOfferModal from '@/components/marketplace/MakeOfferModal';
import { MarketplaceService } from '@/components/marketplace/MarketplaceService';

const RARITIES = [
  { value: 'all', label: 'Todas Raridades' },
  { value: 'common', label: 'Comum' },
  { value: 'uncommon', label: 'Incomum' },
  { value: 'rare', label: 'Raro' },
  { value: 'epic', label: 'Épico' },
  { value: 'legendary', label: 'Lendário' },
  { value: 'mythic', label: 'Mítico' },
];

const SORT_OPTIONS = [
  { value: '-created_date', label: 'Mais Recentes' },
  { value: 'price', label: 'Menor Preço' },
  { value: '-price', label: 'Maior Preço' },
  { value: '-views_count', label: 'Mais Vistos' },
];

export default function NFTMarketplace() {
  const [user, setUser] = useState(null);
  const [showListModal, setShowListModal] = useState(false);
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState('all');
  const [sortBy, setSortBy] = useState('-created_date');
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Get listings
  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['marketplace-listings', tab, rarity, sortBy],
    queryFn: () => MarketplaceService.getActiveListings({
      rarity: rarity !== 'all' ? rarity : undefined,
      listingType: tab === 'auctions' ? 'auction' : (tab === 'fixed' ? 'fixed' : undefined),
      sortBy,
    }),
  });

  // Get stats
  const { data: stats } = useQuery({
    queryKey: ['marketplace-stats'],
    queryFn: () => MarketplaceService.getMarketplaceStats(),
  });

  // Get hot listings
  const { data: hotListings = [] } = useQuery({
    queryKey: ['hot-listings'],
    queryFn: () => MarketplaceService.getHotListings(4),
  });

  // Filter by search
  const filteredListings = listings.filter(l => 
    !search || 
    l.token_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.collection_name?.toLowerCase().includes(search.toLowerCase())
  );

  const handleBuy = (listing) => {
    setSelectedListing(listing);
    setShowBuyModal(true);
  };

  const handleBid = (listing) => {
    setSelectedListing(listing);
    setShowBuyModal(true);
  };

  const handleMakeOffer = (listing) => {
    setSelectedListing(listing);
    setShowOfferModal(true);
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <GlassBanner
          icon={ShoppingBag}
          title="NFT Marketplace"
          subtitle="Compre, venda e colecione NFTs exclusivos dos artistas Jestfly"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            user && (
              <JButton onClick={() => setShowListModal(true)} glow className="gap-2">
                <Plus className="h-4 w-4" />
                Vender NFT
              </JButton>
            )
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Tag, label: 'Listados', value: stats?.totalListings || 0, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { icon: TrendingUp, label: 'Vendidos', value: stats?.totalSales || 0, color: 'text-green-400', bg: 'bg-green-500/20' },
            { icon: Coins, label: 'Volume Total', value: `${(stats?.totalVolume || 0).toLocaleString()} JC`, color: 'text-amber-400', bg: 'bg-amber-500/20' },
            { icon: Sparkles, label: 'Floor Price', value: `${(stats?.floorPrice || 0).toLocaleString()} JC`, color: 'text-blue-400', bg: 'bg-blue-500/20' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2", stat.bg)}>
                  <stat.icon className={cn("h-5 w-5", stat.color)} />
                </div>
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-lg font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Hot Listings */}
        {hotListings.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Flame className="h-5 w-5 text-orange-400" />
              <h3 className="font-semibold text-white">Em Alta</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {hotListings.map((listing, idx) => (
                <motion.div
                  key={listing.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <NFTListingCard
                    listing={listing}
                    onBuy={handleBuy}
                    onBid={handleBid}
                    isOwner={listing.seller_id === user?.email}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <GlassCard>
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            {/* Tabs */}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="fixed">Preço Fixo</TabsTrigger>
                <TabsTrigger value="auctions">Leilões</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              {/* Search */}
              <div className="relative flex-1 lg:flex-none lg:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <Input
                  placeholder="Buscar NFTs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10"
                />
              </div>

              {/* Rarity Filter */}
              <Select value={rarity} onValueChange={setRarity}>
                <SelectTrigger className="w-40 bg-white/5 border-white/10">
                  <SelectValue placeholder="Raridade" />
                </SelectTrigger>
                <SelectContent>
                  {RARITIES.map(r => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40 bg-white/5 border-white/10">
                  <SelectValue placeholder="Ordenar" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* View Toggle */}
              <div className="flex gap-1 p-1 rounded-lg bg-white/5">
                <button
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    "p-1.5 rounded",
                    viewMode === 'grid' ? "bg-white/10" : "hover:bg-white/5"
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={cn(
                    "p-1.5 rounded",
                    viewMode === 'list' ? "bg-white/10" : "hover:bg-white/5"
                  )}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Listings Grid */}
        {isLoading ? (
          <div className={cn(
            "gap-4",
            viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "space-y-3"
          )}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div 
                key={i} 
                className={cn(
                  "bg-white/5 rounded-xl animate-pulse",
                  viewMode === 'grid' ? "aspect-[3/4]" : "h-20"
                )} 
              />
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <GlassCard className="text-center py-16">
            <ShoppingBag className="h-16 w-16 text-gray-700 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">Nenhum NFT encontrado</h4>
            <p className="text-gray-500 mb-6">
              {search ? 'Tente uma busca diferente' : 'Seja o primeiro a listar um NFT!'}
            </p>
            {user && (
              <JButton onClick={() => setShowListModal(true)} glow>
                <Plus className="h-4 w-4 mr-2" />
                Listar Meu NFT
              </JButton>
            )}
          </GlassCard>
        ) : (
          <div className={cn(
            viewMode === 'grid' 
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" 
              : "space-y-3"
          )}>
            <AnimatePresence>
              {filteredListings.map((listing, idx) => (
                <motion.div
                  key={listing.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02 }}
                >
                  <NFTListingCard
                    listing={listing}
                    compact={viewMode === 'list'}
                    onBuy={handleBuy}
                    onBid={handleBid}
                    onMakeOffer={handleMakeOffer}
                    isOwner={listing.seller_id === user?.email}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Modals */}
        <ListNFTModal
          isOpen={showListModal}
          onClose={() => setShowListModal(false)}
          userId={user?.email}
        />

        <BuyNFTModal
          isOpen={showBuyModal}
          onClose={() => {
            setShowBuyModal(false);
            setSelectedListing(null);
          }}
          listing={selectedListing}
          userId={user?.email}
        />

        <MakeOfferModal
          open={showOfferModal}
          onClose={() => {
            setShowOfferModal(false);
            setSelectedListing(null);
          }}
          token={{
            id: selectedListing?.token_id,
            name: selectedListing?.token_name,
            image_url: selectedListing?.token_image,
            collection: selectedListing?.collection_name,
            owner_id: selectedListing?.seller_id,
          }}
          listing={selectedListing}
          userBalance={user?.jestcoin_balance || 0}
        />
      </div>
    </div>
  );
}