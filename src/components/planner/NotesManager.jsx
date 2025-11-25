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

export default function NotesManager({ onSelectNote, onAddNoteToCanvas }) {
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

  // If a note is selected, show the editor - FULL SCREEN in sidebar
  if (selectedNote && isEditing) {
    return (
      <div className="flex flex-col h-full bg-gray-900">
        {/* Editor header */}
        <div className="p-3 border-b border-gray-700 flex items-center gap-2 bg-gray-800/50">
          <JButton variant="ghost" size="sm" onClick={() => { setSelectedNote(null); setIsEditing(false); }}>
            <X className="w-4 h-4" />
          </JButton>
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="flex-1 bg-gray-800 border-gray-700 text-lg font-semibold text-white placeholder:text-gray-500"
            placeholder="Note title..."
          />
          <JButton size="sm" onClick={handleSave} disabled={updateNote.isPending} glow>
            <Save className="w-4 h-4 mr-1" />
            Save
          </JButton>
        </div>

        {/* Rich text editor - properly sized */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <ReactQuill
            theme="snow"
            value={editContent}
            onChange={setEditContent}
            modules={quillModules}
            formats={quillFormats}
            className="flex-1 planner-quill-editor"
            placeholder="Write your note... Supports markdown and rich text"
          />
        </div>

        <style>{`
          .planner-quill-editor {
            display: flex;
            flex-direction: column;
            height: 100%;
          }
          .planner-quill-editor .ql-toolbar {
            background: #1f2937;
            border: none;
            border-bottom: 1px solid #374151;
            padding: 8px;
            flex-shrink: 0;
          }
          .planner-quill-editor .ql-toolbar button {
            color: #9ca3af;
          }
          .planner-quill-editor .ql-toolbar button:hover {
            color: #fff;
          }
          .planner-quill-editor .ql-toolbar button.ql-active {
            color: #818cf8;
          }
          .planner-quill-editor .ql-stroke {
            stroke: currentColor;
          }
          .planner-quill-editor .ql-fill {
            fill: currentColor;
          }
          .planner-quill-editor .ql-picker {
            color: #9ca3af;
          }
          .planner-quill-editor .ql-picker:hover {
            color: #fff;
          }
          .planner-quill-editor .ql-picker-options {
            background: #1f2937;
            border-color: #374151;
          }
          .planner-quill-editor .ql-container {
            flex: 1;
            overflow-y: auto;
            font-size: 14px;
            background: #111827;
            border: none;
          }
          .planner-quill-editor .ql-editor {
            color: #e5e7eb;
            padding: 20px;
            min-height: 300px;
            line-height: 1.8;
          }
          .planner-quill-editor .ql-editor::before {
            color: #6b7280;
            font-style: normal;
          }
          .planner-quill-editor .ql-editor h1 {
            color: #fff;
            font-size: 1.5em;
            margin-bottom: 0.5em;
          }
          .planner-quill-editor .ql-editor h2 {
            color: #fff;
            font-size: 1.25em;
            margin-bottom: 0.5em;
          }
          .planner-quill-editor .ql-editor a {
            color: #818cf8;
          }
          .planner-quill-editor .ql-editor blockquote {
            border-left: 4px solid #818cf8;
            padding-left: 16px;
            color: #9ca3af;
          }
          .planner-quill-editor .ql-editor pre {
            background: #1f2937;
            border-radius: 8px;
            padding: 12px;
            color: #e5e7eb;
          }
          .planner-quill-editor .ql-editor code {
            background: #374151;
            padding: 2px 6px;
            border-radius: 4px;
            color: #f472b6;
          }
        `}</style>
      </div>
    );
  }

  // Note preview mode
  if (selectedNote && !isEditing) {
    const colorConfig = NOTE_COLORS.find(c => c.name === selectedNote.color) || NOTE_COLORS[0];
    
    return (
      <div className="flex flex-col h-full">
        {/* Preview header */}
        <div className="p-3 border-b border-borderSubtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <JButton variant="ghost" size="sm" onClick={() => setSelectedNote(null)}>
              <X className="w-4 h-4" />
            </JButton>
            <h3 className="font-semibold text-textPrimary truncate">{selectedNote.title}</h3>
          </div>
          <div className="flex items-center gap-1">
            <JButton variant="ghost" size="sm" onClick={() => onAddNoteToCanvas?.(selectedNote)} title="Add to canvas">
              <ExternalLink className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={() => { setIsEditing(true); setEditTitle(selectedNote.title); setEditContent(selectedNote.content || ''); }}>
              <Edit2 className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={() => deleteNote.mutate(selectedNote.id)}>
              <Trash2 className="w-4 h-4 text-red-400" />
            </JButton>
          </div>
        </div>

        {/* Preview content */}
        <div className={cn("flex-1 overflow-y-auto p-4", colorConfig.bg)}>
          <div 
            className="prose prose-invert prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: selectedNote.content || '<p class="text-textSecondary">Empty note</p>' }}
          />
        </div>

        {/* Footer */}
        <div className="p-2 border-t border-borderSubtle text-xs text-textSecondary flex items-center gap-2">
          <Clock className="w-3 h-3" />
          Updated {new Date(selectedNote.updated_date).toLocaleDateString()}
        </div>
      </div>
    );
  }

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
                    onClick={() => setSelectedNote(note)}
                    onAddToCanvas={() => onAddNoteToCanvas?.(note)}
                  />
                ))}
              </div>
            )}

            {/* Regular notes */}
            {regularNotes.map(note => (
              <NoteItem 
                key={note.id} 
                note={note} 
                onClick={() => setSelectedNote(note)}
                onAddToCanvas={() => onAddNoteToCanvas?.(note)}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function NoteItem({ note, onClick, onAddToCanvas }) {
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
        <button 
          onClick={(e) => { e.stopPropagation(); onAddToCanvas(); }}
          className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-gray-600 transition-all"
          title="Add to canvas"
        >
          <ExternalLink className="w-3 h-3 text-gray-400" />
        </button>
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