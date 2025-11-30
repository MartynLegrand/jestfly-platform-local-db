import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactQuill from 'react-quill';
import ReactMarkdown from 'react-markdown';
import { 
  Bold, Italic, Underline, Strikethrough, Code, Link2, Image,
  List, ListOrdered, Quote, Heading1, Heading2, Heading3,
  Eye, Edit3, Columns, Maximize2, Minimize2, Save, Loader2,
  Hash, Calendar, Clock, CheckSquare, FileText, Search, X
} from 'lucide-react';
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

/**
 * EnhancedMarkdownEditor - Editor Markdown avançado estilo Obsidian
 * Com linking de notas [[]], preview, toolbar rica e atalhos
 */
export default function EnhancedMarkdownEditor({
  initialContent = '',
  initialTitle = '',
  onSave,
  onTitleChange,
  autoSave = true,
  readOnly = false,
  className
}) {
  const [content, setContent] = useState(initialContent);
  const [title, setTitle] = useState(initialTitle);
  const [viewMode, setViewMode] = useState('edit'); // edit, preview, split
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [linkSearch, setLinkSearch] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);
  const editorRef = useRef(null);
  const textareaRef = useRef(null);

  // Fetch all notes for linking
  const { data: allNotes = [] } = useQuery({
    queryKey: ['planner-notes-for-linking'],
    queryFn: () => base44.entities.PlannerNote.filter({ is_folder: false }),
    staleTime: 30000
  });

  // Filter notes for link picker
  const filteredNotes = allNotes.filter(note => 
    note.title?.toLowerCase().includes(linkSearch.toLowerCase())
  );

  // Handle content change
  const handleContentChange = useCallback((value) => {
    setContent(value);
    
    // Auto-save debounced
    if (autoSave && onSave) {
      // Implement debounce
    }
  }, [autoSave, onSave]);

  // Insert text at cursor
  const insertAtCursor = useCallback((text) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newContent = content.substring(0, start) + text + content.substring(end);
    setContent(newContent);
    
    // Set cursor position after inserted text
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + text.length, start + text.length);
    }, 0);
  }, [content]);

  // Handle [[ trigger for note linking
  const handleKeyDown = useCallback((e) => {
    if (e.key === '[') {
      const textarea = textareaRef.current;
      if (textarea) {
        const pos = textarea.selectionStart;
        const textBefore = content.substring(Math.max(0, pos - 1), pos);
        if (textBefore === '[') {
          e.preventDefault();
          setCursorPosition(pos);
          setShowLinkPicker(true);
          setLinkSearch('');
        }
      }
    }
    
    // Save shortcut
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
    
    // Bold
    if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
      e.preventDefault();
      wrapSelection('**', '**');
    }
    
    // Italic
    if ((e.metaKey || e.ctrlKey) && e.key === 'i') {
      e.preventDefault();
      wrapSelection('*', '*');
    }
  }, [content]);

  // Wrap selected text
  const wrapSelection = useCallback((before, after) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const newContent = content.substring(0, start) + before + selectedText + after + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, end + before.length);
    }, 0);
  }, [content]);

  // Insert note link
  const insertNoteLink = useCallback((note) => {
    const linkText = `[[${note.title}]]`;
    const textarea = textareaRef.current;
    
    if (textarea) {
      // Remove the [[ that triggered the picker
      const newContent = content.substring(0, cursorPosition - 1) + linkText + content.substring(cursorPosition);
      setContent(newContent);
    }
    
    setShowLinkPicker(false);
    setLinkSearch('');
  }, [content, cursorPosition]);

  // Save handler
  const handleSave = async () => {
    if (!onSave) return;
    setIsSaving(true);
    try {
      await onSave({ title, content });
      toast.success('Salvo!');
    } catch (e) {
      toast.error('Erro ao salvar');
    }
    setIsSaving(false);
  };

  // Toolbar actions
  const toolbarActions = [
    { icon: Bold, action: () => wrapSelection('**', '**'), tooltip: 'Negrito (Ctrl+B)' },
    { icon: Italic, action: () => wrapSelection('*', '*'), tooltip: 'Itálico (Ctrl+I)' },
    { icon: Strikethrough, action: () => wrapSelection('~~', '~~'), tooltip: 'Riscado' },
    { icon: Code, action: () => wrapSelection('`', '`'), tooltip: 'Código' },
    { type: 'divider' },
    { icon: Heading1, action: () => insertAtCursor('\n# '), tooltip: 'Título 1' },
    { icon: Heading2, action: () => insertAtCursor('\n## '), tooltip: 'Título 2' },
    { icon: Heading3, action: () => insertAtCursor('\n### '), tooltip: 'Título 3' },
    { type: 'divider' },
    { icon: List, action: () => insertAtCursor('\n- '), tooltip: 'Lista' },
    { icon: ListOrdered, action: () => insertAtCursor('\n1. '), tooltip: 'Lista numerada' },
    { icon: CheckSquare, action: () => insertAtCursor('\n- [ ] '), tooltip: 'Checklist' },
    { icon: Quote, action: () => insertAtCursor('\n> '), tooltip: 'Citação' },
    { type: 'divider' },
    { icon: Link2, action: () => { setShowLinkPicker(true); setCursorPosition(textareaRef.current?.selectionStart || 0); }, tooltip: 'Link para nota [[]]' },
    { icon: Image, action: () => insertAtCursor('\n![alt](url)\n'), tooltip: 'Imagem' },
    { icon: Hash, action: () => insertAtCursor(' #tag'), tooltip: 'Tag' },
  ];

  // Render [[links]] in preview
  const renderContent = (text) => {
    // Replace [[Note Title]] with styled links
    return text.replace(/\[\[([^\]]+)\]\]/g, (match, noteTitle) => {
      const note = allNotes.find(n => n.title === noteTitle);
      return note ? `[${noteTitle}](#note-${note.id})` : `**${noteTitle}**`;
    });
  };

  return (
    <div className={cn(
      "flex flex-col bg-gray-900 rounded-xl border border-gray-800 overflow-hidden",
      isFullscreen && "fixed inset-0 z-50 rounded-none",
      className
    )}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 bg-gray-800/50">
        <input
          type="text"
          value={title}
          onChange={(e) => { setTitle(e.target.value); onTitleChange?.(e.target.value); }}
          placeholder="Título da nota..."
          className="flex-1 bg-transparent text-lg font-semibold text-white focus:outline-none placeholder:text-gray-600"
          readOnly={readOnly}
        />

        {/* View mode toggle */}
        <div className="flex bg-gray-900 rounded-lg p-1">
          <button
            onClick={() => setViewMode('edit')}
            className={cn(
              "p-1.5 rounded transition-colors",
              viewMode === 'edit' ? "bg-primary text-white" : "text-gray-400 hover:text-white"
            )}
            title="Editar"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={cn(
              "p-1.5 rounded transition-colors",
              viewMode === 'split' ? "bg-primary text-white" : "text-gray-400 hover:text-white"
            )}
            title="Dividido"
          >
            <Columns className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={cn(
              "p-1.5 rounded transition-colors",
              viewMode === 'preview' ? "bg-primary text-white" : "text-gray-400 hover:text-white"
            )}
            title="Preview"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {onSave && (
          <JButton size="sm" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span className="ml-1.5">Salvar</span>
          </JButton>
        )}
      </div>

      {/* Toolbar */}
      {viewMode !== 'preview' && !readOnly && (
        <div className="flex items-center gap-1 px-4 py-2 border-b border-gray-800 bg-gray-800/30 overflow-x-auto">
          {toolbarActions.map((item, i) => 
            item.type === 'divider' ? (
              <div key={i} className="w-px h-5 bg-gray-700 mx-1" />
            ) : (
              <button
                key={i}
                onClick={item.action}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                title={item.tooltip}
              >
                <item.icon className="w-4 h-4" />
              </button>
            )
          )}
        </div>
      )}

      {/* Editor area */}
      <div className={cn("flex-1 flex overflow-hidden", viewMode === 'split' && "divide-x divide-gray-800")}>
        {/* Editor */}
        {viewMode !== 'preview' && (
          <div className={cn("flex-1 relative", viewMode === 'split' && "w-1/2")}>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full h-full bg-transparent text-gray-300 p-6 resize-none focus:outline-none font-mono text-sm leading-relaxed"
              placeholder="Comece a escrever em Markdown..."
              readOnly={readOnly}
            />
          </div>
        )}

        {/* Preview */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className={cn(
            "flex-1 overflow-auto p-6",
            viewMode === 'split' && "w-1/2 bg-gray-900/50"
          )}>
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => <h1 className="text-2xl font-bold text-white mb-4">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-xl font-semibold text-white mb-3 mt-6">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-lg font-medium text-white mb-2 mt-4">{children}</h3>,
                  p: ({ children }) => <p className="text-gray-300 mb-4 leading-relaxed">{children}</p>,
                  a: ({ href, children }) => (
                    <a href={href} className="text-primary hover:underline">
                      {children}
                    </a>
                  ),
                  code: ({ inline, children }) => 
                    inline ? (
                      <code className="px-1.5 py-0.5 bg-gray-800 rounded text-pink-400 text-sm">{children}</code>
                    ) : (
                      <pre className="bg-gray-800 rounded-lg p-4 overflow-auto">
                        <code className="text-sm text-gray-300">{children}</code>
                      </pre>
                    ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-primary pl-4 italic text-gray-400 my-4">
                      {children}
                    </blockquote>
                  ),
                  ul: ({ children }) => <ul className="list-disc list-inside text-gray-300 mb-4 space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside text-gray-300 mb-4 space-y-1">{children}</ol>,
                  li: ({ children }) => <li className="text-gray-300">{children}</li>,
                  img: ({ src, alt }) => (
                    <img src={src} alt={alt} className="rounded-lg max-w-full h-auto my-4" />
                  ),
                }}
              >
                {renderContent(content)}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>

      {/* Note Link Picker */}
      <AnimatePresence>
        {showLinkPicker && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 w-80 bg-gray-800 rounded-xl border border-gray-700 shadow-2xl overflow-hidden z-50"
          >
            <div className="p-3 border-b border-gray-700">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <Input
                  value={linkSearch}
                  onChange={(e) => setLinkSearch(e.target.value)}
                  placeholder="Buscar nota..."
                  className="pl-9 bg-gray-900 border-gray-700"
                  autoFocus
                />
              </div>
            </div>
            
            <div className="max-h-60 overflow-auto">
              {filteredNotes.length === 0 ? (
                <div className="p-4 text-center text-gray-500 text-sm">
                  Nenhuma nota encontrada
                </div>
              ) : (
                filteredNotes.slice(0, 10).map(note => (
                  <button
                    key={note.id}
                    onClick={() => insertNoteLink(note)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-700/50 transition-colors text-left"
                  >
                    <FileText className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-white truncate">{note.title}</span>
                  </button>
                ))
              )}
            </div>
            
            <button
              onClick={() => setShowLinkPicker(false)}
              className="absolute top-3 right-3 p-1 text-gray-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status bar */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-gray-800 bg-gray-800/30 text-xs text-gray-500">
        <div className="flex items-center gap-4">
          <span>{content.length} caracteres</span>
          <span>{content.split(/\s+/).filter(Boolean).length} palavras</span>
          <span>{content.split('\n').length} linhas</span>
        </div>
        <div className="flex items-center gap-2">
          <span>Markdown</span>
          <span>•</span>
          <span>UTF-8</span>
        </div>
      </div>
    </div>
  );
}