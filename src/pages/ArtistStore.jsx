import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Plus, Package, Sparkles, ShoppingCart, Edit, Trash2,
  Eye, TrendingUp, DollarSign, MoreHorizontal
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



const ArtistStore = () => {
  const [filter, setFilter] = useState("all");
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newProduct, setNewProduct] = useState({
    title: "",
    description: "",
    price: "",
    type: "digital",
    stock: -1,
    image_url: ""
  });
  const [uploading, setUploading] = useState(false);

  const queryClient = useQueryClient();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['artist-products'],
    queryFn: () => base44.entities.StoreItem.list('-created_date', 50),
  });

  const createProduct = useMutation({
    mutationFn: (data) => base44.entities.StoreItem.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-products']);
      setShowNewProduct(false);
      setEditingId(null);
      setNewProduct({ title: "", description: "", price: "", type: "digital", stock: -1, image_url: "" });
    }
  });

  const updateProduct = useMutation({
    mutationFn: ({ id, data }) => base44.entities.StoreItem.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-products']);
      setShowNewProduct(false);
      setEditingId(null);
      setNewProduct({ title: "", description: "", price: "", type: "digital", stock: -1, image_url: "" });
    }
  });

  const deleteProduct = useMutation({
    mutationFn: (id) => base44.entities.StoreItem.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['artist-products'])
  });

  const displayProducts = products.filter(p => filter === "all" || p.type === filter);

  const stats = {
    totalProducts: products.length,
    totalRevenue: products.reduce((sum, p) => sum + ((p.sold || 0) * (p.price || 0)), 0),
    totalSold: products.reduce((sum, p) => sum + (p.sold || 0), 0),
    activeListings: products.filter(p => p.status === 'active').length
  };

  const handleCreateProduct = () => {
    const productData = {
      title: newProduct.title,
      description: newProduct.description,
      price: parseFloat(newProduct.price),
      type: newProduct.type,
      stock: newProduct.stock,
      image_url: newProduct.image_url,
      status: "active"
    };
    
    if (editingId) {
      updateProduct.mutate({ id: editingId, data: productData });
    } else {
      createProduct.mutate(productData);
    }
  };

  return (
    <PageShell
      title="Store"
      subtitle="Manage your products and drops"
      actions={
        <Dialog open={showNewProduct} onOpenChange={setShowNewProduct}>
          <DialogTrigger asChild>
            <JButton glow onClick={() => { setEditingId(null); setNewProduct({ title: "", description: "", price: "", type: "digital", stock: -1, image_url: "" }); }}>
              <Plus className="mr-2 h-4 w-4" />
              New Product
            </JButton>
          </DialogTrigger>
          <DialogContent className="bg-surface border-borderSubtle">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">{editingId ? 'Edit Product' : 'Create New Product'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <JInput
                label="Title"
                placeholder="Product name"
                value={newProduct.title}
                onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
              />
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Description</label>
                <Textarea
                  placeholder="Product description"
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  className="bg-surface border-borderSubtle text-textPrimary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <JInput
                  label="Price (JC)"
                  type="number"
                  placeholder="0"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary">Type</label>
                  <Select value={newProduct.type} onValueChange={(v) => setNewProduct({ ...newProduct, type: v })}>
                    <SelectTrigger className="bg-surface border-borderSubtle text-textPrimary">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-borderSubtle">
                      <SelectItem value="digital">Digital</SelectItem>
                      <SelectItem value="nft">NFT</SelectItem>
                      <SelectItem value="merch">Merch</SelectItem>
                      <SelectItem value="ticket">Ticket</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <JInput
                label="Stock (-1 for unlimited)"
                type="number"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: parseInt(e.target.value) })}
              />
              <div className="border-2 border-dashed border-borderSubtle rounded-xl p-4 text-center relative">
                {newProduct.image_url ? (
                  <div className="relative">
                    <img src={newProduct.image_url} alt="Preview" className="max-h-24 mx-auto rounded-lg" />
                    <JButton 
                      variant="ghost" 
                      size="sm" 
                      className="absolute top-0 right-0"
                      onClick={() => setNewProduct({ ...newProduct, image_url: "" })}
                    >
                      ✕
                    </JButton>
                  </div>
                ) : (
                  <p className="text-sm text-textSecondary">
                    {uploading ? "Uploading..." : "Click to upload image"}
                  </p>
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
                        setNewProduct({ ...newProduct, image_url: file_url });
                      } catch (err) {
                        console.error(err);
                      }
                      setUploading(false);
                    }
                  }}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <JButton variant="ghost" onClick={() => setShowNewProduct(false)}>
                  Cancel
                </JButton>
                <JButton onClick={handleCreateProduct} disabled={!newProduct.title || !newProduct.price || createProduct.isPending || updateProduct.isPending}>
                  {editingId ? 'Save Changes' : 'Create Product'}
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
            <StatCard title="Total Products" value={stats.totalProducts} icon={Package} />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard 
              title="Total Revenue" 
              value={`${stats.totalRevenue.toLocaleString()} JC`} 
              icon={DollarSign}
              change="+18%"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard title="Items Sold" value={stats.totalSold} icon={ShoppingCart} />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard title="Active Listings" value={stats.activeListings} icon={Eye} />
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
            <TabsTrigger value="nft" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              NFTs
            </TabsTrigger>
            <TabsTrigger value="digital" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Digital
            </TabsTrigger>
            <TabsTrigger value="merch" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Merch
            </TabsTrigger>
            <TabsTrigger value="ticket" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Tickets
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </SectionBlock>

      {/* Products Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayProducts.map((product, idx) => (
          <SlideUp key={product.id} delay={idx * 0.05}>
            <JCard className="overflow-hidden">
              <div className="aspect-video overflow-hidden -m-6 mb-4">
                <img 
                  src={product.image_url || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80"}
                  alt={product.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-textPrimary">{product.title}</h3>
                  <p className="text-sm text-textSecondary">{product.description}</p>
                </div>
                <JButton variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </JButton>
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <JBadge variant={product.type === 'nft' ? 'info' : 'outline'} size="sm">
                  {product.type === 'nft' && <Sparkles className="h-3 w-3 mr-1" />}
                  {product.type.toUpperCase()}
                </JBadge>
                <JBadge variant={product.status === 'active' ? 'success' : 'secondary'} size="sm">
                  {product.status}
                </JBadge>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-borderSubtle">
                <div>
                  <p className="text-lg font-semibold text-primary">{product.price} JC</p>
                  <p className="text-xs text-textSecondary">
                    {product.sold || 0} sold • {product.stock === -1 ? '∞' : product.stock} left
                  </p>
                </div>
                <div className="flex gap-2">
                  <JButton variant="ghost" size="sm" onClick={() => {
                    setNewProduct({
                      title: product.title,
                      description: product.description || "",
                      price: product.price?.toString() || "",
                      type: product.type || "digital",
                      stock: product.stock || -1,
                      image_url: product.image_url || ""
                    });
                    setEditingId(product.id);
                    setShowNewProduct(true);
                  }}>
                    <Edit className="h-4 w-4" />
                  </JButton>
                  <JButton 
                    variant="ghost" 
                    size="sm" 
                    className="text-red-400 hover:text-red-300"
                    onClick={() => deleteProduct.mutate(product.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </JButton>
                </div>
              </div>
            </JCard>
          </SlideUp>
        ))}
      </div>
    </PageShell>
  );
};

export default ArtistStore;