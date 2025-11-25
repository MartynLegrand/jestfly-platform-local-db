import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Layers, FileText, ArrowLeft, MoreHorizontal, 
  Clock, Tag, Trash2, Edit2
} from "lucide-react";
import PageShell from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JInput from "@/components/ui/JInput";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { SlideUp } from "@/components/ui/FadeIn";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import PlannerCanvas from "@/components/planner/PlannerCanvas";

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
    mutationFn: (data) => base44.entities.PlannerFlow.create(data),
    onSuccess: (newFlow) => {
      queryClient.invalidateQueries(['planner-flows']);
      setShowNewFlow(false);
      setNewFlow({ title: "", description: "" });
      setSelectedFlow(newFlow);
    }
  });

  const deleteFlow = useMutation({
    mutationFn: (id) => base44.entities.PlannerFlow.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-flows']);
    }
  });

  const handleCreateFlow = () => {
    createFlow.mutate({
      title: newFlow.title,
      description: newFlow.description,
      artist_id: user?.id,
      nodes: [],
      edges: [],
      status: "draft"
    });
  };

  // Full canvas view when flow selected
  if (selectedFlow) {
    return (
      <div className="h-screen flex flex-col bg-background">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-borderSubtle bg-surface">
          <div className="flex items-center gap-4">
            <JButton 
              variant="ghost" 
              size="sm"
              onClick={() => setSelectedFlow(null)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </JButton>
            <div>
              <h1 className="text-lg font-semibold text-textPrimary">{selectedFlow.title}</h1>
              <p className="text-sm text-textSecondary">{selectedFlow.description || "Visual flow editor"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <JBadge variant={selectedFlow.status === 'active' ? 'success' : 'secondary'}>
              {selectedFlow.status || 'draft'}
            </JBadge>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 p-4">
          <PlannerCanvas 
            flow={selectedFlow}
            onSave={(data) => {
              base44.entities.PlannerFlow.update(selectedFlow.id, data);
            }}
          />
        </div>
      </div>
    );
  }

  // Flow list view
  return (
    <PageShell
      title="Planner"
      subtitle="Visual workflow builder - like Miro meets Langflow"
      actions={
        <JButton glow onClick={() => setShowNewFlow(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Flow
        </JButton>
      }
    >
      {/* Info card */}
      <SlideUp>
        <JCard variant="glass" className="mb-6 p-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-primary/20">
              <Layers className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-textPrimary mb-1">Visual Flow Builder</h3>
              <p className="text-sm text-textSecondary">
                Create visual workflows connecting notes, AI prompts, store items, airdrops, NFTs and more. 
                Double-click on canvas to add nodes, drag to connect them, and configure everything visually.
              </p>
            </div>
          </div>
        </JCard>
      </SlideUp>

      {/* Flows grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="h-40 bg-surface animate-pulse rounded-xl" />
          ))}
        </div>
      ) : flows.length === 0 ? (
        <JCard className="text-center py-16">
          <Layers className="w-12 h-12 text-textSecondary mx-auto mb-4 opacity-50" />
          <h3 className="font-semibold text-textPrimary mb-2">No flows yet</h3>
          <p className="text-textSecondary mb-4">Create your first visual workflow to get started</p>
          <JButton onClick={() => setShowNewFlow(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Flow
          </JButton>
        </JCard>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flows.map((flow, idx) => (
            <SlideUp key={flow.id} delay={idx * 0.05}>
              <JCard 
                className="cursor-pointer group relative"
                onClick={() => setSelectedFlow(flow)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-textPrimary group-hover:text-primary transition-colors truncate">
                      {flow.title}
                    </h3>
                    <p className="text-sm text-textSecondary mt-1 line-clamp-2">
                      {flow.description || "No description"}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <button className="p-1 hover:bg-surfaceAlt rounded-lg transition-colors">
                        <MoreHorizontal className="h-4 w-4 text-textSecondary" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
                      <DropdownMenuItem 
                        className="text-red-400"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this flow?')) {
                            deleteFlow.mutate(flow.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {flow.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {flow.tags.map(tag => (
                      <JBadge key={tag} variant="outline" size="sm">
                        <Tag className="h-3 w-3 mr-1" />
                        {tag}
                      </JBadge>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-borderSubtle">
                  <div className="flex items-center gap-4 text-sm text-textSecondary">
                    <span className="flex items-center gap-1">
                      <Layers className="h-4 w-4" />
                      {flow.nodes?.length || 0} nodes
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {new Date(flow.updated_date).toLocaleDateString()}
                    </span>
                  </div>
                  <JBadge 
                    variant={flow.status === 'active' ? 'success' : 'secondary'} 
                    size="sm"
                  >
                    {flow.status || 'draft'}
                  </JBadge>
                </div>
              </JCard>
            </SlideUp>
          ))}
        </div>
      )}

      {/* Create flow dialog */}
      <Dialog open={showNewFlow} onOpenChange={setShowNewFlow}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="text-textPrimary">Create New Flow</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <JInput
              label="Title"
              placeholder="My awesome workflow"
              value={newFlow.title}
              onChange={(e) => setNewFlow({ ...newFlow, title: e.target.value })}
            />
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-textSecondary">Description</label>
              <Textarea
                placeholder="What is this flow for?"
                value={newFlow.description}
                onChange={(e) => setNewFlow({ ...newFlow, description: e.target.value })}
                className="bg-surface border-borderSubtle text-textPrimary"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <JButton variant="ghost" onClick={() => setShowNewFlow(false)}>Cancel</JButton>
              <JButton 
                onClick={handleCreateFlow}
                disabled={!newFlow.title || createFlow.isPending}
              >
                Create Flow
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
};

export default ArtistPlanner;