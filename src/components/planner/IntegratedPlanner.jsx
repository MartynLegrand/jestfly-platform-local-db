import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  FileText, Layers, Plus, X, Menu, ChevronLeft, ChevronRight,
  PanelLeftClose, PanelLeftOpen, Settings, Maximize2, Minimize2,
  FolderOpen, Save, Play, MoreHorizontal, Trash2, Edit3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { FileTreePanel, MarkdownEditor } from './ObsidianNotes';
import PlannerCanvas from './PlannerCanvas';
import NodeSidebar, { NODE_CATEGORIES } from './NodeSidebar';

// ============ FLOW SELECTOR SIDEBAR ============
function FlowSelector({ flows, selectedFlow, onSelectFlow, onCreateFlow, onDeleteFlow }) {
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newFlowTitle, setNewFlowTitle] = useState('');

  const handleCreate = () => {
    if (!newFlowTitle.trim()) return;
    onCreateFlow(newFlowTitle.trim());
    setShowNewDialog(false);
    setNewFlowTitle('');
  };

  return (
    <>
      <div className="space-y-1">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Flows</span>
          <button
            onClick={() => setShowNewDialog(true)}
            className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-primary"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {flows.map(flow => (
          <div
            key={flow.id}
            className={cn(
              "group flex items-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-all",
              "hover:bg-white/5",
              selectedFlow?.id === flow.id && "bg-primary/20 text-primary"
            )}
            onClick={() => onSelectFlow(flow)}
          >
            <Layers className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-sm truncate">{flow.title}</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <button className="p-1 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded transition-all">
                  <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700">
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDeleteFlow(flow.id); }} className="text-red-400">
                  <Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
        {flows.length === 0 && (
          <div className="text-center py-4">
            <p className="text-xs text-gray-500">Nenhum flow ainda</p>
          </div>
        )}
      </div>

      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white">Novo Flow</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              autoFocus
              value={newFlowTitle}
              onChange={(e) => setNewFlowTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); }}
              placeholder="Nome do flow..."
              className="bg-gray-800 border-gray-700 text-white"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNewDialog(false)}>Cancelar</Button>
            <Button onClick={handleCreate} disabled={!newFlowTitle.trim()}>Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============ UNIFIED SIDEBAR ============
