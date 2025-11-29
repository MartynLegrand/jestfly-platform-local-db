import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from 'react-markdown';
import {
  FileText, Folder, FolderOpen, Plus, Search, MoreHorizontal, Trash2, 
  Edit3, ChevronRight, ChevronDown, File, FolderPlus, X, Check,
  Bold, Italic, List, ListOrdered, Quote, Code, Link2, Image,
  Heading1, Heading2, Heading3, Eye, Edit, SplitSquareHorizontal,
  Pin, PinOff, Hash, Calendar, LayoutGrid, LayoutList, Menu,
  ArrowLeft, Save, Loader2, Maximize2, Minimize2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ============ FILE TREE COMPONENT ============
function FileTreeItem({ item, level = 0, selectedId, onSelect, onDelete, onRename, onMove, expandedFolders, toggleFolder, allItems }) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(item.title);
  const isExpanded = expandedFolders.has(item.id);
  const children = allItems.filter(i => i.parent_id === item.id).sort((a, b) => {
    if (a.is_folder && !b.is_folder) return -1;
    if (!a.is_folder && b.is_folder) return 1;
    return (a.order || 0) - (b.order || 0);
  });

  const handleRename = () => {
    if (newName.trim() && newName !== item.title) {
      onRename(item.id, newName.trim());
    }
    setIsRenaming(false);
  };

  return (
    <div>
      <div
        className={cn(
          "group flex items-center gap-1 py-1.5 px-2 rounded-lg cursor-pointer transition-all",
          "hover:bg-white/5",
          selectedId === item.id && "bg-primary/20 text-primary"
        )}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => item.is_folder ? toggleFolder(item.id) : onSelect(item)}
      >
        {item.is_folder ? (
          <button onClick={(e) => { e.stopPropagation(); toggleFolder(item.id); }} className="p-0.5">
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-gray-500" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-500" />}
          </button>
        ) : (
          <span className="w-4" />
        )}
        
        {item.is_folder ? (
          isExpanded ? <FolderOpen className="w-4 h-4 text-amber-400 flex-shrink-0" /> : <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
        ) : (
          <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
        )}
        
        {isRenaming ? (
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') setIsRenaming(false); }}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 bg-gray-800 border border-gray-600 rounded px-1.5 py-0.5 text-sm text-white focus:outline-none focus:border-primary"
          />
        ) : (
          <span className={cn(
            "flex-1 text-sm truncate",
            selectedId === item.id ? "text-white font-medium" : "text-gray-300"
          )}>
            {item.title}
          </span>
        )}

        {item.is_pinned && <Pin className="w-3 h-3 text-amber-400 flex-shrink-0" />}

        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <button className="p-1 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded transition-all">
              <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700 min-w-[140px]">
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setIsRenaming(true); }}>
              <Edit3 className="w-3.5 h-3.5 mr-2" /> Renomear
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-gray-700" />
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(item.id); }} className="text-red-400">
              <Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Children */}
      <AnimatePresence>
        {item.is_folder && isExpanded && children.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {children.map(child => (
              <FileTreeItem
                key={child.id}
                item={child}
                level={level + 1}
                selectedId={selectedId}
                onSelect={onSelect}
                onDelete={onDelete}
                onRename={onRename}
                onMove={onMove}
                expandedFolders={expandedFolders}
                toggleFolder={toggleFolder}
                allItems={allItems}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ FILE TREE PANEL ============
function FileTreePanel({ 
  notes, 
  selectedNote, 
  onSelectNote, 
  onCreateNote, 
  onCreateFolder, 
  onDeleteItem, 
  onRenameItem,
  isCollapsed,
  onToggleCollapse,
  isMobile 
}) {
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

  // Filter notes based on search
  const filteredNotes = search
    ? notes.filter(n => n.title?.toLowerCase().includes(search.toLowerCase()))
    : notes;

  // Get root items (no parent)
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

  if (isCollapsed && !isMobile) {
    return (
      <div className="w-12 bg-gray-900/95 border-r border-gray-800 flex flex-col items-center py-3 gap-2">
        <button onClick={onToggleCollapse} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
          <Menu className="w-5 h-5" />
        </button>
        <button onClick={() => { setNewItemType('note'); setShowNewDialog(true); }} className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
          <Plus className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <>
      <div className={cn(
        "bg-gray-900/95 border-r border-gray-800 flex flex-col h-full",
        isMobile ? "w-full" : "w-64"
      )}>
        {/* Header */}
        <div className="p-3 border-b border-gray-800 flex items-center gap-2">
          {!isMobile && (
            <button onClick={onToggleCollapse} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
              <Menu className="w-4 h-4" />
            </button>
          )}
          <h3 className="font-semibold text-white flex-1">Notas</h3>
          <button 
            onClick={() => { setNewItemType('folder'); setShowNewDialog(true); }}
            className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"
            title="Nova pasta"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button 
            onClick={() => { setNewItemType('note'); setShowNewDialog(true); }}
            className="p-1.5 hover:bg-primary/20 rounded-lg text-primary hover:text-primary"
            title="Nova nota"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              placeholder="Buscar notas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-gray-800/50 border-gray-700 h-9 text-sm text-white placeholder:text-gray-500 rounded-lg"
            />
          </div>
        </div>

        {/* File Tree */}
        <div className="flex-1 overflow-y-auto p-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
          {rootItems.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-10 h-10 text-gray-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">
                {search ? 'Nenhuma nota encontrada' : 'Nenhuma nota ainda'}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setNewItemType('note'); setShowNewDialog(true); }}
                className="mt-2 text-primary"
              >
                <Plus className="w-4 h-4 mr-1" /> Criar primeira nota
              </Button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {rootItems.map(item => (
                <FileTreeItem
                  key={item.id}
                  item={item}
                  level={0}
                  selectedId={selectedNote?.id}
                  onSelect={onSelectNote}
                  onDelete={onDeleteItem}
                  onRename={onRenameItem}
                  onMove={() => {}}
                  expandedFolders={expandedFolders}
                  toggleFolder={toggleFolder}
                  allItems={filteredNotes}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Item Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">
              {newItemType === 'folder' ? 'Nova Pasta' : 'Nova Nota'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">Nome</label>
              <Input
                autoFocus
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCreateItem(); }}
                placeholder={newItemType === 'folder' ? 'Nome da pasta...' : 'Título da nota...'}
                className="bg-gray-800 border-gray-700 text-white"
              />
            </div>
            {folders.length > 0 && (
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Pasta (opcional)</label>
                <select
                  value={newItemParent || ''}
                  onChange={(e) => setNewItemParent(e.target.value || null)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
                >
                  <option value="">Raiz</option>
                  {folders.map(f => (
                    <option key={f.id} value={f.id}>{f.title}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNewDialog(false)}>Cancelar</Button>
            <Button onClick={handleCreateItem} disabled={!newItemName.trim()}>Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============ MARKDOWN EDITOR ============
function MarkdownEditor({ note, onSave, onClose, isFullscreen, onToggleFullscreen, isMobile }) {
  const [content, setContent] = useState(note?.content || '');
  const [title, setTitle] = useState(note?.title || '');
  const [viewMode, setViewMode] = useState('edit'); // 'edit', 'preview', 'split'
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    setContent(note?.content || '');
    setTitle(note?.title || '');
    setHasChanges(false);
  }, [note?.id]);

  const handleSave = async () => {
    setIsSaving(true);
    await onSave(note.id, { title, content });
    setIsSaving(false);
    setHasChanges(false);
  };

  const handleContentChange = (newContent) => {
    setContent(newContent);
    setHasChanges(true);
  };

  const handleTitleChange = (newTitle) => {
    setTitle(newTitle);
    setHasChanges(true);
  };

  // Markdown toolbar actions
  const insertMarkdown = (before, after = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const newContent = content.substring(0, start) + before + selectedText + after + content.substring(end);
    handleContentChange(newContent);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, end + before.length);
    }, 0);
  };

  const toolbarButtons = [
    { icon: Bold, action: () => insertMarkdown('**', '**'), title: 'Negrito' },
    { icon: Italic, action: () => insertMarkdown('*', '*'), title: 'Itálico' },
    { icon: Heading1, action: () => insertMarkdown('# '), title: 'Título 1' },
    { icon: Heading2, action: () => insertMarkdown('## '), title: 'Título 2' },
    { icon: Heading3, action: () => insertMarkdown('### '), title: 'Título 3' },
    { icon: List, action: () => insertMarkdown('- '), title: 'Lista' },
    { icon: ListOrdered, action: () => insertMarkdown('1. '), title: 'Lista numerada' },
    { icon: Quote, action: () => insertMarkdown('> '), title: 'Citação' },
    { icon: Code, action: () => insertMarkdown('`', '`'), title: 'Código' },
    { icon: Link2, action: () => insertMarkdown('[', '](url)'), title: 'Link' },
    { icon: Image, action: () => insertMarkdown('![alt](', ')'), title: 'Imagem' },
  ];

  if (!note) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950">
        <div className="text-center">
          <FileText className="w-16 h-16 text-gray-700 mx-auto mb-4" />
          <p className="text-gray-500">Selecione uma nota para editar</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex-1 flex flex-col bg-gray-950 h-full",
      isFullscreen && "fixed inset-0 z-50"
    )}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-800 bg-gray-900/50 flex-shrink-0">
        {isMobile && (
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="flex-1 bg-transparent text-lg font-semibold text-white focus:outline-none"
          placeholder="Título da nota..."
        />
        <div className="flex items-center gap-1">
          {hasChanges && <span className="text-xs text-amber-400 mr-2">Alterações não salvas</span>}
          <button
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
              hasChanges ? "bg-primary text-white hover:bg-primary/90" : "bg-gray-800 text-gray-400"
            )}
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar
          </button>
          <button onClick={onToggleFullscreen} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          {!isMobile && (
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-1 px-4 py-2 border-b border-gray-800 bg-gray-900/30 flex-shrink-0 overflow-x-auto">
        <div className="flex items-center gap-0.5 mr-3">
          {toolbarButtons.map((btn, i) => (
            <button
              key={i}
              onClick={btn.action}
              title={btn.title}
              className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
            >
              <btn.icon className="w-4 h-4" />
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <div className="flex items-center bg-gray-800 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('edit')}
            className={cn("p-1.5 rounded-md transition-colors", viewMode === 'edit' ? "bg-primary text-white" : "text-gray-400 hover:text-white")}
            title="Editar"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={cn("p-1.5 rounded-md transition-colors hidden md:block", viewMode === 'split' ? "bg-primary text-white" : "text-gray-400 hover:text-white")}
            title="Dividir"
          >
            <SplitSquareHorizontal className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={cn("p-1.5 rounded-md transition-colors", viewMode === 'preview' ? "bg-primary text-white" : "text-gray-400 hover:text-white")}
            title="Visualizar"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor / Preview */}
      <div className="flex-1 overflow-hidden">
        <div className={cn("h-full flex", viewMode === 'split' ? "divide-x divide-gray-800" : "")}>
          {/* Editor */}
          {(viewMode === 'edit' || viewMode === 'split') && (
            <div className={cn("h-full overflow-auto", viewMode === 'split' ? "w-1/2" : "w-full")}>
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                className="w-full h-full p-6 bg-transparent text-gray-200 text-base leading-relaxed resize-none focus:outline-none font-mono"
                placeholder="Comece a escrever em Markdown..."
                style={{ minHeight: '100%' }}
              />
            </div>
          )}

          {/* Preview */}
          {(viewMode === 'preview' || viewMode === 'split') && (
            <div className={cn("h-full overflow-auto", viewMode === 'split' ? "w-1/2" : "w-full")}>
              <div className="p-6 prose prose-invert prose-sm max-w-none">
                <ReactMarkdown
                  components={{
                    h1: ({ children }) => <h1 className="text-2xl font-bold text-white mb-4 pb-2 border-b border-gray-700">{children}</h1>,
                    h2: ({ children }) => <h2 className="text-xl font-semibold text-white mt-6 mb-3">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-lg font-medium text-white mt-4 mb-2">{children}</h3>,
                    p: ({ children }) => <p className="text-gray-300 mb-3 leading-relaxed">{children}</p>,
                    ul: ({ children }) => <ul className="list-disc list-inside text-gray-300 mb-3 space-y-1">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal list-inside text-gray-300 mb-3 space-y-1">{children}</ol>,
                    li: ({ children }) => <li className="text-gray-300">{children}</li>,
                    blockquote: ({ children }) => <blockquote className="border-l-4 border-primary pl-4 my-4 text-gray-400 italic">{children}</blockquote>,
                    code: ({ inline, children }) => inline 
                      ? <code className="px-1.5 py-0.5 bg-gray-800 rounded text-pink-400 text-sm font-mono">{children}</code>
                      : <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto my-3"><code className="text-gray-300 text-sm font-mono">{children}</code></pre>,
                    a: ({ href, children }) => <a href={href} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>,
                    img: ({ src, alt }) => <img src={src} alt={alt} className="rounded-lg max-w-full my-3" />,
                  }}
                >
                  {content || '*Nenhum conteúdo ainda...*'}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-gray-800 bg-gray-900/30 text-xs text-gray-500 flex-shrink-0">
        <span>{content.length} caracteres</span>
        <span>{content.split(/\s+/).filter(Boolean).length} palavras</span>
      </div>
    </div>
  );
}

// ============ MAIN OBSIDIAN NOTES COMPONENT ============
export default function ObsidianNotes({ isOpen, onClose, onAddToCanvas }) {
  const [selectedNote, setSelectedNote] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileTree, setShowMobileTree] = useState(true);
  const queryClient = useQueryClient();

  // Check mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch notes
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 500),
    enabled: isOpen,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create(data),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      if (!newNote.is_folder) {
        setSelectedNote(newNote);
        if (isMobile) setShowMobileTree(false);
      }
      toast.success(newNote.is_folder ? 'Pasta criada!' : 'Nota criada!');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      toast.success('Salvo!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      if (selectedNote?.id === deleteMutation.variables) {
        setSelectedNote(null);
      }
      toast.success('Excluído!');
    },
  });

  const handleCreateNote = (title, parentId = null) => {
    createMutation.mutate({
      title,
      content: '',
      parent_id: parentId,
      is_folder: false,
      order: notes.filter(n => n.parent_id === parentId).length,
    });
  };

  const handleCreateFolder = (title, parentId = null) => {
    createMutation.mutate({
      title,
      content: '',
      parent_id: parentId,
      is_folder: true,
      order: notes.filter(n => n.parent_id === parentId).length,
    });
  };

  const handleDeleteItem = (id) => {
    if (confirm('Tem certeza que deseja excluir?')) {
      // Also delete children if folder
      const item = notes.find(n => n.id === id);
      if (item?.is_folder) {
        const children = notes.filter(n => n.parent_id === id);
        children.forEach(child => deleteMutation.mutate(child.id));
      }
      deleteMutation.mutate(id);
    }
  };

  const handleRenameItem = (id, newTitle) => {
    updateMutation.mutate({ id, data: { title: newTitle } });
  };

  const handleSaveNote = async (id, data) => {
    await updateMutation.mutateAsync({ id, data });
  };

  const handleSelectNote = (note) => {
    setSelectedNote(note);
    if (isMobile) setShowMobileTree(false);
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={cn(
        "fixed inset-0 z-50 bg-gray-950",
        isFullscreen ? "z-[100]" : ""
      )}
    >
      <div className="h-full flex">
        {/* File Tree - Desktop or Mobile when showing */}
        {(!isMobile || showMobileTree) && (
          <FileTreePanel
            notes={notes}
            selectedNote={selectedNote}
            onSelectNote={handleSelectNote}
            onCreateNote={handleCreateNote}
            onCreateFolder={handleCreateFolder}
            onDeleteItem={handleDeleteItem}
            onRenameItem={handleRenameItem}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            isMobile={isMobile}
          />
        )}

        {/* Editor - Desktop always, Mobile when note selected */}
        {(!isMobile || !showMobileTree) && (
          <MarkdownEditor
            note={selectedNote}
            onSave={handleSaveNote}
            onClose={() => {
              if (isMobile) {
                setShowMobileTree(true);
              } else {
                onClose();
              }
            }}
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
            isMobile={isMobile}
          />
        )}
      </div>

      {/* Close button (desktop) */}
      {!isMobile && !isFullscreen && (
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white z-10"
        >
          <X className="w-5 h-5" />
        </button>
      )}
    </motion.div>
  );
}

export { FileTreePanel, MarkdownEditor };