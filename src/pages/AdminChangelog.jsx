import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  FileText, Map, Plus, Settings, Search, Filter,
  Loader2, Save, Trash2, Edit2, LayoutGrid
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import PageShell from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import DevLockGate from "@/components/admin/DevLockGate";

// New V2 Components
import ChangelogHeader from "@/components/changelog/ChangelogHeader";
import ViewModeToggle from "@/components/changelog/ViewModeToggle";
import ChangelogEntryCardV2 from "@/components/changelog/ChangelogEntryCardV2";
import RoadmapKanban from "@/components/changelog/RoadmapKanban";
import RoadmapDetailedView from "@/components/changelog/RoadmapDetailedView";
import CopilotDialogV2 from "@/components/changelog/CopilotDialogV2";
import { VIEW_MODES } from "@/components/changelog/types";

import { toast } from "sonner";
import moment from "moment";
import { cn } from "@/lib/utils";

const defaultEntry = {
  title: "",
  description: "",
  version: "",
  type: "feature",
  category: "frontend",
  release_date: moment().format("YYYY-MM-DD"),
  is_published: false,
  dev_content: {
    frontend_code: "",
    backend_code: "",
    db_code: "",
    frontend_explanation: "",
    backend_explanation: "",
    db_explanation: "",
    components_affected: [],
    routes_affected: [],
    entities_affected: [],
  },
  user_content: {
    steps: [],
    tips: [],
  },
};

const defaultRoadmapItem = {
  title: "",
  description: "",
  status: "backlog",
  priority: "medium",
  category: "feature",
  module: "core",
  type: "feature",
  version: "",
  tags: [],
  milestone: "",
  progress: 0,
  is_visible: true,
  details: {
    pages: [],
    components: [],
    entities: [],
    services: [],
    routes: [],
    technical_notes: "",
    ux_notes: "",
  },
};

