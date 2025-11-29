import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Sparkles, Plus, Edit2, Trash2, ShoppingBag, Eye, 
  TrendingUp, Coins, Image, Upload, X, BarChart2,
  Layers, Tag, Package
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NFTService } from "@/components/services/NFTService";
import { MarketplaceService } from "@/components/marketplace/MarketplaceService";

const RARITIES = [
  { value: 'common', label: 'Comum', cost: 50, color: 'text-gray-400' },
  { value: 'uncommon', label: 'Incomum', cost: 100, color: 'text-green-400' },
  { value: 'rare', label: 'Raro', cost: 200, color: 'text-blue-400' },
  { value: 'epic', label: 'Épico', cost: 500, color: 'text-purple-400' },
  { value: 'legendary', label: 'Lendário', cost: 1000, color: 'text-amber-400' },
  { value: 'mythic', label: 'Mítico', cost: 2500, color: 'text-pink-400' },
];

const TOKEN_TYPES = [
  { value: 'collectible', label: 'Colecionável' },
  { value: 'artwork', label: 'Arte' },
  { value: 'music', label: 'Música' },
  { value: 'access_pass', label: 'Passe de Acesso' },
  { value: 'membership', label: 'Membership' },
  { value: 'ticket', label: 'Ticket' },
];

const emptyMintForm = {
  name: '',
  description: '',
  imageUrl: '',
  rarity: 'common',
  tokenType: 'collectible',
  collectionId: '',
  collectionName: '',
  editions: 1,
  price: 0,
  royaltyPercentage: 5,
};

