import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { FileText, Plus, Search, MoreHorizontal, Trash2, Edit3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import JButton from "@/components/ui/JButton";
import { cn } from "@/lib/utils";

function NotesManager({ onAddNoteToCanvas, onEditNote }) {
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['planner-notes'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 100),
  });

  const createNote = useMutation({
    mutationFn: () => base44.entities.PlannerNote.create({
      title: 'Nova Nota',
      content: '',
    }),
    onSuccess: (newNote) => {
      queryClient.invalidateQueries(['planner-notes']);
      onEditNote?.(newNote);
    },
  });

  const deleteNote = useMutation({
    mutationFn: (id) => base44.entities.PlannerNote.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['planner-notes']),
  });

  const filteredNotes = notes.filter(note => 
    note.title?.toLowerCase().includes(search.toLowerCase()) ||
    note.content?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-gray-800 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            placeholder="Buscar notas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-gray-800 border-gray-700 h-10 text-sm text-white placeholder:text-gray-500 rounded-xl"
          />
        </div>
        <JButton 
          variant="secondary" 
          size="sm" 
          className="w-full"
          onClick={() => createNote.mutate()}
          disabled={createNote.isPending}
        >
          <Plus className="w-4 h-4 mr-1" />
          Nova Nota
        </JButton>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-gray-800/50 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-10 h-10 text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-gray-500">
              {search ? 'Nenhuma nota encontrada' : 'Nenhuma nota ainda'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredNotes.map(note => (
              <NoteItem
                key={note.id}
                note={note}
                onEdit={() => onEditNote?.(note)}
                onAddToCanvas={() => onAddNoteToCanvas?.(note)}
                onDelete={() => {
                  if (confirm('Excluir esta nota?')) {
                    deleteNote.mutate(note.id);
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NoteItem({ note, onEdit, onAddToCanvas, onDelete }) {
  // Strip HTML for preview
  const textContent = note.content?.replace(/<[^>]*>/g, '') || '';
  const preview = textContent.slice(0, 60) + (textContent.length > 60 ? '...' : '');

  return (
    <div
      className={cn(
        "group flex items-start gap-2 p-3 rounded-xl cursor-pointer",
        "bg-gray-800/30 hover:bg-gray-700/50",
        "border border-gray-700/30 hover:border-blue-500/30",
        "transition-all duration-200"
      )}
      onClick={onEdit}
    >
      <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30 flex-shrink-0">
        <FileText className="w-4 h-4 text-blue-400" />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{note.title || 'Sem título'}</p>
        {preview && (
          <p className="text-xs text-gray-500 truncate mt-0.5">{preview}</p>
        )}
        <p className="text-[10px] text-gray-600 mt-1">
          {new Date(note.updated_date || note.created_date).toLocaleDateString()}
        </p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
          <button className="p-1 opacity-0 group-hover:opacity-100 hover:bg-gray-700 rounded-lg transition-all">
            <MoreHorizontal className="w-4 h-4 text-gray-400" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700">
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(); }}>
            <Edit3 className="w-4 h-4 mr-2" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onAddToCanvas(); }}>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar ao Canvas
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="text-red-400"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default NotesManager;