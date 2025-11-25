import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Search, Plus, FolderPlus, FilePlus, Settings, 
  ChevronLeft, ChevronRight, FileText, X
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import FileTree from "./FileTree";
import MarkdownEditor from "./MarkdownEditor";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function ObsidianNotes({ onClose }) {
  const [selectedNote, setSelectedNote] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState([]);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newItemType, setNewItemType] = useState('note'); // 'note' or 'folder'
  const [newItemName, setNewItemName] = useState('');
  const [newItemParent, setNewItemParent] = useState(null);
  
  const queryClient = useQueryClient();
  
  // Fetch all notes and folders
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes-all'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 500),
  });
  
  // Filter notes for search
  const filteredNotes = searchQuery 
    ? notes.filter(n => 
        n.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notes;
  
  // Load note content when selected
  useEffect(() => {
    if (selectedNote) {
      setEditContent(selectedNote.content || '');
      setEditTitle(selectedNote.title || '');
      setHasChanges(false);
    }
  }, [selectedNote?.id]);
  
  // Create note mutation
  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create(data),
    onSuccess: (newItem) => {
      queryClient.invalidateQueries(['planner-notes-all']);
      if (!newItem.is_folder) {
        setSelectedNote(newItem);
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
  
  // Update note mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries(['planner-notes-all']);
      setHasChanges(false);
      // Update selected note with new data
      if (selectedNote?.id === updated.id) {
        setSelectedNote(prev => ({ ...prev, ...updated }));
      }
      toast.success('Saved');
    }
  });
  
  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes-all']);
      setSelectedNote(null);
      toast.success('Deleted');
    }
  });
  
  // Handlers
  const handleCreateNew = (type, parentId = null) => {
    setNewItemType(type);
    setNewItemParent(parentId);
    setNewItemName('');
    setShowNewDialog(true);
  };
  
  const handleConfirmCreate = () => {
    if (!newItemName.trim()) return;
    
    const path = newItemParent 
      ? `${notes.find(n => n.id === newItemParent)?.path || ''}/${newItemName}`
      : `/${newItemName}`;
    
    createMutation.mutate({
      title: newItemName.trim(),
      content: '',
      is_folder: newItemType === 'folder',
      parent_id: newItemParent,
      path: path
    });
  };
  
  const handleSave = () => {
    if (!selectedNote) return;
    
    // Extract linked notes from content
    const linkRegex = /\[\[([^\]]+)\]\]/g;
    const linkedTitles = [];
    let match;
    while ((match = linkRegex.exec(editContent)) !== null) {
      linkedTitles.push(match[1]);
    }
    const linkedNoteIds = notes
      .filter(n => linkedTitles.some(t => t.toLowerCase() === n.title?.toLowerCase()))
      .map(n => n.id);
    
    updateMutation.mutate({
      id: selectedNote.id,
      data: { 
        title: editTitle,
        content: editContent,
        linked_notes: linkedNoteIds
      }
    });
  };
  
  const handleDelete = () => {
    if (!selectedNote) return;
    if (confirm(`Delete "${selectedNote.title}"?`)) {
      deleteMutation.mutate(selectedNote.id);
    }
  };
  
  const handleRename = (id, newTitle) => {
    updateMutation.mutate({
      id,
      data: { title: newTitle }
    });
  };
  
  const handleTogglePin = () => {
    if (!selectedNote) return;
    updateMutation.mutate({
      id: selectedNote.id,
      data: { is_pinned: !selectedNote.is_pinned }
    });
  };
  
  const handleContentChange = (content) => {
    setEditContent(content);
    setHasChanges(true);
  };
  
  const handleNavigateToNote = (note) => {
    if (hasChanges) {
      if (confirm('You have unsaved changes. Save before navigating?')) {
        handleSave();
      }
    }
    setSelectedNote(note);
  };
  
  return (
    <div className="flex h-full bg-gray-900">
      {/* Sidebar */}
      <motion.div 
        className={cn(
          "flex flex-col border-r border-gray-800 bg-gray-900",
          sidebarCollapsed ? "w-12" : "w-64"
        )}
        animate={{ width: sidebarCollapsed ? 48 : 256 }}
        transition={{ duration: 0.2 }}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-3 border-b border-gray-800">
          {!sidebarCollapsed && (
            <span className="font-semibold text-white text-sm">Notes</span>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1 rounded hover:bg-gray-800 text-gray-400"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>
        
        {!sidebarCollapsed && (
          <>
            {/* Actions */}
            <div className="flex items-center gap-1 p-2 border-b border-gray-800">
              <button
                onClick={() => handleCreateNew('note')}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 text-xs"
              >
                <FilePlus className="w-3 h-3" />
                Note
              </button>
              <button
                onClick={() => handleCreateNew('folder')}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 text-xs"
              >
                <FolderPlus className="w-3 h-3" />
                Folder
              </button>
            </div>
            
            {/* Search */}
            <div className="p-2 border-b border-gray-800">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="h-8 pl-8 text-xs bg-gray-800 border-gray-700 text-white"
                />
              </div>
            </div>
            
            {/* File Tree */}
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
                  selectedId={selectedNote?.id}
                  onSelectNote={handleNavigateToNote}
                  onCreateNote={(parentId) => handleCreateNew('note', parentId)}
                  onCreateFolder={(parentId) => handleCreateNew('folder', parentId)}
                  onDelete={(item) => {
                    if (confirm(`Delete "${item.title}"?`)) {
                      deleteMutation.mutate(item.id);
                    }
                  }}
                  onRename={handleRename}
                  expandedFolders={expandedFolders}
                  setExpandedFolders={setExpandedFolders}
                />
              )}
            </div>
          </>
        )}
        
        {sidebarCollapsed && (
          <div className="flex flex-col items-center gap-2 p-2">
            <button
              onClick={() => handleCreateNew('note')}
              className="p-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30"
              title="New Note"
            >
              <FilePlus className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleCreateNew('folder')}
              className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700"
              title="New Folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>
        )}
      </motion.div>
      
      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col">
        {selectedNote && !selectedNote.is_folder ? (
          <>
            {/* Note Title */}
            <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-800">
              <FileText className="w-5 h-5 text-blue-400" />
              <input
                value={editTitle}
                onChange={(e) => { setEditTitle(e.target.value); setHasChanges(true); }}
                className="flex-1 text-lg font-semibold bg-transparent text-white border-none focus:outline-none"
                placeholder="Note title..."
              />
              {hasChanges && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
                  Unsaved
                </span>
              )}
              {onClose && (
                <button
                  onClick={onClose}
                  className="p-1.5 rounded hover:bg-gray-800 text-gray-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            {/* Markdown Editor */}
            <div className="flex-1 overflow-hidden">
              <MarkdownEditor
                note={selectedNote}
                content={editContent}
                onChange={handleContentChange}
                onSave={handleSave}
                onDelete={handleDelete}
                onTogglePin={handleTogglePin}
                notes={notes}
                onNavigateToNote={handleNavigateToNote}
                hasChanges={hasChanges}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg mb-2">No note selected</p>
              <p className="text-sm">Select a note from the sidebar or create a new one</p>
              <button
                onClick={() => handleCreateNew('note')}
                className="mt-4 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 text-sm"
              >
                <FilePlus className="w-4 h-4 inline mr-2" />
                Create Note
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* New Item Dialog */}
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