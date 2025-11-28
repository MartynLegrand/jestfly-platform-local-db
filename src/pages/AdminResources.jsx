import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  BookOpen, Plus, Edit, Trash2, Save, Upload, Download,
  FileText, Video, Music, Image, Search, Filter, Eye, EyeOff
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const TYPE_CONFIG = {
  guide: { icon: BookOpen, label: 'Guia', color: 'text-blue-400' },
  video: { icon: Video, label: 'Vídeo', color: 'text-red-400' },
  audio: { icon: Music, label: 'Áudio', color: 'text-green-400' },
  media: { icon: Image, label: 'Mídia', color: 'text-purple-400' },
  document: { icon: FileText, label: 'Documento', color: 'text-amber-400' },
};

const DEFAULT_RESOURCE = {
  title: '',
  description: '',
  type: 'document',
  format: '',
  file_url: '',
  size: '',
  featured: false,
  status: 'active',
  tags: [],
};

export default function AdminResources() {
  const [showModal, setShowModal] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [formData, setFormData] = useState(DEFAULT_RESOURCE);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [tagInput, setTagInput] = useState('');

  const queryClient = useQueryClient();

  // Fetch resources
  const { data: resources = [], isLoading } = useQuery({
    queryKey: ['admin-resources'],
    queryFn: () => base44.entities.Resource.list('-created_date'),
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Resource.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-resources'] });
      handleClose();
      toast.success('Recurso criado!');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Resource.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-resources'] });
      handleClose();
      toast.success('Recurso atualizado!');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Resource.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-resources'] });
      toast.success('Recurso removido!');
    },
  });

  // Filter resources
  const filteredResources = resources.filter(r => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchSearch = !search || 
      r.title?.toLowerCase().includes(search.toLowerCase()) ||
      r.description?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handleEdit = (resource) => {
    setEditingResource(resource);
    setFormData({
      ...resource,
      tags: resource.tags || [],
    });
    setShowModal(true);
  };

  const handleClose = () => {
    setShowModal(false);
    setEditingResource(null);
    setFormData(DEFAULT_RESOURCE);
    setTagInput('');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      // Auto-detect format from filename
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

      setFormData(prev => ({
        ...prev,
        file_url,
        format: ext,
        size: sizeStr,
      }));
      toast.success('Arquivo enviado!');
    } catch (error) {
      toast.error('Erro ao enviar arquivo');
    }
    setUploading(false);
  };

  const handleSubmit = () => {
    if (!formData.title) {
      toast.error('Preencha o título');
      return;
    }

    if (editingResource) {
      updateMutation.mutate({ id: editingResource.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag),
    }));
  };

  const stats = {
    total: resources.length,
    active: resources.filter(r => r.status === 'active').length,
    downloads: resources.reduce((sum, r) => sum + (r.downloads || 0), 0),
    featured: resources.filter(r => r.featured).length,
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={BookOpen}
          title="Gerenciar Recursos"
          subtitle="Crie e gerencie guias, tutoriais e materiais para a comunidade"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
          action={
            <JButton onClick={() => setShowModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Novo Recurso
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, icon: FileText, color: 'text-purple-400' },
            { label: 'Ativos', value: stats.active, icon: Eye, color: 'text-green-400' },
            { label: 'Downloads', value: stats.downloads, icon: Download, color: 'text-blue-400' },
            { label: 'Destaques', value: stats.featured, icon: BookOpen, color: 'text-amber-400' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center p-4">
                <stat.icon className={cn("h-6 w-6 mx-auto mb-2", stat.color)} />
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-xl font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Filters */}
        <GlassCard>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="active">Ativos</TabsTrigger>
                <TabsTrigger value="draft">Rascunhos</TabsTrigger>
                <TabsTrigger value="archived">Arquivados</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Buscar recursos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
          </div>
        </GlassCard>

        {/* Resources Table */}
        <GlassCard padding="none">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="text-gray-400">Recurso</TableHead>
                <TableHead className="text-gray-400">Tipo</TableHead>
                <TableHead className="text-gray-400">Downloads</TableHead>
                <TableHead className="text-gray-400">Status</TableHead>
                <TableHead className="text-gray-400 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : filteredResources.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    Nenhum recurso encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filteredResources.map((resource) => {
                  const typeConfig = TYPE_CONFIG[resource.type] || TYPE_CONFIG.document;
                  const TypeIcon = typeConfig.icon;

                  return (
                    <TableRow key={resource.id} className="border-white/10">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center">
                            <TypeIcon className={cn("h-5 w-5", typeConfig.color)} />
                          </div>
                          <div>
                            <p className="font-medium text-white">{resource.title}</p>
                            <p className="text-xs text-gray-500 line-clamp-1">{resource.description}</p>
                          </div>
                          {resource.featured && (
                            <JBadge className="bg-amber-500/20 text-amber-400 ml-2">★</JBadge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <JBadge variant="secondary">{typeConfig.label}</JBadge>
                      </TableCell>
                      <TableCell className="text-gray-400">
                        {resource.downloads || 0}
                      </TableCell>
                      <TableCell>
                        <JBadge 
                          className={cn(
                            resource.status === 'active' && "bg-green-500/20 text-green-400",
                            resource.status === 'draft' && "bg-amber-500/20 text-amber-400",
                            resource.status === 'archived' && "bg-gray-500/20 text-gray-400",
                          )}
                        >
                          {resource.status === 'active' ? 'Ativo' : 
                           resource.status === 'draft' ? 'Rascunho' : 'Arquivado'}
                        </JBadge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(resource)}
                            className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => deleteMutation.mutate(resource.id)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </GlassCard>
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={handleClose}>
        <DialogContent className="bg-surface border-white/10 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">
              {editingResource ? 'Editar Recurso' : 'Novo Recurso'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Título *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="bg-white/5 border-white/10"
                placeholder="Nome do recurso"
              />
            </div>

            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="bg-white/5 border-white/10"
                placeholder="Descrição do recurso..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TYPE_CONFIG).map(([key, config]) => (
                      <SelectItem key={key} value={key}>{config.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v) => setFormData({ ...formData, status: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="draft">Rascunho</SelectItem>
                    <SelectItem value="archived">Arquivado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* File Upload */}
            <div className="space-y-2">
              <Label>Arquivo</Label>
              <label className="block">
                <div className={cn(
                  "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors",
                  formData.file_url 
                    ? "border-green-500/30 bg-green-500/10" 
                    : "border-white/10 hover:border-white/20"
                )}>
                  {uploading ? (
                    <span className="text-sm text-gray-400">Enviando...</span>
                  ) : formData.file_url ? (
                    <div className="text-sm text-green-400">
                      ✓ Arquivo enviado ({formData.format?.toUpperCase()} - {formData.size})
                    </div>
                  ) : (
                    <div className="text-sm text-gray-400">
                      <Upload className="h-6 w-6 mx-auto mb-2" />
                      Clique para enviar arquivo
                    </div>
                  )}
                </div>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                  className="bg-white/5 border-white/10"
                  placeholder="Adicionar tag..."
                />
                <JButton variant="secondary" onClick={handleAddTag}>+</JButton>
              </div>
              {formData.tags?.length > 0 && (
                <div className="flex gap-2 flex-wrap mt-2">
                  {formData.tags.map(tag => (
                    <JBadge 
                      key={tag} 
                      variant="secondary" 
                      className="cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag} ×
                    </JBadge>
                  ))}
                </div>
              )}
            </div>

            {/* Featured toggle */}
            <div className="flex items-center gap-3">
              <Switch
                checked={formData.featured}
                onCheckedChange={(v) => setFormData({ ...formData, featured: v })}
              />
              <Label>Destaque na biblioteca</Label>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <JButton variant="secondary" onClick={handleClose} className="flex-1">
                Cancelar
              </JButton>
              <JButton 
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1 gap-2"
              >
                <Save className="h-4 w-4" />
                {editingResource ? 'Salvar' : 'Criar'}
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}