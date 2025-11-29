import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Layers, Activity, Play, Pause, AlertTriangle, CheckCircle2,
  Clock, Users, Zap, BarChart3, Eye, Trash2, RotateCcw,
  Filter, Search, MoreHorizontal
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import LoadingState from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";

export default function AdminPlanner() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Buscar todos os flows da plataforma
  const { data: allFlows = [], isLoading: loadingFlows } = useQuery({
    queryKey: ['admin-all-flows'],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 100),
  });

  // Buscar execuções recentes
  const { data: recentExecutions = [], isLoading: loadingExecutions } = useQuery({
    queryKey: ['admin-flow-executions'],
    queryFn: () => base44.entities.FlowExecution.list('-started_at', 50),
  });

  // Buscar alertas de flows
  const { data: alerts = [] } = useQuery({
    queryKey: ['flow-alerts'],
    queryFn: () => base44.entities.FlowAlert.filter({ is_resolved: false }, '-created_date'),
  });

  // Estatísticas
  const stats = {
    totalFlows: allFlows.length,
    activeFlows: allFlows.filter(f => f.status === 'active').length,
    totalExecutions: recentExecutions.length,
    successfulExecutions: recentExecutions.filter(e => e.status === 'completed').length,
    failedExecutions: recentExecutions.filter(e => e.status === 'failed').length,
    pendingAlerts: alerts.length,
  };

  // Filtrar flows
  const filteredFlows = allFlows.filter(flow => {
    const matchesSearch = !searchQuery || 
      flow.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flow.created_by?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || flow.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Agrupar flows por artista
  const flowsByArtist = filteredFlows.reduce((acc, flow) => {
    const artist = flow.artist_id || flow.created_by || 'Sistema';
    if (!acc[artist]) acc[artist] = [];
    acc[artist].push(flow);
    return acc;
  }, {});

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'draft': return 'secondary';
      case 'paused': return 'warning';
      case 'failed': return 'danger';
      default: return 'secondary';
    }
  };

  return (
    <PageShell 
      title="Admin Planner" 
      subtitle="Monitore e gerencie todos os flows da plataforma"
    >
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <GlassCard padding="sm" className="text-center">
          <Layers className="w-6 h-6 text-purple-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{stats.totalFlows}</p>
          <p className="text-xs text-gray-500">Total Flows</p>
        </GlassCard>
        <GlassCard padding="sm" className="text-center">
          <Zap className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-emerald-400">{stats.activeFlows}</p>
          <p className="text-xs text-gray-500">Ativos</p>
        </GlassCard>
        <GlassCard padding="sm" className="text-center">
          <Play className="w-6 h-6 text-blue-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-white">{stats.totalExecutions}</p>
          <p className="text-xs text-gray-500">Execuções</p>
        </GlassCard>
        <GlassCard padding="sm" className="text-center">
          <CheckCircle2 className="w-6 h-6 text-green-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-green-400">{stats.successfulExecutions}</p>
          <p className="text-xs text-gray-500">Sucesso</p>
        </GlassCard>
        <GlassCard padding="sm" className="text-center">
          <AlertTriangle className="w-6 h-6 text-red-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-red-400">{stats.failedExecutions}</p>
          <p className="text-xs text-gray-500">Falhas</p>
        </GlassCard>
        <GlassCard padding="sm" className="text-center">
          <Activity className="w-6 h-6 text-amber-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-amber-400">{stats.pendingAlerts}</p>
          <p className="text-xs text-gray-500">Alertas</p>
        </GlassCard>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="flows" className="space-y-6">
        <TabsList className="bg-white/5 border border-white/10 p-1">
          <TabsTrigger value="flows" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
            <Layers className="w-4 h-4 mr-2" />
            Todos os Flows
          </TabsTrigger>
          <TabsTrigger value="executions" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
            <Activity className="w-4 h-4 mr-2" />
            Execuções
          </TabsTrigger>
          <TabsTrigger value="alerts" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Alertas ({stats.pendingAlerts})
          </TabsTrigger>
          <TabsTrigger value="analytics" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* Flows Tab */}
        <TabsContent value="flows">
          {/* Toolbar */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome ou artista..."
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
            <div className="flex gap-2">
              {['all', 'active', 'draft', 'paused'].map(status => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    statusFilter === status
                      ? "bg-purple-500 text-white"
                      : "bg-white/5 text-gray-400 hover:bg-white/10"
                  )}
                >
                  {status === 'all' ? 'Todos' : status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {loadingFlows ? (
            <LoadingState message="Carregando flows..." />
          ) : filteredFlows.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Nenhum flow encontrado"
              description="Tente uma busca diferente"
            />
          ) : (
            <div className="space-y-6">
              {Object.entries(flowsByArtist).map(([artist, flows]) => (
                <div key={artist}>
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-400">{artist}</h3>
                    <JBadge variant="secondary" size="sm">{flows.length}</JBadge>
                  </div>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {flows.map(flow => (
                      <GlassCard key={flow.id} hover className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-white truncate">{flow.title}</h4>
                            <p className="text-xs text-gray-500 truncate">{flow.description || 'Sem descrição'}</p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="p-1 hover:bg-white/10 rounded">
                                <MoreHorizontal className="w-4 h-4 text-gray-500" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                              <DropdownMenuItem className="text-gray-300">
                                <Eye className="w-4 h-4 mr-2" />
                                Visualizar
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-gray-300">
                                <Pause className="w-4 h-4 mr-2" />
                                Pausar
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-400">
                                <Trash2 className="w-4 h-4 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                          <Layers className="w-3 h-3" />
                          <span>{flow.nodes?.length || 0} nodes</span>
                          <span className="w-1 h-1 bg-gray-600 rounded-full" />
                          <Clock className="w-3 h-3" />
                          <span>{new Date(flow.updated_date).toLocaleDateString()}</span>
                        </div>

                        <JBadge variant={getStatusColor(flow.status)} size="sm">
                          {flow.status || 'draft'}
                        </JBadge>
                      </GlassCard>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Executions Tab */}
        <TabsContent value="executions">
          {loadingExecutions ? (
            <LoadingState message="Carregando execuções..." />
          ) : recentExecutions.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="Nenhuma execução"
              description="Ainda não há execuções registradas"
            />
          ) : (
            <div className="space-y-3">
              {recentExecutions.map(exec => (
                <GlassCard key={exec.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center",
                        exec.status === 'completed' ? "bg-green-500/20" :
                        exec.status === 'failed' ? "bg-red-500/20" :
                        exec.status === 'running' ? "bg-blue-500/20" : "bg-gray-500/20"
                      )}>
                        {exec.status === 'completed' ? (
                          <CheckCircle2 className="w-5 h-5 text-green-400" />
                        ) : exec.status === 'failed' ? (
                          <AlertTriangle className="w-5 h-5 text-red-400" />
                        ) : exec.status === 'running' ? (
                          <Activity className="w-5 h-5 text-blue-400 animate-pulse" />
                        ) : (
                          <Clock className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-medium text-white">{exec.flow_name || 'Flow'}</h4>
                        <p className="text-xs text-gray-500">
                          {exec.nodes_executed}/{exec.total_nodes} nodes • 
                          {new Date(exec.started_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <JBadge variant={
                        exec.status === 'completed' ? 'success' :
                        exec.status === 'failed' ? 'danger' :
                        exec.status === 'running' ? 'info' : 'secondary'
                      }>
                        {exec.status}
                      </JBadge>
                      {exec.status === 'failed' && (
                        <JButton variant="ghost" size="sm">
                          <RotateCcw className="w-4 h-4" />
                        </JButton>
                      )}
                    </div>
                  </div>
                  
                  {exec.error_message && (
                    <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                      <p className="text-xs text-red-400">{exec.error_message}</p>
                    </div>
                  )}
                </GlassCard>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts">
          {alerts.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Sem alertas"
              description="Todos os flows estão funcionando normalmente"
            />
          ) : (
            <div className="space-y-3">
              {alerts.map(alert => (
                <GlassCard key={alert.id} className="p-4 border-l-4 border-amber-500">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                        <h4 className="font-medium text-white">{alert.title}</h4>
                      </div>
                      <p className="text-sm text-gray-400">{alert.message}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        Flow: {alert.flow_name} • {new Date(alert.created_date).toLocaleString()}
                      </p>
                    </div>
                    <JButton variant="secondary" size="sm">
                      Resolver
                    </JButton>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics">
          <GlassCard className="p-8 text-center">
            <BarChart3 className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Analytics em Desenvolvimento</h3>
            <p className="text-gray-500">
              Gráficos detalhados de performance, uso e tendências em breve.
            </p>
          </GlassCard>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}