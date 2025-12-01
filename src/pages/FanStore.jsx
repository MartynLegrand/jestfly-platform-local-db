import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Store, ShoppingCart, Star, Search, Filter, Package,
  Coins, Heart, Eye, Plus, Minus, X, Check
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CartService } from "@/components/store/CartService";

const CATEGORIES = [
  { value: 'all', label: 'Todos' },
  { value: 'merch', label: 'Merchandise' },
  { value: 'music', label: 'Música' },
  { value: 'access', label: 'Acesso' },
  { value: 'digital', label: 'Digital' },
];

export default function FanStore() {
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['store-items'],
    queryFn: () => base44.entities.StoreItem.filter({ is_available: true }, '-created_date'),
  });

  // Buscar carrinho
  const { data: cart = [] } = useQuery({
    queryKey: ['cart', user?.email],
    queryFn: () => base44.entities.CartItem.filter({ user_id: user.email }),
    enabled: !!user?.email,
  });

  // Buscar wallet
  const { data: wallet } = useQuery({
    queryKey: ['wallet', user?.email],
    queryFn: async () => {
      const wallets = await base44.entities.Wallet.filter({ user_id: user.email });
      return wallets[0];
    },
    enabled: !!user?.email,
  });

  // Add to cart
  const addToCartMutation = useMutation({
    mutationFn: async ({ itemId, quantity }) => {
      return CartService.addToCart(user.email, itemId, quantity);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['cart']);
      toast.success('Adicionado ao carrinho!');
      setSelectedItem(null);
      setQuantity(1);
    },
    onError: (err) => toast.error(err.message),
  });

  // Filtrar items
  const filteredItems = items.filter(item => {
    if (category !== 'all' && item.category !== category) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!item.name?.toLowerCase().includes(q) && 
          !item.artist_name?.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const featuredItems = filteredItems.filter(i => i.is_featured);
  const regularItems = filteredItems.filter(i => !i.is_featured);

  const handleAddToCart = () => {
    if (!selectedItem) return;
    addToCartMutation.mutate({ itemId: selectedItem.id, quantity });
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <PageShell
      title="Loja"
      subtitle="Produtos exclusivos dos seus artistas favoritos"
      actions={
        cartCount > 0 && (
          <JButton className="relative">
            <ShoppingCart className="w-4 h-4 mr-2" />
            Carrinho
            <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center">
              {cartCount}
            </span>
          </JButton>
        )
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Store}
          title="Loja Jestfly"
          subtitle="Merch exclusivo, música, acesso e muito mais"
          gradient="from-blue-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
            <Input
              placeholder="Buscar produtos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Featured */}
        {featuredItems.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" />
              Em Destaque
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredItems.map((item, idx) => (
                <StoreItemCard
                  key={item.id}
                  item={item}
                  index={idx}
                  onClick={() => setSelectedItem(item)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Regular Items */}
        {isLoading ? (
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-64 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : regularItems.length === 0 && featuredItems.length === 0 ? (
          <GlassCard className="text-center py-12">
            <Store className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-textSecondary">Nenhum produto disponível</p>
          </GlassCard>
        ) : regularItems.length > 0 && (
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
            {regularItems.map((item, idx) => (
              <StoreItemCard
                key={item.id}
                item={item}
                index={idx + featuredItems.length}
                onClick={() => setSelectedItem(item)}
              />
            ))}
          </div>
        )}

        {/* Product Detail Modal */}
        <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
            {selectedItem && (
              <>
                <DialogHeader>
                  <DialogTitle className="text-textPrimary">{selectedItem.name}</DialogTitle>
                </DialogHeader>

                <div className="grid md:grid-cols-2 gap-6 mt-4">
                  {/* Image */}
                  <div className="aspect-square rounded-xl bg-surfaceAlt overflow-hidden">
                    {selectedItem.image_url ? (
                      <img src={selectedItem.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-16 h-16 text-gray-600" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex flex-col">
                    <div className="flex items-center gap-3 mb-4">
                      <JAvatar
                        src={selectedItem.artist_avatar}
                        fallback={selectedItem.artist_name}
                        size="sm"
                      />
                      <span className="text-sm text-textSecondary">{selectedItem.artist_name}</span>
                    </div>

                    <p className="text-textSecondary mb-4">{selectedItem.description}</p>

                    <div className="flex items-center gap-2 mb-4">
                      <JBadge variant="secondary">{selectedItem.category}</JBadge>
                      {selectedItem.is_digital && (
                        <JBadge variant="info" size="sm">Digital</JBadge>
                      )}
                    </div>

                    <div className="flex items-center gap-4 mb-4 text-sm text-textSecondary">
                      <span className="flex items-center gap-1">
                        <ShoppingCart className="w-4 h-4" />
                        {selectedItem.sales_count || 0} vendidos
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-4 h-4" />
                        {selectedItem.views_count || 0} visualizações
                      </span>
                    </div>

                    <div className="flex-1" />

                    {/* Quantity selector */}
                    <div className="mb-4">
                      <Label className="mb-2 block">Quantidade</Label>
                      <div className="flex items-center gap-3">
                        <JButton
                          variant="secondary"
                          size="icon"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        >
                          <Minus className="w-4 h-4" />
                        </JButton>
                        <span className="text-lg font-bold text-textPrimary w-12 text-center">
                          {quantity}
                        </span>
                        <JButton
                          variant="secondary"
                          size="icon"
                          onClick={() => setQuantity(Math.min(selectedItem.stock || 99, quantity + 1))}
                          disabled={quantity >= (selectedItem.stock || 0)}
                        >
                          <Plus className="w-4 h-4" />
                        </JButton>
                      </div>
                      <p className="text-xs text-textSecondary mt-1">
                        {selectedItem.stock || 0} disponíveis
                      </p>
                    </div>

                    {/* Price & Add */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <p className="text-2xl font-bold text-amber-400">
                          {(selectedItem.price * quantity).toLocaleString()} JC
                        </p>
                        <p className="text-xs text-textSecondary">
                          {selectedItem.price} JC cada
                        </p>
                      </div>
                      <JButton
                        glow
                        onClick={handleAddToCart}
                        disabled={addToCartMutation.isPending || (selectedItem.stock || 0) < quantity}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Adicionar
                      </JButton>
                    </div>

                    {(wallet?.jestcoin_balance || 0) < (selectedItem.price * quantity) && (
                      <p className="text-xs text-red-400 mt-2">
                        Saldo insuficiente
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function StoreItemCard({ item, index, onClick }) {
  const isOutOfStock = (item.stock || 0) <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard 
        hover 
        className={cn("cursor-pointer", isOutOfStock && "opacity-60")}
        onClick={onClick}
      >
        {/* Image */}
        <div className="relative aspect-square rounded-lg bg-surface overflow-hidden mb-3 group">
          {item.image_url ? (
            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="w-12 h-12 text-gray-600" />
            </div>
          )}
          
          {item.is_featured && (
            <Star className="absolute top-2 right-2 w-5 h-5 text-amber-400 fill-amber-400" />
          )}

          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <JBadge variant="secondary">Esgotado</JBadge>
            </div>
          )}

          {item.discount_percentage > 0 && (
            <div className="absolute top-2 left-2 px-2 py-1 bg-red-500 rounded-full text-white text-xs font-bold">
              -{item.discount_percentage}%
            </div>
          )}
        </div>

        {/* Info */}
        <div className="mb-2">
          <h4 className="font-semibold text-textPrimary truncate group-hover:text-primary transition-colors">
            {item.name}
          </h4>
          <p className="text-xs text-textSecondary truncate">{item.artist_name}</p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-bold text-amber-400">{item.price} JC</p>
            {item.original_price && item.original_price > item.price && (
              <p className="text-xs text-gray-500 line-through">{item.original_price} JC</p>
            )}
          </div>
          <JBadge variant="secondary" size="sm">{item.category}</JBadge>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 mt-3 pt-3 border-t border-borderSubtle text-xs text-textSecondary">
          <span className="flex items-center gap-1">
            <ShoppingCart className="w-3 h-3" />
            {item.sales_count || 0}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {item.views_count || 0}
          </span>
          {item.rating > 0 && (
            <span className="flex items-center gap-1 text-amber-400">
              <Star className="w-3 h-3 fill-current" />
              {item.rating.toFixed(1)}
            </span>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}