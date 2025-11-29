import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  FileText, Layers, Plus, X, Menu, ChevronLeft, ChevronRight, ChevronDown,
  PanelLeftClose, PanelLeftOpen, Maximize2, Minimize2,
  FolderOpen, MoreHorizontal, Trash2, Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import PlannerCanvas from './PlannerCanvas';
import { MarkdownEditor } from './ObsidianNotes';

// ============ FLOW SELECTOR ============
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

// ============ NOTES FILE TREE ============
function NotesFileTree({ notes, selectedNote, onSelectNote, onCreateNote, onCreateFolder, onDeleteNote }) {
  const [search, setSearch] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newItemType, setNewItemType] = useState('note');
  const [newItemName, setNewItemName] = useState('');
  const [newItemParent, setNewItemParent] = useState(null);

  const toggleFolder = (id) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredNotes = search
    ? notes.filter(n => n.title?.toLowerCase().includes(search.toLowerCase()))
    : notes;

  const rootItems = filteredNotes
    .filter(n => !n.parent_id)
    .sort((a, b) => {
      if (a.is_folder && !b.is_folder) return -1;
      if (!a.is_folder && b.is_folder) return 1;
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      return (a.order || 0) - (b.order || 0);
    });

  const folders = notes.filter(n => n.is_folder);

  const handleCreateItem = () => {
    if (!newItemName.trim()) return;
    if (newItemType === 'folder') {
      onCreateFolder(newItemName.trim(), newItemParent);
    } else {
      onCreateNote(newItemName.trim(), newItemParent);
    }
    setShowNewDialog(false);
    setNewItemName('');
    setNewItemParent(null);
  };

  const renderItem = (item, level = 0) => {
    const isExpanded = expandedFolders.has(item.id);
    const children = filteredNotes.filter(i => i.parent_id === item.id).sort((a, b) => {
      if (a.is_folder && !b.is_folder) return -1;
      if (!a.is_folder && b.is_folder) return 1;
      return (a.order || 0) - (b.order || 0);
    });

    return (
      <div key={item.id}>
        <div
          className={cn(
            "group flex items-center gap-1.5 py-1.5 px-2 rounded-lg cursor-pointer transition-all",
            "hover:bg-white/5",
            selectedNote?.id === item.id && "bg-primary/20 text-primary"
          )}
          style={{ paddingLeft: `${level * 12 + 8}px` }}
          onClick={() => item.is_folder ? toggleFolder(item.id) : onSelectNote(item)}
        >
          {item.is_folder ? (
            <button onClick={(e) => { e.stopPropagation(); toggleFolder(item.id); }} className="p-0.5">
              {isExpanded ? <ChevronDown className="w-3 h-3 text-gray-500" /> : <ChevronRight className="w-3 h-3 text-gray-500" />}
            </button>
          ) : (
            <span className="w-3.5" />
          )}
          
          {item.is_folder ? (
            <FolderOpen className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          )}
          
          <span className={cn(
            "flex-1 text-xs truncate",
            selectedNote?.id === item.id ? "text-white font-medium" : "text-gray-300"
          )}>
            {item.title}
          </span>

          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="p-0.5 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded transition-all">
                <MoreHorizontal className="w-3 h-3 text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700 min-w-[120px]">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDeleteNote(item.id); }} className="text-red-400 text-xs">
                <Trash2 className="w-3 h-3 mr-1.5" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {item.is_folder && isExpanded && children.length > 0 && (
          <div>
            {children.map(child => renderItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-2 border-b border-gray-800 flex items-center gap-1">
        <button 
          onClick={() => { setNewItemType('folder'); setShowNewDialog(true); }}
          className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-amber-400"
          title="Nova pasta"
        >
          <FolderOpen className="w-3.5 h-3.5" />
        </button>
        <button 
          onClick={() => { setNewItemType('note'); setShowNewDialog(true); }}
          className="p-1.5 hover:bg-primary/20 rounded-lg text-gray-400 hover:text-primary"
          title="Nova nota"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search */}
      <div className="p-2 border-b border-gray-800">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
          <Input
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-7 bg-gray-800/50 border-gray-700 h-7 text-xs text-white placeholder:text-gray-500 rounded-lg"
          />
        </div>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-y-auto p-1.5" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
        {rootItems.length === 0 ? (
          <div className="text-center py-6">
            <FileText className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-xs text-gray-500">
              {search ? 'Nenhuma nota' : 'Crie sua primeira nota'}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {rootItems.map(item => renderItem(item))}
          </div>
        )}
      </div>

      {/* New Item Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-white text-sm">
              {newItemType === 'folder' ? 'Nova Pasta' : 'Nova Nota'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-3">
            <Input
              autoFocus
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleCreateItem(); }}
              placeholder={newItemType === 'folder' ? 'Nome da pasta...' : 'Título...'}
              className="bg-gray-800 border-gray-700 text-white text-sm h-8"
            />
            {folders.length > 0 && (
              <select
                value={newItemParent || ''}
                onChange={(e) => setNewItemParent(e.target.value || null)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-white text-xs"
              >
                <option value="">Raiz</option>
                {folders.map(f => (
                  <option key={f.id} value={f.id}>{f.title}</option>
                ))}
              </select>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowNewDialog(false)}>Cancelar</Button>
            <Button size="sm" onClick={handleCreateItem} disabled={!newItemName.trim()}>Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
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

  // Mobile: show sidebar OR content, not both
  if (isMobile) {
    return (
      <div className={cn(
        "h-[calc(100vh-56px)] flex flex-col bg-gray-950 overflow-hidden",
        isFullscreen && "fixed inset-0 z-50 h-screen"
      )}>
        {showMobileSidebar ? (
          // Mobile Sidebar
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 p-3 border-b border-gray-800 bg-gray-900/80">
              <h3 className="font-semibold text-white text-base flex-1">Planner</h3>
            </div>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 overflow-hidden">
              <TabsList className="grid grid-cols-2 mx-3 mt-3 p-0.5 bg-gray-800/80 border border-gray-700 rounded-lg flex-shrink-0">
                <TabsTrigger
                  value="notes"
                  className="text-sm font-medium rounded-md py-2 data-[state=active]:bg-primary data-[state=active]:text-white"
                >
                  <FileText className="w-4 h-4 mr-1.5" />
                  Notas
                </TabsTrigger>
                <TabsTrigger
                  value="flows"
                  className="text-sm font-medium rounded-md py-2 data-[state=active]:bg-primary data-[state=active]:text-white"
                >
                  <Layers className="w-4 h-4 mr-1.5" />
                  Flows
                </TabsTrigger>
              </TabsList>

              <TabsContent value="notes" className="flex-1 overflow-hidden m-0 mt-2">
                <NotesFileTree
                  notes={notes}
                  selectedNote={selectedNote}
                  onSelectNote={handleSelectNote}
                  onCreateNote={handleCreateNote}
                  onCreateFolder={handleCreateFolder}
                  onDeleteNote={handleDeleteNote}
                />
              </TabsContent>

              <TabsContent value="flows" className="flex-1 overflow-y-auto m-0 mt-2 p-3">
                <FlowSelector
                  flows={flows}
                  selectedFlow={selectedFlow}
                  onSelectFlow={handleSelectFlow}
                  onCreateFlow={handleCreateFlow}
                  onDeleteFlow={handleDeleteFlow}
                />
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          // Mobile Content
          <div className="flex-1 flex flex-col overflow-hidden">
            {mainView === 'empty' && (
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="text-center">
                  <Layers className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">Selecione uma nota ou flow</p>
                  <Button variant="ghost" className="mt-4" onClick={handleBackToSidebar}>
                    <ChevronLeft className="w-4 h-4 mr-1" /> Voltar
                  </Button>
                </div>
              </div>
            )}

            {mainView === 'note' && selectedNote && (
              <MarkdownEditor
                note={selectedNote}
                onSave={handleSaveNote}
                onClose={handleBackToSidebar}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
                isMobile={true}
              />
            )}

            {mainView === 'flow' && selectedFlow && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-800 bg-gray-900/80 flex-shrink-0">
                  <button onClick={handleBackToSidebar} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="font-medium text-white flex-1 truncate">{selectedFlow.title}</span>
                  <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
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

  // Desktop Layout
  return (
    <div className={cn(
      "h-[calc(100vh-56px)] flex bg-gray-950 overflow-hidden",
      isFullscreen && "fixed inset-0 z-50 h-screen"
    )}>
      {/* Sidebar */}
      {sidebarCollapsed ? (
        <div className="w-12 bg-gray-900/95 border-r border-gray-800 flex flex-col items-center py-2 gap-1 flex-shrink-0">
          <button onClick={() => setSidebarCollapsed(false)} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
            <PanelLeftOpen className="w-4 h-4" />
          </button>
          <div className="w-6 h-px bg-gray-800 my-1" />
          <button
            onClick={() => { setSidebarCollapsed(false); setActiveTab('notes'); }}
            className={cn("p-2 rounded-lg", activeTab === 'notes' ? "bg-primary/20 text-primary" : "text-gray-400 hover:bg-white/10")}
            title="Notas"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setSidebarCollapsed(false); setActiveTab('flows'); }}
            className={cn("p-2 rounded-lg", activeTab === 'flows' ? "bg-primary/20 text-primary" : "text-gray-400 hover:bg-white/10")}
            title="Flows"
          >
            <Layers className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="w-60 bg-gray-900/95 border-r border-gray-800 flex flex-col flex-shrink-0">
          <div className="flex items-center gap-2 p-3 border-b border-gray-800">
            <button onClick={() => setSidebarCollapsed(true)} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
              <PanelLeftClose className="w-4 h-4" />
            </button>
            <h3 className="font-semibold text-white text-sm flex-1">Planner</h3>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 overflow-hidden">
            <TabsList className="grid grid-cols-2 mx-2 mt-2 p-0.5 bg-gray-800/80 border border-gray-700 rounded-lg flex-shrink-0">
              <TabsTrigger
                value="notes"
                className="text-xs font-medium rounded-md py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white"
              >
                <FileText className="w-3.5 h-3.5 mr-1" />
                Notas
              </TabsTrigger>
              <TabsTrigger
                value="flows"
                className="text-xs font-medium rounded-md py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white"
              >
                <Layers className="w-3.5 h-3.5 mr-1" />
                Flows
              </TabsTrigger>
            </TabsList>

            <TabsContent value="notes" className="flex-1 overflow-hidden m-0 mt-1">
              <NotesFileTree
                notes={notes}
                selectedNote={selectedNote}
                onSelectNote={handleSelectNote}
                onCreateNote={handleCreateNote}
                onCreateFolder={handleCreateFolder}
                onDeleteNote={handleDeleteNote}
              />
            </TabsContent>

            <TabsContent value="flows" className="flex-1 overflow-y-auto m-0 mt-1 p-2">
              <FlowSelector
                flows={flows}
                selectedFlow={selectedFlow}
                onSelectFlow={handleSelectFlow}
                onCreateFlow={handleCreateFlow}
                onDeleteFlow={handleDeleteFlow}
              />
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {mainView === 'empty' && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center max-w-md px-6">
              <div className="w-16 h-16 bg-gray-800/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Layers className="w-8 h-8 text-gray-600" />
              </div>
              <h2 className="text-lg font-semibold text-white mb-2">Bem-vindo ao Planner</h2>
              <p className="text-gray-400 text-sm mb-4">
                Crie notas em Markdown ou construa flows visuais.
              </p>
              <div className="flex justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setActiveTab('notes'); handleCreateNote('Nova Nota'); }}
                  className="border-gray-700 text-white hover:bg-white/10"
                >
                  <FileText className="w-4 h-4 mr-1.5" /> Nova Nota
                </Button>
                <Button
                  size="sm"
                  onClick={() => { setActiveTab('flows'); handleCreateFlow('Novo Flow'); }}
                >
                  <Layers className="w-4 h-4 mr-1.5" /> Novo Flow
                </Button>
              </div>
            </div>
          </div>
        )}

        {mainView === 'note' && selectedNote && (
          <MarkdownEditor
            note={selectedNote}
            onSave={handleSaveNote}
            onClose={handleBackToSidebar}
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
            isMobile={false}
          />
        )}

        {mainView === 'flow' && selectedFlow && (
          <div className="flex-1 overflow-hidden">
            <PlannerCanvas flow={selectedFlow} />
          </div>
        )}
      </div>
    </div>
  );
}