import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, Filter, Grid3X3, List, Sparkles, Clock, Tag,
  TrendingUp, Gavel, ShoppingCart, Heart, ExternalLink, Coins, Share2
} from "lucide-react";
import ShareButton from "@/components/social/ShareButton";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JInput from "@/components/ui/JInput";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

const RARITY_COLORS = {
  common: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  uncommon: "bg-green-500/20 text-green-400 border-green-500/30",
  rare: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  epic: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  legendary: "bg-amber-500/20 text-amber-400 border-amber-500/30",
};

export default function NFTMarketplace() {
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState('grid');
  const [tab, setTab] = useState('listings');
  const [sortBy, setSortBy] = useState('recent');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [selectedListing, setSelectedListing] = useState(null);
  const [offerAmount, setOfferAmount] = useState('');
  const queryClient = useQueryClient();

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Fetch user profile
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  // Fetch listings
  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['nft-listings'],
    queryFn: () => base44.entities.NFTListing.filter({ status: 'active' }, '-created_date', 50),
  });

  // Fetch collections
  const { data: collections = [] } = useQuery({
    queryKey: ['nft-collections'],
    queryFn: () => base44.entities.NFTCollection.filter({ status: 'active' }),
  });

  // Fetch auctions (listings with type=auction)
  const auctions = listings.filter(l => l.listing_type === 'auction');
  const fixedListings = listings.filter(l => l.listing_type === 'fixed');

  // Buy mutation
  const buyMutation = useMutation({
    mutationFn: async (listing) => {
      if ((profile?.jestcoin_balance || 0) < listing.price) {
        throw new Error('Saldo insuficiente');
      }

      // Update listing
      await base44.entities.NFTListing.update(listing.id, { status: 'sold' });

      // Transfer NFT ownership
      await base44.entities.JestToken.update(listing.token_id, {
        owner_id: user.email,
        owner_name: user.full_name,
        is_for_sale: false
      });

      // Deduct buyer balance
      await base44.entities.Profile.update(profile.id, {
        jestcoin_balance: (profile.jestcoin_balance || 0) - listing.price,
        nfts_owned: (profile.nfts_owned || 0) + 1
      });

      // Credit seller
      const sellerProfiles = await base44.entities.Profile.filter({ created_by: listing.seller_id });
      if (sellerProfiles[0]) {
        await base44.entities.Profile.update(sellerProfiles[0].id, {
          jestcoin_balance: (sellerProfiles[0].jestcoin_balance || 0) + listing.price,
          nfts_owned: Math.max(0, (sellerProfiles[0].nfts_owned || 1) - 1)
        });
      }

      // Create transactions
      await base44.entities.Transaction.create({
        user_id: user.email,
        amount: listing.price,
        type: 'spend',
        source: 'nft_purchase',
        description: `Compra: ${listing.token_name}`
      });

      await base44.entities.Transaction.create({
        user_id: listing.seller_id,
        amount: listing.price,
        type: 'earn',
        source: 'nft_sale',
        description: `Venda: ${listing.token_name}`
      });

      // Notify seller
      await base44.entities.Notification.create({
        user_id: listing.seller_id,
        type: 'nft',
        title: 'NFT Vendido!',
        message: `${user.full_name} comprou ${listing.token_name} por ${listing.price} JC`,
        icon: 'coins'
      });

      // Post to activity feed
      const profiles = await base44.entities.Profile.filter({ created_by: user.email }).catch(() => []);
      const buyerProfile = profiles[0];
      
      await base44.entities.ActivityFeed.create({
        activity_type: 'nft_purchase',
        user_id: user.email,
        user_name: buyerProfile?.display_name || user.full_name,
        user_avatar: buyerProfile?.avatar_url,
        user_persona: buyerProfile?.persona_type || 'fan',
        title: listing.token_name,
        content: `Adquiriu o NFT "${listing.token_name}"`,
        media_url: listing.token_image,
        media_type: 'image',
        reference_id: listing.token_id,
        reference_type: 'JestToken',
        metadata: {
          name: listing.token_name,
          image: listing.token_image,
          rarity: listing.token_rarity,
          price: listing.price
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['nft-listings']);
      queryClient.invalidateQueries(['user-profile']);
      queryClient.invalidateQueries(['activity-feed']);
      setSelectedListing(null);
      toast.success('NFT comprado com sucesso!');
    },
    onError: (err) => {
      toast.error(err.message || 'Erro ao comprar NFT');
    }
  });

  // Place bid mutation
  const bidMutation = useMutation({
    mutationFn: async ({ listing, amount }) => {
      if (amount <= (listing.highest_bid || listing.price)) {
        throw new Error('Lance deve ser maior que o atual');
      }
      if ((profile?.jestcoin_balance || 0) < amount) {
        throw new Error('Saldo insuficiente');
      }

      await base44.entities.NFTListing.update(listing.id, {
        highest_bid: amount,
        highest_bidder: user.email
      });

      await base44.entities.NFTOffer.create({
        token_id: listing.token_id,
        listing_id: listing.id,
        buyer_id: user.email,
        buyer_name: user.full_name,
        amount,
        status: 'pending'
      });

      await base44.entities.Notification.create({
        user_id: listing.seller_id,
        type: 'nft',
        title: 'Novo lance!',
        message: `${user.full_name} deu lance de ${amount} JC em ${listing.token_name}`,
        icon: 'gavel'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['nft-listings']);
      setSelectedListing(null);
      setOfferAmount('');
      toast.success('Lance registrado!');
    },
    onError: (err) => {
      toast.error(err.message || 'Erro ao dar lance');
    }
  });

  // Filter and sort listings
  const filteredListings = (tab === 'auctions' ? auctions : fixedListings)
    .filter(l => {
      const matchSearch = !searchQuery || 
        l.token_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.seller_name?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchRarity = rarityFilter === 'all' || l.token_rarity === rarityFilter;
      return matchSearch && matchRarity;
    })
    .sort((a, b) => {
      if (sortBy === 'price_low') return a.price - b.price;
      if (sortBy === 'price_high') return b.price - a.price;
      if (sortBy === 'recent') return new Date(b.created_date) - new Date(a.created_date);
      return 0;
    });

  return (
    <PageShell
      title="NFT Marketplace"
      subtitle="Compre, venda e colecione NFTs únicos"
      actions={
        <div className="flex items-center gap-2">
          <JBadge variant="success" size="lg">
            <Coins className="h-4 w-4 mr-1" />
            {(profile?.jestcoin_balance || 0).toLocaleString()} JC
          </JBadge>
        </div>
      }
    >
      {/* Collections Carousel */}
      {collections.length > 0 && (
        <SectionBlock title="Coleções em Destaque">
          <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4">
            {collections.slice(0, 5).map(col => (
              <div 
                key={col.id}
                className="flex-shrink-0 w-64 rounded-xl overflow-hidden bg-surface border border-borderSubtle hover:border-primary/30 transition-all cursor-pointer"
              >
                <div className="h-24 bg-gradient-to-br from-primary/30 to-purple-500/30">
                  {col.cover_image && (
                    <img src={col.cover_image} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-3">
                  <h4 className="font-medium text-textPrimary">{col.name}</h4>
                  <p className="text-xs text-textSecondary">por {col.artist_name}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-textSecondary">{col.total_items} itens</span>
                    {col.completion_bonus && (
                      <JBadge variant="success" size="sm">
                        +{col.completion_bonus} JC bônus
                      </JBadge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionBlock>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1">
          <JInput
            icon={Search}
            placeholder="Buscar NFTs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Select value={rarityFilter} onValueChange={setRarityFilter}>
            <SelectTrigger className="w-32 bg-surface border-borderSubtle">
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
            <SelectTrigger className="w-32 bg-surface border-borderSubtle">
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recentes</SelectItem>
              <SelectItem value="price_low">Menor Preço</SelectItem>
              <SelectItem value="price_high">Maior Preço</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex bg-surface rounded-lg border border-borderSubtle">
            <button 
              onClick={() => setView('grid')}
              className={cn("p-2 rounded-l-lg", view === 'grid' && "bg-primary text-white")}
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
            <button 
              onClick={() => setView('list')}
              className={cn("p-2 rounded-r-lg", view === 'list' && "bg-primary text-white")}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="mb-6">
        <TabsList className="bg-surface border border-borderSubtle">
          <TabsTrigger value="listings" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Tag className="h-4 w-4 mr-2" />
            Venda Direta ({fixedListings.length})
          </TabsTrigger>
          <TabsTrigger value="auctions" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Gavel className="h-4 w-4 mr-2" />
            Leilões ({auctions.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Listings Grid */}
      <div className={cn(
        view === 'grid' 
          ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          : "space-y-3"
      )}>
        {filteredListings.map((listing, idx) => (
          <SlideUp key={listing.id} delay={idx * 0.03}>
            <JCard 
              className={cn(
                "overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all group",
                view === 'list' && "flex gap-4"
              )}
              onClick={() => setSelectedListing(listing)}
            >
              <div className={cn(
                "aspect-square bg-surface overflow-hidden relative",
                view === 'list' && "w-24 h-24 rounded-lg flex-shrink-0"
              )}>
                {listing.token_image ? (
                  <img 
                    src={listing.token_image} 
                    alt={listing.token_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Sparkles className="h-12 w-12 text-primary/30" />
                  </div>
                )}
                <div 
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ShareButton
                    title={listing.token_name}
                    description={`NFT ${listing.token_rarity} por ${listing.price} JC`}
                    url={`${window.location.origin}/NFTMarketplace?listing=${listing.id}`}
                    image={listing.token_image}
                    type="nft"
                  />
                </div>
              </div>
              
              <div className={cn("p-3", view === 'list' && "flex-1 py-2")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-medium text-textPrimary truncate">{listing.token_name}</h4>
                    <p className="text-xs text-textSecondary">{listing.seller_name}</p>
                  </div>
                  <JBadge 
                    variant="outline" 
                    size="sm" 
                    className={RARITY_COLORS[listing.token_rarity] || RARITY_COLORS.common}
                  >
                    {listing.token_rarity}
                  </JBadge>
                </div>

                <div className="flex items-center justify-between mt-3">
                  {listing.listing_type === 'auction' ? (
                    <div>
                      <p className="text-xs text-textSecondary">Lance atual</p>
                      <p className="font-bold text-amber-400">
                        {listing.highest_bid || listing.price} JC
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-textSecondary">Preço</p>
                      <p className="font-bold text-emerald-400">{listing.price} JC</p>
                    </div>
                  )}
                  
                  {listing.listing_type === 'auction' && listing.auction_end && (
                    <div className="text-right">
                      <p className="text-xs text-textSecondary">Encerra em</p>
                      <p className="text-xs text-primary flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {moment(listing.auction_end).fromNow(true)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </JCard>
          </SlideUp>
        ))}
      </div>

      {filteredListings.length === 0 && (
        <JCard className="p-12 text-center">
          <Sparkles className="h-16 w-16 mx-auto mb-4 text-textSecondary/30" />
          <h3 className="text-lg font-medium text-textPrimary">Nenhum NFT encontrado</h3>
          <p className="text-textSecondary mt-1">Tente ajustar os filtros ou volte mais tarde</p>
        </JCard>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent className="bg-surface border-borderSubtle max-w-lg">
          {selectedListing && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedListing.token_name}</DialogTitle>
              </DialogHeader>

              <div className="aspect-square rounded-xl overflow-hidden bg-background mb-4">
                {selectedListing.token_image ? (
                  <img 
                    src={selectedListing.token_image} 
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Sparkles className="h-20 w-20 text-primary/30" />
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-textSecondary">Vendedor</p>
                    <p className="font-medium text-textPrimary">{selectedListing.seller_name}</p>
                  </div>
                  <JBadge 
                    variant="outline"
                    className={RARITY_COLORS[selectedListing.token_rarity]}
                  >
                    {selectedListing.token_rarity}
                  </JBadge>
                </div>

                {selectedListing.listing_type === 'auction' ? (
                  <>
                    <div className="bg-background rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-sm text-textSecondary">Lance atual</p>
                          <p className="text-2xl font-bold text-amber-400">
                            {selectedListing.highest_bid || selectedListing.price} JC
                          </p>
                        </div>
                        {selectedListing.auction_end && (
                          <div className="text-right">
                            <p className="text-sm text-textSecondary">Encerra em</p>
                            <p className="text-primary flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {moment(selectedListing.auction_end).fromNow(true)}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      {selectedListing.seller_id !== user?.email && (
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            placeholder={`Mínimo: ${(selectedListing.highest_bid || selectedListing.price) + 1}`}
                            value={offerAmount}
                            onChange={(e) => setOfferAmount(e.target.value)}
                            className="bg-surface border-borderSubtle"
                          />
                          <JButton 
                            onClick={() => bidMutation.mutate({ 
                              listing: selectedListing, 
                              amount: parseInt(offerAmount) 
                            })}
                            disabled={!offerAmount || bidMutation.isPending}
                          >
                            <Gavel className="h-4 w-4 mr-2" />
                            Dar Lance
                          </JButton>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="bg-background rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm text-textSecondary">Preço</p>
                        <p className="text-2xl font-bold text-emerald-400">
                          {selectedListing.price} JC
                        </p>
                      </div>
                      <p className="text-sm text-textSecondary">
                        Seu saldo: {(profile?.jestcoin_balance || 0).toLocaleString()} JC
                      </p>
                    </div>
                    
                    {selectedListing.seller_id !== user?.email && (
                      <JButton 
                        className="w-full"
                        glow
                        onClick={() => buyMutation.mutate(selectedListing)}
                        disabled={buyMutation.isPending || (profile?.jestcoin_balance || 0) < selectedListing.price}
                      >
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Comprar Agora
                      </JButton>
                    )}
                    
                    {(profile?.jestcoin_balance || 0) < selectedListing.price && (
                      <p className="text-xs text-red-400 text-center mt-2">
                        Saldo insuficiente
                      </p>
                    )}
                  </div>
                )}

                {/* Share Button */}
                <div className="mt-4 pt-4 border-t border-borderSubtle">
                  <ShareButton
                    title={selectedListing.token_name}
                    description={`NFT ${selectedListing.token_rarity} por ${selectedListing.price} JC na Jestfly`}
                    url={`${window.location.origin}/NFTMarketplace?listing=${selectedListing.id}`}
                    image={selectedListing.token_image}
                    type="nft"
                    variant="button"
                    className="w-full justify-center"
                  />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}