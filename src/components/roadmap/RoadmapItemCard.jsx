import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle2, Clock, Calendar, AlertCircle, Target,
  ChevronRight, ChevronDown, MoreVertical, Edit2, Trash2,
  Archive, Flag, Link2, User, Hourglass, ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import JBadge from "@/components/ui/JBadge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Status configuration
export const STATUS_CONFIG = {
  done: { 
    label: 'Concluído', 
    icon: CheckCircle2, 
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    badgeVariant: 'success'
  },
  in_progress: { 
    label: 'Em Progresso', 
    icon: Clock, 
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    badgeVariant: 'warning'
  },
  planned: { 
    label: 'Planejado', 
    icon: Calendar, 
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    badgeVariant: 'info'
  },
  backlog: { 
    label: 'Backlog', 
    icon: AlertCircle, 
    color: 'text-gray-400',
    bg: 'bg-gray-500/10',
    border: 'border-gray-500/20',
    badgeVariant: 'secondary'
  },
  blocked: {
    label: 'Bloqueado',
    icon: AlertCircle,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    badgeVariant: 'danger'
  }
};

// Priority configuration
export const PRIORITY_CONFIG = {
  critical: { label: 'Crítico', color: 'text-red-400', icon: '🔥' },
  high: { label: 'Alta', color: 'text-amber-400', icon: '⚡' },
  medium: { label: 'Média', color: 'text-blue-400', icon: '📌' },
  low: { label: 'Baixa', color: 'text-gray-400', icon: '💤' }
};

// Category colors
export const CATEGORY_COLORS = {
  frontend: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  backend: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  database: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  ux: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  infrastructure: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  feature: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  security: 'bg-red-500/20 text-red-400 border-red-500/30',
  api: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  integration: 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  devops: 'bg-orange-500/20 text-orange-400 border-orange-500/30'
};

