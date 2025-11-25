import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Search, Filter, Star, Sparkles, ShoppingCart, 
  Grid3X3, LayoutList, SlidersHorizontal
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";

const mockItems = [
  { id: 1, title: "Cosmic Dreams", description: "Limited edition artwork", price: 250, type: "nft", artist_name: "Luna Star", image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80", stock: 50, tags: ["art", "rare"] },
  { id: 2, title: "Neon Nights", description: "Exclusive music NFT", price: 180, type: "nft", artist_name: "DJ Blaze", image_url: "https://images.unsplash.com/photo-1634017839464-5c339bbe3c35?w=600&q=80", stock: 100, tags: ["music", "uncommon"] },
  { id: 3, title: "Sound Wave Collection", description: "3 exclusive tracks", price: 320, type: "digital", artist_name: "Echo", image_url: "https://images.unsplash.com/photo-1633218388467-539651dcf81a?w=600&q=80", stock: -1, tags: ["music", "bundle"] },
  { id: 4, title: "Digital Soul", description: "Animated artwork", price: 420, type: "nft", artist_name: "Aria", image_url: "https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?w=600&q=80", stock: 25, tags: ["art", "legendary"] },
  { id: 5, title: "VIP Concert Pass", description: "Access to virtual concert", price: 150, type: "ticket", artist_name: "Luna Star", image_url: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600&q=80", stock: 200, tags: ["event", "access"] },
  { id: 6, title: "Exclusive Hoodie", description: "Limited merch drop", price: 89, type: "merch", artist_name: "DJ Blaze", image_url: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80", stock: 50, tags: ["merch", "clothing"] },
  { id: 7, title: "Remix Pack", description: "Stems and samples", price: 75, type: "digital", artist_name: "Echo", image_url: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&q=80", stock: -1, tags: ["music", "producer"] },
  { id: 8, title: "Membership Pass", description: "1 year premium access", price: 500, type: "nft", artist_name: "Nova", image_url: "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=600&q=80", stock: 100, tags: ["access", "membership"] },
];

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

  const { data: items = mockItems, isLoading } = useQuery({
    queryKey: ['store-items'],
    queryFn: () => base44.entities.StoreItem.filter({ status: 'active' }, '-created_date', 50),
  });

  const displayItems = (items.length > 0 ? items : mockItems)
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
    <PageShell
      title="Store"
      subtitle="Discover exclusive content and collectibles"
    >
      {/* Filters */}
      <SectionBlock>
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
      </SectionBlock>

      {/* Items Grid */}
      <div className={view === "grid" 
        ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
        : "space-y-4"
      }>
        {displayItems.map((item, idx) => {
          const rarity = getRarity(item.tags);
          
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
                  <JButton>Buy</JButton>
                </JCard>
              </SlideUp>
            );
          }

          return (
            <SlideUp key={item.id} delay={idx * 0.03}>
              <motion.div
                whileHover={{ y: -4 }}
                className="bg-surface border border-borderSubtle rounded-xl overflow-hidden cursor-pointer group"
              >
                <div className="aspect-square overflow-hidden relative">
                  <img 
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {item.type === "nft" && (
                    <div className="absolute top-2 right-2">
                      <JBadge variant="info" size="sm">
                        <Sparkles className="h-3 w-3 mr-1" />
                        NFT
                      </JBadge>
                    </div>
                  )}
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
                </div>
              </motion.div>
            </SlideUp>
          );
        })}
      </div>

      {displayItems.length === 0 && (
        <div className="text-center py-16">
          <Sparkles className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <p className="text-textSecondary">No items found matching your criteria</p>
        </div>
      )}
    </PageShell>
  );
};

export default FanStore;