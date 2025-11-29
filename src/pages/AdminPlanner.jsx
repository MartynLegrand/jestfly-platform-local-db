import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Layers, Activity, Play, Pause, AlertTriangle, CheckCircle2,
  Clock, Users, Zap, BarChart3, Eye, Trash2, RotateCcw,
  Filter, Search, MoreHorizontal, Plus, ArrowLeft, Workflow,
  XCircle, TrendingUp, Calendar, Download, RefreshCw
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import moment from "moment";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import PlannerCanvas from "@/components/planner/PlannerCanvas";
import FlowMonitor from "@/components/planner/FlowMonitor";

export default function AdminPlanner() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [artistFilter, setArtistFilter] = useState('all');
  const [showNewFlow, setShowNewFlow] = useState(false);
  const [newFlow, setNewFlow] = useState({ title: '', description: '' });
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [user, setUser] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Buscar todos os flows da plataforma
  const { data: allFlows = [], isLoading: loadingFlows } = useQuery({
    queryKey: ['admin-all-flows'],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 200),
  });

  // Buscar execuções recentes
  const { data: recentExecutions = [] } = useQuery({
    queryKey: ['admin-flow-executions'],
    queryFn: () => base44.entities.FlowExecution.list('-created_date', 100),
    refetchInterval: 15000,
  });

  // Buscar profiles para nomes
  const { data: profiles = [] } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: () => base44.entities.Profile.list('-created_date', 500),
  });

  // Unique artists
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
    totalExecutions: recentExecutions.length,
    runningNow: recentExecutions.filter(e => e.status === 'running').length,
    failedToday: recentExecutions.filter(e => 
      e.status === 'failed' && 
      moment(e.created_date).isSame(moment(), 'day')
    ).length,
  }), [allFlows, recentExecutions]);

  // Create flow mutation
  const createFlowMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerFlow.create(data),
    onSuccess: (newFlow) => {
      queryClient.invalidateQueries(['admin-all-flows']);
      setShowNewFlow(false);
      setNewFlow({ title: '', description: '' });
      setSelectedFlow(newFlow);
      toast.success('Flow criado!');
    },
  });

  // Delete flow mutation
  const deleteFlowMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerFlow.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-all-flows']);
      toast.success('Flow excluído');
    },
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

  const getArtistName = (email) => {
    const profile = profiles.find(p => p.created_by === email);
    return profile?.display_name || email?.split('@')[0] || 'Desconhecido';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'draft': return 'secondary';
      case 'paused': return 'warning';
      case 'failed': return 'danger';
      default: return 'secondary';
    }
  };

  // Full workspace view when flow is selected
  if (selectedFlow) {
    return (
      <div className="h-screen flex flex-col bg-[#050509] overflow-hidden">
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
                {selectedFlow.status || 'draft'}
              </JBadge>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-hidden">
          <PlannerCanvas flow={selectedFlow} onSave={() => setSelectedFlow(null)} />
        </div>
      </div>
    );
  }

  return (
    <PageShell 
      title="Admin Planner" 
      subtitle="Monitore e gerencie todos os flows da plataforma"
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
          <JButton glow onClick={() => setShowNewFlow(true)}>
            <Plus className="w-4 h-4 mr-2" />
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
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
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
              <p className="text-gray-500 mb-4">Crie um novo flow ou ajuste os filtros</p>
              <JButton onClick={() => setShowNewFlow(true)} glow>
                <Plus className="w-4 h-4 mr-2" />
                Criar Flow
              </JButton>
            </GlassCard>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFlows.map(flow => (
                <GlassCard 
                  key={flow.id} 
                  hover 
                  glow
                  glowColor="purple"
                  className="p-4 cursor-pointer group"
                  onClick={() => setSelectedFlow(flow)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-white truncate group-hover:text-purple-400 transition-colors">
                        {flow.title}
                      </h4>
                      <p className="text-xs text-gray-500 truncate">{flow.description || 'Sem descrição'}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <button className="p-1 hover:bg-white/10 rounded">
                          <MoreHorizontal className="w-4 h-4 text-gray-500" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                        <DropdownMenuItem 
                          className="text-gray-300"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFlow(flow);
                          }}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Excluir este flow?')) {
                              deleteFlowMutation.mutate(flow.id);
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-3 h-3 text-gray-600" />
                    <span className="text-xs text-gray-500">{getArtistName(flow.created_by)}</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                    <Layers className="w-3 h-3" />
                    <span>{flow.nodes?.length || 0} nodes</span>
                    <span className="w-1 h-1 bg-gray-600 rounded-full" />
                    <Clock className="w-3 h-3" />
                    <span>{moment(flow.updated_date).fromNow()}</span>
                  </div>

                  <JBadge variant={getStatusColor(flow.status)} size="sm">
                    {flow.status || 'draft'}
                  </JBadge>
                </GlassCard>
              ))}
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
            {/* Top Flows */}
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
                    execCount: recentExecutions.filter(e => e.flow_id === flow.id).length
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
                {recentExecutions
                  .filter(e => e.status === 'failed')
                  .slice(0, 5)
                  .map(exec => (
                    <div key={exec.id} className="flex items-center justify-between p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                      <div>
                        <p className="text-sm font-medium text-white">{exec.flow_title || 'Flow'}</p>
                        <p className="text-xs text-gray-500">{moment(exec.created_date).fromNow()}</p>
                      </div>
                      <XCircle className="h-4 w-4 text-red-400" />
                    </div>
                  ))
                }
                {recentExecutions.filter(e => e.status === 'failed').length === 0 && (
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

            {/* Activity Timeline */}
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
                    const count = recentExecutions.filter(e => 
                      moment(e.created_date).isSame(date, 'day')
                    ).length;
                    const maxCount = Math.max(1, ...Array.from({ length: 7 }).map((_, j) => 
                      recentExecutions.filter(e => moment(e.created_date).isSame(moment().subtract(6 - j, 'days'), 'day')).length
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
    </PageShell>
  );
}