import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Plus, Sparkles, Upload, Star, Edit, 
  Eye, DollarSign, Layers
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JButton from "@/components/ui/JButton";
import TokenCard3D from "@/components/ui/TokenCard3D";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import JInput from "@/components/ui/JInput";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";





const ArtistNFT = () => {
  const [filter, setFilter] = useState("all");
  const [showMint, setShowMint] = useState(false);
  const [newToken, setNewToken] = useState({
    name: "",
    description: "",
    token_type: "artwork",
    rarity: "rare",
    price: "",
    total_editions: "10",
    image_url: ""
  });
  const [uploading, setUploading] = useState(false);

  const queryClient = useQueryClient();

  const { data: tokens = [] } = useQuery({
    queryKey: ['artist-nfts'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 50),
  });

  const createToken = useMutation({
    mutationFn: async (data) => {
      const token = await base44.entities.JestToken.create(data);
      
      // Post to activity feed
      const user = await base44.auth.me().catch(() => null);
      if (user) {
        const profiles = await base44.entities.Profile.filter({ created_by: user.email }).catch(() => []);
        const profile = profiles[0];
        
        await base44.entities.ActivityFeed.create({
          activity_type: 'nft_mint',
          user_id: user.email,
          user_name: profile?.display_name || user.full_name,
          user_avatar: profile?.avatar_url,
          user_persona: 'artist',
          title: data.name,
          content: `Criou um novo NFT: "${data.name}"`,
          media_url: data.image_url,
          media_type: 'image',
          reference_id: token.id,
          reference_type: 'JestToken',
          metadata: {
            name: data.name,
            image: data.image_url,
            rarity: data.rarity,
            price: data.price,
            editions: data.total_editions
          }
        });
      }
      
      return token;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-nfts']);
      setShowMint(false);
      setNewToken({ name: "", description: "", token_type: "artwork", rarity: "rare", price: "", total_editions: "10", image_url: "" });
    }
  });

  const displayTokens = tokens.filter(t => filter === "all" || t.token_type === filter);

  const prices = tokens.filter(t => t.price > 0).map(t => t.price);
  const stats = {
    totalMinted: tokens.length,
    totalSales: tokens.reduce((sum, t) => sum + (t.price || 0), 0),
    floorPrice: prices.length > 0 ? Math.min(...prices) : 0,
    uniqueOwners: new Set(tokens.map(t => t.owner_id).filter(Boolean)).size
  };

  const handleMint = () => {
    createToken.mutate({
      name: newToken.name,
      description: newToken.description,
      token_type: newToken.token_type,
      rarity: newToken.rarity,
      image_url: newToken.image_url,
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
              
              <div className="border-2 border-dashed border-borderSubtle rounded-xl p-8 text-center relative">
                {newToken.image_url ? (
                  <div className="relative">
                    <img src={newToken.image_url} alt="Preview" className="max-h-32 mx-auto rounded-lg" />
                    <JButton 
                      variant="ghost" 
                      size="sm" 
                      className="absolute top-0 right-0"
                      onClick={() => setNewToken({ ...newToken, image_url: "" })}
                    >
                      ✕
                    </JButton>
                  </div>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                    <p className="text-sm text-textSecondary">
                      {uploading ? "Uploading..." : "Click to upload artwork"}
                    </p>
                    <p className="text-xs text-textSecondary/60 mt-1">
                      PNG, JPG, GIF up to 10MB
                    </p>
                  </>
                )}
                <input 
                  type="file" 
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={uploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setUploading(true);
                      try {
                        const { file_url } = await base44.integrations.Core.UploadFile({ file });
                        setNewToken({ ...newToken, image_url: file_url });
                      } catch (err) {
                        console.error(err);
                      }
                      setUploading(false);
                    }
                  }}
                />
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
                <JButton onClick={handleMint} disabled={!newToken.name || !newToken.price || !newToken.image_url || createToken.isPending}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  {createToken.isPending ? "Minting..." : "Mint Token"}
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

      {/* NFT Grid - Game-style 3D Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 justify-items-center py-4">
        {displayTokens.map((token, idx) => (
          <SlideUp key={token.id} delay={idx * 0.08}>
            <TokenCard3D
              title={token.name}
              subtitle={token.token_type?.replace('_', ' ')}
              artistName="You"
              rarity={token.rarity || "rare"}
              mediaUrl={token.image_url}
              price={token.price}
              currency="JC"
              edition={token.edition}
              totalEditions={token.total_editions}
              isOnChain={token.is_for_sale}
              size="default"
            />
          </SlideUp>
        ))}
      </div>
    </PageShell>
  );
};

export default ArtistNFT;