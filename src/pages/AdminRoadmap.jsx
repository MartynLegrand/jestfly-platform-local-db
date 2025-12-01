import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Map, FileText, Layers, Plus, Loader2, Calendar, Target,
  CheckCircle2, Clock, AlertTriangle, TrendingUp, Settings,
  ChevronDown, Search, Filter, Grid3X3, List, Sparkles, X,
  Activity, Zap
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import moment from 'moment';
import { base44 } from "@/api/base44Client";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import RoadmapSidebar from "@/components/roadmap/RoadmapSidebar";
import RoadmapDetail from "@/components/roadmap/RoadmapDetail";
import ArchitectureCanvas from "@/components/roadmap/ArchitectureCanvas";
import RoadmapService from "@/components/roadmap/RoadmapService";
import HealthDashboard from "@/components/architecture/HealthDashboard";

// Changelog Entry Component
function ChangelogCard({ entry }) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const typeConfig = {
    feature: { color: 'bg-emerald-500', label: 'Feature' },
    improvement: { color: 'bg-blue-500', label: 'Melhoria' },
    fix: { color: 'bg-amber-500', label: 'Correção' },
    breaking: { color: 'bg-red-500', label: 'Breaking' },
    security: { color: 'bg-purple-500', label: 'Segurança' }
  };

  const config = typeConfig[entry.type] || typeConfig.improvement;

  return (
    <GlassCard padding="default" hover>
      <div className="flex items-start gap-4">
        <div className={cn("w-1 h-full min-h-[60px] rounded-full", config.color)} />
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-semibold text-white">{entry.title}</h3>
            <JBadge variant={entry.type === 'feature' ? 'success' : entry.type === 'fix' ? 'warning' : 'info'} size="sm">
              {config.label}
            </JBadge>
            {entry.version && (
              <JBadge variant="outline" size="sm">v{entry.version}</JBadge>
            )}
          </div>
          <p className="text-sm text-gray-400 mb-2">{entry.description}</p>
          
          {/* Expandable Details */}
          {(entry.dev_content || entry.user_content) && (
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs text-primary hover:text-primary/80 flex items-center gap-1"
            >
              {isExpanded ? 'Menos detalhes' : 'Mais detalhes'}
              <ChevronDown className={cn("w-3 h-3 transition-transform", isExpanded && "rotate-180")} />
            </button>
          )}

          <AnimatePresence>
            {isExpanded && entry.dev_content && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-3 space-y-3 overflow-hidden"
              >
                {entry.dev_content.components_affected?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Componentes afetados:</p>
                    <div className="flex flex-wrap gap-1">
                      {entry.dev_content.components_affected.map((c, i) => (
                        <code key={i} className="text-xs bg-gray-800 px-2 py-0.5 rounded text-blue-400">{c}</code>
                      ))}
                    </div>
                  </div>
                )}
                {entry.dev_content.entities_affected?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Entidades:</p>
                    <div className="flex flex-wrap gap-1">
                      {entry.dev_content.entities_affected.map((e, i) => (
                        <code key={i} className="text-xs bg-gray-800 px-2 py-0.5 rounded text-emerald-400">{e}</code>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-xs text-gray-600 mt-2">
            {moment(entry.release_date || entry.created_date).format('D MMM YYYY')}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}

// Create Roadmap Modal
function CreateRoadmapModal({ isOpen, onClose, onCreated }) {
  const [data, setData] = useState({
    name: '',
    description: '',
    status: 'draft',
    color_hex: '#8B5CF6'
  });
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!data.name.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }
    setIsCreating(true);
    try {
      const created = await RoadmapService.createRoadmap(data);
      onCreated(created);
      onClose();
      setData({ name: '', description: '', status: 'draft', color_hex: '#8B5CF6' });
      toast.success('Roadmap criado!');
    } catch (e) {
      toast.error('Erro ao criar');
    }
    setIsCreating(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-md p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Novo Roadmap</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 mb-1 block">Nome</label>
            <Input
              value={data.name}
              onChange={(e) => setData({ ...data, name: e.target.value })}
              placeholder="Ex: MVP, v2.0, Q1 2025..."
              className="bg-gray-800 border-gray-700"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1 block">Descrição</label>
            <Textarea
              value={data.description}
              onChange={(e) => setData({ ...data, description: e.target.value })}
              placeholder="Objetivo deste roadmap..."
              className="bg-gray-800 border-gray-700"
              rows={3}
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm text-gray-400 mb-1 block">Status</label>
              <Select value={data.status} onValueChange={(v) => setData({ ...data, status: v })}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Rascunho</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Cor</label>
              <input
                type="color"
                value={data.color_hex}
                onChange={(e) => setData({ ...data, color_hex: e.target.value })}
                className="w-12 h-10 rounded-lg border border-gray-700 bg-gray-800 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <JButton className="flex-1" onClick={handleCreate} disabled={isCreating}>
            {isCreating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
            Criar Roadmap
          </JButton>
          <JButton variant="ghost" onClick={onClose}>Cancelar</JButton>
        </div>
      </motion.div>
    </div>
  );
}

// Main Page
export default function AdminRoadmap() {
  const [activeTab, setActiveTab] = useState('roadmaps');
  const [selectedRoadmapId, setSelectedRoadmapId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  // Fetch roadmaps
  const { data: roadmaps = [], isLoading: loadingRoadmaps } = useQuery({
    queryKey: ['jest-roadmaps'],
    queryFn: () => RoadmapService.listRoadmaps()
  });

  // Fetch changelog
  const { data: changelogEntries = [], isLoading: loadingChangelog } = useQuery({
    queryKey: ['changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.list('-created_date', 100)
  });

  const selectedRoadmap = roadmaps.find(r => r.id === selectedRoadmapId);

  // Stats
  const stats = {
    totalRoadmaps: roadmaps.length,
    activeRoadmaps: roadmaps.filter(r => r.status === 'active').length,
    completedRoadmaps: roadmaps.filter(r => r.status === 'completed').length,
    totalChanges: changelogEntries.length,
    thisMonth: changelogEntries.filter(e => moment(e.created_date).isAfter(moment().startOf('month'))).length
  };

  const filteredChangelog = searchQuery 
    ? changelogEntries.filter(e => 
        e.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : changelogEntries;

  if (loadingRoadmaps || loadingChangelog) {
    return (
      <div className="min-h-screen bg-[#050509] flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509]">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-gray-800">
        <GlassBanner
          icon={Map}
          title="Roadmap & Changelog"
          subtitle="Gestão completa do desenvolvimento • Planejamento, execução e histórico"
          gradient="from-purple-500/20 via-blue-500/10 to-transparent"
          action={
            <div className="flex items-center gap-2">
              <JButton variant="outline" size="sm" className="gap-2">
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">AI Suggest</span>
              </JButton>
              <JButton size="sm" onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Novo</span>
              </JButton>
            </div>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6">
          {[
            { label: 'Roadmaps', value: stats.totalRoadmaps, icon: Map, color: 'text-purple-400' },
            { label: 'Ativos', value: stats.activeRoadmaps, icon: Target, color: 'text-blue-400' },
            { label: 'Concluídos', value: stats.completedRoadmaps, icon: CheckCircle2, color: 'text-emerald-400' },
            { label: 'Changelog', value: stats.totalChanges, icon: FileText, color: 'text-amber-400' },
            { label: 'Este Mês', value: stats.thisMonth, icon: Calendar, color: 'text-cyan-400' }
          ].map((stat, i) => (
            <GlassCard key={i} padding="sm">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-white/5", stat.color)}>
                  <stat.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col lg:flex-row h-[calc(100vh-280px)]">
        {/* Tabs */}
        <div className="p-4 lg:hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full bg-gray-800/50 border border-gray-700">
              <TabsTrigger value="roadmaps" className="flex-1 data-[state=active]:bg-primary">
                <Map className="w-4 h-4 mr-2" />
                Roadmaps
              </TabsTrigger>
              <TabsTrigger value="architecture" className="flex-1 data-[state=active]:bg-primary">
                <Layers className="w-4 h-4 mr-2" />
                Arquitetura
              </TabsTrigger>
              <TabsTrigger value="changelog" className="flex-1 data-[state=active]:bg-primary">
                <FileText className="w-4 h-4 mr-2" />
                Changelog
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Desktop Sidebar */}
        <div className="hidden lg:flex border-r border-gray-800">
          <div className="w-14 bg-gray-900/50 border-r border-gray-800 flex flex-col items-center py-4 gap-4">
            <button
              onClick={() => setActiveTab('roadmaps')}
              className={cn(
                "p-3 rounded-xl transition-all",
                activeTab === 'roadmaps' ? "bg-primary text-white" : "text-gray-500 hover:bg-gray-800 hover:text-white"
              )}
              title="Roadmaps"
            >
              <Map className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('architecture')}
              className={cn(
                "p-3 rounded-xl transition-all",
                activeTab === 'architecture' ? "bg-primary text-white" : "text-gray-500 hover:bg-gray-800 hover:text-white"
              )}
              title="Arquitetura"
            >
              <Layers className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('changelog')}
              className={cn(
                "p-3 rounded-xl transition-all",
                activeTab === 'changelog' ? "bg-primary text-white" : "text-gray-500 hover:bg-gray-800 hover:text-white"
              )}
              title="Changelog"
            >
              <FileText className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('health')}
              className={cn(
                "p-3 rounded-xl transition-all",
                activeTab === 'health' ? "bg-primary text-white" : "text-gray-500 hover:bg-gray-800 hover:text-white"
              )}
              title="Health Dashboard"
            >
              <Activity className="w-5 h-5" />
            </button>
          </div>

          {activeTab === 'roadmaps' && (
            <RoadmapSidebar
              roadmaps={roadmaps}
              selectedRoadmapId={selectedRoadmapId}
              onSelectRoadmap={setSelectedRoadmapId}
              onCreateRoadmap={() => setShowCreateModal(true)}
            />
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'roadmaps' && (
            <RoadmapDetail
              roadmap={selectedRoadmap}
              onUpdate={(data) => {
                RoadmapService.updateRoadmap(selectedRoadmapId, data);
                queryClient.invalidateQueries(['jest-roadmaps']);
              }}
            />
          )}

          {activeTab === 'architecture' && (
            <div className="h-full flex flex-col">
              {/* Health Overview */}
              <div className="p-4 border-b border-gray-800">
                <HealthDashboard compact />
              </div>
              {/* Architecture Canvas */}
              <div className="flex-1">
                <ArchitectureCanvas />
              </div>
            </div>
          )}

          {activeTab === 'health' && (
            <div className="h-full overflow-y-auto p-6">
              <HealthDashboard />
            </div>
          )}

          {activeTab === 'changelog' && (
            <div className="h-full overflow-y-auto p-6">
              {/* Search */}
              <div className="mb-6 flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar no changelog..."
                    className="pl-10 bg-gray-800 border-gray-700"
                  />
                </div>
                <JButton variant="outline" size="sm">
                  <Filter className="w-4 h-4 mr-1" />
                  Filtros
                </JButton>
              </div>

              {/* Changelog List */}
              <div className="space-y-4">
                {filteredChangelog.length === 0 ? (
                  <GlassCard padding="lg" className="text-center py-12">
                    <FileText className="w-12 h-12 text-gray-700 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {searchQuery ? 'Nenhum resultado encontrado' : 'Changelog vazio'}
                    </h3>
                    <p className="text-gray-500">
                      {searchQuery ? 'Tente outra busca' : 'As mudanças aparecerão aqui conforme forem documentadas'}
                    </p>
                  </GlassCard>
                ) : (
                  filteredChangelog.map(entry => (
                    <ChangelogCard key={entry.id} entry={entry} />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <CreateRoadmapModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={(created) => {
          queryClient.invalidateQueries(['jest-roadmaps']);
          setSelectedRoadmapId(created.id);
        }}
      />
    </div>
  );
}