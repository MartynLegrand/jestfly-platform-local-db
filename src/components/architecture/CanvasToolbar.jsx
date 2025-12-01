import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, MousePointer, Move, Square, Circle, Diamond, Type, StickyNote,
  Image, Link2, Trash2, Copy, Layers, Grid3X3, ZoomIn, ZoomOut, Maximize2,
  RefreshCw, Download, Upload, Undo2, Redo2, Lock, Unlock, Eye, EyeOff,
  AlignLeft, AlignCenter, AlignRight, ArrowUp, ArrowDown, ChevronDown,
  Palette, PenTool, Minus, LayoutGrid, Wand2, History, Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";

const TOOLS = [
  { id: 'select', icon: MousePointer, label: 'Selecionar (V)', shortcut: 'V' },
  { id: 'pan', icon: Move, label: 'Mover (H)', shortcut: 'H' },
  { id: 'node', icon: Plus, label: 'Novo Node (N)', shortcut: 'N' },
];

const SHAPES = [
  { id: 'rectangle', icon: Square, label: 'Retângulo', color: '#3B82F6' },
  { id: 'circle', icon: Circle, label: 'Círculo', color: '#10B981' },
  { id: 'diamond', icon: Diamond, label: 'Losango', color: '#F59E0B' },
  { id: 'line', icon: Minus, label: 'Linha', color: '#6B7280' },
];

const ANNOTATIONS = [
  { id: 'text', icon: Type, label: 'Texto', color: '#FFFFFF' },
  { id: 'note', icon: StickyNote, label: 'Nota', color: '#FEF3C7' },
  { id: 'image', icon: Image, label: 'Imagem', color: '#A855F7' },
];

const COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#84CC16', '#22C55E',
  '#14B8A6', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6',
  '#A855F7', '#D946EF', '#EC4899', '#6B7280', '#FFFFFF'
];

