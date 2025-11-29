import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Layers, Plus, Pencil, Trash2, Search, Image as ImageIcon,
  Package, TrendingUp, BarChart2, Upload, Eye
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
import { Switch } from "@/components/ui/switch";

const emptyCollection = {
  name: '',
  description: '',
  creator_id: '',
  banner_url: '',
  avatar_url: '',
  royalty_percentage: 5,
  is_verified: false,
  is_featured: false,
  total_items: 0,
  total_volume: 0,
  floor_price: 0,
};

export default function AdminCollections() {
  const [showModal, setShowModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [formData, setFormData] = useState(emptyCollection);
  const [search, setSearch] = useState('');

  const queryClient = useQueryClient();

  // Fetch collections
  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['admin-collections'],
    queryFn: () => base44.entities.NFTCollection.list('-created_date'),
  });

  // Stats
  const stats = {
    total: collections.length,
    verified: collections.filter(c => c.is_verified).length,
    featured: collections.filter(c => c.is_featured).length,
    totalNFTs: collections.reduce((sum, c) => sum + (c.total_items || 0), 0),
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.NFTCollection.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-collections']);
      toast.success('Coleção criada!');
      handleCloseModal();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.NFTCollection.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-collections']);
      toast.success('Coleção atualizada!');
      handleCloseModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.NFTCollection.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-collections']);
      toast.success('Coleção deletada!');
    },
  });

  const handleOpenModal = (collection = null) => {
    if (collection) {
      setEditingCollection(collection);
      setFormData(collection);
    } else {
      setEditingCollection(null);
      setFormData(emptyCollection);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCollection(null);
    setFormData(emptyCollection);
  };

  const handleSubmit = () => {
    if (!formData.name) {
      toast.error('Nome é obrigatório');
      return;
    }

    if (editingCollection) {
      updateMutation.mutate({ id: editingCollection.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id) => {
    if (confirm('Deletar esta coleção? Os NFTs não serão deletados.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleImageUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    toast.loading('Fazendo upload...');
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFormData({ ...formData, [field]: file_url });
    toast.success('Upload concluído!');
  };

  // Filter collections
  const filteredCollections = collections.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageShell
      title="Coleções NFT"
      subtitle="Gerencie coleções e organize seus NFTs"
      actions={
        <JButton onClick={() => handleOpenModal()} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Coleção
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Layers}
          title="NFT Collections"
          subtitle={`${collections.length} coleções criadas`}
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="text-center p-4">
            <Layers className="w-6 h-6 mx-auto mb-2 text-primary" />
            <p className="text-lg font-bold text-textPrimary">{stats.total}</p>
            <p className="text-xs text-textSecondary">Total</p>
          </GlassCard>
          <GlassCard className="text-center p-4">
            <Package className="w-6 h-6 mx-auto mb-2 text-purple-400" />
            <p className="text-lg font-bold text-textPrimary">{stats.totalNFTs}</p>
            <p className="text-xs text-textSecondary">NFTs</p>
          </GlassCard>
          <GlassCard className="text-center p-4">
            <Eye className="w-6 h-6 mx-auto mb-2 text-blue-400" />
            <p className="text-lg font-bold text-textPrimary">{stats.verified}</p>
            <p className="text-xs text-textSecondary">Verificadas</p>
          </GlassCard>
          <GlassCard className="text-center p-4">
            <TrendingUp className="w-6 h-6 mx-auto mb-2 text-amber-400" />
            <p className="text-lg font-bold text-textPrimary">{stats.featured}</p>
            <p className="text-xs text-textSecondary">Destaque</p>
          </GlassCard>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
          <Input
            placeholder="Buscar coleções..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Collections Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredCollections.length === 0 ? (
          <GlassCard className="text-center py-16">
            <Layers className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-textPrimary mb-2">
              Nenhuma coleção encontrada
            </h3>
            <JButton onClick={() => handleOpenModal()}>
              <Plus className="w-4 h-4 mr-2" />
              Criar primeira coleção
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredCollections.map((collection, idx) => (
                <motion.div
                  key={collection.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <GlassCard className="group relative overflow-hidden">
                    {/* Banner */}
                    <div className="h-32 bg-gradient-to-br from-purple-500/20 to-blue-500/20 overflow-hidden">
                      {collection.banner_url ? (
                        <img 
                          src={collection.banner_url} 
                          alt=""
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Layers className="w-12 h-12 text-gray-600" />
                        </div>
                      )}
                    </div>

                    {/* Avatar */}
                    <div className="relative -mt-10 mb-3 px-4">
                      <div className="w-20 h-20 rounded-xl bg-surface border-2 border-background overflow-hidden">
                        {collection.avatar_url ? (
                          <img src={collection.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500/20 to-blue-500/20">
                            <Layers className="w-8 h-8 text-gray-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <button
                        onClick={() => handleOpenModal(collection)}
                        className="p-1.5 rounded-lg bg-surface/80 backdrop-blur-sm hover:bg-primary/20 transition-colors"
                      >
                        <Pencil className="w-4 h-4 text-textSecondary" />
                      </button>
                      <button
                        onClick={() => handleDelete(collection.id)}
                        className="p-1.5 rounded-lg bg-surface/80 backdrop-blur-sm hover:bg-red-500/20 transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="px-4 pb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold text-textPrimary truncate flex-1">
                          {collection.name}
                        </h4>
                        {collection.is_verified && (
                          <Eye className="w-4 h-4 text-blue-400 shrink-0" />
                        )}
                        {collection.is_featured && (
                          <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                      </div>

                      <p className="text-sm text-textSecondary line-clamp-2 mb-3 min-h-[2.5rem]">
                        {collection.description || 'Sem descrição'}
                      </p>

                      {/* Stats */}
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-borderSubtle">
                        <div>
                          <p className="text-xs text-textSecondary">Itens</p>
                          <p className="font-bold text-textPrimary">{collection.total_items || 0}</p>
                        </div>
                        <div>
                          <p className="text-xs text-textSecondary">Floor</p>
                          <p className="font-bold text-primary">{collection.floor_price || 0} JC</p>
                        </div>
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
                {editingCollection ? 'Editar Coleção' : 'Nova Coleção'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              {/* Banner */}
              <div>
                <Label>Banner da Coleção</Label>
                <div className="space-y-2">
                  {formData.banner_url && (
                    <div className="h-32 rounded-lg overflow-hidden bg-surface">
                      <img src={formData.banner_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Input
                      value={formData.banner_url}
                      onChange={(e) => setFormData({ ...formData, banner_url: e.target.value })}
                      placeholder="URL do banner"
                    />
                    <label className="cursor-pointer">
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'banner_url')} />
                      <JButton variant="secondary" type="button" size="sm" asChild>
                        <span><Upload className="w-4 h-4" /></span>
                      </JButton>
                    </label>
                  </div>
                </div>
              </div>

              {/* Avatar */}
              <div>
                <Label>Avatar/Logo</Label>
                <div className="flex gap-4 items-center">
                  {formData.avatar_url && (
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface shrink-0">
                      <img src={formData.avatar_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 flex gap-2">
                    <Input
                      value={formData.avatar_url}
                      onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })}
                      placeholder="URL do avatar"
                    />
                    <label className="cursor-pointer">
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'avatar_url')} />
                      <JButton variant="secondary" type="button" size="sm" asChild>
                        <span><Upload className="w-4 h-4" /></span>
                      </JButton>
                    </label>
                  </div>
                </div>
              </div>

              {/* Name */}
              <div>
                <Label>Nome da Coleção</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: JestFlyers Genesis"
                />
              </div>

              {/* Description */}
              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descreva a coleção..."
                  rows={3}
                />
              </div>

              {/* Creator & Royalty */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>ID do Criador (email)</Label>
                  <Input
                    value={formData.creator_id}
                    onChange={(e) => setFormData({ ...formData, creator_id: e.target.value })}
                    placeholder="creator@email.com"
                  />
                </div>
                <div>
                  <Label>Royalty (%)</Label>
                  <Input
                    type="number"
                    value={formData.royalty_percentage}
                    onChange={(e) => setFormData({ ...formData, royalty_percentage: parseInt(e.target.value) || 0 })}
                    min="0"
                    max="25"
                  />
                </div>
              </div>

              {/* Switches */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Verificada</Label>
                  <Switch
                    checked={formData.is_verified}
                    onCheckedChange={(v) => setFormData({ ...formData, is_verified: v })}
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
                  {editingCollection ? 'Salvar' : 'Criar'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}