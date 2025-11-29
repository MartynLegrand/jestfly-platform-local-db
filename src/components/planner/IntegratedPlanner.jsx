import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  FileText, Layers, Plus, X, ChevronLeft, ChevronRight, ChevronDown,
  PanelLeftClose, PanelLeftOpen, Maximize2, Minimize2, Menu,
  FolderOpen, MoreHorizontal, Trash2, Search, GripVertical, PlayCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

import PlannerCanvas from './PlannerCanvas';
import { MarkdownEditor } from './ObsidianNotes';
import { NODE_CATEGORIES } from './NodeSidebar';

// ============ NODE ITEM (Draggable) ============
const ITEM_COLORS = {
  emerald: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/30', text: 'text-emerald-400' },
  blue: { bg: 'bg-blue-500/20', border: 'border-blue-500/30', text: 'text-blue-400' },
  violet: { bg: 'bg-violet-500/20', border: 'border-violet-500/30', text: 'text-violet-400' },
  cyan: { bg: 'bg-cyan-500/20', border: 'border-cyan-500/30', text: 'text-cyan-400' },
  pink: { bg: 'bg-pink-500/20', border: 'border-pink-500/30', text: 'text-pink-400' },
  amber: { bg: 'bg-amber-500/20', border: 'border-amber-500/30', text: 'text-amber-400' },
  red: { bg: 'bg-red-500/20', border: 'border-red-500/30', text: 'text-red-400' },
  slate: { bg: 'bg-slate-500/20', border: 'border-slate-500/30', text: 'text-slate-400' },
  gray: { bg: 'bg-gray-500/20', border: 'border-gray-500/30', text: 'text-gray-400' },
};

function NodeItem({ node, category, color = "gray" }) {
  const Icon = node.icon;
  const colors = ITEM_COLORS[color] || ITEM_COLORS.gray;

  const handleDragStart = (e) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: node.type,
      label: node.label,
      category,
      isNode: true
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className={cn(
        "flex items-center gap-2 p-2 rounded-lg cursor-grab active:cursor-grabbing",
        "bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-gray-600",
        "transition-all group"
      )}
    >
      <GripVertical className="w-3 h-3 text-gray-600 opacity-0 group-hover:opacity-100 flex-shrink-0" />
      <div className={cn("p-1.5 rounded-lg border", colors.bg, colors.border)}>
        <Icon className={cn("w-3.5 h-3.5", colors.text)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-white truncate">{node.label}</p>
      </div>
    </div>
  );
}

