import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Layers, ArrowLeft, MoreHorizontal, 
  Clock, Tag, Trash2, Activity, Workflow, Sparkles
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import { XPService } from "@/components/services/XPService";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import PlannerWorkspace from "@/components/planner/PlannerWorkspace";
import FlowMonitor from "@/components/planner/FlowMonitor";

const ArtistPlanner = () => {
  const [showNewFlow, setShowNewFlow] = useState(false);
  const [newFlow, setNewFlow] = useState({ title: "", description: "" });
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [user, setUser] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: flows = [], isLoading } = useQuery({
    queryKey: ['planner-flows'],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 50),
  });

  const createFlow = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.PlannerFlow.create(data);
      await AuditService.logEntityCreate('PlannerFlow', result.id, data);
      
      // Award XP for creating flow
      if (user?.email) {
        await XPService.awardXP(user.email, 'explore_feature');
      }
      
      return result;
    },
    onSuccess: (newFlow) => {
      queryClient.invalidateQueries(['planner-flows']);
      setShowNewFlow(false);
      setNewFlow({ title: "", description: "" });
      setSelectedFlow(newFlow);
    }
  });

  const deleteFlow = useMutation({
    mutationFn: async (id) => {
      await base44.entities.PlannerFlow.delete(id);
      await AuditService.logEntityDelete('PlannerFlow', id);
    },
    onSuccess: () => queryClient.invalidateQueries(['planner-flows'])
  });

  const handleCreateFlow = () => {
    createFlow.mutate({
      title: newFlow.title, description: newFlow.description,
      artist_id: user?.id, nodes: [], edges: [], status: "draft"
    });
  };

  // Full workspace view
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
                <p className="text-xs text-gray-500">{selectedFlow.nodes?.length || 0} nodes</p>
              </div>
              <JBadge variant={selectedFlow.status === 'active' ? 'success' : 'secondary'} size="sm">
                {selectedFlow.status || 'draft'}
              </JBadge>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-hidden">
          <PlannerWorkspace flow={selectedFlow} onBack={() => setSelectedFlow(null)} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Layers}
          title="Planner"
          subtitle="Visual workflow builder - Like Miro meets Langflow"
          gradient="from-cyan-500/20 via-blue-500/10 to-transparent"
          iconColor="text-cyan-400"
          iconBg="bg-cyan-500/20"
          action={
            <JButton glow onClick={() => setShowNewFlow(true)}>
              <Plus className="w-4 h-4 mr-1" />New Flow
            </JButton>
          }
        />

        {/* Info Card */}
        <GlassCard padding="default" className="border-cyan-500/20">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white mb-1">Visual Flow Builder</h3>
              <p className="text-sm text-gray-400">
                Crie workflows visuais conectando notas, prompts de IA, itens da loja, airdrops, NFTs e mais.
                Clique duas vezes no canvas para adicionar nós, arraste para conectar.
              </p>
            </div>
          </div>
        </GlassCard>

        <Tabs defaultValue="flows">
          <TabsList className="bg-white/5 border border-white/10 p-1">
            <TabsTrigger value="flows" className="data-[state=active]:bg-cyan-500 data-[state=active]:text-white rounded-lg">
              <Layers className="h-4 w-4 mr-2" />Flows
            </TabsTrigger>
            <TabsTrigger value="monitor" className="data-[state=active]:bg-cyan-500 data-[state=active]:text-white rounded-lg">
              <Activity className="h-4 w-4 mr-2" />Monitor
            </TabsTrigger>
          </TabsList>

          <TabsContent value="flows" className="mt-6">
            {isLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-40 bg-white/5 animate-pulse rounded-xl" />
                ))}
              </div>
            ) : flows.length === 0 ? (
              <GlassCard padding="lg" className="text-center">
                <Layers className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Nenhum flow ainda</h3>
                <p className="text-gray-500 mb-4">Crie seu primeiro workflow visual</p>
                <JButton onClick={() => setShowNewFlow(true)} glow>
                  <Plus className="w-4 h-4 mr-1" />Create Flow
                </JButton>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {flows.map((flow) => (
                  <GlassCard
                    key={flow.id}
                    padding="lg"
                    hover
                    glow
                    glowColor="blue"
                    onClick={() => setSelectedFlow(flow)}
                    className="cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-white group-hover:text-cyan-400 transition-colors truncate">
                          {flow.title}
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
                          <DropdownMenuItem
                            className="text-red-400"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm('Excluir este flow?')) deleteFlow.mutate(flow.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {flow.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {flow.tags.map(tag => (
                          <JBadge key={tag} variant="outline" size="sm">
                            <Tag className="h-3 w-3 mr-1" />{tag}
                          </JBadge>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-white/10">
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Layers className="h-4 w-4" />
                          {flow.nodes?.length || 0} nodes
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {new Date(flow.updated_date).toLocaleDateString()}
                        </span>
                      </div>
                      <JBadge variant={flow.status === 'active' ? 'success' : 'secondary'} size="sm">
                        {flow.status || 'draft'}
                      </JBadge>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="monitor" className="mt-6">
            <FlowMonitor flows={flows} />
          </TabsContent>
        </Tabs>

        {/* Create Dialog */}
        <Dialog open={showNewFlow} onOpenChange={setShowNewFlow}>
          <DialogContent className="bg-gray-900 border-gray-800">
            <DialogHeader>
              <DialogTitle className="text-white">Create New Flow</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label className="text-gray-400">Título</Label>
                <Input
                  placeholder="My awesome workflow"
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
                <JButton variant="ghost" onClick={() => setShowNewFlow(false)}>Cancel</JButton>
                <JButton onClick={handleCreateFlow} disabled={!newFlow.title || createFlow.isPending} glow>
                  Create Flow
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default ArtistPlanner;