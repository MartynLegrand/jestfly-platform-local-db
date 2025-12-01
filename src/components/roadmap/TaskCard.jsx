import React, { useState } from 'react';
import { 
  CheckCircle2, Circle, Clock, AlertTriangle, GripVertical,
  MoreHorizontal, Edit2, Trash2, ChevronDown, ChevronUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import JBadge from "@/components/ui/JBadge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const statusIcons = {
  todo: Circle,
  doing: Clock,
  done: CheckCircle2,
  blocked: AlertTriangle
};

const statusColors = {
  todo: 'text-gray-400 hover:text-blue-400',
  doing: 'text-amber-400 hover:text-amber-300',
  done: 'text-emerald-400 hover:text-emerald-300',
  blocked: 'text-red-400 hover:text-red-300'
};

const priorityColors = {
  low: 'bg-gray-500/20 text-gray-400',
  medium: 'bg-blue-500/20 text-blue-400',
  high: 'bg-amber-500/20 text-amber-400',
  critical: 'bg-red-500/20 text-red-400'
};

export default function TaskCard({ task, onUpdate, onDelete, isDragging = false }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const Icon = statusIcons[task.status] || Circle;

  const cycleStatus = () => {
    const order = ['todo', 'doing', 'done'];
    const currentIndex = order.indexOf(task.status);
    const nextStatus = order[(currentIndex + 1) % order.length];
    onUpdate({ status: nextStatus });
  };

  return (
    <div 
      className={cn(
        "bg-gray-900 rounded-lg border transition-all",
        isDragging ? "border-primary shadow-lg shadow-primary/20" : "border-gray-800 hover:border-gray-700"
      )}
    >
      <div className="flex items-center gap-2 p-3">
        <GripVertical className="w-4 h-4 text-gray-600 cursor-grab" />
        
        <button 
          onClick={cycleStatus}
          className={cn("transition-colors", statusColors[task.status])}
        >
          <Icon className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm font-medium truncate",
            task.status === 'done' ? "text-gray-500 line-through" : "text-white"
          )}>
            {task.title}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {task.priority && task.priority !== 'medium' && (
            <JBadge className={priorityColors[task.priority]} size="sm">
              {task.priority === 'critical' ? '!!!' : task.priority === 'high' ? '!!' : '!'}
            </JBadge>
          )}

          {task.due_date && (
            <span className="text-xs text-gray-500">
              {new Date(task.due_date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
            </span>
          )}

          {task.description && (
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-gray-800 rounded"
            >
              {isExpanded ? <ChevronUp className="w-3 h-3 text-gray-500" /> : <ChevronDown className="w-3 h-3 text-gray-500" />}
            </button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-1 hover:bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                <MoreHorizontal className="w-4 h-4 text-gray-500" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700">
              <DropdownMenuItem onClick={() => onUpdate({ status: 'todo' })}>
                <Circle className="w-4 h-4 mr-2 text-gray-400" /> A Fazer
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdate({ status: 'doing' })}>
                <Clock className="w-4 h-4 mr-2 text-amber-400" /> Fazendo
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdate({ status: 'done' })}>
                <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" /> Concluído
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdate({ status: 'blocked' })}>
                <AlertTriangle className="w-4 h-4 mr-2 text-red-400" /> Bloqueado
              </DropdownMenuItem>
              <DropdownMenuItem className="text-red-400" onClick={onDelete}>
                <Trash2 className="w-4 h-4 mr-2" /> Remover
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && task.description && (
        <div className="px-3 pb-3 pt-0 border-t border-gray-800 mt-2">
          <p className="text-xs text-gray-400 whitespace-pre-wrap">{task.description}</p>
          
          {task.files_to_modify?.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-gray-600 mb-1">Arquivos:</p>
              {task.files_to_modify.map((f, i) => (
                <code key={i} className="block text-xs text-blue-400 bg-gray-800 px-2 py-1 rounded mt-1">
                  {f.file_path}
                </code>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}