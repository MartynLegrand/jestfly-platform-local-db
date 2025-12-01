import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Target, Plus, Search, Filter, LayoutGrid, List, Calendar,
  ChevronRight, Loader2, Sparkles, Map, FileText, TrendingUp,
  CheckCircle2, Clock, AlertCircle, BarChart3
} from "lucide-react";
import { cn } from "@/lib/utils";
import moment from 'moment';
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";

import RoadmapKanbanBoard from "@/components/roadmap/RoadmapKanbanBoard";
import RoadmapItemCard, { STATUS_CONFIG } from "@/components/roadmap/RoadmapItemCard";
import RoadmapItemForm from "@/components/roadmap/RoadmapItemForm";
import { roadmapService } from "@/components/roadmap/RoadmapService";
import { Link } from "react-router-dom";

const MODULES = [
  'all', 'core', 'auth', 'wallet', 'nft', 'gamification', 'community', 
  'store', 'planner', 'admin', 'radio', 'airdrop', 'booking', 
  'marketplace', 'live', 'referral'
];

const CATEGORIES = [
  'all', 'frontend', 'backend', 'database', 'ux', 'infrastructure', 
  'feature', 'security', 'api', 'integration', 'devops'
];

export default function Roadmap() {
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState('kanban'); // kanban, list, timeline
  const [filterModule, setFilterModule] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [newItemStatus, setNewItemStatus] = useState('backlog');

  // Fetch all roadmap items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.filter(
      { record_status: 'active' },
      '-created_date',
      500
    ),
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return roadmapService.createItem(data, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-items']);
      setShowForm(false);
      setEditingItem(null);
      toast.success('Item criado!');
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const user = await base44.auth.me();
      return roadmapService.updateItem(id, data, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-items']);
      setShowForm(false);
      setEditingItem(null);
      toast.success('Item atualizado!');
    }
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const user = await base44.auth.me();
      return roadmapService.updateStatus(id, status, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-items']);
    }
  });

  const archiveMutation = useMutation({
    mutationFn: async (id) => {
      const user = await base44.auth.me();
      return roadmapService.archiveItem(id, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-items']);
      toast.success('Item arquivado');
    }
  });

  // Stats
  const stats = {
    total: items.length,
    done: items.filter(i => i.status === 'done').length,
    inProgress: items.filter(i => i.status === 'in_progress').length,
    planned: items.filter(i => i.status === 'planned').length,
    backlog: items.filter(i => i.status === 'backlog').length,
  };

  // Filtered items
  const filteredItems = items.filter(item => {
    if (filterModule !== 'all' && item.module !== filterModule) return false;
    if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleSave = (formData) => {
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleStatusChange = (id, status) => {
    statusMutation.mutate({ id, status });
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const handleAddItem = (status) => {
    setNewItemStatus(status);
    setEditingItem(null);
    setShowForm(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PageShell
      title="Roadmap"
      subtitle="Planejamento e acompanhamento do desenvolvimento"
      actions={
        <div className="flex items-center gap-2">
          <Link to={createPageUrl('ArchitectureCanvas')}>
            <JButton variant="secondary">
              <Map className="w-4 h-4 mr-2" /> Canvas de Arquitetura
            </JButton>
          </Link>
          <JButton onClick={() => { setEditingItem(null); setNewItemStatus('backlog'); setShowForm(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Novo Item
          </JButton>
        </div>
      }
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { label: 'Total', value: stats.total, icon: Target, color: 'text-white' },
          { label: 'Concluídos', value: stats.done, icon: CheckCircle2, color: 'text-emerald-400' },
          { label: 'Em Progresso', value: stats.inProgress, icon: Clock, color: 'text-amber-400' },
          { label: 'Planejados', value: stats.planned, icon: Calendar, color: 'text-blue-400' },
          { label: 'Backlog', value: stats.backlog, icon: AlertCircle, color: 'text-gray-400' },
        ].map((stat, i) => (
          <GlassCard key={i} padding="sm">
            <div className="flex items-center gap-2">
              <stat.icon className={cn("w-4 h-4", stat.color)} />
              <div>
                <p className={cn("text-xl font-bold", stat.color)}>{stat.value}</p>
                <p className="text-xs text-gray-500">{stat.label}</p>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Filters & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 flex-wrap flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="pl-9 bg-gray-800 border-gray-700"
            />
          </div>

          {/* Module Filter */}
          <Select value={filterModule} onValueChange={setFilterModule}>
            <SelectTrigger className="w-36 bg-gray-800 border-gray-700">
              <SelectValue placeholder="Módulo" />
            </SelectTrigger>
            <SelectContent>
              {MODULES.map(mod => (
                <SelectItem key={mod} value={mod}>
                  {mod === 'all' ? 'Todos Módulos' : mod}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Category Filter */}
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-36 bg-gray-800 border-gray-700">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(cat => (
                <SelectItem key={cat} value={cat}>
                  {cat === 'all' ? 'Todas Categorias' : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-gray-800 rounded-lg p-1">
          <button
            onClick={() => setViewMode('kanban')}
            className={cn(
              "p-2 rounded-md transition-colors",
              viewMode === 'kanban' ? "bg-primary text-white" : "text-gray-500 hover:text-white"
            )}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              "p-2 rounded-md transition-colors",
              viewMode === 'list' ? "bg-primary text-white" : "text-gray-500 hover:text-white"
            )}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'kanban' ? (
        <RoadmapKanbanBoard
          items={filteredItems}
          onStatusChange={handleStatusChange}
          onEdit={handleEdit}
          onArchive={(id) => archiveMutation.mutate(id)}
          onAddItem={handleAddItem}
          onSelect={setSelectedItem}
          filterModule={filterModule}
          filterCategory={filterCategory}
          searchQuery={searchQuery}
        />
      ) : (
        <div className="space-y-3">
          {filteredItems.length === 0 ? (
            <GlassCard padding="lg" className="text-center py-12">
              <Target className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum item encontrado</p>
            </GlassCard>
          ) : (
            filteredItems.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
              >
                <RoadmapItemCard
                  item={item}
                  onEdit={handleEdit}
                  onArchive={(id) => archiveMutation.mutate(id)}
                  onStatusChange={handleStatusChange}
                  onSelect={setSelectedItem}
                  showProgress
                  showDetails
                />
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="p-0 bg-transparent border-none max-w-2xl">
          <RoadmapItemForm
            item={editingItem}
            itemType="task"
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingItem(null); }}
            isLoading={createMutation.isPending || updateMutation.isPending}
          />
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}