export default function CanvasToolbar({
  activeTool,
  setActiveTool,
  scale,
  onZoom,
  onReset,
  onRefresh,
  onExport,
  onImport,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  showGrid,
  setShowGrid,
  showLabels,
  setShowLabels,
  onAddShape,
  onAddAnnotation,
  selectedColor,
  setSelectedColor,
  onAutoLayout,
  onAutoLink,
  onShowChangelog
}) {
  const [showShapes, setShowShapes] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(false);
  const [showColors, setShowColors] = useState(false);

  return (
    <>
      {/* Left Toolbar - Tools */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-1 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-800 p-1.5">
        {TOOLS.map(tool => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={cn(
              "p-2.5 rounded-lg transition-all relative group",
              activeTool === tool.id 
                ? "bg-primary text-white" 
                : "text-gray-400 hover:bg-gray-800 hover:text-white"
            )}
            title={tool.label}
          >
            <tool.icon className="w-5 h-5" />
            {/* Tooltip */}
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              {tool.label}
            </div>
          </button>
        ))}

        <div className="h-px bg-gray-700 my-1" />

        {/* Shapes dropdown */}
        <div className="relative">
          <button
            onClick={() => { setShowShapes(!showShapes); setShowAnnotations(false); setShowColors(false); }}
            className={cn(
              "p-2.5 rounded-lg transition-all flex items-center gap-1",
              showShapes ? "bg-primary text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"
            )}
            title="Formas"
          >
            <Square className="w-5 h-5" />
            <ChevronDown className="w-3 h-3" />
          </button>
          
          <AnimatePresence>
            {showShapes && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="absolute left-full ml-2 bg-gray-900 border border-gray-700 rounded-xl p-2 flex flex-col gap-1"
              >
                {SHAPES.map(shape => (
                  <button
                    key={shape.id}
                    onClick={() => { onAddShape(shape.id); setShowShapes(false); }}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-800 text-white text-sm whitespace-nowrap"
                  >
                    <shape.icon className="w-4 h-4" style={{ color: shape.color }} />
                    {shape.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Annotations dropdown */}
        <div className="relative">
          <button
            onClick={() => { setShowAnnotations(!showAnnotations); setShowShapes(false); setShowColors(false); }}
            className={cn(
              "p-2.5 rounded-lg transition-all flex items-center gap-1",
              showAnnotations ? "bg-primary text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"
            )}
            title="Anotações"
          >
            <StickyNote className="w-5 h-5" />
            <ChevronDown className="w-3 h-3" />
          </button>
          
          <AnimatePresence>
            {showAnnotations && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="absolute left-full ml-2 bg-gray-900 border border-gray-700 rounded-xl p-2 flex flex-col gap-1"
              >
                {ANNOTATIONS.map(ann => (
                  <button
                    key={ann.id}
                    onClick={() => { onAddAnnotation(ann.id); setShowAnnotations(false); }}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-800 text-white text-sm whitespace-nowrap"
                  >
                    <ann.icon className="w-4 h-4" style={{ color: ann.color }} />
                    {ann.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Color picker */}
        <div className="relative">
          <button
            onClick={() => { setShowColors(!showColors); setShowShapes(false); setShowAnnotations(false); }}
            className={cn(
              "p-2.5 rounded-lg transition-all",
              showColors ? "bg-gray-800" : "hover:bg-gray-800"
            )}
            title="Cor"
          >
            <div 
              className="w-5 h-5 rounded border-2 border-gray-600"
              style={{ backgroundColor: selectedColor }}
            />
          </button>
          
          <AnimatePresence>
            {showColors && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="absolute left-full ml-2 bg-gray-900 border border-gray-700 rounded-xl p-2 grid grid-cols-5 gap-1"
              >
                {COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => { setSelectedColor(color); setShowColors(false); }}
                    className={cn(
                      "w-6 h-6 rounded border-2 transition-transform hover:scale-110",
                      selectedColor === color ? "border-white" : "border-gray-600"
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="h-px bg-gray-700 my-1" />

        {/* View toggles */}
        <button
          onClick={() => setShowGrid(!showGrid)}
          className={cn(
            "p-2.5 rounded-lg transition-all",
            showGrid ? "bg-gray-800 text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"
          )}
          title="Grid"
        >
          <Grid3X3 className="w-5 h-5" />
        </button>

        <button
          onClick={() => setShowLabels(!showLabels)}
          className={cn(
            "p-2.5 rounded-lg transition-all",
            showLabels ? "bg-gray-800 text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"
          )}
          title="Labels"
        >
          {showLabels ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
        </button>
      </div>

      {/* Bottom Toolbar - Zoom & Actions */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-800 p-2">
        {/* Undo/Redo */}
        <button 
          onClick={onUndo} 
          disabled={!canUndo}
          className={cn(
            "p-2 rounded-lg transition-all",
            canUndo ? "text-gray-400 hover:bg-gray-800 hover:text-white" : "text-gray-600 cursor-not-allowed"
          )}
          title="Desfazer (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button 
          onClick={onRedo}
          disabled={!canRedo}
          className={cn(
            "p-2 rounded-lg transition-all",
            canRedo ? "text-gray-400 hover:bg-gray-800 hover:text-white" : "text-gray-600 cursor-not-allowed"
          )}
          title="Refazer (Ctrl+Y)"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="w-px h-6 bg-gray-700" />

        {/* Zoom */}
        <button onClick={() => onZoom(-0.1)} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white" title="Zoom -">
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs text-gray-500 w-12 text-center font-mono">{Math.round(scale * 100)}%</span>
        <button onClick={() => onZoom(0.1)} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white" title="Zoom +">
          <ZoomIn className="w-4 h-4" />
        </button>

        <div className="w-px h-6 bg-gray-700" />

        {/* View controls */}
        <button onClick={onReset} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white" title="Resetar View">
          <Maximize2 className="w-4 h-4" />
        </button>
        <button onClick={onRefresh} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white" title="Atualizar">
          <RefreshCw className="w-4 h-4" />
        </button>
        
        {onAutoLayout && (
          <button onClick={onAutoLayout} className="p-2 hover:bg-primary/20 rounded-lg text-primary hover:text-primary transition-colors" title="Auto-Layout (Organizar)">
            <Wand2 className="w-4 h-4" />
          </button>
        )}
        {onAutoLink && (
          <button onClick={onAutoLink} className="p-2 hover:bg-emerald-500/20 rounded-lg text-emerald-400 hover:text-emerald-300 transition-colors" title="Auto-Link (Detectar conexões)">
            <Sparkles className="w-4 h-4" />
          </button>
        )}

        <div className="w-px h-6 bg-gray-700" />

        {/* Export/Import */}
        <button onClick={onExport} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white" title="Exportar">
          <Download className="w-4 h-4" />
        </button>
        <button onClick={onImport} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white" title="Importar">
          <Upload className="w-4 h-4" />
        </button>

        {onShowChangelog && (
          <>
            <div className="w-px h-6 bg-gray-700" />
            <button onClick={onShowChangelog} className="p-2 hover:bg-amber-500/20 rounded-lg text-amber-400 hover:text-amber-300" title="Histórico de Alterações">
              <History className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </>
  );
}