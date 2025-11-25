import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  Bold, Italic, Strikethrough, Code, Link2, List, ListOrdered,
  Heading1, Heading2, Heading3, Quote, Image, CheckSquare,
  Eye, Edit3, Split, Save, MoreHorizontal, Pin, Trash2, Tag
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Parse [[Note Name]] links
function parseWikiLinks(content, notes, onNavigate) {
  if (!content) return content;
  
  const linkRegex = /\[\[([^\]]+)\]\]/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  
  while ((match = linkRegex.exec(content)) !== null) {
    // Add text before the link
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }
    
    const linkText = match[1];
    const linkedNote = notes.find(n => 
      n.title?.toLowerCase() === linkText.toLowerCase() && !n.is_folder
    );
    
    parts.push(
      <button
        key={match.index}
        onClick={() => linkedNote && onNavigate(linkedNote)}
        className={cn(
          "text-primary hover:underline cursor-pointer inline",
          !linkedNote && "text-red-400 line-through"
        )}
        title={linkedNote ? `Go to: ${linkedNote.title}` : 'Note not found'}
      >
        {linkText}
      </button>
    );
    
    lastIndex = match.index + match[0].length;
  }
  
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }
  
  return parts.length > 0 ? parts : content;
}

// Custom markdown renderer with wiki link support
function MarkdownPreview({ content, notes, onNavigate }) {
  // Pre-process content to handle wiki links
  const processedContent = content?.replace(/\[\[([^\]]+)\]\]/g, (match, linkText) => {
    const linkedNote = notes.find(n => 
      n.title?.toLowerCase() === linkText.toLowerCase() && !n.is_folder
    );
    return linkedNote 
      ? `[${linkText}](#note:${linkedNote.id})`
      : `~~${linkText}~~`;
  });
  
  return (
    <div className="prose prose-invert prose-sm max-w-none">
      <ReactMarkdown
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith('#note:')) {
              const noteId = href.replace('#note:', '');
              const linkedNote = notes.find(n => n.id === noteId);
              return (
                <button
                  onClick={() => linkedNote && onNavigate(linkedNote)}
                  className="text-primary hover:underline cursor-pointer"
                >
                  {children}
                </button>
              );
            }
            return <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">{children}</a>;
          },
          h1: ({ children }) => <h1 className="text-2xl font-bold text-white mt-6 mb-4">{children}</h1>,
          h2: ({ children }) => <h2 className="text-xl font-semibold text-white mt-5 mb-3">{children}</h2>,
          h3: ({ children }) => <h3 className="text-lg font-medium text-white mt-4 mb-2">{children}</h3>,
          p: ({ children }) => <p className="text-gray-300 mb-3 leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc list-inside text-gray-300 mb-3 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside text-gray-300 mb-3 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="text-gray-300">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-primary/50 pl-4 italic text-gray-400 my-4">
              {children}
            </blockquote>
          ),
          code: ({ inline, children }) => 
            inline ? (
              <code className="bg-gray-800 px-1.5 py-0.5 rounded text-pink-400 text-sm">{children}</code>
            ) : (
              <pre className="bg-gray-900 p-4 rounded-lg overflow-x-auto my-4">
                <code className="text-green-400 text-sm">{children}</code>
              </pre>
            ),
          hr: () => <hr className="border-gray-700 my-6" />,
          img: ({ src, alt }) => (
            <img src={src} alt={alt} className="rounded-lg max-w-full my-4" />
          ),
          input: ({ type, checked }) => {
            if (type === 'checkbox') {
              return (
                <input 
                  type="checkbox" 
                  checked={checked} 
                  readOnly 
                  className="mr-2 accent-primary"
                />
              );
            }
            return null;
          }
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}