export default function RoadmapItemCard({ 
  item, 
  onEdit, 
  onArchive, 
  onStatusChange,
  onSelect,
  showProgress = true,
  showDetails = false,
  compact = false,
  draggable = false,
  children
}) {
  const [expanded, setExpanded] = useState(false);
  const config = STATUS_CONFIG[item.status] || STATUS_CONFIG.backlog;
  const priority = PRIORITY_CONFIG[item.priority];
  const StatusIcon = config.icon;
  
  const hasChildren = children && children.length > 0;
  const isOverdue = item.due_date && new Date(item.due_date) < new Date() && item.status !== 'done';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      whileHover={{ scale: compact ? 1 : 1.01 }}
      className={cn(
        "rounded-xl border transition-all cursor-pointer",
        config.bg, config.border,
        "hover:shadow-lg hover:border-opacity-50",
        isOverdue && "ring-1 ring-red-500/30",
        compact ? "p-2" : "p-4"
      )}
      onClick={() => onSelect?.(item)}
      draggable={draggable}
    >
      <div className="flex items-start gap-3">
        {/* Expand toggle for items with children */}
        {hasChildren && (
          <button
            onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
            className="p-1 hover:bg-white/10 rounded mt-0.5"
          >
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-500" />
            )}
          </button>
        )}
        
        {/* Status Icon */}
        <StatusIcon className={cn("w-5 h-5 mt-0.5 flex-shrink-0", config.color)} />
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header Row */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {priority && priority.icon && item.priority !== 'medium' && (
              <span className="text-sm">{priority.icon}</span>
            )}
            {item.module && (
              <JBadge variant="outline" size="sm">{item.module}</JBadge>
            )}
            {item.version && (
              <JBadge variant="success" size="sm">v{item.version}</JBadge>
            )}
            {item.milestone && (
              <JBadge variant="default" size="sm">{item.milestone}</JBadge>
            )}
            {isOverdue && (
              <JBadge variant="danger" size="sm">Atrasado</JBadge>
            )}
          </div>
          
          {/* Title */}
          <h4 className={cn(
            "font-medium text-white",
            compact ? "text-sm" : "text-base",
            item.status === 'done' && "line-through text-gray-400"
          )}>
            {item.title}
          </h4>
          
          {/* Description */}
          {item.description && !compact && (
            <p className="text-sm text-gray-400 mt-1 line-clamp-2">{item.description}</p>
          )}
          
          {/* Tags Row */}
          <div className="flex items-center gap-2 flex-wrap mt-2">
            {item.category && (
              <span className={cn(
                "text-xs px-2 py-0.5 rounded-full border",
                CATEGORY_COLORS[item.category] || 'bg-gray-500/20 text-gray-400'
              )}>
                {item.category}
              </span>
            )}
            {item.type && item.type !== 'feature' && (
              <span className="text-xs text-gray-500">{item.type}</span>
            )}
            {item.assigned_to && (
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <User className="w-3 h-3" />
                {item.assigned_to}
              </span>
            )}
            {item.due_date && (
              <span className={cn(
                "text-xs flex items-center gap-1",
                isOverdue ? "text-red-400" : "text-gray-500"
              )}>
                <Calendar className="w-3 h-3" />
                {format(new Date(item.due_date), 'd MMM', { locale: ptBR })}
              </span>
            )}
            {item.estimated_hours && (
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Hourglass className="w-3 h-3" />
                {item.estimated_hours}h
              </span>
            )}
          </div>
          
          {/* Progress Bar */}
          {showProgress && item.progress > 0 && item.progress < 100 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                <span>Progresso</span>
                <span className="text-primary font-medium">{item.progress}%</span>
              </div>
              <Progress value={item.progress} className="h-1.5" />
            </div>
          )}
          
          {/* Expanded Details */}
          {showDetails && expanded && item.details && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-4 pt-4 border-t border-gray-800"
            >
              <div className="grid grid-cols-2 gap-4 text-sm">
                {item.details.pages?.length > 0 && (
                  <div>
                    <span className="text-gray-500 text-xs">Páginas:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.details.pages.map(p => (
                        <JBadge key={p} variant="outline" size="sm">{p}</JBadge>
                      ))}
                    </div>
                  </div>
                )}
                {item.details.components?.length > 0 && (
                  <div>
                    <span className="text-gray-500 text-xs">Componentes:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.details.components.map(c => (
                        <JBadge key={c} variant="outline" size="sm">{c}</JBadge>
                      ))}
                    </div>
                  </div>
                )}
                {item.details.entities?.length > 0 && (
                  <div>
                    <span className="text-gray-500 text-xs">Entidades:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.details.entities.map(e => (
                        <JBadge key={e} variant="outline" size="sm">{e}</JBadge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {item.details.technical_notes && (
                <p className="mt-3 text-sm text-gray-400 bg-gray-800/50 p-3 rounded-lg">
                  📝 {item.details.technical_notes}
                </p>
              )}
            </motion.div>
          )}
        </div>
        
        {/* Actions Menu */}
        {(onEdit || onArchive || onStatusChange) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <button className="p-1.5 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white">
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {onEdit && (
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(item); }}>
                  <Edit2 className="w-4 h-4 mr-2" /> Editar
                </DropdownMenuItem>
              )}
              {onStatusChange && (
                <>
                  <DropdownMenuSeparator />
                  {Object.entries(STATUS_CONFIG).map(([status, cfg]) => (
                    <DropdownMenuItem 
                      key={status}
                      onClick={(e) => { e.stopPropagation(); onStatusChange(item.id, status); }}
                      disabled={item.status === status}
                    >
                      <cfg.icon className={cn("w-4 h-4 mr-2", cfg.color)} />
                      {cfg.label}
                    </DropdownMenuItem>
                  ))}
                </>
              )}
              {onArchive && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={(e) => { e.stopPropagation(); onArchive(item.id); }}
                    className="text-red-400"
                  >
                    <Archive className="w-4 h-4 mr-2" /> Arquivar
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      
      {/* Children (Nested Items) */}
      <AnimatePresence>
        {expanded && hasChildren && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-3 ml-8 space-y-2"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}