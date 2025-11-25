import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Square, Circle, Triangle, Minus, ArrowRight, Star,
  Hexagon, Pentagon, Diamond, Type, StickyNote, Smile,
  Pencil, MousePointer, Hand, Eraser, Palette
} from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// Shape types
export const SHAPE_TYPES = {
  rectangle: { icon: Square, label: 'Rectangle', defaultSize: { w: 120, h: 80 } },
  square: { icon: Square, label: 'Square', defaultSize: { w: 100, h: 100 } },
  circle: { icon: Circle, label: 'Circle', defaultSize: { w: 100, h: 100 } },
  ellipse: { icon: Circle, label: 'Ellipse', defaultSize: { w: 120, h: 80 } },
  triangle: { icon: Triangle, label: 'Triangle', defaultSize: { w: 100, h: 100 } },
  diamond: { icon: Diamond, label: 'Diamond', defaultSize: { w: 100, h: 100 } },
  star: { icon: Star, label: 'Star', defaultSize: { w: 100, h: 100 } },
  hexagon: { icon: Hexagon, label: 'Hexagon', defaultSize: { w: 100, h: 100 } },
  line: { icon: Minus, label: 'Line', defaultSize: { w: 150, h: 2 } },
  arrow: { icon: ArrowRight, label: 'Arrow', defaultSize: { w: 150, h: 2 } },
  text: { icon: Type, label: 'Text', defaultSize: { w: 200, h: 40 } },
  sticky: { icon: StickyNote, label: 'Sticky Note', defaultSize: { w: 200, h: 200 } },
};

// Color palette
const COLORS = [
  '#4F46E5', // indigo
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#EF4444', // red
  '#F59E0B', // amber
  '#10B981', // emerald
  '#06B6D4', // cyan
  '#3B82F6', // blue
  '#6B7280', // gray
  '#FFFFFF', // white
  '#000000', // black
  'transparent',
];

// Popular emojis
const EMOJIS = [
  '😀', '😎', '🔥', '⭐', '❤️', '👍', '🎉', '🚀',
  '💡', '✅', '❌', '⚠️', '📌', '🎯', '💎', '🏆',
  '📊', '📈', '💰', '🎨', '🎵', '📱', '💻', '🌟',
  '🤔', '👀', '💪', '🙌', '🎪', '🎭', '🎬', '🎤',
];

