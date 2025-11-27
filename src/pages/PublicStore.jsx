import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Search, Star, Sparkles, ShoppingCart, Grid3X3, LayoutList,
  ArrowRight, Lock
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";
import { CardSkeleton } from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";

const rarityColors = {
  common: "text-gray-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400"
};

const PublicStore = () => {
  const [view, setView] = useState("grid");
  const [typeFilter, setTypeFilter] = useState("all");
  const [priceSort, setPriceSort] = useState("featured");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['public-store-items'],
    queryFn: () => base44.entities.StoreItem.filter({ status: 'active' }, '-created_date', 50),
  });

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
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="store" />
      
      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <SlideUp>
            <JBadge variant="info" className="mb-4">
              <Sparkles className="h-3 w-3 mr-1" />
              JestStore
            </JBadge>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-textPrimary mb-4">
              Exclusive Collectibles
            </h1>
            <p className="text-textSecondary max-w-2xl mx-auto">
              Discover unique NFTs, digital content, and merchandise from Jestfly artists.
            </p>
          </SlideUp>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1">
            <JInput
              placeholder="Search items, artists..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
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

            <div className="hidden md:flex items-center border border-borderSubtle rounded-lg overflow-hidden">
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
          ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          : "space-y-4"
        }>
          {displayItems.map((item, idx) => {
            const rarity = getRarity(item.tags);
            
            return (
              <SlideUp key={item.id} delay={idx * 0.03}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-surface border border-borderSubtle rounded-xl overflow-hidden cursor-pointer group"
                >
                  <div className="aspect-square overflow-hidden relative">
                    <img 
                      src={item.image_url || "https://images.unsplash.com/photo-1634017839464-5c339bbe3c35?w=400"}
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
                    <h3 className="font-semibold text-textPrimary truncate">{item.title}</h3>
                    <p className="text-sm text-textSecondary mb-2">{item.artist_name}</p>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-primary font-semibold">{item.price} JC</span>
                      <div className="flex items-center gap-1">
                        <Star className={`h-3 w-3 fill-current ${rarityColors[rarity]}`} />
                        <span className={`text-xs capitalize ${rarityColors[rarity]}`}>{rarity}</span>
                      </div>
                    </div>
                    <Link to={createPageUrl("Landing")}>
                      <JButton className="w-full" size="sm" variant="outline">
                        <Lock className="h-3 w-3 mr-1" />
                        Login to Buy
                      </JButton>
                    </Link>
                  </div>
                </motion.div>
              </SlideUp>
            );
          })}
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <CardSkeleton key={i} className="aspect-square" />
            ))}
          </div>
        )}

        {!isLoading && displayItems.length === 0 && (
          <EmptyState
            icon="store"
            title="No Items Found"
            message={searchQuery 
              ? `No results for "${searchQuery}". Try a different search.`
              : "No items available in this category yet."}
          />
        )}

        {/* CTA */}
        <div className="text-center mt-16 p-8 bg-surface/50 rounded-2xl border border-borderSubtle">
          <h2 className="text-2xl font-bold text-textPrimary mb-3">
            Ready to start collecting?
          </h2>
          <p className="text-textSecondary mb-6">
            Join Jestfly to buy exclusive items and earn JestCoins.
          </p>
          <Link to={createPageUrl("Landing")}>
            <JButton glow>
              Join Jestfly
              <ArrowRight className="ml-2 h-4 w-4" />
            </JButton>
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PublicStore;