import React, { useState, useEffect } from 'react';
import ReactQuill from 'react-quill';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { 
  Save, Trash2, Plus, Search, Pin, Tag, 
  FileText, Clock, ChevronLeft
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const colorOptions = [
  { value: 'default', label: 'Default', class: 'bg-surface' },
  { value: 'purple', label: 'Purple', class: 'bg-purple-500/10 border-purple-500/30' },
  { value: 'blue', label: 'Blue', class: 'bg-blue-500/10 border-blue-500/30' },
  { value: 'green', label: 'Green', class: 'bg-emerald-500/10 border-emerald-500/30' },
  { value: 'amber', label: 'Amber', class: 'bg-amber-500/10 border-amber-500/30' },
  { value: 'pink', label: 'Pink', class: 'bg-pink-500/10 border-pink-500/30' },
];

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    ['blockquote', 'code-block'],
    ['link'],
    ['clean']
  ],
};

export default function NoteEditor({ artistId }) {
  const queryClient = useQueryClient();
  const [selectedNote, setSelectedNote] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes', artistId],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 50),
  });

  useEffect(() => {
    if (selectedNote) {
      setEditTitle(selectedNote.title);
      setEditContent(selectedNote.content || '');
      setHasChanges(false);
    }
  }, [selectedNote]);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PlannerNote.create(data),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      setSelectedNote(newNote);
      toast.success("Note created");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PlannerNote.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      setHasChanges(false);
      toast.success("Note saved");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-notes']);
      setSelectedNote(null);
      toast.success("Note deleted");
    }
  });

  const handleNewNote = () => {
    createMutation.mutate({
      title: 'Untitled Note',
      content: '',
      artist_id: artistId,
      tags: []
    });
  };

  const handleSave = () => {
    if (selectedNote) {
      updateMutation.mutate({
        id: selectedNote.id,
        data: { title: editTitle, content: editContent }
      });
    }
  };

  const handleDelete = () => {
    if (selectedNote && confirm('Delete this note?')) {
      deleteMutation.mutate(selectedNote.id);
    }
  };

  const handleTitleChange = (value) => {
    setEditTitle(value);
    setHasChanges(true);
  };

  const handleContentChange = (value) => {
    setEditContent(value);
    setHasChanges(true);
  };

  const filteredNotes = notes.filter(note => 
    note.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.content?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedNotes = filteredNotes.filter(n => n.is_pinned);
  const regularNotes = filteredNotes.filter(n => !n.is_pinned);

  return (
    <div className="grid grid-cols-12 gap-4 h-[600px]">
      {/* Notes List Sidebar */}
      <div className="col-span-4 flex flex-col bg-surface rounded-xl border border-borderSubtle overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-borderSubtle">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-textPrimary">Notes</h3>
            <JButton size="sm" variant="outline" onClick={handleNewNote}>
              <Plus className="w-4 h-4" />
            </JButton>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="pl-9 bg-surfaceAlt"
            />
          </div>
        </div>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {pinnedNotes.length > 0 && (
            <>
              <p className="text-xs text-textSecondary px-2 py-1">Pinned</p>
              {pinnedNotes.map(note => (
                <NoteListItem 
                  key={note.id} 
                  note={note} 
                  isSelected={selectedNote?.id === note.id}
                  onClick={() => setSelectedNote(note)}
                />
              ))}
            </>
          )}
          
          {regularNotes.length > 0 && (
            <>
              {pinnedNotes.length > 0 && (
                <p className="text-xs text-textSecondary px-2 py-1 mt-2">All Notes</p>
              )}
              {regularNotes.map(note => (
                <NoteListItem 
                  key={note.id} 
                  note={note} 
                  isSelected={selectedNote?.id === note.id}
                  onClick={() => setSelectedNote(note)}
                />
              ))}
            </>
          )}

          {filteredNotes.length === 0 && (
            <div className="text-center py-8 text-textSecondary">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No notes yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Editor Area */}
      <div className="col-span-8 flex flex-col bg-surface rounded-xl border border-borderSubtle overflow-hidden">
        {selectedNote ? (
          <>
            {/* Editor Header */}
            <div className="p-4 border-b border-borderSubtle flex items-center justify-between">
              <Input
                value={editTitle}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="text-lg font-semibold bg-transparent border-none px-0 focus-visible:ring-0"
                placeholder="Note title..."
              />
              <div className="flex items-center gap-2">
                {hasChanges && (
                  <JBadge variant="warning" size="sm">Unsaved</JBadge>
                )}
                <JButton variant="ghost" size="sm" onClick={handleDelete}>
                  <Trash2 className="w-4 h-4 text-red-400" />
                </JButton>
                <JButton size="sm" onClick={handleSave} disabled={!hasChanges}>
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </JButton>
              </div>
            </div>

            {/* Quill Editor */}
            <div className="flex-1 overflow-hidden">
              <ReactQuill
                theme="snow"
                value={editContent}
                onChange={handleContentChange}
                modules={quillModules}
                className="h-full [&_.ql-container]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-borderSubtle [&_.ql-toolbar]:bg-surfaceAlt [&_.ql-editor]:text-textPrimary [&_.ql-editor]:min-h-[400px]"
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-textSecondary">
            <div className="text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select a note or create a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NoteListItem({ note, isSelected, onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left p-3 rounded-lg transition-colors",
        isSelected 
          ? "bg-primary/20 border border-primary/30" 
          : "hover:bg-surfaceAlt border border-transparent"
      )}
    >
      <div className="flex items-start gap-2">
        {note.is_pinned && <Pin className="w-3 h-3 text-amber-400 mt-1 flex-shrink-0" />}
        <div className="flex-1 min-w-0">
          <p className={cn(
            "font-medium truncate",
            isSelected ? "text-primary" : "text-textPrimary"
          )}>
            {note.title || 'Untitled'}
          </p>
          <p className="text-xs text-textSecondary truncate mt-0.5">
            {note.content?.replace(/<[^>]*>/g, '').slice(0, 50) || 'No content'}
          </p>
        </div>
      </div>
    </button>
  );
}