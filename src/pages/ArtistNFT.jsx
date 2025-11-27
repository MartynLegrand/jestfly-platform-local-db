import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Sparkles, Upload, Star, Eye, DollarSign, Layers, 
  Loader2, Image, X, Palette, Info
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import TokenCard3D from "@/components/ui/TokenCard3D";

const ArtistNFT = () => {
  const [filter, setFilter] = useState("all");
  const [showMint, setShowMint] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newToken, setNewToken] = useState({
    name: "", description: "", token_type: "artwork", rarity: "rare", price: "", total_editions: "10", image_url: ""
  });
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: tokens = [] } = useQuery({
    queryKey: ['artist-nfts'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 50),
  });

  const createToken = useMutation({
    mutationFn: async (data) => {
      const token = await base44.entities.JestToken.create(data);
      const user = await base44.auth.me().catch(() => null);
      if (user) {
        const profiles = await base44.entities.Profile.filter({ created_by: user.email }).catch(() => []);
        const profile = profiles[0];
        await base44.entities.ActivityFeed.create({
          activity_type: 'nft_mint', user_id: user.email,
          user_name: profile?.display_name || user.full_name, user_avatar: profile?.avatar_url,
          user_persona: 'artist', title: data.name,
          content: `Criou um novo NFT: "${data.name}"`, media_url: data.image_url,
          media_type: 'image', reference_id: token.id, reference_type: 'JestToken',
          metadata: { name: data.name, image: data.image_url, rarity: data.rarity, price: data.price, editions: data.total_editions }
        });
      }
      return token;
    },
    onSuccess: () => { queryClient.invalidateQueries(['artist-nfts']); resetForm(); }
  });

  const resetForm = () => {
    setShowMint(false);
    setNewToken({ name: "", description: "", token_type: "artwork", rarity: "rare", price: "", total_editions: "10", image_url: "" });
  };

  const handleUpload = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setNewToken(prev => ({ ...prev, image_url: file_url }));
    } catch (err) { console.error(err); }
    setUploading(false);
  };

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
      name: newToken.name, description: newToken.description,
      token_type: newToken.token_type, rarity: newToken.rarity,
      image_url: newToken.image_url, price: parseFloat(newToken.price),
      total_editions: parseInt(newToken.total_editions), edition: 1, is_for_sale: true
    });
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Sparkles}
          title="NFT Manager"
          subtitle="Crie e gerencie seus JestTokens"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            <Dialog open={showMint} onOpenChange={setShowMint}>
              <DialogTrigger asChild>
                <JButton glow onClick={resetForm}><Plus className="w-4 h-4 mr-1" />Mint NFT</JButton>
              </DialogTrigger>
              <DialogContent className="bg-gray-900 border-gray-800 max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-white">Criar Novo JestToken</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label className="text-gray-400">Nome</Label>
                    <Input value={newToken.name} onChange={(e) => setNewToken({ ...newToken, name: e.target.value })} placeholder="Nome do token" className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-gray-400">Descrição</Label>
                    <Textarea value={newToken.description} onChange={(e) => setNewToken({ ...newToken, description: e.target.value })} placeholder="Descreva seu NFT..." className="bg-white/5 border-white/10 text-white mt-1" rows={3} />
                  </div>
                  
                  {/* Image Upload */}
                  <div>
                    <Label className="text-gray-400">Artwork</Label>
                    <div className="mt-1 border-2 border-dashed border-white/10 rounded-xl p-6 text-center relative">
                      {newToken.image_url ? (
                        <div className="relative inline-block">
                          <img src={newToken.image_url} alt="Preview" className="max-h-40 rounded-lg" />
                          <button onClick={() => setNewToken({ ...newToken, image_url: "" })} className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <div className="text-gray-500">
                          {uploading ? <Loader2 className="w-8 h-8 mx-auto mb-2 animate-spin" /> : <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />}
                          <p className="text-sm">{uploading ? "Enviando..." : "Clique para upload"}</p>
                          <p className="text-xs opacity-60 mt-1">PNG, JPG, GIF até 10MB</p>
                        </div>
                      )}
                      <input ref={fileInputRef} type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-400">Tipo</Label>
                      <Select value={newToken.token_type} onValueChange={(v) => setNewToken({ ...newToken, token_type: v })}>
                        <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-800">
                          <SelectItem value="artwork">Artwork</SelectItem>
                          <SelectItem value="music">Music</SelectItem>
                          <SelectItem value="collectible">Collectible</SelectItem>
                          <SelectItem value="access_pass">Access Pass</SelectItem>
                          <SelectItem value="membership">Membership</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-gray-400">Raridade</Label>
                      <Select value={newToken.rarity} onValueChange={(v) => setNewToken({ ...newToken, rarity: v })}>
                        <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-800">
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
                    <div>
                      <Label className="text-gray-400">Preço (JC)</Label>
                      <Input type="number" value={newToken.price} onChange={(e) => setNewToken({ ...newToken, price: e.target.value })} placeholder="0" className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                    <div>
                      <Label className="text-gray-400">Edições</Label>
                      <Input type="number" value={newToken.total_editions} onChange={(e) => setNewToken({ ...newToken, total_editions: e.target.value })} placeholder="10" className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <JButton variant="ghost" onClick={resetForm}>Cancelar</JButton>
                    <JButton onClick={handleMint} disabled={!newToken.name || !newToken.price || !newToken.image_url || createToken.isPending} glow>
                      <Sparkles className="w-4 h-4 mr-1" />
                      {createToken.isPending ? "Mintando..." : "Mint Token"}
                    </JButton>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          }
        />

        {/* Info Banner */}
        <GlassCard padding="default" className="border-purple-500/20">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-gray-300">
                <strong className="text-white">Dica:</strong> Use o <span className="text-purple-400">NFT Card Lab</span> para criar cards visuais incríveis 
                e depois vincule-os aqui como JestTokens para venda!
              </p>
            </div>
            <JButton variant="outline" size="sm" className="shrink-0">
              <Palette className="w-4 h-4 mr-1" />Ir para NFT Lab
            </JButton>
          </div>
        </GlassCard>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Mintado', value: stats.totalMinted, icon: Sparkles, color: 'text-purple-400' },
            { label: 'Vendas Totais', value: `${stats.totalSales.toLocaleString()} JC`, icon: DollarSign, color: 'text-emerald-400' },
            { label: 'Floor Price', value: `${stats.floorPrice} JC`, icon: Layers, color: 'text-blue-400' },
            { label: 'Owners', value: stats.uniqueOwners, icon: Star, color: 'text-amber-400' },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default">
              <div className="flex items-center gap-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center bg-white/5")}>
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                </div>
                <div>
                  <p className="text-lg font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Filters */}
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="bg-white/5 border border-white/10 p-1">
            {['all', 'artwork', 'music', 'collectible', 'access_pass'].map(f => (
              <TabsTrigger key={f} value={f} className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg capitalize">
                {f === 'all' ? 'Todos' : f === 'access_pass' ? 'Access' : f}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* NFT Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 justify-items-center py-4">
          {displayTokens.map((token) => (
            <TokenCard3D
              key={token.id}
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
          ))}
        </div>

        {displayTokens.length === 0 && (
          <GlassCard padding="lg" className="text-center">
            <Sparkles className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum NFT ainda</h3>
            <p className="text-gray-500 mb-4">Mint seu primeiro JestToken</p>
            <JButton onClick={() => setShowMint(true)} glow><Plus className="w-4 h-4 mr-1" />Mint NFT</JButton>
          </GlassCard>
        )}
      </div>
    </div>
  );
};

export default ArtistNFT;