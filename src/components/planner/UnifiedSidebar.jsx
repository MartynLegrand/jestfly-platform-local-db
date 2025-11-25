import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Grid3X3, FileText, Search, Plus, FolderPlus, FilePlus,
  ChevronLeft, ChevronRight, Layers, GripVertical
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import FileTree from "./FileTree";
import NodeList from "./NodeList";

export default function UnifiedSidebar({ 
  viewMode, 
  setViewMode,
  selectedNoteId,
  onSelectNote,
  onAddNodeToCanvas,
  collapsed,
  onToggleCollapse
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState([]);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newItemType, setNewItemType] = useState('note');
  const [newItemName, setNewItemName] = useState('');
  const [newItemParent, setNewItemParent] = useState(null);
  
  const queryClient = useQueryClient();
  
  // Fetch all notes/folders
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes-all'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 500),
  });
  
  // Filter for search
  const filteredNotes = searchQuery 
    ? notes.filter(n => 
        n.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notes;
  
  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create(data),
    onSuccess: (newItem) => {
      queryClient.invalidateQueries(['planner-notes-all']);
      if (!newItem.is_folder) {
        onSelectNote(newItem);
      }
      if (newItem.parent_id) {
        setExpandedFolders(prev => 
          prev.includes(newItem.parent_id) ? prev : [...prev, newItem.parent_id]
        );
      }
      toast.success(newItem.is_folder ? 'Folder created' : 'Note created');
      setShowNewDialog(false);
      setNewItemName('');
      setNewItemParent(null);
    }
  });
  
  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes-all']);
    }
  });
  
  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes-all']);
      toast.success('Deleted');
    }
  });
  
  const handleCreateNew = (type, parentId = null) => {
    setNewItemType(type);
    setNewItemParent(parentId);
    setNewItemName('');
    setShowNewDialog(true);
  };
  
  const handleConfirmCreate = () => {
    if (!newItemName.trim()) return;
    
    const parentNote = newItemParent ? notes.find(n => n.id === newItemParent) : null;
    const path = parentNote 
      ? `${parentNote.path || ''}/${newItemName}`
      : `/${newItemName}`;
    
    // Get max order in parent
    const siblings = notes.filter(n => n.parent_id === newItemParent);
    const maxOrder = siblings.reduce((max, n) => Math.max(max, n.order || 0), 0);
    
    createMutation.mutate({
      title: newItemName.trim(),
      content: '',
      is_folder: newItemType === 'folder',
      parent_id: newItemParent,
      path: path,
      order: maxOrder + 1
    });
  };
  
  const handleRename = (id, newTitle) => {
    updateMutation.mutate({ id, data: { title: newTitle } });
  };
  
  const handleUpdateItem = (id, updates) => {
    updateMutation.mutate({ id, data: updates });
  };
  
  const handleReorder = (itemId, newParentId, newIndex) => {
    // Get siblings in new location
    const siblings = notes.filter(n => n.parent_id === newParentId && n.id !== itemId);
    
    // Calculate new order
    let newOrder = 0;
    if (newIndex === 0) {
      newOrder = siblings.length > 0 ? (siblings[0]?.order || 0) - 1 : 0;
    } else if (newIndex >= siblings.length) {
      newOrder = siblings.length > 0 ? (siblings[siblings.length - 1]?.order || 0) + 1 : 0;
    } else {
      const prevOrder = siblings[newIndex - 1]?.order || 0;
      const nextOrder = siblings[newIndex]?.order || prevOrder + 2;
      newOrder = (prevOrder + nextOrder) / 2;
    }
    
    updateMutation.mutate({
      id: itemId,
      data: { parent_id: newParentId, order: newOrder }
    });
  };
  
  const handleDelete = (item) => {
    if (confirm(`Delete "${item.title}"?`)) {
      deleteMutation.mutate(item.id);
    }
  };
  
  // Collapsed state
  if (collapsed) {
    return (
      <div className="w-12 bg-gray-900 border-r border-gray-800 flex flex-col items-center py-3 gap-2">
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="w-8 h-px bg-gray-800 my-1" />
        <button 
          onClick={() => { onToggleCollapse(); setViewMode('canvas'); }}
          className={cn(
            "p-2 rounded-lg transition-colors",
            viewMode === 'canvas' ? "bg-primary/20 text-primary" : "text-gray-400 hover:text-white hover:bg-gray-800"
          )}
          title="Canvas"
        >
          <Grid3X3 className="w-5 h-5" />
        </button>
        <button 
          onClick={() => { onToggleCollapse(); setViewMode('notes'); }}
          className={cn(
            "p-2 rounded-lg transition-colors",
            viewMode === 'notes' ? "bg-primary/20 text-primary" : "text-gray-400 hover:text-white hover:bg-gray-800"
          )}
          title="Notes"
        >
          <FileText className="w-5 h-5" />
        </button>
      </div>
    );
  }
  
  return (
    <div className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      {/* Header with tabs */}
      <div className="p-2 border-b border-gray-800">
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <div className="flex-1 flex bg-gray-800 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('canvas')}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all",
                viewMode === 'canvas' 
                  ? "bg-primary text-white" 
                  : "text-gray-400 hover:text-white"
              )}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Canvas
            </button>
            <button
              onClick={() => setViewMode('notes')}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all",
                viewMode === 'notes' 
                  ? "bg-primary text-white" 
                  : "text-gray-400 hover:text-white"
              )}
            >
              <FileText className="w-3.5 h-3.5" />
              Notes
            </button>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {viewMode === 'canvas' ? (
          <NodeList onAddNode={onAddNodeToCanvas} />
        ) : (
          <>
            {/* Notes actions */}
            <div className="p-2 border-b border-gray-800 space-y-2">
              <div className="flex gap-1">
                <button
                  onClick={() => handleCreateNew('note')}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 text-xs font-medium"
                >
                  <FilePlus className="w-3.5 h-3.5" />
                  Note
                </button>
                <button
                  onClick={() => handleCreateNew('folder')}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 text-xs font-medium"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Folder
                </button>
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="h-8 pl-8 text-xs bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                />
              </div>
            </div>
            
            {/* File tree */}
            <div className="flex-1 overflow-y-auto p-2">
              {isLoading ? (
                <div className="space-y-2">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-6 bg-gray-800 animate-pulse rounded" />
                  ))}
                </div>
              ) : (
                <FileTree
                  notes={filteredNotes}
                  selectedId={selectedNoteId}
                  onSelectNote={onSelectNote}
                  onCreateNote={(parentId) => handleCreateNew('note', parentId)}
                  onCreateFolder={(parentId) => handleCreateNew('folder', parentId)}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  onUpdateItem={handleUpdateItem}
                  onReorder={handleReorder}
                  expandedFolders={expandedFolders}
                  setExpandedFolders={setExpandedFolders}
                />
              )}
            </div>
          </>
        )}
      </div>
      
      {/* New item dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-white">
              {newItemType === 'folder' ? 'New Folder' : 'New Note'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder={newItemType === 'folder' ? 'Folder name...' : 'Note title...'}
              className="bg-gray-800 border-gray-700 text-white"
              onKeyDown={(e) => e.key === 'Enter' && handleConfirmCreate()}
              autoFocus
            />
            {newItemParent && (
              <p className="text-xs text-gray-500 mt-2">
                Inside: {notes.find(n => n.id === newItemParent)?.title}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNewDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmCreate} disabled={!newItemName.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}