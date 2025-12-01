import React, { useState } from 'react';
import { 
  MousePointer, Hand, Undo2, Redo2, Square, Circle, Triangle, 
  Star, Hexagon, Type, StickyNote, Smile, Minus, ArrowRight,
  ZoomIn, ZoomOut, Maximize2, Lock, Unlock, Save, Play, Loader2, Sparkles,
  Download, Users, LayoutTemplate, History, Keyboard, Pause, SkipForward,
  FlaskConical, Eye
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Shape definitions
export const SHAPE_TYPES = {
  rectangle: { icon: Square, label: 'Retângulo', size: { w: 120, h: 80 } },
  circle: { icon: Circle, label: 'Círculo', size: { w: 100, h: 100 } },
  triangle: { icon: Triangle, label: 'Triângulo', size: { w: 100, h: 100 } },
  star: { icon: Star, label: 'Estrela', size: { w: 100, h: 100 } },
  hexagon: { icon: Hexagon, label: 'Hexágono', size: { w: 100, h: 100 } },
  line: { icon: Minus, label: 'Linha', size: { w: 150, h: 4 } },
  arrow: { icon: ArrowRight, label: 'Seta', size: { w: 150, h: 4 } },
  text: { icon: Type, label: 'Texto', size: { w: 200, h: 40 } },
  sticky: { icon: StickyNote, label: 'Nota', size: { w: 200, h: 150 } },
};

// Colors
export const COLORS = [
  '#4F46E5', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B', 
  '#10B981', '#06B6D4', '#3B82F6', '#FFFFFF', '#000000'
];

// Emojis
export const EMOJIS = [
  '😀', '😎', '🔥', '⭐', '❤️', '👍', '🎉', '🚀', '💡', '✅', 
  '❌', '⚠️', '📌', '🎯', '💎', '🏆', '🎨', '🎵', '💰', '🌟'
];

// Toolbar button component
function ToolbarButton({ 
  active, 
  onClick, 
  children, 
  tooltip,
  disabled = false,
  className,
  size = 'default'
}) {
  const sizeClasses = {
    sm: "w-8 h-8 sm:w-9 sm:h-9",
    default: "w-9 h-9 sm:w-10 sm:h-10"
  };

  const button = (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-xl flex items-center justify-center transition-all flex-shrink-0",
        sizeClasses[size],
        active 
          ? "bg-primary text-white" 
          : "text-gray-400 hover:text-white hover:bg-white/10",
        disabled && "opacity-40 cursor-not-allowed",
        className
      )}
    >
      {children}
    </button>
  );

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="top" className="bg-gray-800 text-white border-gray-700 text-xs">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    );
  }

  return button;
}

// Divider
function Divider({ className }) {
  return <div className={cn("w-px h-5 sm:h-6 bg-white/10 mx-0.5 sm:mx-1 flex-shrink-0", className)} />;
}

