import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Plus, Sparkles, Image, Upload, Star, Edit, 
  Trash2, Eye, DollarSign, Layers
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import JInput from "@/components/ui/JInput";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";

const mockTokens = [
  { id: 1, name: "Cosmic Dreams", description: "A journey through the cosmos", token_type: "artwork", rarity: "legendary", price: 500, edition: 1, total_editions: 10, is_for_sale: true, image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80" },
  { id: 2, name: "Neon Nights", description: "City lights and beats", token_type: "music", rarity: "rare", price: 250, edition: 1, total_editions: 50, is_for_sale: true, image_url: "https://images.unsplash.com/photo-1634017839464-5c339bbe3c35?w=600&q=80" },
  { id: 3, name: "Sound Wave", description: "Feel the rhythm", token_type: "collectible", rarity: "epic", price: 350, edition: 1, total_editions: 25, is_for_sale: false, image_url: "https://images.unsplash.com/photo-1633218388467-539651dcf81a?w=600&q=80" },
  { id: 4, name: "VIP Pass 2025", description: "Exclusive access all year", token_type: "access_pass", rarity: "legendary", price: 1000, edition: 1, total_editions: 100, is_for_sale: true, image_url: "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=600&q=80" },
];

const rarityConfig = {
  common: { color: "text-gray-400", bg: "bg-gray-400/10" },
  uncommon: { color: "text-emerald-400", bg: "bg-emerald-400/10" },
  rare: { color: "text-blue-400", bg: "bg-blue-400/10" },
  epic: { color: "text-purple-400", bg: "bg-purple-400/10" },
  legendary: { color: "text-amber-400", bg: "bg-amber-400/10" },
};

const ArtistNFT = () => {
  const [filter, setFilter] = useState("all");
  const [showMint, setShowMint] = useState(false);
  const [newToken, setNewToken] = useState({
    name: "",
    description: "",
    token_type: "artwork",
    rarity: "rare",
    price: "",
    total_editions: "10"
  });

  const queryClient = useQueryClient();

  const { data: tokens = mockTokens } = useQuery({
    queryKey: ['artist-nfts'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 50),
  });

  const createToken = useMutation({
    mutationFn: (data) => base44.entities.JestToken.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-nfts']);
      setShowMint(false);
      setNewToken({ name: "", description: "", token_type: "artwork", rarity: "rare", price: "", total_editions: "10" });
    }
  });

  const displayTokens = (tokens.length > 0 ? tokens : mockTokens)
    .filter(t => filter === "all" || t.token_type === filter);

  const stats = {
    totalMinted: 85,
    totalSales: 12450,
    floorPrice: 150,
    uniqueOwners: 67
  };

  const handleMint = () => {
    createToken.mutate({
      ...newToken,
      price: parseFloat(newToken.price),
      total_editions: parseInt(newToken.total_editions),
      edition: 1,
      is_for_sale: true
    });
  };

  return (
    <PageShell
      title="NFT Manager"
      subtitle="Create and manage your JestTokens"
      actions={
        <Dialog open={showMint} onOpenChange={setShowMint}>
          <DialogTrigger asChild>
            <JButton glow>
              <Plus className="mr-2 h-4 w-4" />
              Mint NFT
            </JButton>
          </DialogTrigger>
          <DialogContent className="bg-surface border-borderSubtle">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Create New JestToken</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <JInput
                label="Name"
                placeholder="Token name"
                value={newToken.name}
                onChange={(e) => setNewToken({ ...newToken, name: e.target.value })}
              />
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Description</label>
                <Textarea
                  placeholder="Describe your NFT..."
                  value={newToken.description}
                  onChange={(e) => setNewToken({ ...newToken, description: e.target.value })}
                  className="bg-surface border-borderSubtle text-textPrimary"
                />
              </div>
              
              <div className="border-2 border-dashed border-borderSubtle rounded-xl p-8 text-center">
                <Upload className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                <p className="text-sm text-textSecondary">
                  Drop your artwork here or click to upload
                </p>
                <p className="text-xs text-textSecondary/60 mt-1">
                  PNG, JPG, GIF up to 10MB
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary">Type</label>
                  <Select value={newToken.token_type} onValueChange={(v) => setNewToken({ ...newToken, token_type: v })}>
                    <SelectTrigger className="bg-surface border-borderSubtle text-textPrimary">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-borderSubtle">
                      <SelectItem value="artwork">Artwork</SelectItem>
                      <SelectItem value="music">Music</SelectItem>
                      <SelectItem value="collectible">Collectible</SelectItem>
                      <SelectItem value="access_pass">Access Pass</SelectItem>
                      <SelectItem value="membership">Membership</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary">Rarity</label>
                  <Select value={newToken.rarity} onValueChange={(v) => setNewToken({ ...newToken, rarity: v })}>
                    <SelectTrigger className="bg-surface border-borderSubtle text-textPrimary">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-borderSubtle">
                      <SelectItem value="common">Common</SelectItem>
                      <SelectItem value="uncommon">Uncommon</SelectItem>
                      <SelectItem value="rare">Rare</SelectItem>
                      <SelectItem value="epic">Epic</SelectItem>
                      <SelectItem value="legendary">Legendary</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <JInput
                  label="Price (JC)"
                  type="number"
                  placeholder="0"
                  value={newToken.price}
                  onChange={(e) => setNewToken({ ...newToken, price: e.target.value })}
                />
                <JInput
                  label="Editions"
                  type="number"
                  placeholder="10"
                  value={newToken.total_editions}
                  onChange={(e) => setNewToken({ ...newToken, total_editions: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <JButton variant="ghost" onClick={() => setShowMint(false)}>
                  Cancel
                </JButton>
                <JButton onClick={handleMint} disabled={!newToken.name || !newToken.price}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Mint Token
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard title="Total Minted" value={stats.totalMinted} icon={Sparkles} />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard 
              title="Total Sales" 
              value={`${stats.totalSales.toLocaleString()} JC`} 
              icon={DollarSign}
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard title="Floor Price" value={`${stats.floorPrice} JC`} icon={Layers} />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard title="Unique Owners" value={stats.uniqueOwners} icon={Star} />
          </SlideUp>
        </div>
      </SectionBlock>

      {/* Filters */}
      <SectionBlock>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              All
            </TabsTrigger>
            <TabsTrigger value="artwork" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Artwork
            </TabsTrigger>
            <TabsTrigger value="music" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Music
            </TabsTrigger>
            <TabsTrigger value="collectible" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Collectible
            </TabsTrigger>
            <TabsTrigger value="access_pass" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Access
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </SectionBlock>

      {/* NFT Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {displayTokens.map((token, idx) => {
          const rarity = rarityConfig[token.rarity] || rarityConfig.common;

          return (
            <SlideUp key={token.id} delay={idx * 0.05}>
              <motion.div
                whileHover={{ y: -4 }}
                className="bg-surface border border-borderSubtle rounded-xl overflow-hidden group"
              >
                <div className="aspect-square overflow-hidden relative">
                  <img 
                    src={token.image_url}
                    alt={token.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <JButton variant="secondary" size="sm" className="h-8 w-8 p-0">
                      <Edit className="h-4 w-4" />
                    </JButton>
                    <JButton variant="secondary" size="sm" className="h-8 w-8 p-0">
                      <Eye className="h-4 w-4" />
                    </JButton>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-textPrimary text-sm">{token.name}</h3>
                      <p className="text-xs text-textSecondary capitalize">{token.token_type.replace('_', ' ')}</p>
                    </div>
                    <JBadge variant="outline" size="sm" className={`capitalize ${rarity.bg}`}>
                      <Star className={`h-3 w-3 mr-1 fill-current ${rarity.color}`} />
                      <span className={rarity.color}>{token.rarity}</span>
                    </JBadge>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-borderSubtle">
                    <span className="font-semibold text-primary">{token.price} JC</span>
                    <span className="text-xs text-textSecondary">
                      {token.edition}/{token.total_editions}
                    </span>
                  </div>
                </div>
              </motion.div>
            </SlideUp>
          );
        })}
      </div>
    </PageShell>
  );
};

export default ArtistNFT;