import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import { cn } from "@/lib/utils";

const SHORTCUTS = [
  { 
    category: 'Canvas',
    items: [
      { keys: ['V'], description: 'Ferramenta de seleção' },
      { keys: ['H'], description: 'Ferramenta de mão (pan)' },
      { keys: ['Delete'], description: 'Deletar selecionado' },
      { keys: ['Scroll'], description: 'Zoom (com Ctrl/Cmd)' },
      { keys: ['Espaço'], description: 'Segurar para pan' },
    ]
  },
  {
    category: 'Edição',
    items: [
      { keys: ['Ctrl', 'Z'], description: 'Desfazer' },
      { keys: ['Ctrl', 'Shift', 'Z'], description: 'Refazer' },
      { keys: ['Ctrl', 'S'], description: 'Salvar fluxo' },
      { keys: ['Ctrl', 'C'], description: 'Copiar nó' },
      { keys: ['Ctrl', 'V'], description: 'Colar nó' },
      { keys: ['Ctrl', 'D'], description: 'Duplicar nó' },
    ]
  },
  {
    category: 'Visualização',
    items: [
      { keys: ['Ctrl', '0'], description: 'Zoom 100%' },
      { keys: ['Ctrl', '+'], description: 'Zoom in' },
      { keys: ['Ctrl', '-'], description: 'Zoom out' },
      { keys: ['Ctrl', 'F'], description: 'Ajustar à tela' },
    ]
  },
  {
    category: 'Execução',
    items: [
      { keys: ['Ctrl', 'Enter'], description: 'Executar fluxo' },
      { keys: ['Escape'], description: 'Parar execução' },
    ]
  }
];

function KeyBadge({ keyName }) {
  return (
    <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded bg-gray-800 border border-gray-600 text-xs font-mono text-gray-300 shadow-sm">
      {keyName}
    </span>
  );
}

export default function KeyboardShortcuts({ isOpen, onClose }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50"
            onClick={onClose}
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[600px] max-h-[80vh] bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/20">
                  <Keyboard className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Atalhos do Teclado</h2>
                  <p className="text-sm text-gray-500">Navegue mais rápido com atalhos</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Shortcuts Grid */}
            <div className="p-6 grid grid-cols-2 gap-6 max-h-[60vh] overflow-y-auto">
              {SHORTCUTS.map(category => (
                <div key={category.category}>
                  <h3 className="text-sm font-semibold text-primary mb-3">{category.category}</h3>
                  <div className="space-y-2">
                    {category.items.map((shortcut, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1.5">
                        <span className="text-sm text-gray-300">{shortcut.description}</span>
                        <div className="flex items-center gap-1">
                          {shortcut.keys.map((key, i) => (
                            <React.Fragment key={i}>
                              <KeyBadge keyName={key} />
                              {i < shortcut.keys.length - 1 && (
                                <span className="text-gray-600 text-xs">+</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-800 bg-gray-800/30">
              <p className="text-xs text-gray-500 text-center">
                Pressione <KeyBadge keyName="?" /> a qualquer momento para ver estes atalhos
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// Hook to handle global keyboard shortcuts
export function useKeyboardShortcuts(handlers = {}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isCmd = e.metaKey || e.ctrlKey;
      const isShift = e.shiftKey;
      
      // Show shortcuts modal
      if (e.key === '?' || (e.key === '/' && isShift)) {
        e.preventDefault();
        handlers.onShowShortcuts?.();
        return;
      }
      
      // Undo
      if (isCmd && e.key === 'z' && !isShift) {
        e.preventDefault();
        handlers.onUndo?.();
        return;
      }
      
      // Redo
      if (isCmd && e.key === 'z' && isShift) {
        e.preventDefault();
        handlers.onRedo?.();
        return;
      }
      
      // Save
      if (isCmd && e.key === 's') {
        e.preventDefault();
        handlers.onSave?.();
        return;
      }
      
      // Execute
      if (isCmd && e.key === 'Enter') {
        e.preventDefault();
        handlers.onExecute?.();
        return;
      }
      
      // Zoom reset
      if (isCmd && e.key === '0') {
        e.preventDefault();
        handlers.onZoomReset?.();
        return;
      }
      
      // Fit view
      if (isCmd && e.key === 'f' && !isShift) {
        e.preventDefault();
        handlers.onFitView?.();
        return;
      }
      
      // Duplicate
      if (isCmd && e.key === 'd') {
        e.preventDefault();
        handlers.onDuplicate?.();
        return;
      }
      
      // Delete
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (document.activeElement.tagName !== 'INPUT' && 
            document.activeElement.tagName !== 'TEXTAREA') {
          handlers.onDelete?.();
        }
        return;
      }
      
      // Select tool
      if (e.key === 'v' || e.key === 'V') {
        if (document.activeElement.tagName !== 'INPUT' && 
            document.activeElement.tagName !== 'TEXTAREA') {
          handlers.onSelectTool?.();
        }
        return;
      }
      
      // Pan tool
      if (e.key === 'h' || e.key === 'H') {
        if (document.activeElement.tagName !== 'INPUT' && 
            document.activeElement.tagName !== 'TEXTAREA') {
          handlers.onPanTool?.();
        }
        return;
      }
      
      // Escape
      if (e.key === 'Escape') {
        handlers.onEscape?.();
        return;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}