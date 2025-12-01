import React, { useState } from 'react';
import { motion } from "framer-motion";
import { X, Move, Edit2, Trash2, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";

// Canvas shapes for annotations
export default function CanvasShape({
  shape,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onDragStart,
  scale
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(shape.text || '');

  const handleSaveText = () => {
    onUpdate(shape.id, { text: editText });
    setIsEditing(false);
  };

  const renderShape = () => {
    switch (shape.type) {
      case 'rectangle':
        return (
          <div 
            className={cn(
              "rounded-lg border-2 transition-all",
              isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-gray-950"
            )}
            style={{
              width: shape.width || 200,
              height: shape.height || 120,
              backgroundColor: `${shape.color}15`,
              borderColor: `${shape.color}50`
            }}
          >
            {shape.text && (
              <div className="p-3 text-sm text-white">{shape.text}</div>
            )}
          </div>
        );

      case 'circle':
        const size = shape.width || 120;
        return (
          <div 
            className={cn(
              "rounded-full border-2 flex items-center justify-center transition-all",
              isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-gray-950"
            )}
            style={{
              width: size,
              height: size,
              backgroundColor: `${shape.color}15`,
              borderColor: `${shape.color}50`
            }}
          >
            {shape.text && (
              <span className="text-sm text-white text-center px-2">{shape.text}</span>
            )}
          </div>
        );

      case 'diamond':
        return (
          <div 
            className={cn(
              "border-2 flex items-center justify-center transition-all",
              isSelected && "ring-2 ring-primary"
            )}
            style={{
              width: shape.width || 120,
              height: shape.height || 120,
              backgroundColor: `${shape.color}15`,
              borderColor: `${shape.color}50`,
              transform: 'rotate(45deg)'
            }}
          >
            <span 
              className="text-sm text-white text-center px-2"
              style={{ transform: 'rotate(-45deg)' }}
            >
              {shape.text}
            </span>
          </div>
        );

      case 'text':
        if (isEditing) {
          return (
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-2">
              <Textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="bg-gray-800 border-gray-700 min-w-[200px]"
                autoFocus
                onBlur={handleSaveText}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSaveText()}
              />
            </div>
          );
        }
        return (
          <div 
            className={cn(
              "px-3 py-2 rounded transition-all cursor-text",
              isSelected && "bg-gray-800/50 ring-1 ring-primary"
            )}
            onDoubleClick={() => setIsEditing(true)}
            style={{ color: shape.color || '#FFFFFF' }}
          >
            <span className="text-sm whitespace-pre-wrap">
              {shape.text || 'Clique duplo para editar'}
            </span>
          </div>
        );

      case 'note':
        if (isEditing) {
          return (
            <div 
              className="rounded-lg p-3 shadow-lg"
              style={{ 
                backgroundColor: shape.color || '#FEF3C7',
                width: shape.width || 200
              }}
            >
              <Textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="bg-transparent border-0 text-gray-900 resize-none focus:ring-0"
                autoFocus
                onBlur={handleSaveText}
                rows={4}
              />
            </div>
          );
        }
        return (
          <div 
            className={cn(
              "rounded-lg p-3 shadow-lg transition-all cursor-text",
              isSelected && "ring-2 ring-primary"
            )}
            style={{ 
              backgroundColor: shape.color || '#FEF3C7',
              width: shape.width || 200,
              minHeight: shape.height || 100
            }}
            onDoubleClick={() => setIsEditing(true)}
          >
            <p className="text-sm text-gray-900 whitespace-pre-wrap">
              {shape.text || 'Nota...'}
            </p>
          </div>
        );

      case 'image':
        return (
          <div 
            className={cn(
              "rounded-lg overflow-hidden border-2 border-gray-700 transition-all",
              isSelected && "ring-2 ring-primary"
            )}
            style={{
              width: shape.width || 200,
              height: shape.height || 150
            }}
          >
            {shape.imageUrl ? (
              <img 
                src={shape.imageUrl} 
                alt="Canvas image"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-500">
                <span className="text-xs">Sem imagem</span>
              </div>
            )}
          </div>
        );

      case 'line':
        return (
          <svg 
            width={shape.width || 200} 
            height={20}
            className={cn(isSelected && "filter drop-shadow-lg")}
          >
            <line
              x1={0}
              y1={10}
              x2={shape.width || 200}
              y2={10}
              stroke={shape.color || '#6B7280'}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      className={cn(
        "absolute select-none",
        shape.type !== 'text' && "cursor-move"
      )}
      style={{
        left: shape.x,
        top: shape.y,
        zIndex: isSelected ? 50 : 5
      }}
      onMouseDown={(e) => {
        if (!isEditing) {
          onSelect(shape);
          if (shape.type !== 'text' || !isEditing) {
            onDragStart(e, shape.id);
          }
        }
      }}
    >
      {renderShape()}

      {/* Controls */}
      {isSelected && !isEditing && (
        <div className="absolute -top-8 left-0 flex items-center gap-1 bg-gray-800 rounded-lg px-1 py-0.5 border border-gray-700">
          <button
            onClick={() => setIsEditing(true)}
            className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white"
            title="Editar"
          >
            <Edit2 className="w-3 h-3" />
          </button>
          <button
            onClick={() => onDelete(shape.id)}
            className="p-1 hover:bg-red-500/20 rounded text-gray-400 hover:text-red-400"
            title="Excluir"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </motion.div>
  );
}