// ============ NODES PANEL ============
function NodesPanel({ isMobile }) {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(
    Object.keys(NODE_CATEGORIES).reduce((acc, key) => ({ ...acc, [key]: key === 'triggers' || key === 'inputs' }), {})
  );

  const toggleCategory = (key) => {
    setExpandedCategories(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const allNodes = Object.entries(NODE_CATEGORIES).flatMap(([catKey, cat]) =>
    cat.nodes.map(node => ({ ...node, category: catKey, color: cat.color }))
  );

  const filteredNodes = search
    ? allNodes.filter(n => n.label.toLowerCase().includes(search.toLowerCase()))
    : null;

  return (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b border-gray-800">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <Input
            placeholder="Buscar nodes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 bg-gray-800/50 border-gray-700 h-8 text-xs text-white placeholder:text-gray-500 rounded-lg"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
        {filteredNodes ? (
          filteredNodes.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-4">Nenhum node encontrado</p>
          ) : (
            <div className="space-y-1">
              {filteredNodes.map(node => (
                <NodeItem key={node.type} node={node} category={node.category} color={node.color} />
              ))}
            </div>
          )
        ) : (
          Object.entries(NODE_CATEGORIES).map(([catKey, category]) => (
            <div key={catKey}>
              <button
                onClick={() => toggleCategory(catKey)}
                className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-gray-800/50 transition-colors"
              >
                <category.icon className={cn("w-3.5 h-3.5", ITEM_COLORS[category.color]?.text || 'text-gray-400')} />
                <span className="flex-1 text-left text-xs font-medium text-white">{category.label}</span>
                <span className="text-[10px] text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded-full">{category.nodes.length}</span>
                {expandedCategories[catKey] ? <ChevronDown className="w-3.5 h-3.5 text-gray-500" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-500" />}
              </button>
              <AnimatePresence>
                {expandedCategories[catKey] && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="overflow-hidden"
                  >
                    <div className="pl-2 space-y-1 py-1">
                      {category.nodes.map(node => (
                        <NodeItem key={node.type} node={node} category={catKey} color={category.color} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))
        )}
      </div>

      <div className="p-2 border-t border-gray-800">
        <p className="text-[10px] text-gray-500 text-center">Arraste nodes para o canvas</p>
      </div>
    </div>
  );
}

// ============ FLOWS PANEL ============
function FlowsPanel({ flows, selectedFlow, onSelectFlow, onCreateFlow, onDeleteFlow }) {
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
      <div className="flex flex-col h-full">
        <div className="p-2 border-b border-gray-800 flex items-center justify-between">
          <span className="text-xs font-medium text-gray-400 uppercase">Flows</span>
          <button onClick={() => setShowNewDialog(true)} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-primary">
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {flows.map(flow => (
            <div
              key={flow.id}
              className={cn(
                "group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all hover:bg-white/5",
                selectedFlow?.id === flow.id && "bg-primary/20 text-primary"
              )}
              onClick={() => onSelectFlow(flow)}
            >
              <Layers className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-xs truncate">{flow.title}</span>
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
            <div className="text-center py-6">
              <Layers className="w-8 h-8 text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-500">Nenhum flow ainda</p>
              <Button size="sm" variant="ghost" onClick={() => setShowNewDialog(true)} className="mt-2 text-primary">
                <Plus className="w-3.5 h-3.5 mr-1" /> Criar Flow
              </Button>
            </div>
          )}
        </div>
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

// ============ NOTES PANEL ============
function NotesPanel({ notes, selectedNote, onSelectNote, onCreateNote, onCreateFolder, onDeleteNote }) {
  const [search, setSearch] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newItemType, setNewItemType] = useState('note');
  const [newItemName, setNewItemName] = useState('');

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

  const rootItems = filteredNotes.filter(n => !n.parent_id).sort((a, b) => {
    if (a.is_folder && !b.is_folder) return -1;
    if (!a.is_folder && b.is_folder) return 1;
    return (a.order || 0) - (b.order || 0);
  });

  const folders = notes.filter(n => n.is_folder);

  const handleCreateItem = () => {
    if (!newItemName.trim()) return;
    if (newItemType === 'folder') onCreateFolder(newItemName.trim(), null);
    else onCreateNote(newItemName.trim(), null);
    setShowNewDialog(false);
    setNewItemName('');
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
            "group flex items-center gap-1.5 py-1.5 px-2 rounded-lg cursor-pointer transition-all hover:bg-white/5",
            selectedNote?.id === item.id && "bg-primary/20 text-primary"
          )}
          style={{ paddingLeft: `${level * 12 + 8}px` }}
          onClick={() => item.is_folder ? toggleFolder(item.id) : onSelectNote(item)}
        >
          {item.is_folder ? (
            <button onClick={(e) => { e.stopPropagation(); toggleFolder(item.id); }} className="p-0.5">
              {isExpanded ? <ChevronDown className="w-3 h-3 text-gray-500" /> : <ChevronRight className="w-3 h-3 text-gray-500" />}
            </button>
          ) : <span className="w-3.5" />}
          {item.is_folder ? <FolderOpen className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" /> : <FileText className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />}
          <span className={cn("flex-1 text-xs truncate", selectedNote?.id === item.id ? "text-white font-medium" : "text-gray-300")}>{item.title}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="p-0.5 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded transition-all">
                <MoreHorizontal className="w-3 h-3 text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700 min-w-[100px]">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDeleteNote(item.id); }} className="text-red-400 text-xs">
                <Trash2 className="w-3 h-3 mr-1.5" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {item.is_folder && isExpanded && children.map(child => renderItem(child, level + 1))}
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-col h-full">
        <div className="p-2 border-b border-gray-800 flex items-center gap-1">
          <button onClick={() => { setNewItemType('folder'); setShowNewDialog(true); }} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-amber-400" title="Nova pasta">
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setNewItemType('note'); setShowNewDialog(true); }} className="p-1.5 hover:bg-primary/20 rounded-lg text-gray-400 hover:text-primary" title="Nova nota">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-2 border-b border-gray-800">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
            <Input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-7 bg-gray-800/50 border-gray-700 h-7 text-xs text-white placeholder:text-gray-500 rounded-lg" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
          {rootItems.length === 0 ? (
            <div className="text-center py-6">
              <FileText className="w-8 h-8 text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-500">{search ? 'Nenhuma nota' : 'Crie sua primeira nota'}</p>
            </div>
          ) : (
            <div className="space-y-0.5">{rootItems.map(item => renderItem(item))}</div>
          )}
        </div>
      </div>

      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-white text-sm">{newItemType === 'folder' ? 'Nova Pasta' : 'Nova Nota'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-3">
            <Input autoFocus value={newItemName} onChange={(e) => setNewItemName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleCreateItem(); }} placeholder={newItemType === 'folder' ? 'Nome da pasta...' : 'Título...'} className="bg-gray-800 border-gray-700 text-white text-sm h-8" />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowNewDialog(false)}>Cancelar</Button>
            <Button size="sm" onClick={handleCreateItem} disabled={!newItemName.trim()}>Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============ MAIN INTEGRATED PLANNER ============
export default function IntegratedPlanner({ artistId }) {
  const queryClient = useQueryClient();
  
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('flows');
  const [selectedNote, setSelectedNote] = useState(null);
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [mainView, setMainView] = useState('empty');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const { data: notes = [] } = useQuery({
    queryKey: ['planner-notes', artistId],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 500),
  });

  const { data: flows = [] } = useQuery({
    queryKey: ['planner-flows', artistId],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 100),
  });

  const createNoteMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create({ ...data, artist_id: artistId }),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      if (!newNote.is_folder) {
        setSelectedNote(newNote);
        setMainView('note');
        setShowMobileSidebar(false);
      }
      toast.success(newNote.is_folder ? 'Pasta criada!' : 'Nota criada!');
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => queryClient.invalidateQueries(['planner-notes']),
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries(['planner-notes']);
      if (selectedNote?.id === id) { setSelectedNote(null); setMainView('empty'); }
      toast.success('Excluído!');
    },
  });

  const createFlowMutation = useMutation({
    mutationFn: (title) => base44.entities.PlannerFlow.create({ title, artist_id: artistId, nodes: [], edges: [], status: 'draft' }),
    onSuccess: (newFlow) => {
      queryClient.invalidateQueries(['planner-flows']);
      setSelectedFlow(newFlow);
      setMainView('flow');
      setShowMobileSidebar(false);
      toast.success('Flow criado!');
    },
  });

  const deleteFlowMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerFlow.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries(['planner-flows']);
      if (selectedFlow?.id === id) { setSelectedFlow(null); setMainView('empty'); }
      toast.success('Flow excluído!');
    },
  });

  const handleSelectNote = (note) => { setSelectedNote(note); setSelectedFlow(null); setMainView('note'); setShowMobileSidebar(false); };
  const handleSelectFlow = (flow) => { setSelectedFlow(flow); setSelectedNote(null); setMainView('flow'); setShowMobileSidebar(false); };
  const handleCreateNote = (title, parentId = null) => createNoteMutation.mutate({ title, content: '', parent_id: parentId, is_folder: false, order: notes.filter(n => n.parent_id === parentId).length });
  const handleCreateFolder = (title, parentId = null) => createNoteMutation.mutate({ title, content: '', parent_id: parentId, is_folder: true, order: notes.filter(n => n.parent_id === parentId).length });
  const handleDeleteNote = (id) => { if (confirm('Excluir?')) deleteNoteMutation.mutate(id); };
  const handleSaveNote = async (id, data) => { await updateNoteMutation.mutateAsync({ id, data }); toast.success('Salvo!'); };
  const handleCreateFlow = (title) => createFlowMutation.mutate(title);
  const handleDeleteFlow = (id) => { if (confirm('Excluir flow?')) deleteFlowMutation.mutate(id); };
  const handleBackToSidebar = () => { if (isMobile) setShowMobileSidebar(true); };

  // Sidebar content based on active tab
  const renderSidebarContent = () => {
    switch (activeTab) {
      case 'nodes': return <NodesPanel isMobile={isMobile} />;
      case 'flows': return <FlowsPanel flows={flows} selectedFlow={selectedFlow} onSelectFlow={handleSelectFlow} onCreateFlow={handleCreateFlow} onDeleteFlow={handleDeleteFlow} />;
      case 'notes': return <NotesPanel notes={notes} selectedNote={selectedNote} onSelectNote={handleSelectNote} onCreateNote={handleCreateNote} onCreateFolder={handleCreateFolder} onDeleteNote={handleDeleteNote} />;
      default: return null;
    }
  };

  // Calculate heights
  const containerHeight = isFullscreen ? "h-screen" : "h-[calc(100vh-56px)]";

  return (
    <div className={cn(containerHeight, "flex bg-gray-950 overflow-hidden", isFullscreen && "fixed inset-0 z-50")}>
      
      {/* Mobile Menu Button - Fixed position */}
      {isMobile && !showMobileSidebar && (
        <button
          onClick={() => setShowMobileSidebar(true)}
          className="fixed top-16 left-3 z-40 p-2 bg-gray-900/95 border border-gray-700 rounded-lg text-gray-400 hover:text-white shadow-lg"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}

      {/* Mobile Sidebar Overlay */}
      {isMobile && showMobileSidebar && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={() => setShowMobileSidebar(false)} />
      )}

      {/* Sidebar */}
      <div className={cn(
        "bg-gray-900/95 border-r border-gray-800 flex flex-col transition-all duration-300 flex-shrink-0",
        isMobile ? (
          showMobileSidebar 
            ? "fixed inset-y-0 left-0 z-50 w-72 shadow-2xl" 
            : "hidden"
        ) : (
          sidebarCollapsed ? "w-12" : "w-56"
        )
      )}>
        {/* Collapsed desktop sidebar */}
        {!isMobile && sidebarCollapsed ? (
          <div className="flex flex-col items-center py-3 gap-2 h-full">
            <button onClick={() => setSidebarCollapsed(false)} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <div className="w-6 h-px bg-gray-800 my-1" />
            {[
              { key: 'nodes', icon: PlayCircle, label: 'Nodes' },
              { key: 'flows', icon: Layers, label: 'Flows' },
              { key: 'notes', icon: FileText, label: 'Notas' },
            ].map(item => (
              <button
                key={item.key}
                onClick={() => { setSidebarCollapsed(false); setActiveTab(item.key); }}
                className={cn("p-2 rounded-lg transition-colors", activeTab === item.key ? "bg-primary/20 text-primary" : "text-gray-400 hover:bg-white/10")}
                title={item.label}
              >
                <item.icon className="w-4 h-4" />
              </button>
            ))}
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center gap-2 p-3 border-b border-gray-800 flex-shrink-0">
              {isMobile ? (
                <button onClick={() => setShowMobileSidebar(false)} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={() => setSidebarCollapsed(true)} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              )}
              <h3 className="font-semibold text-white text-sm flex-1">Planner</h3>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 overflow-hidden">
              <TabsList className="grid grid-cols-3 mx-2 mt-2 p-0.5 bg-gray-800/80 border border-gray-700 rounded-lg flex-shrink-0">
                <TabsTrigger value="nodes" className="text-[10px] font-medium rounded-md py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <PlayCircle className="w-3 h-3 mr-0.5" /> Nodes
                </TabsTrigger>
                <TabsTrigger value="flows" className="text-[10px] font-medium rounded-md py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <Layers className="w-3 h-3 mr-0.5" /> Flows
                </TabsTrigger>
                <TabsTrigger value="notes" className="text-[10px] font-medium rounded-md py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white">
                  <FileText className="w-3 h-3 mr-0.5" /> Notas
                </TabsTrigger>
              </TabsList>

              <TabsContent value="nodes" className="flex-1 overflow-hidden m-0 mt-1">
                <NodesPanel isMobile={isMobile} />
              </TabsContent>
              <TabsContent value="flows" className="flex-1 overflow-hidden m-0 mt-1">
                <FlowsPanel flows={flows} selectedFlow={selectedFlow} onSelectFlow={handleSelectFlow} onCreateFlow={handleCreateFlow} onDeleteFlow={handleDeleteFlow} />
              </TabsContent>
              <TabsContent value="notes" className="flex-1 overflow-hidden m-0 mt-1">
                <NotesPanel notes={notes} selectedNote={selectedNote} onSelectNote={handleSelectNote} onCreateNote={handleCreateNote} onCreateFolder={handleCreateFolder} onDeleteNote={handleDeleteNote} />
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {mainView === 'empty' && (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center max-w-sm">
              <div className="w-16 h-16 bg-gray-800/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Layers className="w-8 h-8 text-gray-600" />
              </div>
              <h2 className="text-lg font-semibold text-white mb-2">Bem-vindo ao Planner</h2>
              <p className="text-gray-400 text-sm mb-4">Crie flows visuais ou notas em Markdown.</p>
              <div className="flex flex-col sm:flex-row justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => { setActiveTab('notes'); handleCreateNote('Nova Nota'); }} className="border-gray-700 text-white hover:bg-white/10">
                  <FileText className="w-4 h-4 mr-1.5" /> Nova Nota
                </Button>
                <Button size="sm" onClick={() => { setActiveTab('flows'); handleCreateFlow('Novo Flow'); }}>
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
            isMobile={isMobile}
          />
        )}

        {mainView === 'flow' && selectedFlow && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {isMobile && (
              <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-800 bg-gray-900/80 flex-shrink-0">
                <button onClick={handleBackToSidebar} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="font-medium text-white flex-1 truncate text-sm">{selectedFlow.title}</span>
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
    </div>
  );
}