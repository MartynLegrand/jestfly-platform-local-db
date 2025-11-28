import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Search, Filter, Star, Sparkles, ShoppingCart, Store,
  Grid3X3, LayoutList, SlidersHorizontal, Loader2, Check, Package
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";
import { PageLoading, CardSkeleton } from "@/components/ui/LoadingState";
import { PageError } from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import { AuditService } from "@/components/services/AuditService";
import { TransactionService } from "@/components/services/TransactionService";
import { NotificationService } from "@/components/services/NotificationService";
import { XPService } from "@/components/services/XPService";
import ProductDetailModal from "@/components/store/ProductDetailModal";
import { CartService } from "@/components/store/CartService";
import NFTMediaRenderer from "@/components/media/NFTMediaRenderer";
import NFTStoreCard from "@/components/store/NFTStoreCard";



const rarityColors = {
  common: "text-gray-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400"
};

const FanStore = () => {
  const [view, setView] = useState("grid");
  const [typeFilter, setTypeFilter] = useState("all");
  const [priceSort, setPriceSort] = useState("featured");
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [purchasingId, setPurchasingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        const profiles = await base44.entities.Profile.filter({ created_by: userData.email });
        if (profiles[0]) setUserProfile(profiles[0]);
      } catch (e) {}
    };
    loadUser();
  }, []);

  const { data: items = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['store-items'],
    queryFn: () => base44.entities.StoreItem.filter({ status: 'active' }, '-created_date', 50),
  });

  // Buscar CardDesigns para NFTs
  const nftItemIds = items
    .filter(item => item.type === 'nft' && item.metadata?.linked_card_design_id)
    .map(item => item.metadata.linked_card_design_id);

  const { data: cardDesigns = [] } = useQuery({
    queryKey: ['store-card-designs', nftItemIds],
    queryFn: async () => {
      if (nftItemIds.length === 0) return [];
      const designs = await base44.entities.CardDesign.filter({});
      return designs.filter(d => nftItemIds.includes(d.id));
    },
    enabled: nftItemIds.length > 0,
  });

  const getCardDesignForItem = (item) => {
    if (!item.metadata?.linked_card_design_id) return null;
    return cardDesigns.find(d => d.id === item.metadata.linked_card_design_id) || null;
  };

  // Purchase mutation using TransactionService
  const purchaseMutation = useMutation({
    mutationFn: async (item) => {
      if (!userProfile) throw new Error("Profile not found");
      if ((userProfile.jestcoin_balance || 0) < item.price) {
        throw new Error("Insufficient JestCoin balance");
      }

      // Use TransactionService for atomic purchase
      const result = await TransactionService.purchaseItem(user.email, item.id);

      // Award XP for purchase
      await XPService.awardXP(user.email, 'purchase_item');

      // Notify user
      await NotificationService.notifyPurchase(user.email, item.title, item.price);

      // Notify artist if applicable
      if (item.artist_id) {
        await NotificationService.notifySale(
          item.artist_id, 
          item.title, 
          item.price, 
          user.full_name || 'A fan'
        );
      }

      return { item, newBalance: result.newBalance };
    },
    onSuccess: ({ item, newBalance }) => {
      queryClient.invalidateQueries(['store-items']);
      setUserProfile(prev => ({ ...prev, jestcoin_balance: newBalance }));
      toast.success(`Successfully purchased ${item.title}!`);
      setPurchasingId(null);
    },
    onError: (err) => {
      toast.error(err.message);
      setPurchasingId(null);
    }
  });

  const handlePurchase = (item) => {
    if (!user) {
      toast.error("Please log in to purchase");
      return;
    }
    setPurchasingId(item.id);
    purchaseMutation.mutate(item);
  };

  const handleOpenProductDetail = (item) => {
    setSelectedProduct(item);
  };

  const handleAddToCart = async (item) => {
    if (!user) {
      toast.error("Please log in to add to cart");
      return;
    }
    setIsAddingToCart(true);
    try {
      await CartService.addToCart(user.email, item);
      toast.success(`${item.title} adicionado ao carrinho!`);
      queryClient.invalidateQueries(['cart-items']);
    } catch (err) {
      toast.error("Erro ao adicionar ao carrinho");
    }
    setIsAddingToCart(false);
  };

  const handleModalPurchase = (item) => {
    setSelectedProduct(null);
    handlePurchase(item);
  };

  const displayItems = items
    .filter(item => typeFilter === "all" || item.type === typeFilter)
    .filter(item => 
      searchQuery === "" || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.artist_name?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (priceSort === "low") return a.price - b.price;
      if (priceSort === "high") return b.price - a.price;
      return 0;
    });

  const getRarity = (tags) => {
    if (tags?.includes("legendary")) return "legendary";
    if (tags?.includes("epic")) return "epic";
    if (tags?.includes("rare")) return "rare";
    if (tags?.includes("uncommon")) return "uncommon";
    return "common";
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <GlassBanner
          icon={Store}
          title="Loja"
          subtitle="Descubra conteúdos exclusivos e colecionáveis"
          gradient="from-emerald-500/20 via-teal-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
        />

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <JInput
              placeholder="Search items, artists..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <Tabs value={typeFilter} onValueChange={setTypeFilter}>
              <TabsList className="bg-surface border border-borderSubtle">
                <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  All
                </TabsTrigger>
                <TabsTrigger value="nft" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  NFTs
                </TabsTrigger>
                <TabsTrigger value="digital" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Digital
                </TabsTrigger>
                <TabsTrigger value="merch" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Merch
                </TabsTrigger>
              </TabsList>
            </Tabs>
            
            <Select value={priceSort} onValueChange={setPriceSort}>
              <SelectTrigger className="w-[140px] bg-surface border-borderSubtle text-textPrimary">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-surface border-borderSubtle">
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="low">Price: Low</SelectItem>
                <SelectItem value="high">Price: High</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center border border-borderSubtle rounded-lg overflow-hidden">
              <button
                onClick={() => setView("grid")}
                className={`p-2 ${view === "grid" ? "bg-primary text-white" : "bg-surface text-textSecondary hover:text-textPrimary"}`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView("list")}
                className={`p-2 ${view === "list" ? "bg-primary text-white" : "bg-surface text-textSecondary hover:text-textPrimary"}`}
              >
                <LayoutList className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Items Grid */}
      <div className={view === "grid" 
        ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8"
        : "space-y-4"
      }>
        {displayItems.map((item, idx) => {
          const rarity = getRarity(item.tags);
          const isNFTWithDesign = item.type === 'nft' && (item.metadata?.linked_nft_id || item.metadata?.card_data);
          const hasPhysical = item.metadata?.has_physical;
          
          if (view === "list") {
            return (
              <SlideUp key={item.id} delay={idx * 0.03}>
                <JCard className="flex items-center gap-4 p-4">
                  <img 
                    src={item.image_url}
                    alt={item.title}
                    className="w-20 h-20 rounded-lg object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-textPrimary">{item.title}</h3>
                      <JBadge variant="outline" size="sm">{item.type}</JBadge>
                    </div>
                    <p className="text-sm text-textSecondary">{item.artist_name}</p>
                    <p className="text-xs text-textSecondary mt-1">{item.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-primary">{item.price} JC</p>
                    {item.stock > 0 && item.stock < 100 && (
                      <p className="text-xs text-textSecondary">{item.stock} left</p>
                    )}
                  </div>
                  <JButton 
                    onClick={() => handlePurchase(item)}
                    disabled={purchasingId === item.id}
                  >
                    {purchasingId === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buy'}
                  </JButton>
                </JCard>
              </SlideUp>
            );
          }

          // NFT with 3D card design - use special component
          if (isNFTWithDesign) {
            const linkedDesign = getCardDesignForItem(item);
            const designToUse = linkedDesign || (item.metadata?.card_data ? { card_data: item.metadata.card_data, template_id: item.metadata.card_template } : null);
            
            return (
              <SlideUp key={item.id} delay={idx * 0.03}>
                <NFTStoreCard
                  item={item}
                  cardDesign={designToUse}
                  onPurchase={handlePurchase}
                  onOpenDetail={handleOpenProductDetail}
                  isPurchasing={purchasingId === item.id}
                />
              </SlideUp>
            );
          }

          // Regular product card
          return (
            <SlideUp key={item.id} delay={idx * 0.03}>
              <motion.div
                whileHover={{ y: -4 }}
                className="bg-surface border border-borderSubtle rounded-xl overflow-hidden cursor-pointer group"
                onClick={() => handleOpenProductDetail(item)}
              >
                <div className="aspect-square overflow-hidden relative">
                  <img 
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 right-2 flex gap-1">
                    {item.type === "nft" && (
                      <JBadge variant="info" size="sm">
                        <Sparkles className="h-3 w-3 mr-1" />
                        NFT
                      </JBadge>
                    )}
                    {hasPhysical && (
                      <JBadge variant="success" size="sm">
                        <Package className="h-3 w-3" />
                      </JBadge>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-textPrimary truncate">{item.title}</h3>
                  </div>
                  <p className="text-sm text-textSecondary mb-2">{item.artist_name}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-primary font-semibold">{item.price} JC</span>
                    <div className="flex items-center gap-1">
                      <Star className={`h-3 w-3 fill-current ${rarityColors[rarity]}`} />
                      <span className={`text-xs capitalize ${rarityColors[rarity]}`}>{rarity}</span>
                    </div>
                  </div>
                  {item.stock > 0 && item.stock < 100 && (
                    <p className="text-xs text-textSecondary mt-2">{item.stock} remaining</p>
                  )}
                  <JButton 
                    className="w-full mt-3" 
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); handlePurchase(item); }}
                    disabled={purchasingId === item.id}
                  >
                    {purchasingId === item.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="h-3 w-3 mr-1" />
                        Buy Now
                      </>
                    )}
                  </JButton>
                </div>
              </motion.div>
            </SlideUp>
          );
        })}
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <CardSkeleton key={i} className="aspect-square" />
          ))}
        </div>
      )}

      {isError && (
        <PageError 
          title="Failed to load store"
          message="We couldn't load the store items. Please try again."
          onRetry={refetch}
        />
      )}

        {!isLoading && !isError && displayItems.length === 0 && (
          <GlassCard padding="lg" className="text-center">
            <ShoppingCart className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500">
              {searchQuery ? `Nenhum resultado para "${searchQuery}"` : "Nenhum item disponível nesta categoria"}
            </p>
          </GlassCard>
        )}

        {/* Product Detail Modal */}
        <ProductDetailModal
          product={selectedProduct}
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onPurchase={handleModalPurchase}
          onAddToCart={handleAddToCart}
          userBalance={userProfile?.jestcoin_balance || 0}
          isPurchasing={purchasingId === selectedProduct?.id}
          isAddingToCart={isAddingToCart}
        />
      </div>
    </div>
  );
};

export default FanStore;