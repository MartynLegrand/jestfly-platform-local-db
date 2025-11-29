import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Store, Plus, Pencil, Trash2, Search, Eye, ShoppingCart,
  Coins, Package, TrendingUp, BarChart2, Upload, Image as ImageIcon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Switch } from "@/components/ui/switch";

const categoryOptions = [
  { value: 'merch', label: '👕 Merch' },
  { value: 'digital', label: '💿 Digital' },
  { value: 'music', label: '🎵 Música' },
  { value: 'tickets', label: '🎫 Tickets' },
  { value: 'courses', label: '📚 Cursos' },
  { value: 'exclusive', label: '⭐ Exclusivo' },
];

const emptyItem = {
  name: '',
  description: '',
  price: 0,
  category: 'merch',
  image_url: '',
  stock_quantity: 0,
  is_digital: false,
  is_active: true,
  is_featured: false,
};

export default function AdminStore() {
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(emptyItem);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const queryClient = useQueryClient();

  // Fetch items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['admin-store-items'],
    queryFn: () => base44.entities.StoreItem.list('-created_date'),
  });

  // Stats
  const stats = {
    total: items.length,
    active: items.filter(i => i.is_active).length,
    outOfStock: items.filter(i => !i.is_digital && i.stock_quantity === 0).length,
    featured: items.filter(i => i.is_featured).length,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.StoreItem.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-store-items']);
      toast.success('Item criado!');
      handleCloseModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.StoreItem.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-store-items']);
      toast.success('Item atualizado!');
      handleCloseModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.StoreItem.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-store-items']);
      toast.success('Item deletado!');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      setFormData(emptyItem);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setFormData(emptyItem);
  };

  const handleSubmit = () => {
    if (!formData.name || formData.price < 0) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id) => {
    if (confirm('Deletar este item?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    toast.loading('Fazendo upload...');
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFormData({ ...formData, image_url: file_url });
    toast.success('Upload concluído!');
  };

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name?.toLowerCase().includes(search.toLowerCase()) ||
                          item.description?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <PageShell
      title="Gerenciar Loja"
      subtitle="Crie e gerencie itens da loja"
      actions={
        <JButton onClick={() => handleOpenModal()} className="gap-2">
          <Plus className="w-4 h-4" />
          Novo Item
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Store}
          title="Loja Jestfly"
          subtitle={`${items.length} itens cadastrados`}
          gradient="from-blue-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="text-center p-4">
            <Package className="w-6 h-6 mx-auto mb-2 text-primary" />
            <p className="text-lg font-bold text-textPrimary">{stats.total}</p>
            <p className="text-xs text-textSecondary">Total</p>
          </GlassCard>
          <GlassCard className="text-center p-4">
            <ShoppingCart className="w-6 h-6 mx-auto mb-2 text-emerald-400" />
            <p className="text-lg font-bold text-textPrimary">{stats.active}</p>
            <p className="text-xs text-textSecondary">Ativos</p>
          </GlassCard>
          <GlassCard className="text-center p-4">
            <TrendingUp className="w-6 h-6 mx-auto mb-2 text-amber-400" />
            <p className="text-lg font-bold text-textPrimary">{stats.featured}</p>
            <p className="text-xs text-textSecondary">Destaque</p>
          </GlassCard>
          <GlassCard className="text-center p-4">
            <BarChart2 className="w-6 h-6 mx-auto mb-2 text-red-400" />
            <p className="text-lg font-bold text-textPrimary">{stats.outOfStock}</p>
            <p className="text-xs text-textSecondary">Sem Estoque</p>
          </GlassCard>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
              <Input
                placeholder="Buscar itens..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categoryOptions.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Items Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-80 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <GlassCard className="text-center py-16">
            <Store className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-textPrimary mb-2">
              Nenhum item encontrado
            </h3>
            <JButton onClick={() => handleOpenModal()}>
              <Plus className="w-4 h-4 mr-2" />
              Criar primeiro item
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {filteredItems.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <GlassCard className="group relative overflow-hidden">
                    {/* Actions */}
                    <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <button
                        onClick={() => handleOpenModal(item)}
                        className="p-1.5 rounded-lg bg-surface hover:bg-primary/20 transition-colors"
                      >
                        <Pencil className="w-4 h-4 text-textSecondary" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg bg-surface hover:bg-red-500/20 transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>

                    {/* Image */}
                    <div className="aspect-square bg-surface rounded-lg mb-3 overflow-hidden relative">
                      {item.image_url ? (
                        <img 
                          src={item.image_url} 
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-12 h-12 text-gray-600" />
                        </div>
                      )}

                      {/* Status badges */}
                      {!item.is_active && (
                        <div className="absolute top-2 left-2 px-2 py-1 rounded bg-gray-500/90 text-white text-xs font-bold">
                          Inativo
                        </div>
                      )}
                      {item.is_featured && (
                        <div className="absolute top-2 right-2">
                          <div className="w-6 h-6 rounded-full bg-amber-500/90 flex items-center justify-center">
                            <TrendingUp className="w-4 h-4 text-white" />
                          </div>
                        </div>
                      )}
                      {!item.is_digital && item.stock_quantity === 0 && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <span className="text-white font-bold text-sm">SEM ESTOQUE</span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-textPrimary truncate">
                        {item.name}
                      </h4>
                      <p className="text-sm text-textSecondary line-clamp-2 min-h-[2.5rem]">
                        {item.description}
                      </p>

                      {/* Footer */}
                      <div className="flex items-center justify-between pt-2">
                        <div>
                          <p className="text-lg font-bold text-primary">
                            {item.price} JC
                          </p>
                          {!item.is_digital && (
                            <p className="text-xs text-textSecondary">
                              Estoque: {item.stock_quantity}
                            </p>
                          )}
                        </div>
                        <JBadge variant="secondary" size="sm">
                          {categoryOptions.find(c => c.value === item.category)?.label || item.category}
                        </JBadge>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editingItem ? 'Editar Item' : 'Novo Item'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* Image Upload */}
              <div>
                <Label>Imagem do Produto</Label>
                <div className="flex gap-4 items-start">
                  {formData.image_url && (
                    <div className="w-32 h-32 rounded-lg overflow-hidden bg-surface shrink-0">
                      <img src={formData.image_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1">
                    <Input
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="URL da imagem"
                      className="mb-2"
                    />
                    <label className="cursor-pointer">
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      <JButton variant="secondary" type="button" size="sm" asChild>
                        <span>
                          <Upload className="w-4 h-4 mr-2" />
                          Upload
                        </span>
                      </JButton>
                    </label>
                  </div>
                </div>
              </div>

              {/* Name */}
              <div>
                <Label>Nome do Produto</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Camiseta Oficial"
                />
              </div>

              {/* Description */}
              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descreva o produto..."
                  rows={3}
                />
              </div>

              {/* Category & Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Categoria</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(v) => setFormData({ ...formData, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Preço (JestCoin)</Label>
                  <Input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
              </div>

              {/* Stock */}
              {!formData.is_digital && (
                <div>
                  <Label>Quantidade em Estoque</Label>
                  <Input
                    type="number"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
              )}

              {/* Switches */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Produto Digital</Label>
                  <Switch
                    checked={formData.is_digital}
                    onCheckedChange={(v) => setFormData({ ...formData, is_digital: v, stock_quantity: v ? 9999 : 0 })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Ativo</Label>
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Destaque</Label>
                  <Switch
                    checked={formData.is_featured}
                    onCheckedChange={(v) => setFormData({ ...formData, is_featured: v })}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <JButton
                  variant="secondary"
                  className="flex-1"
                  onClick={handleCloseModal}
                >
                  Cancelar
                </JButton>
                <JButton
                  className="flex-1"
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editingItem ? 'Salvar' : 'Criar'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}