// Simplified inline toolbar - no wrapper, integrates into parent toolbar
export default function ShapesToolbar({ 
  activeTool, 
  onToolChange, 
  activeColor,
  onColorChange,
  onAddShape,
  onAddEmoji,
  onAddText
}) {
  const [showEmojis, setShowEmojis] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [showShapes, setShowShapes] = useState(false);

  return (
    <>
      {/* Shapes dropdown */}
      <Popover open={showShapes} onOpenChange={setShowShapes}>
        <PopoverTrigger asChild>
          <JButton variant="ghost" size="sm" title="Shapes">
            <Square className="w-4 h-4" />
          </JButton>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-3 bg-gray-900 border-gray-700" align="center">
          <p className="text-xs text-gray-400 mb-2 font-medium">Shapes</p>
          <div className="grid grid-cols-4 gap-1">
            {Object.entries(SHAPE_TYPES).map(([key, shape]) => {
              const Icon = shape.icon;
              return (
                <button
                  key={key}
                  onClick={() => { onAddShape(key); setShowShapes(false); }}
                  className="p-2 rounded-lg hover:bg-gray-800 transition-colors flex flex-col items-center gap-1"
                  title={shape.label}
                >
                  <Icon className="w-5 h-5 text-white" />
                  <span className="text-[10px] text-gray-500">{shape.label}</span>
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>

      {/* Sticky Note */}
      <JButton variant="ghost" size="sm" onClick={() => onAddShape('sticky')} title="Sticky Note">
        <StickyNote className="w-4 h-4" />
      </JButton>

      {/* Emojis */}
      <Popover open={showEmojis} onOpenChange={setShowEmojis}>
        <PopoverTrigger asChild>
          <JButton variant="ghost" size="sm" title="Emojis">
            <Smile className="w-4 h-4" />
          </JButton>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-3 bg-gray-900 border-gray-700" align="center">
          <p className="text-xs text-gray-400 mb-2 font-medium">Emojis</p>
          <div className="grid grid-cols-8 gap-1">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => { onAddEmoji(emoji); setShowEmojis(false); }}
                className="p-2 rounded hover:bg-gray-800 transition-colors text-xl"
              >
                {emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Color picker */}
      <Popover open={showColors} onOpenChange={setShowColors}>
        <PopoverTrigger asChild>
          <button 
            className="w-7 h-7 rounded-lg border border-gray-700 flex items-center justify-center hover:border-gray-500 transition-colors"
            style={{ backgroundColor: activeColor || '#4F46E5' }}
            title="Color"
          >
            {activeColor === 'transparent' && <span className="text-xs text-gray-400">∅</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3 bg-gray-900 border-gray-700" align="center">
          <p className="text-xs text-gray-400 mb-2 font-medium">Colors</p>
          <div className="grid grid-cols-6 gap-1.5">
            {COLORS.map((color) => (
              <button
                key={color}
                onClick={() => { onColorChange(color); setShowColors(false); }}
                className={cn(
                  "w-7 h-7 rounded-lg border transition-transform hover:scale-110",
                  color === activeColor ? "ring-2 ring-primary ring-offset-1 ring-offset-gray-900" : "border-gray-700"
                )}
                style={{ backgroundColor: color === 'transparent' ? 'transparent' : color }}
              >
                {color === 'transparent' && <span className="text-xs text-gray-500">∅</span>}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}

// Shape renderer component for canvas
export function CanvasShape({ shape, isSelected, onSelect, onDragStart, onDelete }) {
  const config = SHAPE_TYPES[shape.shapeType] || SHAPE_TYPES.rectangle;
  
  const renderShape = () => {
    const { x, y, width, height, color, strokeColor, text, emoji } = shape;
    const fill = color || '#4F46E5';
    const stroke = strokeColor || 'transparent';

    switch (shape.shapeType) {
      case 'rectangle':
      case 'square':
        return (
          <div
            className="rounded-lg"
            style={{
              width, height,
              backgroundColor: fill,
              border: stroke !== 'transparent' ? `2px solid ${stroke}` : 'none'
            }}
          />
        );

      case 'circle':
      case 'ellipse':
        return (
          <div
            className="rounded-full"
            style={{
              width, height,
              backgroundColor: fill,
              border: stroke !== 'transparent' ? `2px solid ${stroke}` : 'none'
            }}
          />
        );

      case 'triangle':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon 
              points="50,10 90,90 10,90" 
              fill={fill}
              stroke={stroke}
              strokeWidth="2"
            />
          </svg>
        );

      case 'diamond':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon 
              points="50,5 95,50 50,95 5,50" 
              fill={fill}
              stroke={stroke}
              strokeWidth="2"
            />
          </svg>
        );

      case 'star':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon 
              points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35" 
              fill={fill}
              stroke={stroke}
              strokeWidth="2"
            />
          </svg>
        );

      case 'hexagon':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon 
              points="50,5 93,25 93,75 50,95 7,75 7,25" 
              fill={fill}
              stroke={stroke}
              strokeWidth="2"
            />
          </svg>
        );

      case 'line':
        return (
          <svg width={width} height={Math.max(height, 10)} style={{ overflow: 'visible' }}>
            <line x1="0" y1="5" x2={width} y2="5" stroke={fill} strokeWidth="3" />
          </svg>
        );

      case 'arrow':
        return (
          <svg width={width} height={Math.max(height, 20)} style={{ overflow: 'visible' }}>
            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill={fill} />
              </marker>
            </defs>
            <line x1="0" y1="10" x2={width - 10} y2="10" stroke={fill} strokeWidth="3" markerEnd="url(#arrowhead)" />
          </svg>
        );

      case 'text':
        return (
          <div
            className="flex items-center justify-center text-center p-2"
            style={{ width, minHeight: height, color: fill }}
          >
            <span className="text-lg font-medium" contentEditable suppressContentEditableWarning>
              {text || 'Double-click to edit'}
            </span>
          </div>
        );

      case 'sticky':
        return (
          <div
            className="rounded-lg shadow-lg p-3"
            style={{
              width, height,
              backgroundColor: fill,
              color: fill === '#FFFFFF' || fill === '#F59E0B' ? '#000' : '#fff'
            }}
          >
            <p className="text-sm" contentEditable suppressContentEditableWarning>
              {text || 'Click to edit...'}
            </p>
          </div>
        );

      case 'emoji':
        return (
          <div className="text-4xl select-none" style={{ fontSize: width * 0.8 }}>
            {emoji}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "absolute cursor-move select-none",
        isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-transparent"
      )}
      style={{
        left: shape.x,
        top: shape.y,
        zIndex: isSelected ? 50 : 5,
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(shape.id);
        onDragStart(e, shape.id);
      }}
    >
      {renderShape()}
      
      {/* Delete button when selected */}
      {isSelected && (
        <button
          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(shape.id);
          }}
        >
          <span className="text-white text-xs">×</span>
        </button>
      )}
    </motion.div>
  );
}