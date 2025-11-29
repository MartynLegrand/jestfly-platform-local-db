import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Layers, Activity, AlertTriangle, CheckCircle, XCircle, 
  Clock, Play, Pause, Eye, Trash2, Settings, MoreHorizontal,
  Search, Filter, RefreshCw, Workflow, Users, Zap, TrendingUp,
  Calendar, Download, BarChart3, Plus, ArrowLeft
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import moment from "moment";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import FlowMonitor from "@/components/planner/FlowMonitor";
import PlannerCanvas from "@/components/planner/PlannerCanvas";
import PageShell from "@/components/ui/PageShell";

const statusConfig = {
  draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Rascunho' },
  active: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Ativo' },
  paused: { color: 'text-amber-400', bg: 'bg-amber-500/10', label: 'Pausado' },
  archived: { color: 'text-red-400', bg: 'bg-red-500/10', label: 'Arquivado' },
};

const AdminPlanner = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [artistFilter, setArtistFilter] = useState("all");
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [showFlowDetails, setShowFlowDetails] = useState(false);
  const [showNewFlow, setShowNewFlow] = useState(false);
  const [newFlow, setNewFlow] = useState({ title: '', description: '' });
  const [user, setUser] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Fetch ALL flows (admin has global access)
  const { data: allFlows = [], isLoading: loadingFlows } = useQuery({
    queryKey: ['admin-all-flows'],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 200),
  });

  // Fetch all executions
  const { data: executions = [], isLoading: loadingExecs } = useQuery({
    queryKey: ['admin-flow-executions'],
    queryFn: () => base44.entities.FlowExecution.list('-created_date', 100),
    refetchInterval: 15000,
  });

  // Fetch profiles for artist names
  const { data: profiles = [] } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: () => base44.entities.Profile.list('-created_date', 500),
  });

  // Unique artists from flows
  const artists = React.useMemo(() => {
    const map = {};
    allFlows.forEach(f => {
      if (f.created_by && !map[f.created_by]) {
        const profile = profiles.find(p => p.created_by === f.created_by);
        map[f.created_by] = profile?.display_name || f.created_by;
      }
    });
    return Object.entries(map).map(([email, name]) => ({ email, name }));
  }, [allFlows, profiles]);

  // Filter flows
  const filteredFlows = allFlows.filter(flow => {
    const matchesSearch = !searchQuery || 
      flow.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flow.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || flow.status === statusFilter;
    const matchesArtist = artistFilter === 'all' || flow.created_by === artistFilter;
    return matchesSearch && matchesStatus && matchesArtist;
  });

  // Stats
  const stats = React.useMemo(() => ({
    total: allFlows.length,
    active: allFlows.filter(f => f.status === 'active').length,
    draft: allFlows.filter(f => f.status === 'draft' || !f.status).length,
    paused: allFlows.filter(f => f.status === 'paused').length,
    totalExecutions: executions.length,
    runningNow: executions.filter(e => e.status === 'running').length,
    failedToday: executions.filter(e => 
      e.status === 'failed' && 
      moment(e.created_date).isSame(moment(), 'day')
    ).length,
  }), [allFlows, executions]);

  // Mutations
  const createFlowMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerFlow.create(data),
    onSuccess: (createdFlow) => {
      queryClient.invalidateQueries(['admin-all-flows']);
      setShowNewFlow(false);
      setNewFlow({ title: '', description: '' });
      setSelectedFlow(createdFlow);
      toast.success('Flow criado!');
    }
  });

  const updateFlowMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerFlow.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-all-flows']);
      toast.success('Flow atualizado');
    }
  });

  const deleteFlowMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerFlow.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-all-flows']);
      toast.success('Flow excluído');
      setShowFlowDetails(false);
      setSelectedFlow(null);
    }
  });

  const handleCreateFlow = () => {
    if (!newFlow.title) return;
    createFlowMutation.mutate({
      title: newFlow.title,
      description: newFlow.description,
      artist_id: user?.email,
      nodes: [],
      edges: [],
      status: 'draft',
    });
  };

  const handleStatusChange = (flowId, newStatus) => {
    updateFlowMutation.mutate({ id: flowId, data: { status: newStatus } });
  };

  const handleDeleteFlow = (flowId) => {
    if (confirm('Tem certeza que deseja excluir este flow? Esta ação não pode ser desfeita.')) {
      deleteFlowMutation.mutate(flowId);
    }
  };

  const getArtistName = (email) => {
    const profile = profiles.find(p => p.created_by === email);
    return profile?.display_name || email?.split('@')[0] || 'Desconhecido';
  };

  // ============ FULL CANVAS VIEW ============
  if (selectedFlow) {
    return (
      <div className="h-screen flex flex-col bg-[#050509] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 h-14 flex-shrink-0 border-b border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <JButton variant="ghost" size="sm" onClick={() => setSelectedFlow(null)}>
              <ArrowLeft className="w-4 h-4" />
            </JButton>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Workflow className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-white">{selectedFlow.title}</h1>
                <p className="text-xs text-gray-500">
                  {selectedFlow.nodes?.length || 0} nodes • {getArtistName(selectedFlow.created_by)}
                </p>
              </div>
              <JBadge variant={selectedFlow.status === 'active' ? 'success' : 'secondary'} size="sm">
                {statusConfig[selectedFlow.status]?.label || 'Rascunho'}
              </JBadge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <JButton 
              variant="secondary" 
              size="sm"
              onClick={() => handleStatusChange(selectedFlow.id, selectedFlow.status === 'active' ? 'paused' : 'active')}
            >
              {selectedFlow.status === 'active' ? <Pause className="w-4 h-4 mr-1" /> : <Play className="w-4 h-4 mr-1" />}
              {selectedFlow.status === 'active' ? 'Pausar' : 'Ativar'}
            </JButton>
          </div>
        </div>
        
        {/* Canvas */}
        <div className="flex-1 overflow-hidden">
          <PlannerCanvas flow={selectedFlow} onSave={() => setSelectedFlow(null)} />
        </div>
      </div>
    );
  }

  // ============ MAIN ADMIN VIEW ============
  return (
    <PageShell
      title="Admin Planner"
      subtitle="Gerenciar todos os flows da plataforma"
      maxWidth="7xl"
      actions={
        <div className="flex items-center gap-2">
          <JButton 
            variant="ghost" 
            size="sm"
            onClick={() => queryClient.invalidateQueries(['admin-all-flows', 'admin-flow-executions'])}
          >
            <RefreshCw className="h-4 w-4" />
          </JButton>
          <JButton variant="secondary" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </JButton>
          <JButton glow onClick={() => setShowNewFlow(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Flow
          </JButton>
        </div>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Workflow className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
              <p className="text-xs text-gray-400">Total Flows</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20">
              <CheckCircle className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-400">{stats.active}</p>
              <p className="text-xs text-gray-400">Ativos</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gray-500/20">
              <Layers className="h-5 w-5 text-gray-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-400">{stats.draft}</p>
              <p className="text-xs text-gray-400">Rascunhos</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <Pause className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-400">{stats.paused}</p>
              <p className="text-xs text-gray-400">Pausados</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Zap className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-400">{stats.totalExecutions}</p>
              <p className="text-xs text-gray-400">Execuções</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/20">
              <Activity className="h-5 w-5 text-cyan-400 animate-pulse" />
            </div>
            <div>
              <p className="text-2xl font-bold text-cyan-400">{stats.runningNow}</p>
              <p className="text-xs text-gray-400">Executando</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/20">
              <AlertTriangle className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-400">{stats.failedToday}</p>
              <p className="text-xs text-gray-400">Falhas Hoje</p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="flows" className="space-y-6">
        <TabsList className="bg-white/5 border border-white/10 p-1">
          <TabsTrigger value="flows" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
            <Workflow className="h-4 w-4 mr-2" />
            Todos os Flows
          </TabsTrigger>
          <TabsTrigger value="monitor" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
            <Activity className="h-4 w-4 mr-2" />
            Monitor
          </TabsTrigger>
          <TabsTrigger value="analytics" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* All Flows Tab */}
        <TabsContent value="flows" className="mt-0">
          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar flows..."
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36 bg-white/5 border-white/10 text-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Status</SelectItem>
                <SelectItem value="active">Ativos</SelectItem>
                <SelectItem value="draft">Rascunhos</SelectItem>
                <SelectItem value="paused">Pausados</SelectItem>
                <SelectItem value="archived">Arquivados</SelectItem>
              </SelectContent>
            </Select>
            <Select value={artistFilter} onValueChange={setArtistFilter}>
              <SelectTrigger className="w-44 bg-white/5 border-white/10 text-white">
                <SelectValue placeholder="Artista" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Artistas</SelectItem>
                {artists.map(a => (
                  <SelectItem key={a.email} value={a.email}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Flows Grid */}
          {loadingFlows ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-40 bg-white/5 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : filteredFlows.length === 0 ? (
            <GlassCard padding="lg" className="text-center">
              <Workflow className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Nenhum flow encontrado</h3>
              <p className="text-gray-500 mb-4">Crie seu primeiro flow ou ajuste os filtros</p>
              <JButton onClick={() => setShowNewFlow(true)} glow>
                <Plus className="w-4 h-4 mr-1" />
                Criar Flow
              </JButton>
            </GlassCard>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFlows.map((flow) => {
                const status = statusConfig[flow.status] || statusConfig.draft;
                const recentExecs = executions.filter(e => e.flow_id === flow.id).slice(0, 3);
                const lastExec = recentExecs[0];

                return (
                  <GlassCard
                    key={flow.id}
                    padding="lg"
                    hover
                    glow
                    glowColor="purple"
                    className="cursor-pointer group"
                    onClick={() => setSelectedFlow(flow)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-white group-hover:text-purple-400 transition-colors truncate">
                          {flow.title || 'Sem título'}
                        </h3>
                        <p className="text-sm text-gray-400 mt-1 line-clamp-2">
                          {flow.description || "Sem descrição"}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <button className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                            <MoreHorizontal className="h-4 w-4 text-gray-500" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFlow(flow);
                          }}>
                            <Eye className="w-4 h-4 mr-2 text-blue-400" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(flow.id, 'active');
                          }}>
                            <Play className="w-4 h-4 mr-2 text-emerald-400" />
                            Ativar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(flow.id, 'paused');
                          }}>
                            <Pause className="w-4 h-4 mr-2 text-amber-400" />
                            Pausar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteFlow(flow.id);
                          }} className="text-red-400">
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Artist */}
                    <div className="flex items-center gap-2 mb-3">
                      <Users className="h-3 w-3 text-gray-500" />
                      <span className="text-xs text-gray-400">{getArtistName(flow.created_by)}</span>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                      <span className="flex items-center gap-1">
                        <Layers className="h-3 w-3" />
                        {flow.nodes?.length || 0} nós
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {moment(flow.updated_date).fromNow()}
                      </span>
                    </div>

                    {/* Last execution */}
                    {lastExec && (
                      <div className={cn(
                        "text-xs p-2 rounded-lg border mb-3",
                        lastExec.status === 'completed' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                        lastExec.status === 'failed' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                        'bg-blue-500/10 border-blue-500/20 text-blue-400'
                      )}>
                        Última: {lastExec.status === 'completed' ? '✓' : lastExec.status === 'failed' ? '✗' : '⟳'} {moment(lastExec.created_date).fromNow()}
                      </div>
                    )}

                    {/* Status badge */}
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                      <JBadge 
                        variant={flow.status === 'active' ? 'success' : flow.status === 'paused' ? 'warning' : 'secondary'} 
                        size="sm"
                      >
                        {status.label}
                      </JBadge>
                      <span className="text-xs text-gray-500">
                        {recentExecs.length} execuções
                      </span>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Monitor Tab */}
        <TabsContent value="monitor" className="mt-0">
          <FlowMonitor flows={allFlows} />
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-0">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Top Flows by Execution */}
            <GlassCard>
              <div className="p-4 border-b border-white/10">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-400" />
                  Flows Mais Executados
                </h3>
              </div>
              <div className="p-4 space-y-3">
                {allFlows
                  .map(flow => ({
                    ...flow,
                    execCount: executions.filter(e => e.flow_id === flow.id).length
                  }))
                  .sort((a, b) => b.execCount - a.execCount)
                  .slice(0, 5)
                  .map((flow, idx) => (
                    <div key={flow.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center text-xs text-purple-400 font-bold">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-white">{flow.title}</p>
                          <p className="text-xs text-gray-500">{getArtistName(flow.created_by)}</p>
                        </div>
                      </div>
                      <JBadge variant="info" size="sm">{flow.execCount} exec</JBadge>
                    </div>
                  ))
                }
                {allFlows.length === 0 && (
                  <p className="text-center text-gray-500 py-4">Sem dados</p>
                )}
              </div>
            </GlassCard>

            {/* Recent Failures */}
            <GlassCard>
              <div className="p-4 border-b border-white/10">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                  Falhas Recentes
                </h3>
              </div>
              <div className="p-4 space-y-3">
                {executions
                  .filter(e => e.status === 'failed')
                  .slice(0, 5)
                  .map(exec => (
                    <div key={exec.id} className="flex items-center justify-between p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                      <div>
                        <p className="text-sm font-medium text-white">{exec.flow_title || 'Flow desconhecido'}</p>
                        <p className="text-xs text-gray-500">{moment(exec.created_date).fromNow()}</p>
                      </div>
                      <XCircle className="h-4 w-4 text-red-400" />
                    </div>
                  ))
                }
                {executions.filter(e => e.status === 'failed').length === 0 && (
                  <p className="text-center text-gray-500 py-4">Nenhuma falha recente 🎉</p>
                )}
              </div>
            </GlassCard>

            {/* Flows by Artist */}
            <GlassCard>
              <div className="p-4 border-b border-white/10">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-400" />
                  Flows por Artista
                </h3>
              </div>
              <div className="p-4 space-y-3">
                {artists
                  .map(artist => ({
                    ...artist,
                    flowCount: allFlows.filter(f => f.created_by === artist.email).length
                  }))
                  .sort((a, b) => b.flowCount - a.flowCount)
                  .slice(0, 5)
                  .map(artist => (
                    <div key={artist.email} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <span className="text-sm text-white">{artist.name}</span>
                      <JBadge variant="secondary" size="sm">{artist.flowCount} flows</JBadge>
                    </div>
                  ))
                }
                {artists.length === 0 && (
                  <p className="text-center text-gray-500 py-4">Sem artistas com flows</p>
                )}
              </div>
            </GlassCard>

            {/* Execution Timeline */}
            <GlassCard>
              <div className="p-4 border-b border-white/10">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-cyan-400" />
                  Atividade (Últimos 7 dias)
                </h3>
              </div>
              <div className="p-4">
                <div className="flex items-end justify-between h-32 gap-2">
                  {Array.from({ length: 7 }).map((_, i) => {
                    const date = moment().subtract(6 - i, 'days');
                    const count = executions.filter(e => 
                      moment(e.created_date).isSame(date, 'day')
                    ).length;
                    const maxCount = Math.max(1, ...Array.from({ length: 7 }).map((_, j) => 
                      executions.filter(e => moment(e.created_date).isSame(moment().subtract(6 - j, 'days'), 'day')).length
                    ));
                    const height = (count / maxCount) * 100;

                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div 
                          className="w-full bg-purple-500/50 rounded-t transition-all"
                          style={{ height: `${Math.max(4, height)}%` }}
                        />
                        <span className="text-[10px] text-gray-500">{date.format('ddd')}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </GlassCard>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Flow Dialog */}
      <Dialog open={showNewFlow} onOpenChange={setShowNewFlow}>
        <DialogContent className="bg-gray-900 border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Workflow className="w-5 h-5 text-purple-400" />
              Criar Novo Flow
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label className="text-gray-400">Título</Label>
              <Input
                placeholder="Meu workflow incrível"
                value={newFlow.title}
                onChange={(e) => setNewFlow({ ...newFlow, title: e.target.value })}
                className="bg-white/5 border-white/10 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-gray-400">Descrição</Label>
              <Textarea
                placeholder="Para que serve este flow?"
                value={newFlow.description}
                onChange={(e) => setNewFlow({ ...newFlow, description: e.target.value })}
                className="bg-white/5 border-white/10 text-white mt-1"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <JButton variant="ghost" onClick={() => setShowNewFlow(false)}>
                Cancelar
              </JButton>
              <JButton 
                onClick={handleCreateFlow} 
                disabled={!newFlow.title || createFlowMutation.isPending} 
                glow
              >
                {createFlowMutation.isPending ? 'Criando...' : 'Criar Flow'}
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Flow Details Modal (optional quick view) */}
      <Dialog open={showFlowDetails} onOpenChange={setShowFlowDetails}>
        <DialogContent className="bg-gray-900 border-gray-800 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-3">
              <Workflow className="h-5 w-5 text-purple-400" />
              {selectedFlow?.title || 'Detalhes do Flow'}
            </DialogTitle>
          </DialogHeader>
          {selectedFlow && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-white/5">
                  <p className="text-xs text-gray-500 mb-1">Artista</p>
                  <p className="text-sm text-white">{getArtistName(selectedFlow.created_by)}</p>
                </div>
                <div className="p-3 rounded-lg bg-white/5">
                  <p className="text-xs text-gray-500 mb-1">Status</p>
                  <JBadge variant={selectedFlow.status === 'active' ? 'success' : 'secondary'} size="sm">
                    {statusConfig[selectedFlow.status]?.label || 'Rascunho'}
                  </JBadge>
                </div>
                <div className="p-3 rounded-lg bg-white/5">
                  <p className="text-xs text-gray-500 mb-1">Nós</p>
                  <p className="text-sm text-white">{selectedFlow.nodes?.length || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-white/5">
                  <p className="text-xs text-gray-500 mb-1">Conexões</p>
                  <p className="text-sm text-white">{selectedFlow.edges?.length || 0}</p>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/10">
                <JButton 
                  variant="secondary" 
                  className="flex-1"
                  onClick={() => {
                    setShowFlowDetails(false);
                    // Will trigger full canvas view
                  }}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Abrir Editor
                </JButton>
                <JButton 
                  variant="danger" 
                  onClick={() => handleDeleteFlow(selectedFlow.id)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </JButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
};

export default AdminPlanner;