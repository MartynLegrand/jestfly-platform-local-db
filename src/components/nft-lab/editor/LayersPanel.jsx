import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, Reorder } from 'framer-motion';
import { 
  Type, Image, Square, Circle, Sparkles, 
  GripVertical, Eye, EyeOff, Trash2, Copy,
  ChevronDown, ChevronUp, Lock, Unlock, Plus
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";

const ELEMENT_TYPES = [
  { id: "text", label: "Texto", icon: Type },
  { id: "image", label: "Imagem", icon: Image },
  { id: "rectangle", label: "Retângulo", icon: Square },
  { id: "circle", label: "Círculo", icon: Circle },
  { id: "effect", label: "Efeito", icon: Sparkles },
];

const LayerItem = ({ layer, isSelected, onSelect, onToggleVisibility, onDelete, onDuplicate, onToggleLock }) => {
  const Icon = ELEMENT_TYPES.find(t => t.id === layer.type)?.icon || Square;

  return (
    <Reorder.Item
      value={layer}
      className={cn(
        "flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all group",
        isSelected
          ? "border-primary bg-primary/10"
          : "border-borderSubtle bg-surface hover:border-primary/30"
      )}
      onClick={() => onSelect(layer)}
    >
      <GripVertical className="w-3 h-3 text-textSecondary cursor-grab" />
      
      <div className={cn(
        "w-6 h-6 rounded flex items-center justify-center",
        isSelected ? "bg-primary" : "bg-surfaceAlt"
      )}>
        <Icon className={cn("w-3 h-3", isSelected ? "text-white" : "text-textSecondary")} />
      </div>

      <span className={cn(
        "flex-1 text-xs truncate",
        isSelected ? "text-textPrimary font-medium" : "text-textSecondary"
      )}>
        {layer.name || `${layer.type} ${layer.id}`}
      </span>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => { e.stopPropagation(); onToggleLock?.(layer); }}
          className="p-1 hover:bg-surfaceAlt rounded"
        >
          {layer.locked ? (
            <Lock className="w-3 h-3 text-amber-500" />
          ) : (
            <Unlock className="w-3 h-3 text-textSecondary" />
          )}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleVisibility?.(layer); }}
          className="p-1 hover:bg-surfaceAlt rounded"
        >
          {layer.visible !== false ? (
            <Eye className="w-3 h-3 text-textSecondary" />
          ) : (
            <EyeOff className="w-3 h-3 text-textSecondary/50" />
          )}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDuplicate?.(layer); }}
          className="p-1 hover:bg-surfaceAlt rounded"
        >
          <Copy className="w-3 h-3 text-textSecondary" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete?.(layer); }}
          className="p-1 hover:bg-red-500/20 rounded"
        >
          <Trash2 className="w-3 h-3 text-red-400" />
        </button>
      </div>
    </Reorder.Item>
  );
};

const LayersPanel = ({ 
  layers = [], 
  selectedLayerId, 
  onReorder, 
  onSelect, 
  onAdd,
  onDelete,
  onDuplicate,
  onToggleVisibility,
  onToggleLock,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);

  const handleAddElement = (type) => {
    const newLayer = {
      id: `${type}-${Date.now()}`,
      type,
      name: `${type} ${layers.length + 1}`,
      visible: true,
      locked: false,
      position: { x: 50, y: 50 },
      size: type === "text" ? { width: 200, height: 40 } : { width: 100, height: 100 },
      style: {},
      content: type === "text" ? "Novo texto" : "",
    };
    onAdd?.(newLayer);
    setShowAddMenu(false);
  };

  return (
    <JCard className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-textPrimary text-sm">Camadas</h4>
        <div className="relative">
          <JButton
            variant="outline"
            size="sm"
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="h-7 px-2"
          >
            <Plus className="w-3 h-3 mr-1" />
            Adicionar
          </JButton>

          {showAddMenu && (
            <div className="absolute right-0 top-full mt-1 bg-surface border border-borderSubtle rounded-lg shadow-xl z-10 py-1 w-36">
              {ELEMENT_TYPES.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.id}
                    onClick={() => handleAddElement(type.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-textSecondary hover:bg-surfaceAlt hover:text-textPrimary transition-colors"
                  >
                    <Icon className="w-3 h-3" />
                    {type.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {layers.length === 0 ? (
        <div className="text-center py-8 text-textSecondary text-xs">
          Nenhuma camada ainda.
          <br />
          Clique em "Adicionar" para começar.
        </div>
      ) : (
        <Reorder.Group
          axis="y"
          values={layers}
          onReorder={onReorder}
          className="space-y-2"
        >
          {layers.map((layer) => (
            <LayerItem
              key={layer.id}
              layer={layer}
              isSelected={selectedLayerId === layer.id}
              onSelect={onSelect}
              onToggleVisibility={onToggleVisibility}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onToggleLock={onToggleLock}
            />
          ))}
        </Reorder.Group>
      )}

      {layers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-borderSubtle">
          <p className="text-textSecondary text-[10px] text-center">
            Arraste para reordenar as camadas
          </p>
        </div>
      )}
    </JCard>
  );
};

export default LayersPanel;