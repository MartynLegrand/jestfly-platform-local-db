import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  FileText, Map, Sparkles, Loader2, Code, Users, Calendar,
  TrendingUp, CheckCircle2, Clock, AlertCircle, Plus, Search,
  Filter, LayoutGrid, List, Target, ExternalLink
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import moment from 'moment';
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import RoadmapKanbanBoard from "@/components/roadmap/RoadmapKanbanBoard";
import RoadmapItemCard, { STATUS_CONFIG } from "@/components/roadmap/RoadmapItemCard";
import RoadmapItemForm from "@/components/roadmap/RoadmapItemForm";
import { roadmapService } from "@/components/roadmap/RoadmapService";
import { toast } from "sonner";

const MODULES = ['all', 'core', 'auth', 'wallet', 'nft', 'gamification', 'community', 'store', 'planner', 'admin', 'radio', 'airdrop', 'booking', 'marketplace', 'live', 'referral'];

const AdminChangelog = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('changelog');
  const [viewMode, setViewMode] = useState('dev');
  const [roadmapViewMode, setRoadmapViewMode] = useState('kanban');
  const [filterModule, setFilterModule] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const { data: roadmapItems = [], isLoading: loadingRoadmap } = useQuery({
    queryKey: ['roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.filter({ record_status: 'active' }, '-created_date', 500),
  });

  const { data: changelogEntries = [], isLoading: loadingChangelog } = useQuery({
    queryKey: ['changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.list('-created_date', 200),
  });

  const isLoading = loadingRoadmap || loadingChangelog;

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
    onSuccess: () => queryClient.invalidateQueries(['roadmap-items'])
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

  // Filtered items
  const filteredRoadmapItems = roadmapItems.filter(item => {
    if (filterModule !== 'all' && item.module !== filterModule) return false;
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

  const lastUpdate = [...roadmapItems, ...changelogEntries]
    .map(i => i.updated_date || i.created_date)
    .filter(Boolean)
    .sort((a, b) => new Date(b) - new Date(a))[0];

  // Stats
  const stats = {
    totalChanges: changelogEntries.length,
    thisMonth: changelogEntries.filter(e => moment(e.created_date).isAfter(moment().startOf('month'))).length,
    inProgress: roadmapItems.filter(i => i.status === 'in_progress').length,
    planned: roadmapItems.filter(i => i.status === 'planned').length,
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050509] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <GlassBanner
          icon={FileText}
          title="Changelog & Roadmap"
          subtitle={`Documentação viva do sistema • Última atualização: ${lastUpdate ? moment(lastUpdate).fromNow() : 'N/A'}`}
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          action={
            <JButton variant="outline" size="sm" className="gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Ask Copilot</span>
            </JButton>
          }
        />

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Mudanças', value: stats.totalChanges, icon: CheckCircle2, color: 'text-emerald-400' },
            { label: 'Este Mês', value: stats.thisMonth, icon: Calendar, color: 'text-blue-400' },
            { label: 'Em Progresso', value: stats.inProgress, icon: Clock, color: 'text-amber-400' },
            { label: 'Planejados', value: stats.planned, icon: TrendingUp, color: 'text-purple-400' },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-white/5", stat.color)}>
                  <stat.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <TabsList className="bg-white/5 border border-white/10 p-1 rounded-xl">
              <TabsTrigger 
                value="changelog" 
                className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg px-4"
              >
                <FileText className="h-4 w-4 mr-2" />
                Changelog
              </TabsTrigger>
              <TabsTrigger 
                value="roadmap"
                className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg px-4"
              >
                <Map className="h-4 w-4 mr-2" />
                Roadmap
              </TabsTrigger>
            </TabsList>

            {activeTab === 'changelog' && (
              <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-1">
                <button
                  onClick={() => setViewMode('dev')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                    viewMode === 'dev' 
                      ? "bg-purple-500 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <Code className="w-3.5 h-3.5" />
                  DEV
                </button>
                <button
                  onClick={() => setViewMode('user')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                    viewMode === 'user' 
                      ? "bg-purple-500 text-white" 
                      : "text-gray-400 hover:text-white"
                  )}
                >
                  <Users className="w-3.5 h-3.5" />
                  USER
                </button>
              </div>
            )}
          </div>

          {/* Changelog Tab */}
          <TabsContent value="changelog" className="mt-0 space-y-4">
            {changelogEntries.length === 0 ? (
              <GlassCard padding="lg" className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Nenhuma entrada ainda</h3>
                <p className="text-gray-500">O changelog será preenchido conforme as atualizações forem lançadas</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {changelogEntries.slice(0, 20).map((entry, i) => (
                  <GlassCard key={entry.id} padding="default" hover glow glowColor="purple">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-white">{entry.title || 'Atualização'}</h3>
                          <JBadge variant={entry.type === 'feature' ? 'success' : entry.type === 'fix' ? 'info' : 'secondary'} size="sm">
                            {entry.type || 'update'}
                          </JBadge>
                        </div>
                        <p className="text-sm text-gray-400 mt-1 line-clamp-2">{entry.description}</p>
                        <p className="text-xs text-gray-600 mt-2">{moment(entry.created_date).format('D MMM YYYY')}</p>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Roadmap Tab */}
          <TabsContent value="roadmap" className="mt-0 space-y-4">
            {/* Roadmap Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-wrap flex-1">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar..."
                    className="pl-9 bg-gray-800 border-gray-700"
                  />
                </div>
                <Select value={filterModule} onValueChange={setFilterModule}>
                  <SelectTrigger className="w-36 bg-gray-800 border-gray-700">
                    <SelectValue placeholder="Módulo" />
                  </SelectTrigger>
                  <SelectContent>
                    {MODULES.map(mod => (
                      <SelectItem key={mod} value={mod}>
                        {mod === 'all' ? 'Todos' : mod}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-gray-800 rounded-lg p-1">
                  <button
                    onClick={() => setRoadmapViewMode('kanban')}
                    className={cn(
                      "p-2 rounded-md transition-colors",
                      roadmapViewMode === 'kanban' ? "bg-primary text-white" : "text-gray-500 hover:text-white"
                    )}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setRoadmapViewMode('list')}
                    className={cn(
                      "p-2 rounded-md transition-colors",
                      roadmapViewMode === 'list' ? "bg-primary text-white" : "text-gray-500 hover:text-white"
                    )}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
                <JButton size="sm" onClick={() => { setEditingItem(null); setShowForm(true); }}>
                  <Plus className="w-4 h-4 mr-1" /> Novo
                </JButton>
                <Link to={createPageUrl('Roadmap')}>
                  <JButton variant="outline" size="sm">
                    <ExternalLink className="w-4 h-4 mr-1" /> Abrir Completo
                  </JButton>
                </Link>
              </div>
            </div>

            {/* Roadmap Content */}
            {roadmapViewMode === 'kanban' ? (
              <RoadmapKanbanBoard
                items={filteredRoadmapItems}
                onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
                onEdit={(item) => { setEditingItem(item); setShowForm(true); }}
                onArchive={(id) => archiveMutation.mutate(id)}
                onAddItem={(status) => { setEditingItem(null); setShowForm(true); }}
              />
            ) : (
              <div className="space-y-3">
                {filteredRoadmapItems.length === 0 ? (
                  <GlassCard padding="lg" className="text-center py-12">
                    <Target className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-500">Nenhum item encontrado</p>
                  </GlassCard>
                ) : (
                  filteredRoadmapItems.slice(0, 20).map(item => (
                    <RoadmapItemCard
                      key={item.id}
                      item={item}
                      onEdit={(item) => { setEditingItem(item); setShowForm(true); }}
                      onArchive={(id) => archiveMutation.mutate(id)}
                      onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
                      showProgress
                    />
                  ))
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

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
      </div>
    </div>
  );
};

export default AdminChangelog;