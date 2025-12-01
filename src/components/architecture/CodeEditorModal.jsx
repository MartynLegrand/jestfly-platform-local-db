import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Save, Copy, RefreshCw, FileCode, Check, AlertTriangle,
  ChevronDown, ChevronRight, Folder, File, Code2, Database,
  Download, Upload, Maximize2, Minimize2, Search, Replace
} from 'lucide-react';
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import FileEditorService from './FileEditorService';
import { base44 } from "@/api/base44Client";

// Syntax highlighting colors (simplified)
const SYNTAX_COLORS = {
  keyword: 'text-purple-400',
  string: 'text-green-400',
  number: 'text-amber-400',
  comment: 'text-gray-500',
  function: 'text-blue-400',
  property: 'text-cyan-400'
};

// File type icons
const FILE_ICONS = {
  entity: Database,
  page: FileCode,
  component: Code2,
  function: Code2,
  json: FileCode,
  default: File
};

export default function CodeEditorModal({ isOpen, onClose, file, onSave, relatedFiles = [] }) {
  const [content, setContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeFile, setActiveFile] = useState(null);
  const [openFiles, setOpenFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [lineNumbers, setLineNumbers] = useState(true);

  // Load file content
  const loadFile = useCallback(async (fileToLoad) => {
    if (!fileToLoad?.file_path) return;
    
    setIsLoading(true);
    setValidationError(null);
    
    try {
      // Se o arquivo já tem conteúdo (gerado), usar ele
      if (fileToLoad.content) {
        setContent(fileToLoad.content);
        setOriginalContent(fileToLoad.content);
        setActiveFile(fileToLoad);
        setHasChanges(false);
      } else {
        const fileContent = await FileEditorService.readFile(fileToLoad.file_path);
        setContent(fileContent);
        setOriginalContent(fileContent);
        setActiveFile(fileToLoad);
        setHasChanges(false);
      }
      
      // Add to open files if not already there
      setOpenFiles(prev => {
        if (!prev.find(f => f.file_path === fileToLoad.file_path)) {
          return [...prev, fileToLoad];
        }
        return prev;
      });
    } catch (error) {
      toast.error('Erro ao carregar arquivo');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    if (isOpen && file) {
      loadFile(file);
    }
  }, [isOpen, file, loadFile]);

  // Track changes
  useEffect(() => {
    setHasChanges(content !== originalContent);
  }, [content, originalContent]);

  // Validate content
  useEffect(() => {
    if (!activeFile) return;
    
    const language = FileEditorService.detectLanguage(activeFile.file_path);
    
    if (language === 'json') {
      const result = FileEditorService.validateJson(content);
      setValidationError(result.valid ? null : result.error);
    } else if (language === 'javascript') {
      // Only validate on save to avoid constant errors while typing
      setValidationError(null);
    }
  }, [content, activeFile]);

  // Save file
  const handleSave = async () => {
    if (!activeFile || !hasChanges) return;
    
    // Validate before saving
    const language = FileEditorService.detectLanguage(activeFile.file_path);
    if (language === 'json') {
      const result = FileEditorService.validateJson(content);
      if (!result.valid) {
        toast.error('JSON inválido: ' + result.error);
        return;
      }
    }
    
    setIsSaving(true);
    
    try {
      // Para arquivos gerados pelo AI, mostrar instrução
      if (activeFile.generated) {
        // Copiar para clipboard
        await navigator.clipboard.writeText(content);
        toast.success('Código copiado! Cole no editor Base44.');
        
        // Abrir link do editor Base44 (se disponível)
        const editorUrl = FileEditorService.getBase44EditorUrl(activeFile.file_path);
        if (editorUrl) {
          toast.info('Abra o editor Base44 e cole o código');
        }
      } else {
        await FileEditorService.writeFile(activeFile.file_path, content);
      }
      
      setOriginalContent(content);
      setHasChanges(false);
      
      // Log to changelog
      await base44.entities.ArchitectureChangeLog.create({
        change_type: 'update',
        change_summary: `Código editado: ${activeFile.file_path}`,
        affected_files: [activeFile.file_path],
        change_details: {
          file_path: activeFile.file_path,
          lines_changed: content.split('\n').length
        }
      });
      
      toast.success(activeFile.generated ? 'Código copiado para clipboard!' : 'Arquivo preparado!');
      
      if (onSave) {
        onSave(activeFile.file_path, content);
      }
    } catch (error) {
      toast.error('Erro ao salvar');
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  // Copy to clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    toast.success('Copiado!');
  };

  // Format code
  const handleFormat = () => {
    if (!activeFile) return;
    const language = FileEditorService.detectLanguage(activeFile.file_path);
    const formatted = FileEditorService.formatCode(content, language);
    setContent(formatted);
    toast.success('Formatado!');
  };

  // Close file tab
  const closeFileTab = (filePath) => {
    setOpenFiles(prev => prev.filter(f => f.file_path !== filePath));
    if (activeFile?.file_path === filePath) {
      const remaining = openFiles.filter(f => f.file_path !== filePath);
      if (remaining.length > 0) {
        loadFile(remaining[remaining.length - 1]);
      } else {
        setActiveFile(null);
        setContent('');
      }
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      
      if (e.metaKey || e.ctrlKey) {
        if (e.key === 's') {
          e.preventDefault();
          handleSave();
        } else if (e.key === 'f') {
          e.preventDefault();
          setShowSearch(prev => !prev);
        }
      }
      
      if (e.key === 'Escape') {
        if (showSearch) {
          setShowSearch(false);
        } else if (!hasChanges) {
          onClose();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasChanges, showSearch, handleSave, onClose]);

  if (!isOpen) return null;

  const language = activeFile ? FileEditorService.detectLanguage(activeFile.file_path) : 'plaintext';
  const fileType = activeFile ? FileEditorService.detectFileType(activeFile.file_path) : 'default';
  const FileIcon = FILE_ICONS[fileType] || FILE_ICONS.default;
  const lines = content.split('\n');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && !hasChanges && onClose()}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className={cn(
            "bg-gray-900 rounded-xl border border-gray-700 flex flex-col overflow-hidden",
            isFullscreen ? "fixed inset-4" : "w-full max-w-5xl h-[80vh]"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800 bg-gray-800/50">
            <div className="flex items-center gap-3">
              <FileIcon className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-medium text-white">
                {activeFile?.file_path || 'Editor de Código'}
              </span>
              {hasChanges && (
                <JBadge variant="warning" size="sm">Modificado</JBadge>
              )}
              {validationError && (
                <JBadge variant="danger" size="sm">Erro</JBadge>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <JBadge variant="outline" size="sm">{language}</JBadge>
              
              <button 
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-1.5 hover:bg-gray-700 rounded"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4 text-gray-400" /> : <Maximize2 className="w-4 h-4 text-gray-400" />}
              </button>
              
              <button 
                onClick={onClose}
                className="p-1.5 hover:bg-gray-700 rounded"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
          </div>

          {/* File Tabs */}
          {openFiles.length > 0 && (
            <div className="flex items-center gap-1 px-2 py-1 border-b border-gray-800 bg-gray-900 overflow-x-auto">
              {openFiles.map((f) => (
                <div
                  key={f.file_path}
                  className={cn(
                    "flex items-center gap-1 px-3 py-1.5 rounded-t text-xs cursor-pointer group",
                    activeFile?.file_path === f.file_path
                      ? "bg-gray-800 text-white"
                      : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                  )}
                  onClick={() => loadFile(f)}
                >
                  <span className="truncate max-w-[120px]">{f.file_path.split('/').pop()}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); closeFileTab(f.file_path); }}
                    className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Toolbar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
            <div className="flex items-center gap-2">
              <JButton 
                size="sm" 
                onClick={handleSave}
                disabled={!hasChanges || isSaving || !!validationError}
                className={activeFile?.generated ? "bg-violet-600 hover:bg-violet-500" : ""}
              >
                {isSaving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : 
                 activeFile?.generated ? <Copy className="w-3 h-3 mr-1" /> : <Save className="w-3 h-3 mr-1" />}
                {activeFile?.generated ? 'Copiar Código' : 'Salvar'}
              </JButton>
              
              <JButton size="sm" variant="ghost" onClick={() => loadFile(activeFile)}>
                <RefreshCw className="w-3 h-3 mr-1" /> Recarregar
              </JButton>
              
              <JButton size="sm" variant="ghost" onClick={handleFormat}>
                <Code2 className="w-3 h-3 mr-1" /> Formatar
              </JButton>
              
              <JButton size="sm" variant="ghost" onClick={handleCopy}>
                <Copy className="w-3 h-3 mr-1" /> Copiar
              </JButton>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSearch(!showSearch)}
                className={cn(
                  "p-1.5 rounded transition-colors",
                  showSearch ? "bg-primary text-white" : "hover:bg-gray-700 text-gray-400"
                )}
              >
                <Search className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => setLineNumbers(!lineNumbers)}
                className={cn(
                  "p-1.5 rounded transition-colors text-xs",
                  lineNumbers ? "bg-gray-700 text-white" : "hover:bg-gray-700 text-gray-400"
                )}
              >
                123
              </button>
            </div>
          </div>

          {/* Search Bar */}
          {showSearch && (
            <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-800 bg-gray-800/30">
              <Search className="w-4 h-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar no código..."
                className="h-7 bg-gray-900 border-gray-700 text-sm flex-1"
                autoFocus
              />
              {searchQuery && (
                <span className="text-xs text-gray-500">
                  {content.split(searchQuery).length - 1} ocorrências
                </span>
              )}
            </div>
          )}

          {/* Validation Error */}
          {validationError && (
            <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border-b border-red-500/30">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span className="text-xs text-red-400">{validationError}</span>
            </div>
          )}

          {/* Editor Area */}
          <div className="flex-1 flex overflow-hidden">
            {/* Related Files Sidebar (if provided) */}
            {relatedFiles.length > 0 && (
              <div className="w-48 border-r border-gray-800 overflow-y-auto bg-gray-900/50">
                <div className="p-2">
                  <p className="text-[10px] text-gray-500 uppercase tracking-wide mb-2">Arquivos Relacionados</p>
                  {relatedFiles.map((rf) => (
                    <button
                      key={rf.file_path}
                      onClick={() => loadFile(rf)}
                      className={cn(
                        "w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs text-left",
                        activeFile?.file_path === rf.file_path
                          ? "bg-primary/20 text-primary"
                          : "text-gray-400 hover:bg-gray-800 hover:text-white"
                      )}
                    >
                      <File className="w-3 h-3 shrink-0" />
                      <span className="truncate">{rf.file_path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Code Editor */}
            <div className="flex-1 flex overflow-hidden">
              {/* Line Numbers */}
              {lineNumbers && (
                <div className="w-12 bg-gray-900/50 text-right pr-2 py-3 text-xs text-gray-600 font-mono select-none overflow-hidden">
                  {lines.map((_, i) => (
                    <div key={i} className="leading-6">{i + 1}</div>
                  ))}
                </div>
              )}
              
              {/* Code */}
              <div className="flex-1 relative">
                {isLoading ? (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className={cn(
                      "absolute inset-0 resize-none border-0 rounded-none",
                      "bg-gray-950 text-gray-200 font-mono text-sm leading-6",
                      "focus:ring-0 focus:outline-none p-3",
                      "placeholder:text-gray-600"
                    )}
                    placeholder="// Código aqui..."
                    spellCheck={false}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Status Bar */}
          <div className="flex items-center justify-between px-4 py-1.5 border-t border-gray-800 bg-gray-800/30 text-xs text-gray-500">
            <div className="flex items-center gap-4">
              <span>Linhas: {lines.length}</span>
              <span>Caracteres: {content.length}</span>
              {activeFile && (
                <span>Tipo: {fileType}</span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span>UTF-8</span>
              <span>{language.toUpperCase()}</span>
              {hasChanges && <span className="text-amber-400">● Não salvo</span>}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}