import React from 'react';
import { motion } from "framer-motion";
import { 
  Box, Layers, Package, Puzzle, FileJson, Database, Table, Globe, 
  Server, Clock, Monitor, Component, Plug, Settings, Scroll, Shield,
  Circle, ChevronDown, ChevronRight, AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { NODE_TYPE_CONFIG, STATUS_CONFIG, RISK_CONFIG } from './ArchitectureService';

// Icon mapping
const ICON_MAP = {
  box: Box,
  layers: Layers,
  package: Package,
  puzzle: Puzzle,
  'file-json': FileJson,
  database: Database,
  table: Table,
  globe: Globe,
  server: Server,
  clock: Clock,
  monitor: Monitor,
  component: Component,
  plug: Plug,
  settings: Settings,
  scroll: Scroll,
  shield: Shield,
  circle: Circle
};

/**
 * ArchitectureNodeCard - Card visual de um node no canvas
 * Design limpo, sem emojis, com icones Lucide
 */
export default function ArchitectureNodeCard({
  node,
  isSelected = false,
  isExpanded = false,
  hasChildren = false,
  onSelect,
  onExpand,
  onDragStart,
  onConnectionStart,
  compact = false
}) {
  const typeConfig = NODE_TYPE_CONFIG[node.node_type] || NODE_TYPE_CONFIG.OTHER;
  const statusConfig = STATUS_CONFIG[node.status] || STATUS_CONFIG.PLANEJADO;
  const riskConfig = RISK_CONFIG[node.risk_level] || RISK_CONFIG.BAIXO;

  // Get icon component
  const iconName = node.icon_key || typeConfig.icon || 'box';
  const IconComponent = ICON_MAP[iconName] || Box;

  const ExpandIcon = isExpanded ? ChevronDown : ChevronRight;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: compact ? 1 : 1.02 }}
      className={cn(
        "relative rounded-xl border transition-all cursor-pointer select-none",
        "bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm",
        typeConfig.borderColor,
        isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-gray-950",
        compact ? "p-2" : "p-3"
      )}
      style={{
        minWidth: compact ? 160 : 220,
        maxWidth: compact ? 200 : 280
      }}
      onClick={() => onSelect?.(node)}
      onMouseDown={(e) => {
        if (e.button === 0 && !e.target.closest('button')) {
          onDragStart?.(e, node.id);
        }
      }}
    >
      {/* Header */}
      <div className="flex items-start gap-2">
        {/* Expand button for nodes with children */}
        {hasChildren && (
          <button
            onClick={(e) => { e.stopPropagation(); onExpand?.(node.id); }}
            className="p-0.5 hover:bg-white/10 rounded mt-0.5 flex-shrink-0"
          >
            <ExpandIcon className="w-4 h-4 text-gray-500" />
          </button>
        )}

        {/* Type Icon */}
        <div 
          className={cn(
            "p-1.5 rounded-lg flex-shrink-0",
            typeConfig.bgColor
          )}
        >
          <IconComponent 
            className="w-4 h-4" 
            style={{ color: typeConfig.color }} 
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Name */}
          <h4 className={cn(
            "font-medium text-white truncate",
            compact ? "text-xs" : "text-sm"
          )}>
            {node.short_label || node.name}
          </h4>

          {/* Type Label */}
          <p className="text-[10px] text-gray-500 truncate">
            {typeConfig.label}
          </p>
        </div>

        {/* Status Indicator */}
        <div 
          className="w-2 h-2 rounded-full flex-shrink-0 mt-1"
          style={{ backgroundColor: statusConfig.color }}
          title={statusConfig.label}
        />
      </div>

      {/* Progress Bar */}
      {!compact && node.completion_score > 0 && (
        <div className="mt-2">
          <div className="flex items-center justify-between text-[10px] text-gray-500 mb-0.5">
            <span>Progresso</span>
            <span style={{ color: typeConfig.color }}>{node.completion_score}%</span>
          </div>
          <Progress 
            value={node.completion_score} 
            className="h-1"
          />
        </div>
      )}

      {/* Status Badge */}
      {!compact && (
        <div className="mt-2 flex items-center gap-1.5">
          <span 
            className={cn(
              "text-[10px] px-1.5 py-0.5 rounded",
              statusConfig.bgColor
            )}
            style={{ color: statusConfig.color }}
          >
            {statusConfig.label}
          </span>

          {node.risk_level && node.risk_level !== 'BAIXO' && (
            <span 
              className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10"
              style={{ color: riskConfig.color }}
            >
              Risco {riskConfig.label}
            </span>
          )}

          {node.has_active_issues && (
            <AlertCircle 
              className="w-3 h-3 text-amber-400" 
              title="Possui issues ativas"
            />
          )}
        </div>
      )}

      {/* Connection Handle - Right side */}
      <div
        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 rounded-full bg-gray-700 border-2 border-gray-600 hover:bg-primary hover:border-primary cursor-crosshair z-10"
        onMouseDown={(e) => {
          e.stopPropagation();
          onConnectionStart?.(e, node.id);
        }}
      />

      {/* Connection Handle - Left side (input) */}
      <div
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-gray-700 border-2 border-gray-600 z-10"
      />
    </motion.div>
  );
}