export default function AdminChangelog() {
  const [assistantOn, setAssistantOn] = useState(true);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [viewMode, setViewMode] = useState(VIEW_MODES.BOTH);
  const [roadmapViewMode, setRoadmapViewMode] = useState('kanban'); // kanban | detailed
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showRoadmapModal, setShowRoadmapModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [editingRoadmap, setEditingRoadmap] = useState(null);
  const [newEntry, setNewEntry] = useState(defaultEntry);
  const [newRoadmapItem, setNewRoadmapItem] = useState(defaultRoadmapItem);
  const queryClient = useQueryClient();

  // Fetch changelog entries
  const { data: entries = [], isLoading: loadingEntries } = useQuery({
    queryKey: ['changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.list('-created_date'),
  });

  // Fetch roadmap items
  const { data: roadmapItems = [], isLoading: loadingRoadmap } = useQuery({
    queryKey: ['roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.list('order'),
  });

  // Create/Update entry mutation
  const entryMutation = useMutation({
    mutationFn: async (data) => {
      if (editingEntry) {
        return base44.entities.ChangelogEntry.update(editingEntry.id, data);
      }
      return base44.entities.ChangelogEntry.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['changelog-entries']);
      setShowEntryModal(false);
      setEditingEntry(null);
      setNewEntry(defaultEntry);
      toast.success(editingEntry ? "Entrada atualizada!" : "Entrada criada!");
    },
    onError: () => toast.error("Erro ao salvar entrada"),
  });

  // Create/Update roadmap mutation
  const roadmapMutation = useMutation({
    mutationFn: async (data) => {
      if (editingRoadmap) {
        return base44.entities.RoadmapItem.update(editingRoadmap.id, data);
      }
      return base44.entities.RoadmapItem.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-items']);
      setShowRoadmapModal(false);
      setEditingRoadmap(null);
      setNewRoadmapItem(defaultRoadmapItem);
      toast.success(editingRoadmap ? "Item atualizado!" : "Item criado!");
    },
    onError: () => toast.error("Erro ao salvar item"),
  });

  // Delete mutations
  const deleteEntryMutation = useMutation({
    mutationFn: (id) => base44.entities.ChangelogEntry.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['changelog-entries']);
      toast.success("Entrada removida!");
    },
  });

  // Filter entries
  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         entry.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "all" || entry.type === filterType;
    return matchesSearch && matchesType;
  });

  const handleEditEntry = (entry) => {
    setEditingEntry(entry);
    setNewEntry(entry);
    setShowEntryModal(true);
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries(['changelog-entries', 'roadmap-items']);
  };

  const lastUpdate = entries[0]?.created_date;

  return (
    <DevLockGate title="Dev Lock - Changelog">
      <TooltipProvider>
        <PageShell
          title=""
          maxWidth="full"
        >
          <div className="space-y-6">
            {/* Header */}
            <ChangelogHeader
              lastUpdated={lastUpdate}
              assistantOn={assistantOn}
              onAssistantToggle={setAssistantOn}
              onAskCopilot={() => setCopilotOpen(true)}
              onRefresh={handleRefresh}
              isLoading={loadingEntries || loadingRoadmap}
            />

            {/* Main Tabs */}
            <Tabs defaultValue="changelog" className="space-y-6">
              <TabsList className="bg-surface border border-borderSubtle">
                <TabsTrigger value="changelog" className="data-[state=active]:bg-primary data-[state=active]:text-white gap-2">
                  <FileText className="h-4 w-4" />
                  Changelog
                </TabsTrigger>
                <TabsTrigger value="roadmap" className="data-[state=active]:bg-primary data-[state=active]:text-white gap-2">
                  <Map className="h-4 w-4" />
                  Roadmap
                </TabsTrigger>
                <TabsTrigger value="settings" className="data-[state=active]:bg-primary data-[state=active]:text-white gap-2">
                  <Settings className="h-4 w-4" />
                  Config
                </TabsTrigger>
              </TabsList>

              {/* Changelog Tab */}
              <TabsContent value="changelog" className="space-y-4">
                {/* Controls Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />
                    
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-textSecondary" />
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar..."
                        className="pl-9 w-48 bg-surface"
                      />
                    </div>

                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="w-36 bg-surface">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="feature">Features</SelectItem>
                        <SelectItem value="improvement">Melhorias</SelectItem>
                        <SelectItem value="fix">Correções</SelectItem>
                        <SelectItem value="breaking">Breaking</SelectItem>
                        <SelectItem value="security">Segurança</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <JButton onClick={() => { setEditingEntry(null); setNewEntry(defaultEntry); setShowEntryModal(true); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nova Entrada
                  </JButton>
                </div>

                {/* Entries List */}
                {loadingEntries ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : filteredEntries.length === 0 ? (
                  <JCard className="p-16 text-center">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-textSecondary opacity-50" />
                    <p className="text-textSecondary mb-4">Nenhuma entrada encontrada</p>
                    <JButton onClick={() => setShowEntryModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Criar primeira entrada
                    </JButton>
                  </JCard>
                ) : (
                  <div className="space-y-4">
                    {filteredEntries.map((entry, i) => (
                      <SlideUp key={entry.id} delay={i * 0.03}>
                        <div className="relative group">
                          <ChangelogEntryCardV2
                            entry={entry}
                            viewMode={viewMode}
                            assistantOn={assistantOn}
                          />
                          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
                            <button
                              onClick={() => handleEditEntry(entry)}
                              className="p-2 rounded-lg bg-surface/90 backdrop-blur border border-borderSubtle hover:border-primary/30 text-textSecondary hover:text-primary transition-colors"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteEntryMutation.mutate(entry.id)}
                              className="p-2 rounded-lg bg-surface/90 backdrop-blur border border-borderSubtle hover:border-red-500/30 text-textSecondary hover:text-red-400 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </SlideUp>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Roadmap Tab */}
              <TabsContent value="roadmap" className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  {/* View Toggle */}
                  <div className="inline-flex rounded-full bg-surface border border-borderSubtle p-1">
                    <button
                      onClick={() => setRoadmapViewMode('kanban')}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all text-xs font-medium",
                        roadmapViewMode === 'kanban'
                          ? "bg-primary text-white shadow-sm"
                          : "text-textSecondary hover:text-textPrimary"
                      )}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Kanban
                    </button>
                    <button
                      onClick={() => setRoadmapViewMode('detailed')}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all text-xs font-medium",
                        roadmapViewMode === 'detailed'
                          ? "bg-primary text-white shadow-sm"
                          : "text-textSecondary hover:text-textPrimary"
                      )}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Detailed
                    </button>
                  </div>

                  <JButton onClick={() => { setEditingRoadmap(null); setNewRoadmapItem(defaultRoadmapItem); setShowRoadmapModal(true); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo Item
                  </JButton>
                </div>

                {loadingRoadmap ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : roadmapViewMode === 'kanban' ? (
                  <RoadmapKanban items={roadmapItems} assistantOn={assistantOn} />
                ) : (
                  <RoadmapDetailedView items={roadmapItems} />
                )}
              </TabsContent>

              {/* Settings Tab */}
              <TabsContent value="settings">
                <div className="grid md:grid-cols-2 gap-6">
                  <JCard className="p-6">
                    <JCardHeader>
                      <JCardTitle>Configurações do Assistant</JCardTitle>
                    </JCardHeader>
                    <JCardContent className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-backgroundAlt rounded-lg">
                        <div>
                          <p className="font-medium text-textPrimary">Assistente Ativo</p>
                          <p className="text-sm text-textSecondary">Habilita tooltips e ajuda contextual</p>
                        </div>
                        <Switch checked={assistantOn} onCheckedChange={setAssistantOn} />
                      </div>
                    </JCardContent>
                  </JCard>

                  <JCard className="p-6">
                    <JCardHeader>
                      <JCardTitle>Estatísticas</JCardTitle>
                    </JCardHeader>
                    <JCardContent>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-backgroundAlt rounded-lg text-center">
                          <p className="text-2xl font-bold text-primary">{entries.length}</p>
                          <p className="text-sm text-textSecondary">Entradas</p>
                        </div>
                        <div className="p-4 bg-backgroundAlt rounded-lg text-center">
                          <p className="text-2xl font-bold text-emerald-400">{roadmapItems.filter(i => i.status === 'done').length}</p>
                          <p className="text-sm text-textSecondary">Concluídos</p>
                        </div>
                        <div className="p-4 bg-backgroundAlt rounded-lg text-center">
                          <p className="text-2xl font-bold text-blue-400">{roadmapItems.filter(i => i.status === 'in_progress').length}</p>
                          <p className="text-sm text-textSecondary">Em Andamento</p>
                        </div>
                        <div className="p-4 bg-backgroundAlt rounded-lg text-center">
                          <p className="text-2xl font-bold text-amber-400">{roadmapItems.filter(i => i.status === 'planned').length}</p>
                          <p className="text-sm text-textSecondary">Planejados</p>
                        </div>
                      </div>
                    </JCardContent>
                  </JCard>
                </div>
              </TabsContent>
            </Tabs>

            {/* Copilot Dialog */}
            <CopilotDialogV2 open={copilotOpen} onOpenChange={setCopilotOpen} />

            {/* Entry Modal */}
            <Dialog open={showEntryModal} onOpenChange={setShowEntryModal}>
              <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-textPrimary">
                    {editingEntry ? "Editar Entrada" : "Nova Entrada"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Título *</Label>
                      <Input
                        value={newEntry.title}
                        onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
                        placeholder="Título da mudança"
                      />
                    </div>
                    <div>
                      <Label>Versão</Label>
                      <Input
                        value={newEntry.version}
                        onChange={(e) => setNewEntry({ ...newEntry, version: e.target.value })}
                        placeholder="1.0.0"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Descrição</Label>
                    <Textarea
                      value={newEntry.description}
                      onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
                      placeholder="Descrição detalhada..."
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Tipo</Label>
                      <Select value={newEntry.type} onValueChange={(v) => setNewEntry({ ...newEntry, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="feature">Feature</SelectItem>
                          <SelectItem value="improvement">Melhoria</SelectItem>
                          <SelectItem value="fix">Correção</SelectItem>
                          <SelectItem value="breaking">Breaking</SelectItem>
                          <SelectItem value="security">Segurança</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Categoria</Label>
                      <Select value={newEntry.category} onValueChange={(v) => setNewEntry({ ...newEntry, category: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="frontend">Frontend</SelectItem>
                          <SelectItem value="backend">Backend</SelectItem>
                          <SelectItem value="database">Database</SelectItem>
                          <SelectItem value="ux">UX/UI</SelectItem>
                          <SelectItem value="infrastructure">Infra</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Data</Label>
                      <Input
                        type="date"
                        value={newEntry.release_date}
                        onChange={(e) => setNewEntry({ ...newEntry, release_date: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={newEntry.is_published}
                      onCheckedChange={(v) => setNewEntry({ ...newEntry, is_published: v })}
                    />
                    <Label>Publicado</Label>
                  </div>
                  <JButton
                    className="w-full"
                    onClick={() => entryMutation.mutate(newEntry)}
                    disabled={entryMutation.isPending || !newEntry.title}
                  >
                    {entryMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Salvar
                  </JButton>
                </div>
              </DialogContent>
            </Dialog>

            {/* Roadmap Modal */}
            <Dialog open={showRoadmapModal} onOpenChange={setShowRoadmapModal}>
              <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-textPrimary">
                    {editingRoadmap ? "Editar Item" : "Novo Item do Roadmap"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Título *</Label>
                      <Input
                        value={newRoadmapItem.title}
                        onChange={(e) => setNewRoadmapItem({ ...newRoadmapItem, title: e.target.value })}
                        placeholder="Título da feature"
                      />
                    </div>
                    <div>
                      <Label>Versão</Label>
                      <Input
                        value={newRoadmapItem.version || ""}
                        onChange={(e) => setNewRoadmapItem({ ...newRoadmapItem, version: e.target.value })}
                        placeholder="1.0.0"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Descrição</Label>
                    <Textarea
                      value={newRoadmapItem.description}
                      onChange={(e) => setNewRoadmapItem({ ...newRoadmapItem, description: e.target.value })}
                      rows={2}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <Label>Status</Label>
                      <Select value={newRoadmapItem.status} onValueChange={(v) => setNewRoadmapItem({ ...newRoadmapItem, status: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="done">Concluído</SelectItem>
                          <SelectItem value="in_progress">Em Andamento</SelectItem>
                          <SelectItem value="planned">Planejado</SelectItem>
                          <SelectItem value="backlog">Backlog</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Prioridade</Label>
                      <Select value={newRoadmapItem.priority} onValueChange={(v) => setNewRoadmapItem({ ...newRoadmapItem, priority: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="critical">Crítica</SelectItem>
                          <SelectItem value="high">Alta</SelectItem>
                          <SelectItem value="medium">Média</SelectItem>
                          <SelectItem value="low">Baixa</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Módulo</Label>
                      <Select value={newRoadmapItem.module || "core"} onValueChange={(v) => setNewRoadmapItem({ ...newRoadmapItem, module: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="core">Core</SelectItem>
                          <SelectItem value="auth">Autenticação</SelectItem>
                          <SelectItem value="wallet">Carteira</SelectItem>
                          <SelectItem value="nft">NFT</SelectItem>
                          <SelectItem value="gamification">Gamificação</SelectItem>
                          <SelectItem value="community">Comunidade</SelectItem>
                          <SelectItem value="store">Loja</SelectItem>
                          <SelectItem value="planner">Planner</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="radio">Rádio</SelectItem>
                          <SelectItem value="airdrop">Airdrop</SelectItem>
                          <SelectItem value="booking">Booking</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Tipo</Label>
                      <Select value={newRoadmapItem.type || "feature"} onValueChange={(v) => setNewRoadmapItem({ ...newRoadmapItem, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="page">Página</SelectItem>
                          <SelectItem value="component">Componente</SelectItem>
                          <SelectItem value="entity">Entidade</SelectItem>
                          <SelectItem value="service">Serviço</SelectItem>
                          <SelectItem value="integration">Integração</SelectItem>
                          <SelectItem value="feature">Feature</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Categoria</Label>
                      <Select value={newRoadmapItem.category} onValueChange={(v) => setNewRoadmapItem({ ...newRoadmapItem, category: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="frontend">Frontend</SelectItem>
                          <SelectItem value="backend">Backend</SelectItem>
                          <SelectItem value="database">Database</SelectItem>
                          <SelectItem value="ux">UX</SelectItem>
                          <SelectItem value="infrastructure">Infraestrutura</SelectItem>
                          <SelectItem value="feature">Feature</SelectItem>
                          <SelectItem value="security">Segurança</SelectItem>
                          <SelectItem value="api">API</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Milestone</Label>
                      <Input
                        value={newRoadmapItem.milestone}
                        onChange={(e) => setNewRoadmapItem({ ...newRoadmapItem, milestone: e.target.value })}
                        placeholder="v1.0, MVP..."
                      />
                    </div>
                  </div>

                  {/* Technical Details */}
                  <div className="pt-4 border-t border-borderSubtle">
                    <Label className="text-sm font-medium text-textSecondary mb-3 block">Detalhes Técnicos</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs">Páginas (separar por vírgula)</Label>
                        <Input
                          value={newRoadmapItem.details?.pages?.join(", ") || ""}
                          onChange={(e) => setNewRoadmapItem({ 
                            ...newRoadmapItem, 
                            details: { ...newRoadmapItem.details, pages: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }
                          })}
                          placeholder="FanDashboard, AdminUsers"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Componentes (separar por vírgula)</Label>
                        <Input
                          value={newRoadmapItem.details?.components?.join(", ") || ""}
                          onChange={(e) => setNewRoadmapItem({ 
                            ...newRoadmapItem, 
                            details: { ...newRoadmapItem.details, components: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }
                          })}
                          placeholder="WalletCard, NFTPreview"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Entidades (separar por vírgula)</Label>
                        <Input
                          value={newRoadmapItem.details?.entities?.join(", ") || ""}
                          onChange={(e) => setNewRoadmapItem({ 
                            ...newRoadmapItem, 
                            details: { ...newRoadmapItem.details, entities: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }
                          })}
                          placeholder="Wallet, Transaction"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Serviços (separar por vírgula)</Label>
                        <Input
                          value={newRoadmapItem.details?.services?.join(", ") || ""}
                          onChange={(e) => setNewRoadmapItem({ 
                            ...newRoadmapItem, 
                            details: { ...newRoadmapItem.details, services: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }
                          })}
                          placeholder="WalletService, SealService"
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <Label className="text-xs">Rotas/URLs (separar por vírgula)</Label>
                      <Input
                        value={newRoadmapItem.details?.routes?.join(", ") || ""}
                        onChange={(e) => setNewRoadmapItem({ 
                          ...newRoadmapItem, 
                          details: { ...newRoadmapItem.details, routes: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }
                        })}
                        placeholder="/wallet, /nft/staking"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div>
                        <Label className="text-xs">Notas Técnicas</Label>
                        <Textarea
                          value={newRoadmapItem.details?.technical_notes || ""}
                          onChange={(e) => setNewRoadmapItem({ 
                            ...newRoadmapItem, 
                            details: { ...newRoadmapItem.details, technical_notes: e.target.value }
                          })}
                          rows={2}
                          placeholder="Detalhes de implementação..."
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Notas de UX</Label>
                        <Textarea
                          value={newRoadmapItem.details?.ux_notes || ""}
                          onChange={(e) => setNewRoadmapItem({ 
                            ...newRoadmapItem, 
                            details: { ...newRoadmapItem.details, ux_notes: e.target.value }
                          })}
                          rows={2}
                          placeholder="Decisões de design..."
                        />
                      </div>
                    </div>
                  </div>

                  {newRoadmapItem.status === 'in_progress' && (
                    <div>
                      <Label>Progresso: {newRoadmapItem.progress}%</Label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={newRoadmapItem.progress}
                        onChange={(e) => setNewRoadmapItem({ ...newRoadmapItem, progress: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                  )}
                  <JButton
                    className="w-full"
                    onClick={() => roadmapMutation.mutate(newRoadmapItem)}
                    disabled={roadmapMutation.isPending || !newRoadmapItem.title}
                  >
                    {roadmapMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Salvar
                  </JButton>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </PageShell>
      </TooltipProvider>
    </DevLockGate>
  );
}