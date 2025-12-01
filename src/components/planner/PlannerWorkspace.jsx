import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  FileText, Layers, Plus, X, ChevronLeft, ChevronDown, ChevronRight,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen,
  Menu, FolderOpen, MoreHorizontal, Trash2, Search, GripVertical,
  Maximize2, Minimize2, Edit3, FolderPlus, FilePlus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

import PlannerCanvas from './PlannerCanvas';
import { MarkdownEditor } from './ObsidianNotes';
import EnhancedMarkdownEditor from './EnhancedMarkdownEditor';
import { NODE_CATEGORIES } from './NodeSidebar';
import WhatsAppBotConfig from './WhatsAppBotConfig';
import { MessageCircle, Bot, Settings } from "lucide-react";

// ============ ITEM COLORS ============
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

// ============ DRAGGABLE NODE ITEM ============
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
      <span className="text-xs font-medium text-white truncate flex-1">{node.label}</span>
    </div>
  );
}

// ============ LEFT SIDEBAR - NODES ============
function NodesSidebar({ isOpen, onToggle, isMobile }) {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({ triggers: true, inputs: true });

  const toggleCategory = (key) => {
    setExpandedCategories(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const allNodes = Object.entries(NODE_CATEGORIES).flatMap(([catKey, cat]) =>
    cat.nodes.map(node => ({ ...node, category: catKey, color: cat.color }))
  );

  const filteredNodes = search
    ? allNodes.filter(n => n.label.toLowerCase().includes(search.toLowerCase()))
    : null;

  if (!isOpen && !isMobile) {
    return (
      <div className="w-10 bg-gray-900/95 border-r border-gray-800 flex flex-col items-center py-2 gap-1 flex-shrink-0">
        <button onClick={onToggle} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white" title="Abrir Nodes">
          <PanelLeftOpen className="w-4 h-4" />
        </button>
        <div className="w-5 h-px bg-gray-800 my-1" />
        <Layers className="w-4 h-4 text-primary" />
      </div>
    );
  }

  return (
    <div className={cn(
      "bg-gray-900/95 border-r border-gray-800 flex flex-col flex-shrink-0 transition-all duration-300",
      isMobile ? "w-full" : "w-52"
    )}>
      {/* Header */}
      <div className="flex items-center gap-2 p-2 border-b border-gray-800">
        {!isMobile && (
          <button onClick={onToggle} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
        <Layers className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium text-white flex-1">Nodes</span>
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

      {/* Nodes List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
        {filteredNodes ? (
          filteredNodes.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-4">Nenhum node</p>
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
                className="w-full flex items-center gap-1.5 p-1.5 rounded-lg hover:bg-gray-800/50 transition-colors"
              >
                <category.icon className={cn("w-3 h-3", ITEM_COLORS[category.color]?.text || 'text-gray-400')} />
                <span className="flex-1 text-left text-[11px] font-medium text-white">{category.label}</span>
                <span className="text-[9px] text-gray-500 bg-gray-800 px-1 rounded">{category.nodes.length}</span>
                {expandedCategories[catKey] ? <ChevronDown className="w-3 h-3 text-gray-500" /> : <ChevronRight className="w-3 h-3 text-gray-500" />}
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
                    <div className="pl-1 space-y-0.5 py-0.5">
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

      <div className="p-1.5 border-t border-gray-800">
        <p className="text-[9px] text-gray-600 text-center">Arraste para o canvas</p>
      </div>
    </div>
  );
}

// ============ RIGHT SIDEBAR - NOTES ============
function NotesSidebar({ isOpen, onToggle, isMobile, notes, selectedNote, onSelectNote, onCreateNote, onCreateFolder, onDeleteNote }) {
  const [search, setSearch] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newItemType, setNewItemType] = useState('note');
  const [newItemName, setNewItemName] = useState('');
  const [targetFolderId, setTargetFolderId] = useState(null);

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

  const handleCreateItem = () => {
    if (!newItemName.trim()) return;
    if (newItemType === 'folder') onCreateFolder(newItemName.trim(), targetFolderId);
    else onCreateNote(newItemName.trim(), targetFolderId);
    setShowNewDialog(false);
    setNewItemName('');
    setTargetFolderId(null);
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
            "group flex items-center gap-1 py-1 px-1.5 rounded-lg cursor-pointer transition-all hover:bg-white/5",
            selectedNote?.id === item.id && "bg-primary/20 text-primary"
          )}
          style={{ paddingLeft: `${level * 10 + 6}px` }}
          onClick={() => item.is_folder ? toggleFolder(item.id) : onSelectNote(item)}
        >
          {item.is_folder ? (
            <button onClick={(e) => { e.stopPropagation(); toggleFolder(item.id); }} className="p-0.5">
              {isExpanded ? <ChevronDown className="w-2.5 h-2.5 text-gray-500" /> : <ChevronRight className="w-2.5 h-2.5 text-gray-500" />}
            </button>
          ) : <span className="w-3" />}
          {item.is_folder ? <FolderOpen className="w-3 h-3 text-amber-400 flex-shrink-0" /> : <FileText className="w-3 h-3 text-blue-400 flex-shrink-0" />}
          <span className={cn("flex-1 text-[11px] truncate", selectedNote?.id === item.id ? "text-white font-medium" : "text-gray-300")}>{item.title}</span>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="p-0.5 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded transition-all">
                <MoreHorizontal className="w-3 h-3 text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700 min-w-[120px]">
              {item.is_folder && (
                <>
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setNewItemType('note'); setTargetFolderId(item.id); setShowNewDialog(true); }} className="text-xs">
                    <FilePlus className="w-3 h-3 mr-1.5" /> Nova Nota
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setNewItemType('folder'); setTargetFolderId(item.id); setShowNewDialog(true); }} className="text-xs">
                    <FolderPlus className="w-3 h-3 mr-1.5" /> Nova Pasta
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-700" />
                </>
              )}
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

  if (!isOpen && !isMobile) {
    return (
      <div className="w-10 bg-gray-900/95 border-l border-gray-800 flex flex-col items-center py-2 gap-1 flex-shrink-0">
        <button onClick={onToggle} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white" title="Abrir Notas">
          <PanelRightOpen className="w-4 h-4" />
        </button>
        <div className="w-5 h-px bg-gray-800 my-1" />
        <FileText className="w-4 h-4 text-blue-400" />
      </div>
    );
  }

  return (
    <>
      <div className={cn(
        "bg-gray-900/95 border-l border-gray-800 flex flex-col flex-shrink-0 transition-all duration-300",
        isMobile ? "w-full" : "w-52"
      )}>
        {/* Header */}
        <div className="flex items-center gap-2 p-2 border-b border-gray-800">
          <FileText className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-medium text-white flex-1">Notas</span>
          <button onClick={() => { setNewItemType('folder'); setTargetFolderId(null); setShowNewDialog(true); }} className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-amber-400" title="Nova pasta">
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setNewItemType('note'); setTargetFolderId(null); setShowNewDialog(true); }} className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-primary" title="Nova nota">
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          {!isMobile && (
            <button onClick={onToggle} className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
              <PanelRightClose className="w-4 h-4" />
            </button>
          )}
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

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto p-1" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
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

      {/* New Item Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-white text-sm flex items-center gap-2">
              {newItemType === 'folder' ? <FolderPlus className="w-4 h-4 text-amber-400" /> : <FilePlus className="w-4 h-4 text-primary" />}
              {newItemType === 'folder' ? 'Nova Pasta' : 'Nova Nota'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-3">
            <Input
              autoFocus
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleCreateItem(); }}
              placeholder={newItemType === 'folder' ? 'Nome da pasta...' : 'Título da nota...'}
              className="bg-gray-800 border-gray-700 text-white text-sm h-9"
            />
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

// ============ MAIN WORKSPACE ============
export default function PlannerWorkspace({ flow, onBack, artistId }) {
  const queryClient = useQueryClient();
  
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [selectedNote, setSelectedNote] = useState(null);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobilePanel, setMobilePanel] = useState('canvas'); // 'nodes', 'canvas', 'notes', 'whatsapp'
  const [showWhatsAppConfig, setShowWhatsAppConfig] = useState(false);
  const [useEnhancedEditor, setUseEnhancedEditor] = useState(true);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setLeftSidebarOpen(false);
        setRightSidebarOpen(false);
      }
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch notes
  const { data: notes = [] } = useQuery({
    queryKey: ['planner-notes', flow?.id],
    queryFn: () => base44.entities.PlannerNote.filter({ flow_id: flow?.id }, '-updated_date', 500),
    enabled: !!flow?.id,
  });

  // Mutations
  const createNoteMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create({ ...data, flow_id: flow?.id, artist_id: artistId }),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      if (!newNote.is_folder) {
        setSelectedNote(newNote);
        setShowNoteEditor(true);
        if (isMobile) setMobilePanel('notes');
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
      if (selectedNote?.id === id) { setSelectedNote(null); setShowNoteEditor(false); }
      toast.success('Excluído!');
    },
  });

  const handleSelectNote = (note) => {
    setSelectedNote(note);
    setShowNoteEditor(true);
  };

  const handleCreateNote = (title, parentId) => createNoteMutation.mutate({ title, content: '', parent_id: parentId, is_folder: false });
  const handleCreateFolder = (title, parentId) => createNoteMutation.mutate({ title, content: '', parent_id: parentId, is_folder: true });
  const handleDeleteNote = (id) => { if (confirm('Excluir?')) deleteNoteMutation.mutate(id); };
  const handleSaveNote = async (id, data) => { await updateNoteMutation.mutateAsync({ id, data }); };

  const containerClass = isFullscreen ? "fixed inset-0 z-50" : "h-[calc(100vh-56px)]";

  // Mobile Layout
  if (isMobile) {
    return (
      <div className={cn(containerClass, "flex flex-col bg-gray-950")}>
        {/* Mobile Header */}
        <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-800 bg-gray-900/95 flex-shrink-0">
          <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-medium text-white flex-1 truncate text-sm">{flow?.title}</span>
          <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile Tabs */}
        <div className="flex border-b border-gray-800 bg-gray-900/80 flex-shrink-0 overflow-x-auto">
          {[
            { key: 'nodes', icon: Layers, label: 'Nodes' },
            { key: 'canvas', icon: Edit3, label: 'Canvas' },
            { key: 'notes', icon: FileText, label: 'Notas' },
            { key: 'whatsapp', icon: MessageCircle, label: 'WhatsApp' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setMobilePanel(tab.key)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors",
                mobilePanel === tab.key ? "text-primary border-b-2 border-primary bg-primary/5" : "text-gray-400"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Mobile Content */}
        <div className="flex-1 overflow-hidden">
          {mobilePanel === 'nodes' && (
            <NodesSidebar isOpen={true} onToggle={() => {}} isMobile={true} />
          )}
          {mobilePanel === 'canvas' && (
            <PlannerCanvas flow={flow} />
          )}
          {mobilePanel === 'notes' && (
            showNoteEditor && selectedNote ? (
              useEnhancedEditor ? (
                <EnhancedMarkdownEditor
                  initialContent={selectedNote.content}
                  initialTitle={selectedNote.title}
                  onSave={async (data) => { await handleSaveNote(selectedNote.id, data); }}
                  onTitleChange={(title) => {}}
                />
              ) : (
                <MarkdownEditor
                  note={selectedNote}
                  onSave={handleSaveNote}
                  onClose={() => setShowNoteEditor(false)}
                  isFullscreen={false}
                  onToggleFullscreen={() => {}}
                  isMobile={true}
                />
              )
            ) : (
              <NotesSidebar
                isOpen={true}
                onToggle={() => {}}
                isMobile={true}
                notes={notes}
                selectedNote={selectedNote}
                onSelectNote={handleSelectNote}
                onCreateNote={handleCreateNote}
                onCreateFolder={handleCreateFolder}
                onDeleteNote={handleDeleteNote}
              />
            )
          )}
          {mobilePanel === 'whatsapp' && (
            <div className="p-4 overflow-y-auto h-full">
              <WhatsAppBotConfig />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Desktop Layout
  return (
    <div className={cn(containerClass, "flex bg-gray-950")}>
      {/* Left Sidebar - Nodes */}
      <NodesSidebar isOpen={leftSidebarOpen} onToggle={() => setLeftSidebarOpen(!leftSidebarOpen)} isMobile={false} />

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-800 bg-gray-900/80 flex-shrink-0">
          <button onClick={onBack} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <Layers className="w-4 h-4 text-primary" />
          <span className="font-medium text-white truncate text-sm flex-1">{flow?.title}</span>
          
          {/* WhatsApp Bot Config Button */}
          <button 
            onClick={() => setShowWhatsAppConfig(true)} 
            className="p-1.5 hover:bg-white/10 rounded-lg text-green-400 hover:text-green-300"
            title="Configurar WhatsApp Bot"
          >
            <MessageCircle className="w-4 h-4" />
          </button>
          
          <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-hidden">
          <PlannerCanvas flow={flow} />
        </div>
      </div>

      {/* Right Sidebar - Notes */}
      <NotesSidebar
        isOpen={rightSidebarOpen}
        onToggle={() => setRightSidebarOpen(!rightSidebarOpen)}
        isMobile={false}
        notes={notes}
        selectedNote={selectedNote}
        onSelectNote={handleSelectNote}
        onCreateNote={handleCreateNote}
        onCreateFolder={handleCreateFolder}
        onDeleteNote={handleDeleteNote}
      />

      {/* Note Editor Modal */}
      {showNoteEditor && selectedNote && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
            {useEnhancedEditor ? (
              <EnhancedMarkdownEditor
                initialContent={selectedNote.content}
                initialTitle={selectedNote.title}
                onSave={async (data) => { 
                  await handleSaveNote(selectedNote.id, data); 
                  setShowNoteEditor(false);
                }}
                onTitleChange={(title) => {}}
              />
            ) : (
              <MarkdownEditor
                note={selectedNote}
                onSave={handleSaveNote}
                onClose={() => setShowNoteEditor(false)}
                isFullscreen={false}
                onToggleFullscreen={() => {}}
                isMobile={false}
              />
            )}
            <button 
              onClick={() => setShowNoteEditor(false)}
              className="absolute top-4 right-4 p-2 bg-gray-800 hover:bg-gray-700 rounded-full text-gray-400 hover:text-white z-10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp Config Modal */}
      {showWhatsAppConfig && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <WhatsAppBotConfig onClose={() => setShowWhatsAppConfig(false)} />
          </div>
        </div>
      )}
    </div>
  );
}