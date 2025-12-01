import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import {
  X, Save, RefreshCw, FileCode, AlertTriangle, Loader2, Copy, Check
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * CodeEditorModal - Editor de código embutido no Canvas
 * Permite visualizar e editar arquivos reais vinculados aos nodes
 */
export default function CodeEditorModal({ 
  isOpen, 
  onClose, 
  file,
  onSave 
}) {
  const [content, setContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [copied, setCopied] = useState(false);

  // Language detection based on file extension
  const getLanguage = (path) => {
    if (!path) return 'text';
    const ext = path.split('.').pop()?.toLowerCase();
    const langMap = {
      js: 'javascript',
      jsx: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      json: 'json',
      css: 'css',
      html: 'html',
      md: 'markdown',
      sql: 'sql',
      py: 'python'
    };
    return langMap[ext] || 'text';
  };

  // Fetch file content
  useEffect(() => {
    if (isOpen && file?.file_path) {
      loadFileContent();
    }
  }, [isOpen, file?.file_path]);

  const loadFileContent = async () => {
    if (!file?.file_path) return;
    
    setIsLoading(true);
    try {
      // In real implementation, this would call a backend API
      // For now, show a placeholder indicating the integration point
      const mockContent = `// Arquivo: ${file.file_path}
// 
// Este é o ponto de integração para edição de código real.
// Para funcionar completamente, implemente:
// 
// Backend:
// GET /api/files/content?path=${file.file_path}
// PUT /api/files/content { path, content }
//
// O conteúdo do arquivo será carregado aqui.
// Qualquer alteração será salva diretamente no repositório.

export default function Component() {
  return <div>Conteúdo do componente</div>;
}
`;
      setContent(mockContent);
      setOriginalContent(mockContent);
      setHasChanges(false);
    } catch (error) {
      toast.error('Erro ao carregar arquivo');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!hasChanges) return;
    
    setIsSaving(true);
    try {
      // In real implementation:
      // await fetch('/api/files/content', {
      //   method: 'PUT',
      //   body: JSON.stringify({ path: file.file_path, content })
      // });
      
      // For now, just update the state
      setOriginalContent(content);
      setHasChanges(false);
      toast.success('Arquivo salvo!');
      
      if (onSave) {
        onSave(file.file_path, content);
      }
    } catch (error) {
      toast.error('Erro ao salvar arquivo');
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleContentChange = (e) => {
    const newContent = e.target.value;
    setContent(newContent);
    setHasChanges(newContent !== originalContent);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Código copiado!');
  };

  if (!isOpen) return null;

  const language = getLanguage(file?.file_path);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <FileCode className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="font-semibold text-white text-sm">{file?.file_path?.split('/').pop()}</h2>
                <p className="text-xs text-gray-500">{file?.file_path}</p>
              </div>
              {hasChanges && (
                <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded-full">
                  Modificado
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
                title="Copiar código"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={loadFileContent}
                className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
                title="Recarregar"
              >
                <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Editor */}
          <div className="flex-1 overflow-hidden p-4">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <Textarea
                value={content}
                onChange={handleContentChange}
                className="w-full h-full bg-gray-950 border-gray-800 font-mono text-sm resize-none focus:ring-primary"
                style={{ 
                  lineHeight: '1.6',
                  tabSize: 2
                }}
                spellCheck={false}
              />
            )}
          </div>

          {/* Info Banner */}
          <div className="mx-4 mb-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200/80">
              <strong>Integração pendente:</strong> Para edição real de arquivos, implemente os endpoints 
              <code className="mx-1 px-1 bg-amber-500/20 rounded">GET/PUT /api/files/content</code>
              no backend para ler e escrever no repositório.
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-4 border-t border-gray-800 shrink-0">
            <div className="text-xs text-gray-500">
              Linguagem: <span className="text-gray-400">{language}</span>
            </div>
            <div className="flex gap-2">
              <JButton variant="ghost" onClick={onClose}>
                Cancelar
              </JButton>
              <JButton 
                onClick={handleSave} 
                disabled={!hasChanges || isSaving}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Save className="w-4 h-4 mr-1" />
                )}
                Salvar
              </JButton>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}