// Link autocomplete popup
function LinkAutocomplete({ query, notes, position, onSelect, onClose }) {
  const filteredNotes = notes.filter(n => 
    !n.is_folder && 
    n.title?.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8);
  
  if (filteredNotes.length === 0) return null;
  
  return (
    <div 
      className="absolute z-50 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-1 w-64 max-h-48 overflow-y-auto"
      style={{ top: position.top, left: position.left }}
    >
      {filteredNotes.map((note, idx) => (
        <button
          key={note.id}
          onClick={() => onSelect(note)}
          className={cn(
            "w-full text-left px-3 py-2 text-sm hover:bg-gray-700 flex items-center gap-2",
            idx === 0 && "bg-gray-700/50"
          )}
        >
          <span className="text-white truncate">{note.title}</span>
        </button>
      ))}
    </div>
  );
}

export default function MarkdownEditor({ 
  note, 
  content, 
  onChange, 
  onSave,
  onDelete,
  onTogglePin,
  notes = [],
  onNavigateToNote,
  hasChanges
}) {
  const [viewMode, setViewMode] = useState('edit'); // 'edit', 'preview', 'split'
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [autocompleteQuery, setAutocompleteQuery] = useState('');
  const [autocompletePosition, setAutocompletePosition] = useState({ top: 0, left: 0 });
  const [cursorPosition, setCursorPosition] = useState(0);
  const textareaRef = useRef(null);
  
  // Toolbar actions
  const insertMarkdown = (before, after = '', placeholder = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.slice(start, end) || placeholder;
    const newContent = content.slice(0, start) + before + selectedText + after + content.slice(end);
    
    onChange(newContent);
    
    // Set cursor position after update
    setTimeout(() => {
      textarea.focus();
      const newPos = start + before.length + selectedText.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };
  
  // Handle [[ for link autocomplete
  const handleContentChange = (e) => {
    const value = e.target.value;
    const pos = e.target.selectionStart;
    
    onChange(value);
    setCursorPosition(pos);
    
    // Check for [[ trigger
    const textBefore = value.slice(0, pos);
    const linkMatch = textBefore.match(/\[\[([^\]]*?)$/);
    
    if (linkMatch) {
      setAutocompleteQuery(linkMatch[1]);
      setShowAutocomplete(true);
      
      // Calculate popup position
      const textarea = textareaRef.current;
      if (textarea) {
        // Rough estimate of position
        const lineHeight = 24;
        const charWidth = 8;
        const lines = textBefore.split('\n');
        const currentLine = lines.length - 1;
        const currentCol = lines[lines.length - 1].length;
        
        setAutocompletePosition({
          top: (currentLine + 1) * lineHeight + 60,
          left: Math.min(currentCol * charWidth, 200)
        });
      }
    } else {
      setShowAutocomplete(false);
    }
  };
  
  const handleSelectLink = (selectedNote) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    const value = content;
    const pos = cursorPosition;
    const textBefore = value.slice(0, pos);
    const linkStart = textBefore.lastIndexOf('[[');
    
    const newContent = value.slice(0, linkStart) + `[[${selectedNote.title}]]` + value.slice(pos);
    onChange(newContent);
    setShowAutocomplete(false);
    
    setTimeout(() => {
      textarea.focus();
      const newPos = linkStart + selectedNote.title.length + 4;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };
  
  // Keyboard shortcuts
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowAutocomplete(false);
      return;
    }
    
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 's':
          e.preventDefault();
          onSave?.();
          break;
        case 'b':
          e.preventDefault();
          insertMarkdown('**', '**', 'bold');
          break;
        case 'i':
          e.preventDefault();
          insertMarkdown('*', '*', 'italic');
          break;
        case 'k':
          e.preventDefault();
          insertMarkdown('[', '](url)', 'link');
          break;
      }
    }
  };
  
  const toolbarButtons = [
    { icon: Bold, action: () => insertMarkdown('**', '**', 'bold'), title: 'Bold (Ctrl+B)' },
    { icon: Italic, action: () => insertMarkdown('*', '*', 'italic'), title: 'Italic (Ctrl+I)' },
    { icon: Strikethrough, action: () => insertMarkdown('~~', '~~', 'strikethrough'), title: 'Strikethrough' },
    { icon: Code, action: () => insertMarkdown('`', '`', 'code'), title: 'Inline Code' },
    'separator',
    { icon: Heading1, action: () => insertMarkdown('# ', '', 'Heading'), title: 'Heading 1' },
    { icon: Heading2, action: () => insertMarkdown('## ', '', 'Heading'), title: 'Heading 2' },
    { icon: Heading3, action: () => insertMarkdown('### ', '', 'Heading'), title: 'Heading 3' },
    'separator',
    { icon: List, action: () => insertMarkdown('- ', '', 'item'), title: 'Bullet List' },
    { icon: ListOrdered, action: () => insertMarkdown('1. ', '', 'item'), title: 'Numbered List' },
    { icon: CheckSquare, action: () => insertMarkdown('- [ ] ', '', 'task'), title: 'Task List' },
    'separator',
    { icon: Quote, action: () => insertMarkdown('> ', '', 'quote'), title: 'Quote' },
    { icon: Link2, action: () => insertMarkdown('[[', ']]', 'Note Name'), title: 'Internal Link [[]]' },
    { icon: Image, action: () => insertMarkdown('![alt](', ')', 'url'), title: 'Image' },
  ];
  
  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800 bg-gray-900/80">
        <div className="flex items-center gap-1">
          {toolbarButtons.map((btn, idx) => 
            btn === 'separator' ? (
              <div key={idx} className="w-px h-5 bg-gray-700 mx-1" />
            ) : (
              <button
                key={idx}
                onClick={btn.action}
                title={btn.title}
                className="p-1.5 rounded hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
              >
                <btn.icon className="w-4 h-4" />
              </button>
            )
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {/* View mode toggles */}
          <div className="flex bg-gray-800 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('edit')}
              className={cn(
                "px-2 py-1 rounded text-xs transition-colors",
                viewMode === 'edit' ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              <Edit3 className="w-3 h-3" />
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={cn(
                "px-2 py-1 rounded text-xs transition-colors",
                viewMode === 'split' ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              <Split className="w-3 h-3" />
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={cn(
                "px-2 py-1 rounded text-xs transition-colors",
                viewMode === 'preview' ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              <Eye className="w-3 h-3" />
            </button>
          </div>
          
          {/* Actions */}
          <button
            onClick={onTogglePin}
            title={note?.is_pinned ? 'Unpin' : 'Pin'}
            className={cn(
              "p-1.5 rounded transition-colors",
              note?.is_pinned ? "text-amber-400 bg-amber-400/10" : "text-gray-400 hover:text-white hover:bg-gray-700"
            )}
          >
            <Pin className="w-4 h-4" />
          </button>
          
          <button
            onClick={onSave}
            disabled={!hasChanges}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors",
              hasChanges 
                ? "bg-primary text-white hover:bg-primary/90" 
                : "bg-gray-800 text-gray-500 cursor-not-allowed"
            )}
          >
            <Save className="w-3 h-3" />
            Save
          </button>
          
          <button
            onClick={onDelete}
            className="p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-colors"
            title="Delete note"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {/* Editor area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Edit pane */}
        {(viewMode === 'edit' || viewMode === 'split') && (
          <div className={cn(
            "flex-1 flex flex-col",
            viewMode === 'split' && "border-r border-gray-800"
          )}>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleContentChange}
              onKeyDown={handleKeyDown}
              placeholder="Start writing in Markdown...

Use **bold**, *italic*, and `code`
Create links with [[Note Name]]
Add headers with # ## ###"
              className={cn(
                "flex-1 w-full p-6 bg-transparent text-gray-200 resize-none",
                "focus:outline-none font-mono text-sm leading-relaxed",
                "placeholder:text-gray-600"
              )}
              spellCheck={false}
            />
            
            {/* Link autocomplete */}
            {showAutocomplete && (
              <LinkAutocomplete
                query={autocompleteQuery}
                notes={notes}
                position={autocompletePosition}
                onSelect={handleSelectLink}
                onClose={() => setShowAutocomplete(false)}
              />
            )}
          </div>
        )}
        
        {/* Preview pane */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className={cn(
            "flex-1 overflow-y-auto p-6",
            viewMode === 'split' && "bg-gray-850"
          )}>
            <MarkdownPreview 
              content={content} 
              notes={notes}
              onNavigate={onNavigateToNote}
            />
          </div>
        )}
      </div>
    </div>
  );
}