import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { 
  Folder, FolderOpen, FileText, Plus, Search, MoreVertical,
  ChevronRight, ChevronDown, Trash2, Edit2, Copy, Star,
  StarOff, Hash, Calendar, SortAsc, SortDesc, Grid, List,
  FolderPlus, FilePlus, X
} from 'lucide-react';
import { cn } from "@/lib/utils";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Input } from "@/components/ui/input";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

/**
 * NotesNavigator - Navegador de notas estilo Obsidian
 * Com árvore de pastas, drag-and-drop, busca e tags
 */
export default function NotesNavigator({ 
  onSelectNote, 
  selectedNoteId,
  onCreateNote,
  className 
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(new Set(['root']));
  const [viewMode, setViewMode] = useState('tree'); // tree, list, grid
  const [sortBy, setSortBy] = useState('updated'); // updated, created, title
  const [sortDir, setSortDir] = useState('desc');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  // Fetch notes
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 500),
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create(data),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      if (!newNote.is_folder) {
        onSelectNote?.(newNote);
      }
      toast.success(newNote.is_folder ? 'Pasta criada!' : 'Nota criada!');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      toast.success('Removido!');
    }
  });

  // Build tree structure
  const buildTree = useCallback((items, parentId = null) => {
    return items
      .filter(item => item.parent_id === parentId)
      .sort((a, b) => {
        // Folders first
        if (a.is_folder && !b.is_folder) return -1;
        if (!a.is_folder && b.is_folder) return 1;
        
        // Then sort by selected criteria
        if (sortBy === 'title') {
          return sortDir === 'asc' 
            ? (a.title || '').localeCompare(b.title || '')
            : (b.title || '').localeCompare(a.title || '');
        }
        if (sortBy === 'created') {
          return sortDir === 'asc'
            ? new Date(a.created_date) - new Date(b.created_date)
            : new Date(b.created_date) - new Date(a.created_date);
        }
        // Default: updated
        return sortDir === 'asc'
          ? new Date(a.updated_date) - new Date(b.updated_date)
          : new Date(b.updated_date) - new Date(a.updated_date);
      })
      .map(item => ({
        ...item,
        children: item.is_folder ? buildTree(items, item.id) : []
      }));
  }, [sortBy, sortDir]);

  const tree = buildTree(notes);

  // Filter notes by search
  const filteredNotes = search
    ? notes.filter(n => 
        n.title?.toLowerCase().includes(search.toLowerCase()) ||
        n.content?.toLowerCase().includes(search.toLowerCase()) ||
        n.tags?.some(t => t.toLowerCase().includes(search.toLowerCase()))
      )
    : null;

  // Toggle folder
  const toggleFolder = (id) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Create new folder
  const createFolder = (parentId = null) => {
    createMutation.mutate({
      title: 'Nova Pasta',
      is_folder: true,
      parent_id: parentId,
      order: 0
    });
  };

  // Create new note
  const createNote = (parentId = null) => {
    createMutation.mutate({
      title: 'Nova Nota',
      content: '',
      is_folder: false,
      parent_id: parentId,
      order: 0
    });
  };

  // Start renaming
  const startRename = (item) => {
    setEditingId(item.id);
    setEditingName(item.title);
  };

  // Save rename
  const saveRename = () => {
    if (editingId && editingName.trim()) {
      updateMutation.mutate({ id: editingId, data: { title: editingName.trim() } });
    }
    setEditingId(null);
    setEditingName('');
  };

  // Toggle pin
  const togglePin = (item) => {
    updateMutation.mutate({ 
      id: item.id, 
      data: { is_pinned: !item.is_pinned } 
    });
  };

  // Handle drag end
  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const itemId = result.draggableId;
    const destinationId = result.destination.droppableId;
    
    // Update parent_id
    updateMutation.mutate({
      id: itemId,
      data: { 
        parent_id: destinationId === 'root' ? null : destinationId,
        order: result.destination.index
      }
    });
  };

  // Render tree item
  const renderTreeItem = (item, depth = 0) => {
    const isExpanded = expandedFolders.has(item.id);
    const isSelected = selectedNoteId === item.id;
    const isEditing = editingId === item.id;

    return (
      <Draggable key={item.id} draggableId={item.id} index={item.order || 0}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
          >
            <div
              className={cn(
                "group flex items-center gap-1 px-2 py-1.5 rounded-lg cursor-pointer transition-colors",
                isSelected && "bg-primary/20 text-primary",
                !isSelected && "hover:bg-gray-800/50",
                snapshot.isDragging && "bg-gray-700 shadow-lg"
              )}
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
              onClick={() => {
                if (item.is_folder) {
                  toggleFolder(item.id);
                } else {
                  onSelectNote?.(item);
                }
              }}
            >
              {/* Expand/collapse icon */}
              {item.is_folder && (
                <button
                  onClick={(e) => { e.stopPropagation(); toggleFolder(item.id); }}
                  className="p-0.5 hover:bg-gray-700 rounded"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-gray-500" />
                  )}
                </button>
              )}

              {/* Icon */}
              {item.is_folder ? (
                isExpanded ? (
                  <FolderOpen className="w-4 h-4 text-amber-400 flex-shrink-0" />
                ) : (
                  <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
                )
              ) : (
                <FileText className={cn(
                  "w-4 h-4 flex-shrink-0",
                  item.is_pinned ? "text-amber-400" : "text-gray-500"
                )} />
              )}

              {/* Title */}
              {isEditing ? (
                <input
                  autoFocus
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={saveRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveRename();
                    if (e.key === 'Escape') { setEditingId(null); setEditingName(''); }
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 min-w-0 bg-gray-800 border border-gray-600 rounded px-1.5 py-0.5 text-sm text-white focus:outline-none focus:border-primary"
                />
              ) : (
                <span className="flex-1 min-w-0 text-sm truncate text-gray-300">
                  {item.title || 'Sem título'}
                </span>
              )}

              {/* Pin indicator */}
              {item.is_pinned && !item.is_folder && (
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              )}

              {/* Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-gray-700 rounded transition-opacity"
                  >
                    <MoreVertical className="w-3.5 h-3.5 text-gray-500" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem onClick={() => startRename(item)}>
                    <Edit2 className="w-3.5 h-3.5 mr-2" /> Renomear
                  </DropdownMenuItem>
                  {!item.is_folder && (
                    <DropdownMenuItem onClick={() => togglePin(item)}>
                      {item.is_pinned ? (
                        <><StarOff className="w-3.5 h-3.5 mr-2" /> Desafixar</>
                      ) : (
                        <><Star className="w-3.5 h-3.5 mr-2" /> Fixar</>
                      )}
                    </DropdownMenuItem>
                  )}
                  {item.is_folder && (
                    <>
                      <DropdownMenuItem onClick={() => createNote(item.id)}>
                        <FilePlus className="w-3.5 h-3.5 mr-2" /> Nova nota aqui
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => createFolder(item.id)}>
                        <FolderPlus className="w-3.5 h-3.5 mr-2" /> Nova pasta aqui
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={() => deleteMutation.mutate(item.id)}
                    className="text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Children */}
            {item.is_folder && isExpanded && (
              <Droppable droppableId={item.id} type="NOTE">
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}>
                    {item.children.map((child, index) => renderTreeItem(child, depth + 1))}
                    {provided.placeholder}
                    {item.children.length === 0 && (
                      <div 
                        className="text-xs text-gray-600 py-2"
                        style={{ paddingLeft: `${(depth + 1) * 16 + 24}px` }}
                      >
                        Pasta vazia
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            )}
          </div>
        )}
      </Draggable>
    );
  };

  // Render search results
  const renderSearchResults = () => {
    if (!filteredNotes) return null;

    return (
      <div className="space-y-1">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm">
            Nenhum resultado para "{search}"
          </div>
        ) : (
          filteredNotes.map(note => (
            <button
              key={note.id}
              onClick={() => onSelectNote?.(note)}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-colors",
                selectedNoteId === note.id ? "bg-primary/20" : "hover:bg-gray-800/50"
              )}
            >
              {note.is_folder ? (
                <Folder className="w-4 h-4 text-amber-400" />
              ) : (
                <FileText className="w-4 h-4 text-gray-500" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{note.title}</p>
                {note.content && (
                  <p className="text-xs text-gray-500 truncate">
                    {note.content.substring(0, 50)}...
                  </p>
                )}
              </div>
              {note.tags?.length > 0 && (
                <div className="flex gap-1">
                  {note.tags.slice(0, 2).map(tag => (
                    <JBadge key={tag} variant="secondary" size="sm">
                      #{tag}
                    </JBadge>
                  ))}
                </div>
              )}
            </button>
          ))
        )}
      </div>
    );
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Header */}
      <div className="p-3 border-b border-gray-800 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar notas..."
            className="pl-9 pr-8 bg-gray-800 border-gray-700 text-sm"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <JButton variant="ghost" size="sm" onClick={() => createNote()}>
              <FilePlus className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={() => createFolder()}>
              <FolderPlus className="w-4 h-4" />
            </JButton>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')}
              className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded"
            >
              {sortDir === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-2">
        {isLoading ? (
          <div className="flex items-center justify-center h-32 text-gray-500">
            Carregando...
          </div>
        ) : search ? (
          renderSearchResults()
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="root" type="NOTE">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}>
                  {tree.map((item, index) => renderTreeItem(item, 0))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}

        {/* Empty state */}
        {!isLoading && notes.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm mb-4">Nenhuma nota ainda</p>
            <JButton size="sm" onClick={() => createNote()}>
              <Plus className="w-4 h-4 mr-1" /> Criar Nota
            </JButton>
          </div>
        )}
      </div>
    </div>
  );
}