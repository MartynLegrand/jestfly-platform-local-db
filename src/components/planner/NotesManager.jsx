import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ReactQuill from 'react-quill';
import ReactMarkdown from 'react-markdown';
import { 
  FileText, Plus, Search, Trash2, Edit2, Save, X, 
  Folder, FolderOpen, ChevronRight, ChevronDown, Clock,
  Tag, Star, StarOff, MoreHorizontal, Copy, ExternalLink
} from "lucide-react";
import { Input } from "@/components/ui/input";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Quill modules configuration
const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    ['blockquote', 'code-block'],
    ['link', 'image'],
    ['clean']
  ],
};

const quillFormats = [
  'header', 'bold', 'italic', 'underline', 'strike',
  'color', 'background', 'list', 'bullet',
  'blockquote', 'code-block', 'link', 'image'
];

// Note colors
const NOTE_COLORS = [
  { name: 'default', bg: 'bg-surface', border: 'border-borderSubtle' },
  { name: 'blue', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  { name: 'purple', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
  { name: 'pink', bg: 'bg-pink-500/10', border: 'border-pink-500/30' },
  { name: 'amber', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  { name: 'emerald', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
  { name: 'red', bg: 'bg-red-500/10', border: 'border-red-500/30' },
];

export default function NotesManager({ onSelectNote, onAddNoteToCanvas, onEditNote }) {
  const [search, setSearch] = useState('');
  const [selectedNote, setSelectedNote] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [showNewNote, setShowNewNote] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  
  const queryClient = useQueryClient();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 100),
  });

  const createNote = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create(data),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      setShowNewNote(false);
      setNewNoteTitle('');
      setSelectedNote(newNote);
      setIsEditing(true);
      setEditTitle(newNote.title);
      setEditContent(newNote.content || '');
    }
  });

  const updateNote = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      setIsEditing(false);
    }
  });

  const deleteNote = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      setSelectedNote(null);
    }
  });

  const filteredNotes = notes.filter(note => 
    note.title?.toLowerCase().includes(search.toLowerCase()) ||
    note.content?.toLowerCase().includes(search.toLowerCase())
  );

  const pinnedNotes = filteredNotes.filter(n => n.is_pinned);
  const regularNotes = filteredNotes.filter(n => !n.is_pinned);

  const handleSave = () => {
    if (selectedNote) {
      updateNote.mutate({
        id: selectedNote.id,
        data: { title: editTitle, content: editContent }
      });
    }
  };

  const handleCreateNote = () => {
    if (!newNoteTitle.trim()) return;
    createNote.mutate({
      title: newNoteTitle,
      content: '',
      color: 'default'
    });
  };

  // When clicking edit, open in fullscreen canvas area instead
  const handleEditNote = (note) => {
    if (onEditNote) {
      onEditNote(note);
    }
  };

  // Notes list view
  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <div className="p-3 border-b border-gray-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Notes
          </h3>
          <JButton size="sm" onClick={() => setShowNewNote(true)} glow>
            <Plus className="w-4 h-4" />
          </JButton>
        </div>

        {/* New note input */}
        <AnimatePresence>
          {showNewNote && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex gap-2">
                <Input
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="Note title..."
                  className="flex-1 h-8 text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateNote()}
                  autoFocus
                />
                <JButton size="sm" onClick={handleCreateNote} disabled={!newNoteTitle.trim()}>
                  Create
                </JButton>
                <JButton variant="ghost" size="sm" onClick={() => { setShowNewNote(false); setNewNoteTitle(''); }}>
                  <X className="w-4 h-4" />
                </JButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="pl-9 h-10 text-sm bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 rounded-xl"
          />
        </div>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <div className="space-y-2">
            {[1,2,3].map(i => (
              <div key={i} className="h-16 bg-surfaceAlt animate-pulse rounded-lg" />
            ))}
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-10 h-10 text-textSecondary/30 mx-auto mb-2" />
            <p className="text-sm text-textSecondary">No notes yet</p>
          </div>
        ) : (
          <>
            {/* Pinned notes */}
            {pinnedNotes.length > 0 && (
              <div className="mb-3">
                <p className="text-xs text-textSecondary px-2 py-1 flex items-center gap-1">
                  <Star className="w-3 h-3" /> Pinned
                </p>
                {pinnedNotes.map(note => (
                  <NoteItem 
                    key={note.id} 
                    note={note} 
                    onClick={() => handleEditNote(note)}
                    onAddToCanvas={() => onAddNoteToCanvas?.(note)}
                    onEdit={() => handleEditNote(note)}
                  />
                ))}
              </div>
            )}

            {/* Regular notes */}
            {regularNotes.map(note => (
              <NoteItem 
                key={note.id} 
                note={note} 
                onClick={() => handleEditNote(note)}
                onAddToCanvas={() => onAddNoteToCanvas?.(note)}
                onEdit={() => handleEditNote(note)}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function NoteItem({ note, onClick, onAddToCanvas, onEdit }) {
  const preview = note.content?.replace(/<[^>]*>/g, '').slice(0, 80) || 'Empty note';

  return (
    <div
      onClick={onClick}
      className={cn(
        "p-3 rounded-xl cursor-pointer transition-all group",
        "border border-gray-700/50 hover:border-gray-600",
        "bg-gray-800/50 hover:bg-gray-700/50",
        "hover:shadow-lg hover:shadow-black/20"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-white text-sm truncate flex items-center gap-1.5">
            {note.is_pinned && <Star className="w-3 h-3 text-amber-400 flex-shrink-0" />}
            <FileText className="w-3 h-3 text-blue-400 flex-shrink-0" />
            {note.title}
          </p>
          <p className="text-xs text-gray-500 line-clamp-2 mt-1">{preview}</p>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
          <button 
            onClick={(e) => { e.stopPropagation(); onEdit?.(); }}
            className="p-1.5 rounded-lg hover:bg-gray-600"
            title="Edit note"
          >
            <Edit2 className="w-3 h-3 text-gray-400" />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onAddToCanvas(); }}
            className="p-1.5 rounded-lg hover:bg-gray-600"
            title="Add to canvas"
          >
            <ExternalLink className="w-3 h-3 text-gray-400" />
          </button>
        </div>
      </div>
      {note.tags?.length > 0 && (
        <div className="flex gap-1 mt-2">
          {note.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-gray-700 text-gray-400">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}