function UnifiedSidebar({
  activeTab,
  onTabChange,
  notes,
  selectedNote,
  onSelectNote,
  onCreateNote,
  onCreateFolder,
  onDeleteNote,
  onRenameNote,
  flows,
  selectedFlow,
  onSelectFlow,
  onCreateFlow,
  onDeleteFlow,
  isCollapsed,
  onToggleCollapse,
  isMobile,
  onClose
}) {
  if (isCollapsed && !isMobile) {
    return (
      <div className="w-12 bg-gray-900 border-r border-gray-800 flex flex-col items-center py-3 gap-2">
        <button onClick={onToggleCollapse} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
          <PanelLeftOpen className="w-5 h-5" />
        </button>
        <div className="w-8 h-px bg-gray-800 my-1" />
        <button
          onClick={() => { onToggleCollapse(); onTabChange('notes'); }}
          className={cn("p-2 rounded-lg", activeTab === 'notes' ? "bg-primary/20 text-primary" : "text-gray-400 hover:bg-white/10")}
        >
          <FileText className="w-5 h-5" />
        </button>
        <button
          onClick={() => { onToggleCollapse(); onTabChange('flows'); }}
          className={cn("p-2 rounded-lg", activeTab === 'flows' ? "bg-primary/20 text-primary" : "text-gray-400 hover:bg-white/10")}
        >
          <Layers className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className={cn(
      "bg-gray-900 border-r border-gray-800 flex flex-col h-full",
      isMobile ? "w-full" : "w-72"
    )}>
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-gray-800">
        {!isMobile && (
          <button onClick={onToggleCollapse} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
        {isMobile && (
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        )}
        <h3 className="font-semibold text-white flex-1">Planner</h3>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={onTabChange} className="flex flex-col flex-1 overflow-hidden">
        <TabsList className="grid grid-cols-2 m-3 p-1 bg-gray-800/80 border border-gray-700 rounded-xl flex-shrink-0">
          <TabsTrigger
            value="notes"
            className="text-sm font-medium rounded-lg py-2 data-[state=active]:bg-primary data-[state=active]:text-white"
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Notas
          </TabsTrigger>
          <TabsTrigger
            value="flows"
            className="text-sm font-medium rounded-lg py-2 data-[state=active]:bg-primary data-[state=active]:text-white"
          >
            <Layers className="w-4 h-4 mr-1.5" />
            Flows
          </TabsTrigger>
        </TabsList>

        {/* Notes Tab */}
        <TabsContent value="notes" className="flex-1 overflow-hidden m-0">
          <FileTreePanel
            notes={notes}
            selectedNote={selectedNote}
            onSelectNote={onSelectNote}
            onCreateNote={onCreateNote}
            onCreateFolder={onCreateFolder}
            onDeleteItem={onDeleteNote}
            onRenameItem={onRenameNote}
            isCollapsed={false}
            onToggleCollapse={() => {}}
            isMobile={false}
          />
        </TabsContent>

        {/* Flows Tab */}
        <TabsContent value="flows" className="flex-1 overflow-y-auto m-0 p-2">
          <FlowSelector
            flows={flows}
            selectedFlow={selectedFlow}
            onSelectFlow={onSelectFlow}
            onCreateFlow={onCreateFlow}
            onDeleteFlow={onDeleteFlow}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============ MAIN INTEGRATED PLANNER ============
export default function IntegratedPlanner({ artistId }) {
  const queryClient = useQueryClient();
  
  // UI State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('notes');
  const [selectedNote, setSelectedNote] = useState(null);
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [mainView, setMainView] = useState('empty'); // 'empty', 'note', 'flow'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(true);

  // Check mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch notes
  const { data: notes = [] } = useQuery({
    queryKey: ['planner-notes', artistId],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 500),
  });

  // Fetch flows
  const { data: flows = [] } = useQuery({
    queryKey: ['planner-flows', artistId],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 100),
  });

  // Note mutations
  const createNoteMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create({ ...data, artist_id: artistId }),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      if (!newNote.is_folder) {
        setSelectedNote(newNote);
        setMainView('note');
        if (isMobile) setShowMobileSidebar(false);
      }
      toast.success(newNote.is_folder ? 'Pasta criada!' : 'Nota criada!');
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      if (selectedNote?.id === deleteNoteMutation.variables) {
        setSelectedNote(null);
        setMainView('empty');
      }
      toast.success('Excluído!');
    },
  });

  // Flow mutations
  const createFlowMutation = useMutation({
    mutationFn: (title) => base44.entities.PlannerFlow.create({
      title,
      artist_id: artistId,
      nodes: [],
      edges: [],
      status: 'draft'
    }),
    onSuccess: (newFlow) => {
      queryClient.invalidateQueries(['planner-flows']);
      setSelectedFlow(newFlow);
      setMainView('flow');
      if (isMobile) setShowMobileSidebar(false);
      toast.success('Flow criado!');
    },
  });

  const deleteFlowMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerFlow.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-flows']);
      if (selectedFlow?.id === deleteFlowMutation.variables) {
        setSelectedFlow(null);
        setMainView('empty');
      }
      toast.success('Flow excluído!');
    },
  });

  // Handlers
  const handleSelectNote = (note) => {
    setSelectedNote(note);
    setSelectedFlow(null);
    setMainView('note');
    if (isMobile) setShowMobileSidebar(false);
  };

  const handleSelectFlow = (flow) => {
    setSelectedFlow(flow);
    setSelectedNote(null);
    setMainView('flow');
    if (isMobile) setShowMobileSidebar(false);
  };

  const handleCreateNote = (title, parentId = null) => {
    createNoteMutation.mutate({
      title,
      content: '',
      parent_id: parentId,
      is_folder: false,
      order: notes.filter(n => n.parent_id === parentId).length,
    });
  };

  const handleCreateFolder = (title, parentId = null) => {
    createNoteMutation.mutate({
      title,
      content: '',
      parent_id: parentId,
      is_folder: true,
      order: notes.filter(n => n.parent_id === parentId).length,
    });
  };

  const handleDeleteNote = (id) => {
    if (confirm('Tem certeza que deseja excluir?')) {
      const item = notes.find(n => n.id === id);
      if (item?.is_folder) {
        notes.filter(n => n.parent_id === id).forEach(child => deleteNoteMutation.mutate(child.id));
      }
      deleteNoteMutation.mutate(id);
    }
  };

  const handleRenameNote = (id, newTitle) => {
    updateNoteMutation.mutate({ id, data: { title: newTitle } });
  };

  const handleSaveNote = async (id, data) => {
    await updateNoteMutation.mutateAsync({ id, data });
    toast.success('Nota salva!');
  };

  const handleCreateFlow = (title) => {
    createFlowMutation.mutate(title);
  };

  const handleDeleteFlow = (id) => {
    if (confirm('Excluir este flow?')) {
      deleteFlowMutation.mutate(id);
    }
  };

  const handleBackToSidebar = () => {
    if (isMobile) {
      setShowMobileSidebar(true);
    }
  };

  return (
    <div className={cn(
      "h-[calc(100vh-64px)] flex bg-gray-950 overflow-hidden",
      isFullscreen && "fixed inset-0 z-50 h-screen"
    )}>
      {/* Sidebar */}
      {(!isMobile || showMobileSidebar) && (
        <UnifiedSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          notes={notes}
          selectedNote={selectedNote}
          onSelectNote={handleSelectNote}
          onCreateNote={handleCreateNote}
          onCreateFolder={handleCreateFolder}
          onDeleteNote={handleDeleteNote}
          onRenameNote={handleRenameNote}
          flows={flows}
          selectedFlow={selectedFlow}
          onSelectFlow={handleSelectFlow}
          onCreateFlow={handleCreateFlow}
          onDeleteFlow={handleDeleteFlow}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          isMobile={isMobile}
          onClose={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Main Content */}
      {(!isMobile || !showMobileSidebar) && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Empty State */}
          {mainView === 'empty' && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md px-6">
                <div className="w-20 h-20 bg-gray-800/50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Layers className="w-10 h-10 text-gray-600" />
                </div>
                <h2 className="text-xl font-semibold text-white mb-2">Bem-vindo ao Planner</h2>
                <p className="text-gray-400 mb-6">
                  Crie notas em Markdown ou construa flows visuais para automatizar sua carreira.
                </p>
                <div className="flex justify-center gap-3">
                  <Button
                    variant="outline"
                    onClick={() => { setActiveTab('notes'); handleCreateNote('Nova Nota'); }}
                    className="border-gray-700 text-white hover:bg-white/10"
                  >
                    <FileText className="w-4 h-4 mr-2" /> Nova Nota
                  </Button>
                  <Button
                    onClick={() => { setActiveTab('flows'); handleCreateFlow('Novo Flow'); }}
                  >
                    <Layers className="w-4 h-4 mr-2" /> Novo Flow
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Note Editor */}
          {mainView === 'note' && selectedNote && (
            <MarkdownEditor
              note={selectedNote}
              onSave={handleSaveNote}
              onClose={handleBackToSidebar}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
              isMobile={isMobile}
            />
          )}

          {/* Flow Canvas */}
          {mainView === 'flow' && selectedFlow && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Flow Header */}
              {isMobile && (
                <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-800 bg-gray-900/50 flex-shrink-0">
                  <button onClick={handleBackToSidebar} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="font-medium text-white flex-1 truncate">{selectedFlow.title}</span>
                  <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              )}
              <div className="flex-1 overflow-hidden">
                <PlannerCanvas flow={selectedFlow} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}