export default function ArtistNFT() {
  const [user, setUser] = useState(null);
  const [showMintModal, setShowMintModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [mintForm, setMintForm] = useState(emptyMintForm);
  const [uploading, setUploading] = useState(false);
  const [listPrice, setListPrice] = useState('');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar NFTs do artista
  const { data: nfts = [], isLoading } = useQuery({
    queryKey: ['artist-nfts', user?.email],
    queryFn: () => NFTService.getArtistNFTs(user.email),
    enabled: !!user?.email,
  });

  // Buscar estatísticas
  const { data: stats } = useQuery({
    queryKey: ['artist-nft-stats', user?.email],
    queryFn: () => NFTService.getArtistNFTStats(user.email),
    enabled: !!user?.email,
  });

  // Buscar coleções
  const { data: collections = [] } = useQuery({
    queryKey: ['artist-collections', user?.email],
    queryFn: () => NFTService.getCollections({ artistId: user.email }),
    enabled: !!user?.email,
  });

  // Buscar wallet para saldo
  const { data: wallet } = useQuery({
    queryKey: ['wallet', user?.email],
    queryFn: async () => {
      const wallets = await base44.entities.Wallet.filter({ user_id: user.email });
      return wallets[0];
    },
    enabled: !!user?.email,
  });

  // Mutation: Mint NFT
  const mintMutation = useMutation({
    mutationFn: () => NFTService.mintNFT(user.email, mintForm),
    onSuccess: (result) => {
      queryClient.invalidateQueries(['artist-nfts']);
      queryClient.invalidateQueries(['artist-nft-stats']);
      queryClient.invalidateQueries(['wallet']);
      setShowMintModal(false);
      setMintForm(emptyMintForm);
      toast.success(`Mintou ${result.nfts.length} NFT(s)! Custo: ${result.mintCost} JC`);
    },
    onError: (err) => toast.error(err.message),
  });

  // Mutation: List NFT
  const listMutation = useMutation({
    mutationFn: () => MarketplaceService.createListing(user.email, selectedNFT.id, parseFloat(listPrice)),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-nfts']);
      setShowListModal(false);
      setSelectedNFT(null);
      setListPrice('');
      toast.success('NFT listado no marketplace!');
    },
    onError: (err) => toast.error(err.message),
  });

  // Mutation: Cancel listing
  const cancelListingMutation = useMutation({
    mutationFn: (listingId) => MarketplaceService.cancelListing(user.email, listingId),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-nfts']);
      toast.success('Listing cancelado');
    },
  });

  const handleUploadImage = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setMintForm({ ...mintForm, imageUrl: file_url });
      toast.success('Imagem enviada!');
    } catch (err) {
      toast.error('Erro no upload');
    }
    setUploading(false);
  };

  const handleOpenListModal = (nft) => {
    setSelectedNFT(nft);
    setListPrice(nft.price?.toString() || '100');
    setShowListModal(true);
  };

  const mintCost = RARITIES.find(r => r.value === mintForm.rarity)?.cost * mintForm.editions || 50;
  const canMint = mintForm.name && mintForm.imageUrl && (wallet?.jestcoin_balance || 0) >= mintCost;

  // Separar NFTs
  const ownedNFTs = nfts.filter(n => n.owner_id === user?.email && !n.is_listed);
  const listedNFTs = nfts.filter(n => n.is_listed);
  const soldNFTs = nfts.filter(n => n.owner_id !== user?.email);

  return (
    <PageShell
      title="NFT Manager"
      subtitle="Crie, gerencie e venda seus NFTs"
      actions={
        <JButton onClick={() => setShowMintModal(true)} glow>
          <Plus className="w-4 h-4 mr-2" />
          Mintar NFT
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Sparkles}
          title="Seus NFTs"
          subtitle={`${nfts.length} NFTs criados`}
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <GlassCard className="text-center">
            <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats?.totalMinted || 0}</p>
            <p className="text-xs text-textSecondary">Mintados</p>
          </GlassCard>
          <GlassCard className="text-center">
            <ShoppingBag className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats?.totalSold || 0}</p>
            <p className="text-xs text-textSecondary">Vendidos</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Coins className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {(stats?.totalVolume || 0).toLocaleString()}
            </p>
            <p className="text-xs text-textSecondary">Volume (JC)</p>
          </GlassCard>
          <GlassCard className="text-center">
            <TrendingUp className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {(stats?.totalRoyalties || 0).toFixed(0)}
            </p>
            <p className="text-xs text-textSecondary">Royalties (JC)</p>
          </GlassCard>
          <GlassCard className="text-center">
            <BarChart2 className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {(stats?.avgPrice || 0).toFixed(0)}
            </p>
            <p className="text-xs text-textSecondary">Preço Médio</p>
          </GlassCard>
        </div>

        {/* NFT Tabs */}
        <Tabs defaultValue="owned">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="owned" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Package className="w-4 h-4 mr-2" />
              Meus ({ownedNFTs.length})
            </TabsTrigger>
            <TabsTrigger value="listed" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <Tag className="w-4 h-4 mr-2" />
              Listados ({listedNFTs.length})
            </TabsTrigger>
            <TabsTrigger value="sold" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Vendidos ({soldNFTs.length})
            </TabsTrigger>
          </TabsList>

          {/* Owned NFTs */}
          <TabsContent value="owned" className="mt-4">
            {isLoading ? (
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="aspect-square bg-surface animate-pulse rounded-xl" />
                ))}
              </div>
            ) : ownedNFTs.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Sparkles className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum NFT ainda</p>
                <JButton onClick={() => setShowMintModal(true)} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Mintar Primeiro NFT
                </JButton>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
                {ownedNFTs.map((nft, idx) => (
                  <NFTCard
                    key={nft.id}
                    nft={nft}
                    index={idx}
                    onList={() => handleOpenListModal(nft)}
                    showListButton
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Listed NFTs */}
          <TabsContent value="listed" className="mt-4">
            {listedNFTs.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Tag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum NFT listado</p>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
                {listedNFTs.map((nft, idx) => (
                  <NFTCard
                    key={nft.id}
                    nft={nft}
                    index={idx}
                    onCancelListing={() => cancelListingMutation.mutate(nft.listing_id)}
                    showCancelButton
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Sold NFTs */}
          <TabsContent value="sold" className="mt-4">
            {soldNFTs.length === 0 ? (
              <GlassCard className="text-center py-12">
                <ShoppingBag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum NFT vendido ainda</p>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
                {soldNFTs.map((nft, idx) => (
                  <NFTCard key={nft.id} nft={nft} index={idx} soldView />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Mint Modal */}
        <Dialog open={showMintModal} onOpenChange={setShowMintModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Mintar Novo NFT</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* Image Upload */}
              <div>
                <Label>Imagem *</Label>
                <div className="mt-1 border-2 border-dashed border-borderSubtle rounded-xl p-6 text-center relative">
                  {mintForm.imageUrl ? (
                    <div className="relative inline-block">
                      <img src={mintForm.imageUrl} alt="" className="max-h-48 rounded-lg" />
                      <button
                        onClick={() => setMintForm({ ...mintForm, imageUrl: '' })}
                        className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-textSecondary">
                      {uploading ? (
                        <div className="animate-spin w-8 h-8 mx-auto mb-2 border-2 border-primary border-t-transparent rounded-full" />
                      ) : (
                        <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      )}
                      <p className="text-sm">{uploading ? 'Enviando...' : 'Clique para upload'}</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => e.target.files?.[0] && handleUploadImage(e.target.files[0])}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nome *</Label>
                  <Input
                    value={mintForm.name}
                    onChange={(e) => setMintForm({ ...mintForm, name: e.target.value })}
                    placeholder="Nome do NFT"
                  />
                </div>
                <div>
                  <Label>Tipo</Label>
                  <Select
                    value={mintForm.tokenType}
                    onValueChange={(v) => setMintForm({ ...mintForm, tokenType: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TOKEN_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={mintForm.description}
                  onChange={(e) => setMintForm({ ...mintForm, description: e.target.value })}
                  placeholder="Descrição do NFT..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Raridade</Label>
                  <Select
                    value={mintForm.rarity}
                    onValueChange={(v) => setMintForm({ ...mintForm, rarity: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RARITIES.map(r => (
                        <SelectItem key={r.value} value={r.value}>
                          <span className={r.color}>{r.label} ({r.cost} JC)</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Edições</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={mintForm.editions}
                    onChange={(e) => setMintForm({ ...mintForm, editions: parseInt(e.target.value) || 1 })}
                  />
                </div>
                <div>
                  <Label>Preço (JC)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={mintForm.price}
                    onChange={(e) => setMintForm({ ...mintForm, price: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <Label>Coleção (opcional)</Label>
                <Select
                  value={mintForm.collectionId}
                  onValueChange={(v) => {
                    const col = collections.find(c => c.id === v);
                    setMintForm({ ...mintForm, collectionId: v, collectionName: col?.name || '' });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma coleção" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Nenhuma</SelectItem>
                    {collections.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Royalty (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={25}
                  value={mintForm.royaltyPercentage}
                  onChange={(e) => setMintForm({ ...mintForm, royaltyPercentage: parseInt(e.target.value) || 5 })}
                />
                <p className="text-xs text-textSecondary mt-1">
                  Você recebe {mintForm.royaltyPercentage}% de cada revenda
                </p>
              </div>

              {/* Cost Summary */}
              <GlassCard className="bg-primary/5 border-primary/20">
                <div className="flex items-center justify-between">
                  <span className="text-textSecondary">Custo do Mint:</span>
                  <span className="font-bold text-primary">{mintCost} JC</span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-textSecondary">Seu saldo:</span>
                  <span className={cn(
                    "font-medium",
                    (wallet?.jestcoin_balance || 0) >= mintCost ? "text-emerald-400" : "text-red-400"
                  )}>
                    {(wallet?.jestcoin_balance || 0).toLocaleString()} JC
                  </span>
                </div>
              </GlassCard>

              <div className="flex gap-3">
                <JButton variant="secondary" className="flex-1" onClick={() => setShowMintModal(false)}>
                  Cancelar
                </JButton>
                <JButton
                  className="flex-1"
                  glow
                  onClick={() => mintMutation.mutate()}
                  disabled={!canMint || mintMutation.isPending}
                >
                  {mintMutation.isPending ? 'Mintando...' : 'Mintar NFT'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* List Modal */}
        <Dialog open={showListModal} onOpenChange={setShowListModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-md">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Listar NFT para Venda</DialogTitle>
            </DialogHeader>

            {selectedNFT && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-surfaceAlt">
                  <div className="w-16 h-16 rounded-lg bg-surface overflow-hidden">
                    <img src={selectedNFT.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-textPrimary">{selectedNFT.name}</h4>
                    <JBadge variant="outline" size="sm">
                      {RARITIES.find(r => r.value === selectedNFT.rarity)?.label || selectedNFT.rarity}
                    </JBadge>
                  </div>
                </div>

                <div>
                  <Label>Preço (JC)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={listPrice}
                    onChange={(e) => setListPrice(e.target.value)}
                    placeholder="100"
                  />
                </div>

                <div className="flex gap-3">
                  <JButton variant="secondary" className="flex-1" onClick={() => setShowListModal(false)}>
                    Cancelar
                  </JButton>
                  <JButton
                    className="flex-1"
                    glow
                    onClick={() => listMutation.mutate()}
                    disabled={!listPrice || parseFloat(listPrice) <= 0 || listMutation.isPending}
                  >
                    {listMutation.isPending ? 'Listando...' : 'Listar'}
                  </JButton>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function NFTCard({ nft, index, onList, onCancelListing, showListButton, showCancelButton, soldView }) {
  const rarityConfig = RARITIES.find(r => r.value === nft.rarity) || RARITIES[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <GlassCard hover className="relative">
        {/* Image */}
        <div className="relative aspect-square rounded-lg bg-surface overflow-hidden mb-3 group">
          {nft.image_url ? (
            <img src={nft.image_url} alt={nft.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Sparkles className="w-12 h-12 text-gray-600" />
            </div>
          )}

          {nft.is_listed && (
            <div className="absolute top-2 left-2">
              <JBadge variant="success" size="sm">À Venda</JBadge>
            </div>
          )}

          {soldView && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <JBadge variant="info">Vendido</JBadge>
            </div>
          )}
        </div>

        {/* Info */}
        <h4 className="font-semibold text-textPrimary truncate">{nft.name}</h4>
        <div className="flex items-center justify-between mt-1">
          <JBadge variant="outline" size="sm" className={rarityConfig.color}>
            {rarityConfig.label}
          </JBadge>
          {nft.price > 0 && (
            <span className="text-sm font-medium text-amber-400">{nft.price} JC</span>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 mt-2 text-xs text-textSecondary">
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {nft.views_count || 0}
          </span>
          {nft.edition && nft.total_editions && (
            <span>#{nft.edition}/{nft.total_editions}</span>
          )}
        </div>

        {/* Actions */}
        {showListButton && !nft.is_staked && (
          <JButton
            variant="secondary"
            size="sm"
            className="w-full mt-3"
            onClick={onList}
          >
            <Tag className="w-4 h-4 mr-1" />
            Listar para Venda
          </JButton>
        )}

        {showCancelButton && (
          <JButton
            variant="outline"
            size="sm"
            className="w-full mt-3"
            onClick={onCancelListing}
          >
            <X className="w-4 h-4 mr-1" />
            Cancelar Listing
          </JButton>
        )}

        {nft.is_staked && (
          <JBadge variant="info" className="w-full mt-3 justify-center">
            Em Stake
          </JBadge>
        )}
      </GlassCard>
    </motion.div>
  );
}