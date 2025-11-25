import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Layers, FileText, GitBranch, Play, Pause,
  MoreHorizontal, Calendar, Tag, Clock, ArrowLeft
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import JInput from "@/components/ui/JInput";
import { Textarea } from "@/components/ui/textarea";
import { SlideUp } from "@/components/ui/FadeIn";
import FlowCanvas from "@/components/planner/FlowCanvas";
import NoteEditor from "@/components/planner/NoteEditor";
import SimpleGraph from "@/components/planner/SimpleGraph";

const mockFlows = [
  { id: 1, title: "Album Release Plan", description: "Complete workflow for the new album release", status: "active", tags: ["music", "release"], updated_date: "2024-12-15", nodes: 12 },
  { id: 2, title: "NFT Collection Launch", description: "Step by step NFT drop process", status: "draft", tags: ["nft", "marketing"], updated_date: "2024-12-14", nodes: 8 },
  { id: 3, title: "Fan Engagement Campaign", description: "Quarterly engagement activities", status: "active", tags: ["community", "engagement"], updated_date: "2024-12-12", nodes: 15 },
];

const mockNotes = [
  { id: 1, title: "Song Ideas", content: "Collection of melodies and lyrics for the next album...", updated_date: "2024-12-15", tags: ["ideas", "music"] },
  { id: 2, title: "Marketing Strategy", content: "Q1 2025 marketing plan including social media...", updated_date: "2024-12-14", tags: ["marketing", "planning"] },
  { id: 3, title: "Collaboration Notes", content: "Potential artists to collaborate with...", updated_date: "2024-12-13", tags: ["collab"] },
];

const ArtistPlanner = () => {
  const [activeTab, setActiveTab] = useState("flows");
  const [showNewFlow, setShowNewFlow] = useState(false);
  const [showNewNote, setShowNewNote] = useState(false);
  const [newFlow, setNewFlow] = useState({ title: "", description: "" });
  const [newNote, setNewNote] = useState({ title: "", content: "" });
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [user, setUser] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: flows = mockFlows } = useQuery({
    queryKey: ['planner-flows'],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 20),
  });

  const createFlow = useMutation({
    mutationFn: (data) => base44.entities.PlannerFlow.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-flows']);
      setShowNewFlow(false);
      setNewFlow({ title: "", description: "" });
    }
  });

  const displayFlows = flows.length > 0 ? flows : mockFlows;

  return (
    <PageShell
      title="Planner"
      subtitle="Organize your creative workflow"
      actions={
        <div className="flex gap-2">
          <Dialog open={showNewNote} onOpenChange={setShowNewNote}>
            <DialogTrigger asChild>
              <JButton variant="outline">
                <FileText className="mr-2 h-4 w-4" />
                New Note
              </JButton>
            </DialogTrigger>
            <DialogContent className="bg-surface border-borderSubtle">
              <DialogHeader>
                <DialogTitle className="text-textPrimary">Create Note</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <JInput
                  label="Title"
                  placeholder="Note title"
                  value={newNote.title}
                  onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary">Content</label>
                  <Textarea
                    placeholder="Start writing..."
                    rows={6}
                    value={newNote.content}
                    onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                    className="bg-surface border-borderSubtle text-textPrimary"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <JButton variant="ghost" onClick={() => setShowNewNote(false)}>Cancel</JButton>
                  <JButton disabled={!newNote.title}>Create Note</JButton>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showNewFlow} onOpenChange={setShowNewFlow}>
            <DialogTrigger asChild>
              <JButton glow>
                <Plus className="mr-2 h-4 w-4" />
                New Flow
              </JButton>
            </DialogTrigger>
            <DialogContent className="bg-surface border-borderSubtle">
              <DialogHeader>
                <DialogTitle className="text-textPrimary">Create Flow</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <JInput
                  label="Title"
                  placeholder="Flow name"
                  value={newFlow.title}
                  onChange={(e) => setNewFlow({ ...newFlow, title: e.target.value })}
                />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary">Description</label>
                  <Textarea
                    placeholder="Describe your workflow..."
                    value={newFlow.description}
                    onChange={(e) => setNewFlow({ ...newFlow, description: e.target.value })}
                    className="bg-surface border-borderSubtle text-textPrimary"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <JButton variant="ghost" onClick={() => setShowNewFlow(false)}>Cancel</JButton>
                  <JButton 
                    onClick={() => createFlow.mutate({ ...newFlow, status: "draft", nodes: [], edges: [] })}
                    disabled={!newFlow.title}
                  >
                    Create Flow
                  </JButton>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="flows" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Layers className="h-4 w-4 mr-2" />
            Flows
          </TabsTrigger>
          <TabsTrigger value="notes" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <FileText className="h-4 w-4 mr-2" />
            Notes
          </TabsTrigger>
          <TabsTrigger value="graph" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <GitBranch className="h-4 w-4 mr-2" />
            Graph
          </TabsTrigger>
        </TabsList>

        <TabsContent value="flows">
          {selectedFlow ? (
            <div>
              <JButton 
                variant="ghost" 
                onClick={() => setSelectedFlow(null)}
                className="mb-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Flows
              </JButton>
              <FlowCanvas 
                flow={selectedFlow}
                onSave={(data) => {
                  console.log("Saving flow:", data);
                }}
              />
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayFlows.map((flow, idx) => (
                <SlideUp key={flow.id} delay={idx * 0.05}>
                  <JCard 
                    className="cursor-pointer group"
                    onClick={() => setSelectedFlow(flow)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-textPrimary group-hover:text-primary transition-colors">
                          {flow.title}
                        </h3>
                        <p className="text-sm text-textSecondary mt-1 line-clamp-2">
                          {flow.description}
                        </p>
                      </div>
                      <JButton variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                        <MoreHorizontal className="h-4 w-4" />
                      </JButton>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {flow.tags?.map(tag => (
                        <JBadge key={tag} variant="outline" size="sm">
                          <Tag className="h-3 w-3 mr-1" />
                          {tag}
                        </JBadge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-borderSubtle">
                      <div className="flex items-center gap-4 text-sm text-textSecondary">
                        <span className="flex items-center gap-1">
                          <Layers className="h-4 w-4" />
                          {flow.nodes?.length || 0} nodes
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {flow.updated_date}
                        </span>
                      </div>
                      <JBadge 
                        variant={flow.status === 'active' ? 'success' : 'secondary'} 
                        size="sm"
                      >
                        {flow.status}
                      </JBadge>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="notes">
          <NoteEditor artistId={user?.id} />
        </TabsContent>

        <TabsContent value="graph">
          <SimpleGraph />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
};

export default ArtistPlanner;