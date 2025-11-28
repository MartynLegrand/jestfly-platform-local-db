import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Package, Sparkles, ShoppingCart, Edit, Trash2,
  Eye, DollarSign, MoreHorizontal, Store, Upload, Loader2, Image, X, Link2
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AuditService } from "@/components/services/AuditService";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import NFTEditCard from "@/components/store/NFTEditCard";

const ArtistStore = () => {
  const [filter, setFilter] = useState("all");
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [newProduct, setNewProduct] = useState({
    title: "", description: "", price: "", type: "digital", stock: -1, image_url: "",
    has_physical: false, download_url: "", physical_images: [], linked_nft_id: ""
  });
  const fileInputRef = useRef(null);
  const physicalInputRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: products = [] } = useQuery({
    queryKey: ['artist-products'],
    queryFn: () => base44.entities.StoreItem.list('-created_date', 50),
  });

  const { data: nftCards = [] } = useQuery({
    queryKey: ['artist-nft-cards'],
    queryFn: () => base44.entities.CardDesign.filter({ status: 'draft' }, '-created_date', 50),
  });

  const createProduct = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.StoreItem.create(data);
      await AuditService.logEntityCreate('StoreItem', result.id, data);
      return result;
    },
    onSuccess: () => { queryClient.invalidateQueries(['artist-products']); resetForm(); toast.success("Produto criado!"); }
  });

  const updateProduct = useMutation({
    mutationFn: async ({ id, data }) => {
      const result = await base44.entities.StoreItem.update(id, data);
      await AuditService.logEntityUpdate('StoreItem', id, data);
      return result;
    },
    onSuccess: () => { queryClient.invalidateQueries(['artist-products']); resetForm(); toast.success("Produto atualizado!"); }
  });

  const deleteProduct = useMutation({
    mutationFn: async (id) => {
      await AuditService.logEntityDelete('StoreItem', id);
      return base44.entities.StoreItem.delete(id);
    },
    onSuccess: () => queryClient.invalidateQueries(['artist-products'])
  });

  const resetForm = () => {
    setShowNewProduct(false);
    setEditingId(null);
    setNewProduct({ title: "", description: "", price: "", type: "digital", stock: -1, image_url: "", has_physical: false, download_url: "", physical_images: [], linked_nft_id: "" });
  };

  const handleUpload = async (file, field) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      if (field === 'physical_images') {
        setNewProduct(prev => ({ ...prev, physical_images: [...(prev.physical_images || []), file_url] }));
      } else {
        setNewProduct(prev => ({ ...prev, [field]: file_url }));
      }
    } catch (err) { toast.error("Erro no upload"); }
    setUploading(false);
  };

  const handleCreateProduct = () => {
    // Se NFT vinculado, buscar dados do card
    const linkedCard = newProduct.linked_nft_id ? nftCards.find(c => c.id === newProduct.linked_nft_id) : null;
    const cardData = linkedCard?.card_data || {};
    
    const productData = {
      title: newProduct.title, 
      description: newProduct.description,
      price: parseFloat(newProduct.price), 
      type: newProduct.type,
      stock: newProduct.stock, 
      image_url: newProduct.image_url || linkedCard?.thumbnail_url || cardData.imageUrl || '', 
      status: "active",
      metadata: {
        has_physical: newProduct.has_physical || cardData.hasPhysicalProduct,
        download_url: newProduct.download_url,
        physical_images: newProduct.physical_images?.length ? newProduct.physical_images : cardData.productImages || [],
        physical_description: cardData.productDescription || '',
        linked_nft_id: newProduct.linked_nft_id,
      }
    };
    if (editingId) updateProduct.mutate({ id: editingId, data: productData });
    else createProduct.mutate(productData);
  };

  const displayProducts = products.filter(p => filter === "all" || p.type === filter);
  const stats = {
    totalProducts: products.length,
    totalRevenue: products.reduce((sum, p) => sum + ((p.sold || 0) * (p.price || 0)), 0),
    totalSold: products.reduce((sum, p) => sum + (p.sold || 0), 0),
    activeListings: products.filter(p => p.status === 'active').length
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Store}
          title="Loja"
          subtitle="Gerencie seus produtos e drops"
          gradient="from-emerald-500/20 via-teal-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
          action={
            <Dialog open={showNewProduct} onOpenChange={setShowNewProduct}>
              <DialogTrigger asChild>
                <JButton glow onClick={() => { setEditingId(null); resetForm(); setShowNewProduct(true); }}>
                  <Plus className="w-4 h-4 mr-1" />Novo Produto
                </JButton>
              </DialogTrigger>
              <DialogContent className="bg-gray-900 border-gray-800 max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-white">{editingId ? 'Editar Produto' : 'Novo Produto'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <Label className="text-gray-400">Título</Label>
                      <Input value={newProduct.title} onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })} placeholder="Nome do produto" className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-gray-400">Descrição</Label>
                      <Textarea value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} placeholder="Descrição" className="bg-white/5 border-white/10 text-white mt-1" rows={3} />
                    </div>
                    <div>
                      <Label className="text-gray-400">Preço (JC)</Label>
                      <Input type="number" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} placeholder="0" className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                    <div>
                      <Label className="text-gray-400">Tipo</Label>
                      <Select value={newProduct.type} onValueChange={(v) => setNewProduct({ ...newProduct, type: v })}>
                        <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-800">
                          <SelectItem value="digital">Digital</SelectItem>
                          <SelectItem value="nft">NFT</SelectItem>
                          <SelectItem value="merch">Merch</SelectItem>
                          <SelectItem value="ticket">Ticket</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Image Upload */}
                  <div>
                    <Label className="text-gray-400">Imagem Principal</Label>
                    <div className="mt-1 border-2 border-dashed border-white/10 rounded-xl p-4 text-center relative">
                      {newProduct.image_url ? (
                        <div className="relative inline-block">
                          <img src={newProduct.image_url} alt="Preview" className="max-h-32 rounded-lg" />
                          <button onClick={() => setNewProduct({ ...newProduct, image_url: "" })} className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <div className="text-gray-500">
                          <Image className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">{uploading ? "Enviando..." : "Clique para upload"}</p>
                        </div>
                      )}
                      <input ref={fileInputRef} type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'image_url')} />
                    </div>
                  </div>

                  {/* NFT Link */}
                  {newProduct.type === 'nft' && (
                    <div>
                      <Label className="text-gray-400 flex items-center gap-2"><Link2 className="w-4 h-4" />Vincular Card NFT</Label>
                      <Select value={newProduct.linked_nft_id} onValueChange={(v) => {
                        const selected = nftCards.find(c => c.id === v);
                        setNewProduct({ 
                          ...newProduct, 
                          linked_nft_id: v,
                          // Auto-fill with NFT data if selected
                          image_url: newProduct.image_url || selected?.thumbnail_url || selected?.card_data?.imageUrl || '',
                          has_physical: selected?.card_data?.hasPhysicalProduct || newProduct.has_physical,
                          physical_images: selected?.card_data?.productImages || newProduct.physical_images,
                        });
                      }}>
                        <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1"><SelectValue placeholder="Selecionar card da galeria" /></SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-800">
                          {nftCards.map(card => (
                            <SelectItem key={card.id} value={card.id}>
                              <div className="flex items-center gap-2">
                                {card.thumbnail_url && <img src={card.thumbnail_url} className="w-6 h-6 rounded object-cover" />}
                                <span>{card.card_data?.name || card.name}</span>
                                {card.card_data?.hasPhysicalProduct && <Package className="w-3 h-3 text-emerald-400" />}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {newProduct.linked_nft_id && (
                        <p className="text-xs text-emerald-400 mt-1">
                          ✓ Card vinculado - dados físicos serão sincronizados automaticamente
                        </p>
                      )}
                    </div>
                  )}

                  {/* Physical Product */}
                  <GlassCard padding="default">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <Label className="text-white">Produto Físico Incluído?</Label>
                        <p className="text-xs text-gray-500">Adicione fotos do produto físico</p>
                      </div>
                      <Switch checked={newProduct.has_physical} onCheckedChange={(v) => setNewProduct({ ...newProduct, has_physical: v })} />
                    </div>
                    {newProduct.has_physical && (
                      <div className="space-y-3">
                        <div className="flex gap-2 flex-wrap">
                          {newProduct.physical_images?.map((img, i) => (
                            <div key={i} className="relative">
                              <img src={img} alt="" className="w-16 h-16 rounded-lg object-cover" />
                              <button onClick={() => setNewProduct(prev => ({ ...prev, physical_images: prev.physical_images.filter((_, idx) => idx !== i) }))} className="absolute -top-1 -right-1 p-0.5 bg-red-500 rounded-full text-white"><X className="w-3 h-3" /></button>
                            </div>
                          ))}
                          <button onClick={() => physicalInputRef.current?.click()} className="w-16 h-16 rounded-lg border-2 border-dashed border-white/10 flex items-center justify-center text-gray-500 hover:border-white/20">
                            <Plus className="w-5 h-5" />
                          </button>
                          <input ref={physicalInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'physical_images')} />
                        </div>
                      </div>
                    )}
                  </GlassCard>

                  {/* Download URL */}
                  {newProduct.type === 'digital' && (
                    <div>
                      <Label className="text-gray-400">URL de Download (para compradores)</Label>
                      <Input value={newProduct.download_url} onChange={(e) => setNewProduct({ ...newProduct, download_url: e.target.value })} placeholder="https://..." className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-4">
                    <JButton variant="ghost" onClick={resetForm}>Cancelar</JButton>
                    <JButton onClick={handleCreateProduct} disabled={!newProduct.title || !newProduct.price || createProduct.isPending || updateProduct.isPending} glow>
                      {editingId ? 'Salvar' : 'Criar Produto'}
                    </JButton>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Produtos', value: stats.totalProducts, icon: Package, color: 'text-white' },
            { label: 'Receita Total', value: `${stats.totalRevenue.toLocaleString()} JC`, icon: DollarSign, color: 'text-emerald-400' },
            { label: 'Vendidos', value: stats.totalSold, icon: ShoppingCart, color: 'text-blue-400' },
            { label: 'Ativos', value: stats.activeListings, icon: Eye, color: 'text-purple-400' },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default">
              <div className="flex items-center gap-3">
                <stat.icon className={cn("w-5 h-5", stat.color)} />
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
            {['all', 'nft', 'digital', 'merch', 'ticket'].map(f => (
              <TabsTrigger key={f} value={f} className="data-[state=active]:bg-emerald-500 data-[state=active]:text-white rounded-lg capitalize">
                {f === 'all' ? 'Todos' : f}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Products Grid - Large Cards */}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-10">
          {displayProducts.map((product) => {
            const isNFT = product.type === 'nft' && product.metadata?.linked_nft_id;
            const linkedCard = isNFT ? nftCards.find(c => c.id === product.metadata.linked_nft_id) : null;
            
            if (isNFT && linkedCard) {
              return (
                <NFTEditCard
                  key={product.id}
                  item={product}
                  cardDesign={linkedCard}
                  onEdit={(p) => { 
                    setNewProduct({ 
                      ...p, 
                      has_physical: p.metadata?.has_physical, 
                      physical_images: p.metadata?.physical_images || [], 
                      download_url: p.metadata?.download_url || '', 
                      linked_nft_id: p.metadata?.linked_nft_id || '' 
                    }); 
                    setEditingId(p.id); 
                    setShowNewProduct(true); 
                  }}
                  onDelete={(p) => deleteProduct.mutate(p.id)}
                  onPreview={(p) => {}}
                />
              );
            }
            
            // Fallback para produtos não-NFT
            return (
              <GlassCard key={product.id} padding="none" hover className="overflow-hidden group">
                <div className="aspect-video overflow-hidden relative">
                  <img src={product.image_url || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80"} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  {product.type === 'nft' && (
                    <div className="absolute top-2 right-2">
                      <JBadge variant="info" size="sm"><Sparkles className="h-3 w-3 mr-1" />NFT</JBadge>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white truncate">{product.title}</h3>
                      <p className="text-sm text-gray-400 line-clamp-1">{product.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-3">
                    <JBadge variant="outline" size="sm">{product.type}</JBadge>
                    <JBadge variant={product.status === 'active' ? 'success' : 'secondary'} size="sm">{product.status}</JBadge>
                    {product.metadata?.has_physical && <JBadge variant="warning" size="sm">Físico</JBadge>}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <div>
                      <p className="text-lg font-bold text-emerald-400">{product.price} JC</p>
                      <p className="text-xs text-gray-500">{product.sold || 0} vendidos</p>
                    </div>
                    <div className="flex gap-1">
                      <JButton variant="ghost" size="sm" onClick={() => { setNewProduct({ ...product, has_physical: product.metadata?.has_physical, physical_images: product.metadata?.physical_images || [], download_url: product.metadata?.download_url || '', linked_nft_id: product.metadata?.linked_nft_id || '' }); setEditingId(product.id); setShowNewProduct(true); }}>
                        <Edit className="h-4 w-4" />
                      </JButton>
                      <JButton variant="ghost" size="sm" className="text-red-400" onClick={() => deleteProduct.mutate(product.id)}>
                        <Trash2 className="h-4 w-4" />
                      </JButton>
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {displayProducts.length === 0 && (
          <GlassCard padding="lg" className="text-center">
            <Package className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum produto ainda</h3>
            <p className="text-gray-500 mb-4">Crie seu primeiro produto para começar a vender</p>
            <JButton onClick={() => setShowNewProduct(true)} glow><Plus className="w-4 h-4 mr-1" />Criar Produto</JButton>
          </GlassCard>
        )}
      </div>
    </div>
  );
};

export default ArtistStore;