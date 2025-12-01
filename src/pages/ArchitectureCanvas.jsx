import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Layers, Plus, BarChart3, RefreshCw, Download, Settings,
  Box, Database, Monitor, Server, Globe, Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import ArchitectureCanvasComponent from "@/components/architecture/ArchitectureCanvas";
import { architectureService, NODE_TYPE_CONFIG, STATUS_CONFIG } from "@/components/architecture/ArchitectureService";
import ArchitectureNodeForm from "@/components/architecture/ArchitectureNodeForm";

export default function ArchitectureCanvasPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingNode, setEditingNode] = useState(null);
  const [activeTab, setActiveTab] = useState('canvas');

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['architecture-stats'],
    queryFn: () => architectureService.getArchitectureStats(),
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return architectureService.createNode(data, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-nodes']);
      setShowForm(false);
      setEditingNode(null);
      toast.success('Node criado');
    }
  });

  // Sync from roadmap mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      const user = await base44.auth.me();
      const roadmapItems = await base44.entities.RoadmapItem.filter({ record_status: 'active' }, '-created_date', 200);
      
      let synced = 0;
      for (const item of roadmapItems) {
        if (item.item_type === 'stage' || item.item_type === 'roadmap') {
          await architectureService.syncNodeFromRoadmapItem(item, user?.email);
          synced++;
        }
      }
      return synced;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries(['architecture-nodes']);
      toast.success(`${count} nodes sincronizados do roadmap`);
    }
  });

  // Recalculate all progress
  const recalculateMutation = useMutation({
    mutationFn: () => architectureService.recalculateAllNodes(),
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-nodes']);
      toast.success('Progresso recalculado');
    }
  });

  const handleSave = (data) => {
    if (editingNode) {
      // Update logic would go here
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <PageShell
      title="Canvas de Arquitetura"
      subtitle="Mapa visual completo do sistema"
      maxWidth="full"
      actions={
        <div className="flex items-center gap-2">
          <JButton 
            variant="secondary" 
            size="sm" 
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
          >
            <RefreshCw className={cn("w-4 h-4 mr-1", syncMutation.isPending && "animate-spin")} />
            Sincronizar Roadmap
          </JButton>
          <JButton 
            variant="secondary" 
            size="sm" 
            onClick={() => recalculateMutation.mutate()}
            disabled={recalculateMutation.isPending}
          >
            <BarChart3 className="w-4 h-4 mr-1" />
            Recalcular
          </JButton>
          <JButton onClick={() => { setEditingNode(null); setShowForm(true); }}>
            <Plus className="w-4 h-4 mr-1" /> Novo Node
          </JButton>
        </div>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <TabsList className="bg-gray-800/50">
            <TabsTrigger value="canvas">Canvas Visual</TabsTrigger>
            <TabsTrigger value="stats">Estatisticas</TabsTrigger>
          </TabsList>

          <Link to={createPageUrl('Roadmap')}>
            <JButton variant="ghost" size="sm">
              Ver Roadmap
            </JButton>
          </Link>
        </div>

        {/* Canvas Tab */}
        <TabsContent value="canvas" className="flex-1 mt-0 -mx-6 -mb-6">
          <div className="h-[calc(100vh-200px)]">
            <ArchitectureCanvasComponent />
          </div>
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats" className="mt-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <GlassCard padding="sm">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/20">
                  <Box className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats?.totalNodes || 0}</p>
                  <p className="text-xs text-gray-500">Nodes</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="sm">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/20">
                  <Layers className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats?.totalEdges || 0}</p>
                  <p className="text-xs text-gray-500">Conexoes</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="sm">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/20">
                  <BarChart3 className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-emerald-400">{stats?.averageCompletion || 0}%</p>
                  <p className="text-xs text-gray-500">Progresso Medio</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="sm">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/20">
                  <Server className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats?.activeNodes || 0}</p>
                  <p className="text-xs text-gray-500">Ativos</p>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* By Type */}
          <div className="grid md:grid-cols-2 gap-6">
            <GlassCard>
              <h3 className="text-sm font-medium text-white mb-4">Por Tipo</h3>
              <div className="space-y-2">
                {stats?.byType && Object.entries(stats.byType).map(([type, count]) => {
                  const config = NODE_TYPE_CONFIG[type] || NODE_TYPE_CONFIG.OTHER;
                  return (
                    <div key={type} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={cn("p-1 rounded", config.bgColor)}>
                          <Box className="w-3 h-3" style={{ color: config.color }} />
                        </div>
                        <span className="text-sm text-gray-400">{config.label}</span>
                      </div>
                      <span className="text-sm font-medium text-white">{count}</span>
                    </div>
                  );
                })}
              </div>
            </GlassCard>

            <GlassCard>
              <h3 className="text-sm font-medium text-white mb-4">Por Status</h3>
              <div className="space-y-2">
                {stats?.byStatus && Object.entries(stats.byStatus).map(([status, count]) => {
                  const config = STATUS_CONFIG[status] || STATUS_CONFIG.PLANEJADO;
                  return (
                    <div key={status} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: config.color }}
                        />
                        <span className="text-sm text-gray-400">{config.label}</span>
                      </div>
                      <span className="text-sm font-medium text-white">{count}</span>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="p-0 bg-transparent border-none max-w-lg">
          <ArchitectureNodeForm
            node={editingNode}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingNode(null); }}
            isLoading={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}