export default function CanvasToolbar({
  tool,
  setTool,
  scale,
  setScale,
  setOffset,
  activeColor,
  setActiveColor,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onAddShape,
  onAddEmoji,
  onSave,
  onExecute,
  onExecuteDryRun,
  onPause,
  onResume,
  isSaving,
  isExecuting,
  isPaused,
  hasNodes,
  isLocked,
  setIsLocked,
  onToggleAI,
  aiOpen,
  onToggleExport,
  exportOpen,
  collaborators = [],
  onToggleTemplates,
  templatesOpen,
  onToggleHistory,
  onToggleShortcuts,
  onViewResults
}) {
  const [shapesOpen, setShapesOpen] = useState(false);
  const [emojisOpen, setEmojisOpen] = useState(false);
  const [colorsOpen, setColorsOpen] = useState(false);

  const handleZoom = (direction) => {
    setScale(prev => Math.max(0.25, Math.min(2, prev + direction * 0.1)));
  };

  const handleFitToScreen = () => {
    setScale(1);
    setOffset({ x: 100, y: 100 });
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex items-center gap-0.5 sm:gap-1 bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-white/10 px-2 py-1.5 sm:px-3 sm:py-2 shadow-2xl overflow-x-auto max-w-[calc(100vw-32px)]" style={{ scrollbarWidth: 'none' }}>
        
        {/* Selection Tools Group */}
        <div className="flex items-center bg-white/5 rounded-xl p-0.5">
          <ToolbarButton 
            active={tool === 'select'} 
            onClick={() => setTool('select')}
            tooltip="Selecionar (V)"
          >
            <MousePointer className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          <ToolbarButton 
            active={tool === 'pan'} 
            onClick={() => setTool('pan')}
            tooltip="Mover canvas (H)"
          >
            <Hand className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* History Group */}
        <div className="flex items-center">
          <ToolbarButton 
            onClick={onUndo} 
            disabled={!canUndo}
            tooltip="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          <ToolbarButton 
            onClick={onRedo} 
            disabled={!canRedo}
            tooltip="Refazer (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Shapes Group */}
        <div className="flex items-center">
          {/* Shape Picker */}
          <Popover open={shapesOpen} onOpenChange={setShapesOpen}>
            <PopoverTrigger asChild>
              <div>
                <ToolbarButton 
                  active={shapesOpen}
                  tooltip="Formas"
                >
                  <Square className="w-4 h-4 sm:w-5 sm:h-5" />
                </ToolbarButton>
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-3 bg-gray-900 border-gray-700" align="center" side="top">
              <p className="text-xs text-gray-500 mb-2 font-medium">Formas</p>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(SHAPE_TYPES).map(([key, shape]) => {
                  const Icon = shape.icon;
                  return (
                    <button 
                      key={key} 
                      onClick={() => { onAddShape(key); setShapesOpen(false); }}
                      className="p-3 rounded-xl hover:bg-gray-800 flex flex-col items-center gap-1.5 transition-colors border border-transparent hover:border-gray-700"
                    >
                      <Icon className="w-6 h-6 text-white" />
                      <span className="text-[10px] text-gray-500">{shape.label}</span>
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>

          {/* Emoji Picker */}
          <Popover open={emojisOpen} onOpenChange={setEmojisOpen}>
            <PopoverTrigger asChild>
              <div>
                <ToolbarButton 
                  active={emojisOpen}
                  tooltip="Emojis"
                >
                  <Smile className="w-4 h-4 sm:w-5 sm:h-5" />
                </ToolbarButton>
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3 bg-gray-900 border-gray-700" align="center" side="top">
              <p className="text-xs text-gray-500 mb-2 font-medium">Emojis</p>
              <div className="grid grid-cols-8 gap-1">
                {EMOJIS.map(emoji => (
                  <button 
                    key={emoji} 
                    onClick={() => { onAddEmoji(emoji); setEmojisOpen(false); }}
                    className="p-2 rounded-lg hover:bg-gray-800 text-xl transition-transform hover:scale-125"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Color Picker */}
          <Popover open={colorsOpen} onOpenChange={setColorsOpen}>
            <PopoverTrigger asChild>
              <div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors flex-shrink-0">
                      <div 
                        className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg border-2 border-white/20 shadow-inner" 
                        style={{ backgroundColor: activeColor }} 
                      />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-gray-800 text-white border-gray-700 text-xs">
                    Cor
                  </TooltipContent>
                </Tooltip>
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3 bg-gray-900 border-gray-700" align="center" side="top">
              <p className="text-xs text-gray-500 mb-2 font-medium">Cores</p>
              <div className="grid grid-cols-5 gap-2">
                {COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => { setActiveColor(color); setColorsOpen(false); }}
                    className={cn(
                      "w-8 h-8 rounded-lg border-2 transition-transform hover:scale-110",
                      color === activeColor ? "ring-2 ring-primary ring-offset-2 ring-offset-gray-900" : "border-gray-700"
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <Divider />

        {/* Zoom Group */}
        <div className="flex items-center">
          <ToolbarButton 
            onClick={() => handleZoom(-1)}
            tooltip="Diminuir zoom"
          >
            <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          
          <button 
            onClick={handleFitToScreen}
            className="min-w-[44px] sm:min-w-[52px] h-9 sm:h-10 px-1.5 sm:px-2 text-xs sm:text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
          >
            {Math.round(scale * 100)}%
          </button>
          
          <ToolbarButton 
            onClick={() => handleZoom(1)}
            tooltip="Aumentar zoom"
          >
            <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          
          <ToolbarButton 
            onClick={handleFitToScreen}
            tooltip="Ajustar à tela"
          >
            <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
        </div>

        <Divider />

        {/* Lock & Save */}
        <div className="flex items-center">
          <ToolbarButton 
            active={isLocked}
            onClick={() => setIsLocked(!isLocked)}
            tooltip={isLocked ? "Desbloquear" : "Bloquear"}
          >
            {isLocked ? <Lock className="w-4 h-4 sm:w-5 sm:h-5" /> : <Unlock className="w-4 h-4 sm:w-5 sm:h-5" />}
          </ToolbarButton>
          
          <ToolbarButton 
            onClick={onSave}
            disabled={isSaving}
            tooltip="Salvar (Ctrl+S)"
          >
            {isSaving ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : <Save className="w-4 h-4 sm:w-5 sm:h-5" />}
          </ToolbarButton>
        </div>

        <Divider />

        {/* Feature Buttons */}
        <div className="flex items-center">
          <ToolbarButton 
            active={aiOpen}
            onClick={onToggleAI}
            tooltip="Assistente IA"
            className={cn(aiOpen && "bg-purple-600 text-white")}
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>

          <ToolbarButton 
            active={exportOpen}
            onClick={onToggleExport}
            tooltip="Exportar"
            className={cn(exportOpen && "bg-emerald-600 text-white")}
          >
            <Download className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          
          <ToolbarButton 
            active={templatesOpen}
            onClick={onToggleTemplates}
            tooltip="Templates"
            className={cn(templatesOpen && "bg-amber-600 text-white")}
          >
            <LayoutTemplate className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          
          <ToolbarButton 
            onClick={onToggleHistory}
            tooltip="Histórico"
          >
            <History className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
          
          <ToolbarButton 
            onClick={onToggleShortcuts}
            tooltip="Atalhos (?)"
            className="hidden sm:flex"
          >
            <Keyboard className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>
        </div>

        {/* Collaborators */}
        {collaborators.length > 0 && (
          <>
            <Divider />
            <div className="flex items-center gap-1 px-1.5 sm:px-2">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" />
              <span className="text-[10px] sm:text-xs text-gray-400">{collaborators.length}</span>
            </div>
          </>
        )}

        <Divider />

        {/* Execute Buttons */}
        <div className="flex items-center gap-1">
          {/* Dry Run / Simulate */}
          <ToolbarButton 
            onClick={onExecuteDryRun}
            disabled={isExecuting || !hasNodes}
            tooltip="Simular (sem criar dados)"
            className="text-amber-400 hover:text-amber-300"
          >
            <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" />
          </ToolbarButton>

          {/* Pause/Resume during execution */}
          {isExecuting && (
            <ToolbarButton 
              onClick={isPaused ? onResume : onPause}
              tooltip={isPaused ? "Continuar" : "Pausar"}
              className={isPaused ? "text-emerald-400" : "text-amber-400"}
            >
              {isPaused ? (
                <SkipForward className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </ToolbarButton>
          )}

          {/* Main Execute Button */}
          <button
            onClick={onExecute}
            disabled={isExecuting || !hasNodes}
            className={cn(
              "h-8 sm:h-9 px-3 sm:px-4 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 font-medium text-xs sm:text-sm transition-all flex-shrink-0",
              isExecuting || !hasNodes
                ? "bg-white/5 text-gray-500 cursor-not-allowed"
                : "bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/25"
            )}
          >
            {isExecuting ? (
              <>
                <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                <span className="hidden sm:inline">{isPaused ? 'Pausado' : 'Rodando...'}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Run</span>
              </>
            )}
          </button>

          {/* View Results */}
          {onViewResults && (
            <ToolbarButton 
              onClick={onViewResults}
              tooltip="Ver Resultados"
              className="text-cyan-400 hover:text-cyan-300"
            >
              <Eye className="w-4 h-4 sm:w-5 sm:h-5" />
            </ToolbarButton>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}