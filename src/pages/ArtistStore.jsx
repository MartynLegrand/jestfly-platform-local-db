import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Store, Plus, Edit2, Trash2, Package, DollarSign, 
  Eye, ShoppingCart, Star, Image, Upload, X, TrendingUp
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
import { Switch } from "@/components/ui/switch";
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

const emptyItem = {
  name: '',
  description: '',
  price: '',
  category: 'merch',
  stock: '',
  image_url: '',
  is_available: true,
  is_featured: false,
  is_digital: false,
};

const CATEGORIES = [
  { value: 'merch', label: 'Merchandise' },
  { value: 'music', label: 'Música' },
  { value: 'access', label: 'Acesso Exclusivo' },
  { value: 'physical', label: 'Físico' },
  { value: 'digital', label: 'Digital' },
  { value: 'ticket', label: 'Ticket' },
];

export default function ArtistStore() {
  const [user, setUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(emptyItem);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar perfil
  const { data: profile } = useQuery({
    queryKey: ['artist-profile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.Profile.filter({ created_by: user.email });
      return profiles[0];
    },
    enabled: !!user?.email,
  });

  // Buscar items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['artist-store-items'],
    queryFn: () => base44.entities.StoreItem.list('-created_date'),
  });

  // Create item
  const createMutation = useMutation({
    mutationFn: async (data) => {
      return base44.entities.StoreItem.create({
        ...data,
        artist_id: user.email,
        artist_name: profile?.display_name || user.full_name,
        artist_avatar: profile?.avatar_url,
        sales_count: 0,
        views_count: 0,
        rating: 0,
        reviews_count: 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-store-items']);
      toast.success('Item criado!');
      handleCloseModal();
    },
  });

  // Update item
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.StoreItem.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-store-items']);
      toast.success('Item atualizado!');
      handleCloseModal();
    },
  });

  // Delete item
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.StoreItem.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-store-items']);
      toast.success('Item deletado');
    },
  });

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditing(item);
      setFormData(item);
    } else {
      setEditing(null);
      setFormData(emptyItem);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditing(null);
    setFormData(emptyItem);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.price) {
      toast.error('Preencha nome e preço');
      return;
    }

    const data = {
      ...formData,
      price: parseFloat(formData.price),
      stock: parseInt(formData.stock) || 0,
    };

    if (editing) {
      updateMutation.mutate({ id: editing.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id) => {
    if (confirm('Deletar este item?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleUpload = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, image_url: file_url });
      toast.success('Upload concluído!');
    } catch (err) {
      toast.error('Erro no upload');
    }
    setUploading(false);
  };

  // Stats
  const stats = {
    total: items.length,
    available: items.filter(i => i.is_available && (i.stock || 0) > 0).length,
    totalSales: items.reduce((sum, i) => sum + (i.sales_count || 0), 0),
    revenue: items.reduce((sum, i) => sum + (i.sales_count || 0) * (i.price || 0), 0),
  };

  return (
    <PageShell
      title="Gerenciar Loja"
      subtitle="Configure e gerencie produtos da sua loja"
      actions={
        <JButton onClick={() => handleOpenModal()} glow>
          <Plus className="w-4 h-4 mr-2" />
          Novo Item
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Store}
          title="Sua Loja"
          subtitle="Venda produtos e conteúdo exclusivo para seus fãs"
          gradient="from-blue-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="text-center">
            <Package className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
            <p className="text-xs text-textSecondary">Total Itens</p>
          </GlassCard>
          <GlassCard className="text-center">
            <TrendingUp className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.available}</p>
            <p className="text-xs text-textSecondary">Disponíveis</p>
          </GlassCard>
          <GlassCard className="text-center">
            <ShoppingCart className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.totalSales}</p>
            <p className="text-xs text-textSecondary">Vendas</p>
          </GlassCard>
          <GlassCard className="text-center">
            <DollarSign className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">
              {stats.revenue.toLocaleString()} JC
            </p>
            <p className="text-xs text-textSecondary">Receita</p>
          </GlassCard>
        </div>

        {/* Items Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-4">
            {[1,2,3].map(i => (
              <div key={i} className="h-64 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <GlassCard className="text-center py-12">
            <Store className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-textPrimary mb-2">
              Nenhum item na loja
            </h3>
            <p className="text-textSecondary mb-4">
              Adicione produtos para começar a vender
            </p>
            <JButton onClick={() => handleOpenModal()}>
              <Plus className="w-4 h-4 mr-2" />
              Criar Primeiro Item
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item, idx) => (
              <StoreItemCard
                key={item.id}
                item={item}
                index={idx}
                onEdit={() => handleOpenModal(item)}
                onDelete={() => handleDelete(item.id)}
              />
            ))}
          </div>
        )}

        {/* Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editing ? 'Editar Item' : 'Novo Item'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* Image */}
              <div>
                <Label>Imagem</Label>
                <div className="mt-1 border-2 border-dashed border-borderSubtle rounded-xl p-6 text-center relative">
                  {formData.image_url ? (
                    <div className="relative inline-block">
                      <img src={formData.image_url} alt="" className="max-h-40 rounded-lg" />
                      <button
                        onClick={() => setFormData({ ...formData, image_url: '' })}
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
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                  />
                </div>
              </div>

              <div>
                <Label>Nome</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nome do produto"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descreva o produto..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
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
                      {CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Preço (JC)</Label>
                  <Input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="100"
                  />
                </div>
                <div>
                  <Label>Estoque</Label>
                  <Input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="10"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_available}
                    onCheckedChange={(v) => setFormData({ ...formData, is_available: v })}
                  />
                  <Label>Disponível</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_featured}
                    onCheckedChange={(v) => setFormData({ ...formData, is_featured: v })}
                  />
                  <Label>Destaque</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_digital}
                    onCheckedChange={(v) => setFormData({ ...formData, is_digital: v })}
                  />
                  <Label>Digital</Label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <JButton variant="secondary" className="flex-1" onClick={handleCloseModal}>
                  Cancelar
                </JButton>
                <JButton
                  className="flex-1"
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editing ? 'Salvar' : 'Criar Item'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function StoreItemCard({ item, index, onEdit, onDelete }) {
  const isAvailable = item.is_available && (item.stock || 0) > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover className={cn("relative overflow-hidden", !isAvailable && "opacity-60")}>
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
          {!isAvailable && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <JBadge variant="secondary">Indisponível</JBadge>
            </div>
          )}
        </div>

        {/* Info */}
        <h4 className="font-semibold text-textPrimary truncate">{item.name}</h4>
        <p className="text-sm text-textSecondary line-clamp-2 min-h-[2.5rem] mt-1">
          {item.description}
        </p>

        <div className="flex items-center justify-between mt-3">
          <div>
            <p className="text-lg font-bold text-amber-400">{item.price} JC</p>
            <p className="text-xs text-textSecondary">Estoque: {item.stock || 0}</p>
          </div>
          <JBadge variant="secondary" size="sm">{item.category}</JBadge>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-borderSubtle text-xs text-textSecondary">
          <span className="flex items-center gap-1">
            <ShoppingCart className="w-3 h-3" />
            {item.sales_count || 0} vendas
          </span>
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {item.views_count || 0}
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          <JButton variant="secondary" size="sm" className="flex-1" onClick={onEdit}>
            <Edit2 className="w-4 h-4 mr-1" />
            Editar
          </JButton>
          <JButton variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 className="w-4 h-4 text-red-400" />
          </JButton>
        </div>
      </GlassCard>
    </motion.div>
  );
}