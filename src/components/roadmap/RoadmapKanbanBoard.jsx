import React, { useState } from 'react';
import { motion } from "framer-motion";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { 
  CheckCircle2, Clock, Calendar, AlertCircle, Plus,
  Filter, LayoutGrid, List, Search, X
} from "lucide-react";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import RoadmapItemCard, { STATUS_CONFIG, CATEGORY_COLORS } from './RoadmapItemCard';

const KANBAN_COLUMNS = [
  { status: 'backlog', label: 'Backlog', description: 'Ideias e itens futuros' },
  { status: 'planned', label: 'Planejado', description: 'Próximos a iniciar' },
  { status: 'in_progress', label: 'Em Progresso', description: 'Sendo desenvolvido' },
  { status: 'done', label: 'Concluído', description: 'Finalizado' },
];

export default function RoadmapKanbanBoard({
  items = [],
  onStatusChange,
  onEdit,
  onArchive,
  onAddItem,
  onSelect,
  filterModule = 'all',
  filterCategory = 'all',
  searchQuery = ''
}) {
  // Filter items
  const filteredItems = items.filter(item => {
    if (filterModule !== 'all' && item.module !== filterModule) return false;
    if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return item.record_status !== 'archived';
  });

  // Group by status
  const itemsByStatus = KANBAN_COLUMNS.reduce((acc, col) => {
    acc[col.status] = filteredItems
      .filter(i => i.status === col.status)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return acc;
  }, {});

  // Handle drag end
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    
    const { draggableId, destination } = result;
    const newStatus = destination.droppableId;
    
    onStatusChange?.(draggableId, newStatus);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
        {KANBAN_COLUMNS.map((column) => {
          const config = STATUS_CONFIG[column.status];
          const columnItems = itemsByStatus[column.status] || [];
          const StatusIcon = config.icon;

          return (
            <div key={column.status} className="flex-1 min-w-[280px] max-w-[350px]">
              {/* Column Header */}
              <div className={cn(
                "flex items-center gap-2 p-3 rounded-t-xl border-b",
                config.bg, config.border
              )}>
                <StatusIcon className={cn("w-5 h-5", config.color)} />
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-white text-sm">{column.label}</span>
                  <p className="text-xs text-gray-500 truncate">{column.description}</p>
                </div>
                <JBadge variant="secondary" size="sm">{columnItems.length}</JBadge>
              </div>

              {/* Column Content */}
              <Droppable droppableId={column.status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      "p-2 rounded-b-xl border-x border-b min-h-[400px] space-y-2 transition-colors",
                      config.border,
                      snapshot.isDraggingOver ? "bg-white/5" : "bg-gray-900/50"
                    )}
                  >
                    {columnItems.map((item, index) => (
                      <Draggable key={item.id} draggableId={item.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={cn(
                              snapshot.isDragging && "shadow-2xl"
                            )}
                          >
                            <RoadmapItemCard
                              item={item}
                              compact
                              onEdit={onEdit}
                              onArchive={onArchive}
                              onStatusChange={onStatusChange}
                              onSelect={onSelect}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    
                    {columnItems.length === 0 && (
                      <div className="text-center py-8 text-gray-600 text-sm">
                        Nenhum item
                      </div>
                    )}
                    
                    {/* Add Button */}
                    {onAddItem && (
                      <button
                        onClick={() => onAddItem(column.status)}
                        className="w-full p-2 border border-dashed border-gray-700 rounded-lg text-gray-500 hover:text-white hover:border-gray-500 transition-colors flex items-center justify-center gap-2 text-sm"
                      >
                        <Plus className="w-4 h-4" />
                        Adicionar
                      </button>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}