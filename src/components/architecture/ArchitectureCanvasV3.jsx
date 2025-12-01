import React, { useState, useRef, useCallback, useEffect, useMemo, memo } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { throttle, debounce } from "lodash";
import {
  Plus, Trash2, Save, Loader2, X, Layers, ChevronRight, ChevronDown,
  ZoomIn, ZoomOut, Maximize2, Power, PowerOff, RefreshCw, Download,
  Upload, Settings, Edit2, AlertTriangle, CheckCircle2, XCircle, Activity,
  Link2, Unlink2, Search, Filter, Eye, EyeOff, Copy, MoreVertical,
  Database, Code2, Monitor, Server, Plug, Shield, FileText, Clock, Box,
  FolderKanban, Component, Table2, LayoutGrid, Users, TrendingUp, Globe, 
  Bot, Zap, Lock, Unlock, ArrowRight, GitBranch, Network, Grip, Sparkles
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import CanvasToolbar from './CanvasToolbar';
import CategoryLegend, { TYPE_CONFIG, CATEGORY_CONFIG, getCategoryForType } from './CategoryLegend';
import CanvasShape from './CanvasShape';
import { ZONE_CONFIG, calculateAutoLayout } from './ArchitectureAutoLayout';
import NodeDetailPanel from './NodeDetailPanel';
import ViewModeToggle, { filterNodesByViewMode } from './ViewModeToggle';
import CodeEditorModal from './CodeEditorModal';
import ArchitectureChangelogPanel from './ArchitectureChangelogPanel';
import { useResponsive, TouchCanvasControls } from './ResponsiveCanvasWrapper';
import { healthCheckService } from './HealthCheckService';
import { DrawEdgeLine, QuickEdgePanel, useDrawEdgeMode } from './DrawEdgeMode';
import { codeGeneratorService } from './CodeGeneratorService';
import AutoLinkService from './AutoLinkService';

// === HEALTH CONFIG ===
const HEALTH_CONFIG = {
  operational: { color: '#22C55E', label: 'Operacional', icon: CheckCircle2 },
  degraded: { color: '#F59E0B', label: 'Degradado', icon: AlertTriangle },
  down: { color: '#EF4444', label: 'Offline', icon: XCircle },
  maintenance: { color: '#6B7280', label: 'Manutenção', icon: Settings }
};

// === EDGE STATUS CONFIG ===
const EDGE_STATUS_CONFIG = {
  active: { color: '#22C55E', dashed: false, label: 'Ativo' },
  inactive: { color: '#6B7280', dashed: true, label: 'Inativo' },
  planned: { color: '#9CA3AF', dashed: true, label: 'Planejado' },
  deprecated: { color: '#374151', dashed: true, label: 'Depreciado' }
};

// === ICON MAPPING ===
const iconMap = {
  Layers, Database, Code2, Monitor, Server, Plug, Shield, Settings,
  FileText, Clock, Box, FolderKanban, Component, Table2, LayoutGrid,
  Users, TrendingUp, Globe, Bot, Zap, Power, Activity, Network, GitBranch,
  Eye, Lock, AlertTriangle, CheckCircle2
};

const getIcon = (key) => iconMap[key] || Box;

// === ZONE LAYOUT ===
const ZONE_LAYOUT = {
  platform: { x: 600, y: 20, width: 500, height: 140, label: 'Plataforma', color: '#8B5CF6' },
  domains: { x: 40, y: 180, width: 1600, height: 200, label: 'Domínios', color: '#3B82F6' },
  data: { x: 40, y: 400, width: 550, height: 350, label: 'Entidades (DB)', color: '#F59E0B' },
  screens: { x: 610, y: 400, width: 550, height: 350, label: 'Telas (UI)', color: '#06B6D4' },
  services: { x: 1180, y: 400, width: 460, height: 350, label: 'Services', color: '#10B981' },
  backend: { x: 40, y: 770, width: 500, height: 250, label: 'Backend Functions', color: '#6366F1' },
  jobs: { x: 560, y: 770, width: 340, height: 250, label: 'Jobs (Cron)', color: '#F97316' },
  integrations: { x: 920, y: 770, width: 360, height: 250, label: 'Integrações', color: '#A855F7' },
  infra: { x: 1300, y: 770, width: 340, height: 250, label: 'Config & Infra', color: '#6B7280' }
};

// === CONNECTION LINE - Otimizado com memo ===
const ConnectionLine = memo(function ConnectionLine({ from, to, edge }) {
  if (!from || !to || (from.x === 0 && from.y === 0) || (to.x === 0 && to.y === 0)) return null;
  
  // Skip self-referencing edges
  if (edge?.from_node_id === edge?.to_node_id) return null;
  
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Skip if too close (likely same position)
  if (distance < 50) return null;
  
  const cpOffset = Math.min(Math.abs(dx) * 0.4, 80);
  const cpY = dy > 0 ? Math.min(dy * 0.2, 40) : Math.max(dy * 0.2, -40);
  const path = `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y + cpY}, ${to.x - cpOffset} ${to.y - cpY}, ${to.x} ${to.y}`;
  
  // Determine status - planned = dashed gray
  const status = edge?.status || (edge?.is_active !== false ? 'active' : 'inactive');
  const isPlanned = status === 'planned' || edge?.is_active === false;
  const statusConfig = EDGE_STATUS_CONFIG[status] || EDGE_STATUS_CONFIG.active;
  
  // Colors based on criticality for active, gray for planned
  const activeColors = { critical: '#EF4444', high: '#F59E0B', medium: '#6366F1', low: '#3B82F6' };
  const strokeColor = isPlanned ? '#6B7280' : (activeColors[edge?.criticality] || '#6366F1');
  const animDuration = Math.max(1.5, distance / 150) + 's';

  // Calculate midpoint for label
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;

  return (
    <g className="pointer-events-none">
      {/* Glow effect - only for active */}
      {!isPlanned && (
        <path 
          d={path} 
          fill="none" 
          stroke={strokeColor} 
          strokeWidth={6} 
          opacity={0.1}
        />
      )}
      
      {/* Main path */}
      <path 
        d={path} 
        fill="none" 
        stroke={strokeColor} 
        strokeWidth={isPlanned ? 1.5 : 2}
        strokeDasharray={isPlanned ? "8,6" : "0"}
        opacity={isPlanned ? 0.4 : 0.7}
        strokeLinecap="round"
      />
      
      {/* Animated particles only for active edges */}
      {!isPlanned && (
        <>
          <circle r="3" fill={strokeColor} opacity={0.9}>
            <animateMotion dur={animDuration} repeatCount="indefinite" path={path} />
          </circle>
          <circle r="2" fill="#fff" opacity={0.5}>
            <animateMotion dur={animDuration} repeatCount="indefinite" path={path} begin="0.4s" />
          </circle>
        </>
      )}
      
      {/* Arrow head */}
      <polygon
        points={`${to.x - 8},${to.y - 5} ${to.x},${to.y} ${to.x - 8},${to.y + 5}`}
        fill={strokeColor}
        opacity={isPlanned ? 0.4 : 0.85}
      />

      {/* Status label for planned edges */}
      {isPlanned && (
        <g>
          <rect 
            x={midX - 25} y={midY - 8} 
            width={50} height={14} 
            rx={4} 
            fill="#374151" 
            stroke="#6B7280"
            strokeWidth={0.5}
            opacity={0.9}
          />
          <text 
            x={midX} y={midY + 2} 
            textAnchor="middle" 
            className="text-[8px] fill-gray-400"
          >
            planejado
          </text>
        </g>
      )}

      {/* Notes indicator */}
      {edge?.notes && !isPlanned && (
        <circle cx={midX + 35} cy={midY} r={4} fill="#F59E0B" opacity={0.8}>
          <title>{edge.notes}</title>
        </circle>
      )}
    </g>
  );
});

// === ZONE BACKGROUND - Memo ===
const ZoneBackground = memo(function ZoneBackground({ zone, config, isVisible }) {
  if (!isVisible) return null;
  
  const zoneColor = config.color || CATEGORY_CONFIG[zone]?.color || '#6B7280';
  
  return (
    <div
      className="absolute rounded-2xl border pointer-events-none zone-bg overflow-hidden"
      style={{
        left: config.x,
        top: config.y,
        width: config.width,
        height: config.height,
        borderColor: `${zoneColor}25`,
        backgroundColor: `${zoneColor}04`
      }}
    >
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          background: `linear-gradient(135deg, ${zoneColor}08 0%, transparent 60%)`
        }}
      />
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(${zoneColor}30 1px, transparent 1px)`,
          backgroundSize: '16px 16px'
        }}
      />
      <div 
        className="absolute -top-3 left-4 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border"
        style={{ 
          backgroundColor: `${zoneColor}15`,
          borderColor: `${zoneColor}30`,
          color: zoneColor
        }}
      >
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: zoneColor }} />
        {config.label}
      </div>
    </div>
  );
});

// === COMPACT NODE - Memo + local position state para drag fluido ===
const ArchNodeCompact = memo(function ArchNodeCompact({ 
  node, 
  isSelected, 
  onSelect, 
  onDragStart,
  localPosition,
  healthResult,
  isDrawingEdge,
  onStartDrawEdge,
  completeness
}) {
  const typeConfig = TYPE_CONFIG[node.type] || TYPE_CONFIG.other;
  const healthConfig = HEALTH_CONFIG[node.health_status] || HEALTH_CONFIG.operational;
  const statusConfig = {
    idea: { border: 'border-gray-500/30', bg: 'bg-gray-500/5' },
    planned: { border: 'border-blue-500/30', bg: 'bg-blue-500/5' },
    in_development: { border: 'border-amber-500/30', bg: 'bg-amber-500/5' },
    active: { border: '', bg: '' },
    deprecated: { border: 'border-red-500/30 opacity-50', bg: '' }
  };
  const nodeStatus = statusConfig[node.status] || statusConfig.active;
  const Icon = getIcon(node.icon_key || typeConfig.icon);

  const posX = localPosition?.x ?? node.position_x ?? 100;
  const posY = localPosition?.y ?? node.position_y ?? 100;
  
  // Completeness indicator
  const hasIssues = completeness?.issues?.length > 0;
  const criticalIssues = completeness?.issues?.filter(i => i.severity === 'critical') || [];

  return (
    <div
      className={cn(
        "absolute select-none cursor-move group",
        node.health_status === 'down' && "opacity-50",
        node.status === 'deprecated' && "opacity-40"
      )}
      style={{
        left: posX,
        top: posY,
        width: 200,
        zIndex: isSelected ? 100 : 10,
        willChange: 'transform'
      }}
      onMouseDown={(e) => {
        if (e.button === 0 && !e.target.closest('.node-handle')) {
          onSelect(node);
          onDragStart(e, node.id);
        }
      }}
    >
      <div className={cn(
        "rounded-xl border bg-gray-900/95 backdrop-blur-sm transition-all overflow-hidden",
        isSelected 
          ? "border-primary shadow-lg shadow-primary/20 ring-2 ring-primary/20" 
          : "border-gray-700/80 hover:border-gray-600",
        node.health_status === 'down' && "border-red-500/40",
        nodeStatus.border
      )}>
        {/* Health bar */}
        <div className="h-1 w-full" style={{ backgroundColor: healthConfig.color }} />
        
        <div className="p-3">
          <div className="flex items-center gap-2.5">
            <div 
              className="p-2 rounded-lg shrink-0 relative"
              style={{ backgroundColor: `${typeConfig.color}15` }}
            >
              <Icon className="w-4 h-4" style={{ color: typeConfig.color }} />
              <div 
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-gray-900"
                style={{ backgroundColor: healthConfig.color }}
              />
            </div>
            
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-white text-sm truncate">
                {node.short_label || node.name}
              </h4>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-gray-500">{typeConfig.label}</span>
                {node.status === 'planned' && (
                  <JBadge variant="info" size="sm" className="text-[8px] px-1 py-0">Planejado</JBadge>
                )}
                {node.status === 'in_development' && (
                  <JBadge variant="warning" size="sm" className="text-[8px] px-1 py-0">Em Dev</JBadge>
                )}
              </div>
            </div>
            
            {node.is_critical && (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            )}
            {criticalIssues.length > 0 && (
              <div className="relative group/issues">
                <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <div className="absolute right-0 top-5 w-48 bg-gray-900 border border-gray-700 rounded-lg p-2 opacity-0 group-hover/issues:opacity-100 pointer-events-none z-50 text-[10px]">
                  {criticalIssues.map((issue, i) => (
                    <div key={i} className="text-red-400">{issue.message}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Progress bar */}
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all"
                style={{ width: `${node.completion_score || 0}%`, backgroundColor: typeConfig.color }}
              />
            </div>
            <span className="text-[10px] text-gray-500">{node.completion_score || 0}%</span>
          </div>

          {/* Quick info */}
          {node.config_payload?.file_path && (
            <div className="mt-1.5 flex items-center gap-1">
              <FileText className="w-2.5 h-2.5 text-gray-600" />
              <code className="text-[8px] text-gray-500 truncate">
                {node.config_payload.file_path.split('/').pop()}
              </code>
            </div>
          )}
        </div>
      </div>
      
      {/* Health latency indicator */}
      {healthResult?.latency && (
        <div className="absolute -bottom-1 right-2 px-1.5 py-0.5 bg-gray-800 rounded text-[8px] text-gray-400 border border-gray-700">
          {healthResult.latency}ms
        </div>
      )}
      
      {/* Handles for draw edge */}
      <div className="node-handle absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gray-800 border-2 border-gray-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-crosshair" />
      <div 
        className="node-handle absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-800 border-2 border-primary opacity-0 group-hover:opacity-100 transition-opacity cursor-crosshair flex items-center justify-center hover:bg-primary hover:border-primary"
        onMouseDown={(e) => {
          e.stopPropagation();
          onStartDrawEdge?.(node, e);
        }}
      >
        <ArrowRight className="w-2.5 h-2.5 text-primary group-hover:text-white" />
      </div>
    </div>
  );
}, (prev, next) => {
  // Custom comparison for performance
  return (
    prev.node.id === next.node.id &&
    prev.node.name === next.node.name &&
    prev.node.health_status === next.node.health_status &&
    prev.node.completion_score === next.node.completion_score &&
    prev.node.status === next.node.status &&
    prev.isSelected === next.isSelected &&
    prev.localPosition?.x === next.localPosition?.x &&
    prev.localPosition?.y === next.localPosition?.y &&
    prev.healthResult?.status === next.healthResult?.status &&
    prev.healthResult?.latency === next.healthResult?.latency &&
    prev.isDrawingEdge === next.isDrawingEdge &&
    prev.completeness?.score === next.completeness?.score
  );
});

// === CREATE NODE MODAL ===
function CreateNodeModal({ isOpen, onClose, onCreate, position, allNodes }) {
  const [data, setData] = useState({
    name: '',
    type: 'module',
    short_label: '',
    description_simple: '',
    is_critical: false,
    parent_id: '',
    status: 'active'
  });

  const handleCreate = async () => {
    if (!data.name.trim()) {
      toast.error('Nome obrigatório');
      return;
    }
    await onCreate({
      ...data,
      position_x: position?.x || 100,
      position_y: position?.y || 100,
      health_status: 'operational',
      completion_score: 0,
      config_payload: {}
    });
    onClose();
    setData({ name: '', type: 'module', short_label: '', description_simple: '', is_critical: false, parent_id: '', status: 'active' });
  };

  if (!isOpen) return null;

  // Group nodes by level for parent selection
  const parentOptions = (allNodes || []).filter(n => n.level < 4);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-md p-5"
      >
        <h2 className="text-lg font-bold text-white mb-4">Novo Node</h2>
        <div className="space-y-3">
          <Input 
            value={data.name} 
            onChange={(e) => setData({ ...data, name: e.target.value })} 
            placeholder="Nome do componente" 
            className="bg-gray-800 border-gray-700" 
          />
          
          <div className="grid grid-cols-2 gap-3">
            <Select value={data.type} onValueChange={(v) => setData({ ...data, type: v })}>
              <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue placeholder="Tipo" /></SelectTrigger>
              <SelectContent>
                {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={data.status} onValueChange={(v) => setData({ ...data, status: v })}>
              <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="idea">Ideia</SelectItem>
                <SelectItem value="planned">Planejado</SelectItem>
                <SelectItem value="in_development">Em Desenvolvimento</SelectItem>
                <SelectItem value="active">Ativo</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Select value={data.parent_id} onValueChange={(v) => setData({ ...data, parent_id: v })}>
            <SelectTrigger className="bg-gray-800 border-gray-700">
              <SelectValue placeholder="Node Pai (opcional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Nenhum (Raiz)</SelectItem>
              {parentOptions.map((n) => (
                <SelectItem key={n.id} value={n.id}>
                  {'─'.repeat(n.level)} {n.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input 
            value={data.short_label} 
            onChange={(e) => setData({ ...data, short_label: e.target.value })} 
            placeholder="Label curto (opcional)" 
            className="bg-gray-800 border-gray-700" 
          />

          <Textarea
            value={data.description_simple}
            onChange={(e) => setData({ ...data, description_simple: e.target.value })}
            placeholder="O que é isso? Para que serve?"
            className="bg-gray-800 border-gray-700"
            rows={2}
          />

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Componente Crítico?</span>
            <Switch checked={data.is_critical} onCheckedChange={(v) => setData({ ...data, is_critical: v })} />
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <JButton className="flex-1" onClick={handleCreate}><Plus className="w-4 h-4 mr-1" /> Criar</JButton>
          <JButton variant="ghost" onClick={onClose}>Cancelar</JButton>
        </div>
      </motion.div>
    </div>
  );
}

// === CREATE EDGE MODAL ===
function CreateEdgeModal({ isOpen, onClose, onCreate, fromNode, allNodes }) {
  const [data, setData] = useState({
    to_node_id: '',
    relation_type: 'hard_dependency',
    criticality: 'medium',
    status: 'active',
    label: '',
    notes: ''
  });

  const handleCreate = async () => {
    if (!data.to_node_id) {
      toast.error('Selecione o node destino');
      return;
    }
    await onCreate({
      from_node_id: fromNode.id,
      ...data,
      is_active: data.status === 'active'
    });
    onClose();
    setData({ to_node_id: '', relation_type: 'hard_dependency', criticality: 'medium', status: 'active', label: '', notes: '' });
  };

  if (!isOpen || !fromNode) return null;

  const availableNodes = (allNodes || []).filter(n => n.id !== fromNode.id);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-md p-5"
      >
        <h2 className="text-lg font-bold text-white mb-2">Nova Conexão</h2>
        <p className="text-sm text-gray-500 mb-4">De: <span className="text-white">{fromNode.name}</span></p>
        
        <div className="space-y-3">
          <Select value={data.to_node_id} onValueChange={(v) => setData({ ...data, to_node_id: v })}>
            <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue placeholder="Conectar a..." /></SelectTrigger>
            <SelectContent>
              {availableNodes.map((n) => (
                <SelectItem key={n.id} value={n.id}>{n.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="grid grid-cols-2 gap-3">
            <Select value={data.relation_type} onValueChange={(v) => setData({ ...data, relation_type: v })}>
              <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="hard_dependency">Dependência</SelectItem>
                <SelectItem value="soft_dependency">Dep. Leve</SelectItem>
                <SelectItem value="data_flow">Fluxo de Dados</SelectItem>
                <SelectItem value="api_call">Chamada API</SelectItem>
                <SelectItem value="event_trigger">Evento</SelectItem>
                <SelectItem value="renders">Renderiza</SelectItem>
                <SelectItem value="imports">Importa</SelectItem>
              </SelectContent>
            </Select>

            <Select value={data.status} onValueChange={(v) => setData({ ...data, status: v })}>
              <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Ativo</SelectItem>
                <SelectItem value="inactive">Inativo</SelectItem>
                <SelectItem value="planned">Planejado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Input 
            value={data.label} 
            onChange={(e) => setData({ ...data, label: e.target.value })} 
            placeholder="Label na linha (ex: 'usa dados de')" 
            className="bg-gray-800 border-gray-700" 
          />

          <Textarea
            value={data.notes}
            onChange={(e) => setData({ ...data, notes: e.target.value })}
            placeholder="Notas/instruções sobre esta conexão..."
            className="bg-gray-800 border-gray-700"
            rows={2}
          />

          <Select value={data.criticality} onValueChange={(v) => setData({ ...data, criticality: v })}>
            <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Baixa</SelectItem>
              <SelectItem value="medium">Média</SelectItem>
              <SelectItem value="high">Alta</SelectItem>
              <SelectItem value="critical">Crítica</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2 mt-5">
          <JButton className="flex-1" onClick={handleCreate}><Link2 className="w-4 h-4 mr-1" /> Conectar</JButton>
          <JButton variant="ghost" onClick={onClose}>Cancelar</JButton>
        </div>
      </motion.div>
    </div>
  );
}

// === MAIN CANVAS ===
export default function ArchitectureCanvasV3() {
  const canvasRef = useRef(null);
  const queryClient = useQueryClient();
  
  // State
  const [scale, setScale] = useState(0.55);
  const [offset, setOffset] = useState({ x: 50, y: 50 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [localPositions, setLocalPositions] = useState({}); // For smooth dragging
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEdgeModal, setShowEdgeModal] = useState(false);
  const [edgeFromNode, setEdgeFromNode] = useState(null);
  const [createPosition, setCreatePosition] = useState({ x: 100, y: 100 });
  const [activeTool, setActiveTool] = useState('select');
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedColor, setSelectedColor] = useState('#3B82F6');
  const [shapes, setShapes] = useState([]);
  const [draggingShape, setDraggingShape] = useState(null);
  const [selectedShape, setSelectedShape] = useState(null);
  const [visibleCategories, setVisibleCategories] = useState({});
  const [viewMode, setViewMode] = useState('simplified');
  const [codeEditorFile, setCodeEditorFile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showChangelog, setShowChangelog] = useState(false);
  const [healthResults, setHealthResults] = useState({});
  const [isDrawingEdge, setIsDrawingEdge] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(null);

  // Responsive
  const { isMobile, isTablet, isDesktop } = useResponsive();

  // Data
  const { data: nodes = [], isLoading: loadingNodes, refetch: refetchNodes } = useQuery({
    queryKey: ['arch-nodes-v3'],
    queryFn: () => base44.entities.ArchitectureNode.filter({ is_active: true })
  });

  const { data: edges = [], refetch: refetchEdges } = useQuery({
    queryKey: ['arch-edges-v3'],
    queryFn: () => base44.entities.ArchitectureEdge.list()
  });

  const { data: nodeFiles = [] } = useQuery({
    queryKey: ['arch-node-files', selectedNode?.id],
    queryFn: () => base44.entities.ArchitectureNodeFile.filter({ node_id: selectedNode?.id }),
    enabled: !!selectedNode?.id
  });

  const { data: roadmapLinks = [] } = useQuery({
    queryKey: ['arch-roadmap-links', selectedNode?.id],
    queryFn: () => base44.entities.ArchitectureNodeRoadmapItem.filter({ node_id: selectedNode?.id }),
    enabled: !!selectedNode?.id
  });

  // Health check subscription
  useEffect(() => {
    const unsubscribe = healthCheckService.subscribe((nodeId, result) => {
      setHealthResults(prev => ({ ...prev, [nodeId]: result }));
    });

    // Start monitoring all nodes
    nodes.forEach(node => {
      healthCheckService.startMonitoring(node);
    });

    return () => {
      unsubscribe();
      healthCheckService.stopAll();
    };
  }, [nodes]);

  // Draw edge mode
  const {
    isDrawing: isDrawingEdgeMode,
    sourceNode: drawSourceNode,
    targetNode: drawTargetNode,
    showQuickPanel: showDrawQuickPanel,
    linePositions: drawLinePositions,
    startDrawing: startDrawingEdge,
    cancelDrawing: cancelDrawingEdge,
    confirmEdge: confirmDrawEdge,
    setShowQuickPanel: setShowDrawQuickPanel
  } = useDrawEdgeMode({
    nodes,
    canvasRef,
    scale,
    offset,
    onCreateEdge: (data) => createEdgeMutation.mutate(data)
  });

  // Code generation handler
  const handleGenerateCode = async (node) => {
    setGeneratingCode(node.id);
    try {
      const result = await codeGeneratorService.generateCodeForNode(node, { useAI: true });
      toast.success(`Código gerado: ${result.filename}`);
      
      // Open in code editor
      setCodeEditorFile({
        file_path: result.filename,
        content: result.code,
        language: result.filename.endsWith('.json') ? 'json' : 'javascript',
        generated: true
      });
    } catch (error) {
      toast.error('Erro ao gerar código');
    } finally {
      setGeneratingCode(null);
    }
  };

  // Mutations com changelog automático
  const createNodeMutation = useMutation({
    mutationFn: async (data) => {
      const node = await base44.entities.ArchitectureNode.create(data);
      // Log automático
      await base44.entities.ArchitectureChangeLog.create({
        node_id: node.id,
        change_type: 'create',
        change_summary: `Node criado: ${data.name} (${data.type})`,
        changed_by: (await base44.auth.me())?.email || 'system'
      });
      return node;
    },
    onSuccess: () => { refetchNodes(); toast.success('Node criado!'); }
  });

  const updateNodeMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const result = await base44.entities.ArchitectureNode.update(id, data);
      // Log automático para mudanças significativas
      if (data.health_status || data.status || data.config_payload) {
        await base44.entities.ArchitectureChangeLog.create({
          node_id: id,
          change_type: 'update',
          change_summary: `Node atualizado: ${data.name || 'propriedades'}`,
          changed_by: (await base44.auth.me())?.email || 'system',
          change_details: { updated_fields: Object.keys(data) }
        });
      }
      return result;
    },
    onSuccess: () => refetchNodes()
  });

  const deleteNodeMutation = useMutation({
    mutationFn: async (id) => {
      const node = nodes.find(n => n.id === id);
      const result = await base44.entities.ArchitectureNode.update(id, { is_active: false });
      await base44.entities.ArchitectureChangeLog.create({
        node_id: id,
        change_type: 'delete',
        change_summary: `Node arquivado: ${node?.name}`,
        changed_by: (await base44.auth.me())?.email || 'system'
      });
      return result;
    },
    onSuccess: () => { refetchNodes(); refetchEdges(); setSelectedNode(null); toast.success('Node arquivado'); }
  });

  const createEdgeMutation = useMutation({
    mutationFn: async (data) => {
      const edge = await base44.entities.ArchitectureEdge.create(data);
      const fromNode = nodes.find(n => n.id === data.from_node_id);
      const toNode = nodes.find(n => n.id === data.to_node_id);
      await base44.entities.ArchitectureChangeLog.create({
        change_type: 'link',
        change_summary: `Conexão: ${fromNode?.name} → ${toNode?.name}`,
        changed_by: (await base44.auth.me())?.email || 'system',
        change_details: { relation_type: data.relation_type, status: data.status }
      });
      return edge;
    },
    onSuccess: () => { refetchEdges(); toast.success('Conexão criada!'); }
  });

  const updateEdgeMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const result = await base44.entities.ArchitectureEdge.update(id, data);
      if (data.is_active !== undefined) {
        await base44.entities.ArchitectureChangeLog.create({
          change_type: data.is_active ? 'link' : 'unlink',
          change_summary: `Conexão ${data.is_active ? 'ativada' : 'desativada'}`,
          changed_by: (await base44.auth.me())?.email || 'system'
        });
      }
      return result;
    },
    onSuccess: () => refetchEdges()
  });

  const deleteEdgeMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.ArchitectureEdge.delete(id);
      await base44.entities.ArchitectureChangeLog.create({
        change_type: 'unlink',
        change_summary: 'Conexão removida',
        changed_by: (await base44.auth.me())?.email || 'system'
      });
    },
    onSuccess: () => { refetchEdges(); toast.success('Conexão removida'); }
  });

  // Debounced save position to DB
  const debouncedSavePosition = useMemo(
    () => debounce((nodeId, x, y) => {
      base44.entities.ArchitectureNode.update(nodeId, { 
        position_x: Math.round(x), 
        position_y: Math.round(y) 
      });
    }, 300),
    []
  );

  // Filtered nodes
  const filteredNodes = useMemo(() => {
    let result = filterNodesByViewMode(nodes, viewMode);
    
    // Filter by category
    result = result.filter(node => {
      const cat = getCategoryForType(node.type);
      return visibleCategories[cat] !== false;
    });

    // Filter by search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(n => 
        n.name?.toLowerCase().includes(q) ||
        n.short_label?.toLowerCase().includes(q) ||
        n.config_payload?.file_path?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [nodes, viewMode, visibleCategories, searchQuery]);

  const nodeMap = useMemo(() => 
    nodes.reduce((acc, n) => { acc[n.id] = n; return acc; }, {}),
    [nodes]
  );

  // Handlers
  const handleDragStart = (e, nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    setDraggingNode(nodeId);
    const rect = canvasRef.current.getBoundingClientRect();
    setDragOffset({
      x: (e.clientX - rect.left - offset.x) / scale - (node.position_x || 0),
      y: (e.clientY - rect.top - offset.y) / scale - (node.position_y || 0)
    });
  };

  const handleShapeDragStart = (e, shapeId) => {
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;
    setDraggingShape(shapeId);
    const rect = canvasRef.current.getBoundingClientRect();
    setDragOffset({
      x: (e.clientX - rect.left - offset.x) / scale - shape.x,
      y: (e.clientY - rect.top - offset.y) / scale - shape.y
    });
  };

  // Throttled mouse move for smooth dragging
  const handleMouseMove = useCallback(throttle((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingNode) {
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      
      // Update local position instantly for smooth visual
      setLocalPositions(prev => ({
        ...prev,
        [draggingNode]: { x, y }
      }));
      
      // Debounced save to DB
      debouncedSavePosition(draggingNode, x, y);
    }

    if (draggingShape) {
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      setShapes(prev => prev.map(s => s.id === draggingShape ? { ...s, x, y } : s));
    }

    if (isPanning) {
      setOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  }, 16), [draggingNode, draggingShape, dragOffset, scale, offset, isPanning, panStart, debouncedSavePosition]);

  const handleMouseUp = useCallback(() => {
    if (draggingNode) {
      // Clear local position, use DB value on next render
      setLocalPositions(prev => {
        const { [draggingNode]: _, ...rest } = prev;
        return rest;
      });
      refetchNodes(); // Sync with DB
    }
    setDraggingNode(null);
    setDraggingShape(null);
    setIsPanning(false);
  }, [draggingNode, refetchNodes]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.closest('svg') || e.target.classList.contains('zone-bg')) {
      setSelectedNode(null);
      setSelectedShape(null);
      if (activeTool === 'pan' || activeTool === 'select') {
        setIsPanning(true);
        setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
      } else if (activeTool === 'node') {
        const rect = canvasRef.current.getBoundingClientRect();
        setCreatePosition({
          x: (e.clientX - rect.left - offset.x) / scale,
          y: (e.clientY - rect.top - offset.y) / scale
        });
        setShowCreateModal(true);
      }
    }
  };

  const handleAddShape = (type) => {
    const newShape = {
      id: `shape-${Date.now()}`,
      type,
      x: 200 + Math.random() * 100,
      y: 200 + Math.random() * 100,
      width: type === 'line' ? 150 : 180,
      height: type === 'circle' ? 100 : type === 'line' ? 4 : 100,
      color: selectedColor,
      text: type === 'note' ? 'Nova nota...' : type === 'text' ? 'Texto' : ''
    };
    setShapes(prev => [...prev, newShape]);
    setSelectedShape(newShape);
    setActiveTool('select');
  };

  const handleAddAnnotation = (type) => handleAddShape(type);

  const handleZoom = (delta) => setScale(prev => Math.max(0.15, Math.min(2.5, prev + delta)));

  const handleAutoLayout = useCallback(async () => {
    const positions = calculateAutoLayout(nodes);
    
    const updates = nodes.map(node => {
      const pos = positions[node.id];
      if (pos && (pos.x !== node.position_x || pos.y !== node.position_y)) {
        return base44.entities.ArchitectureNode.update(node.id, {
          position_x: Math.round(pos.x),
          position_y: Math.round(pos.y)
        });
      }
      return null;
    }).filter(Boolean);

    await Promise.all(updates);
    refetchNodes();
    toast.success('Layout reorganizado!');
  }, [nodes, refetchNodes]);

  // Auto-link nodes
  const handleAutoLink = useCallback(async () => {
    toast.info('Detectando links faltantes...');
    const results = await AutoLinkService.runAutoLink(nodes, edges);
    
    if (results.createdEdges.length > 0) {
      refetchEdges();
      toast.success(`${results.createdEdges.length} links planejados criados`);
    }
    
    if (results.orphanNodes.length > 0) {
      refetchNodes();
      toast.warning(`${results.orphanNodes.length} nodes órfãos reposicionados`);
    }

    if (results.createdEdges.length === 0 && results.orphanNodes.length === 0) {
      toast.success('Todos os nodes já estão linkados!');
    }
  }, [nodes, edges, refetchNodes, refetchEdges]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const zoomDelta = e.deltaY > 0 ? -0.06 : 0.06;
    setScale(prev => Math.max(0.15, Math.min(2.5, prev + zoomDelta)));
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (c) {
      c.addEventListener('wheel', handleWheel, { passive: false });
      return () => c.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  // Memoized edge positions
  const edgePositions = useMemo(() => {
    return edges.map(edge => {
      const fromNode = nodeMap[edge.from_node_id];
      const toNode = nodeMap[edge.to_node_id];
      
      const fromPos = localPositions[edge.from_node_id] || 
        { x: fromNode?.position_x || 0, y: fromNode?.position_y || 0 };
      const toPos = localPositions[edge.to_node_id] || 
        { x: toNode?.position_x || 0, y: toNode?.position_y || 0 };

      return {
        edge,
        from: { x: fromPos.x + 200, y: fromPos.y + 40 },
        to: { x: toPos.x, y: toPos.y + 40 }
      };
    });
  }, [edges, nodeMap, localPositions]);

  // Node completeness
  const nodeCompleteness = useMemo(() => {
    const result = {};
    nodes.forEach(node => {
      result[node.id] = AutoLinkService.getNodeCompleteness(node, edges);
    });
    return result;
  }, [nodes, edges]);

  const stats = useMemo(() => ({
    total: nodes.length,
    operational: nodes.filter(n => n.health_status === 'operational').length,
    degraded: nodes.filter(n => n.health_status === 'degraded').length,
    down: nodes.filter(n => n.health_status === 'down').length,
    planned: nodes.filter(n => n.status === 'planned').length,
    inDev: nodes.filter(n => n.status === 'in_development').length
  }), [nodes]);

  if (loadingNodes) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const selectedNodeData = nodes.find(n => n.id === selectedNode?.id);

  return (
    <div className="flex h-full w-full bg-gray-950 overflow-hidden">
      {/* Canvas */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Stats Bar - Responsive */}
        <div className={cn(
          "absolute z-20 flex items-center gap-2 flex-wrap",
          isMobile ? "top-2 left-2 right-2" : "top-4 left-16"
        )}>
          <div className={cn(
            "flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm px-3 py-2 rounded-xl border border-gray-800",
            isMobile && "text-xs"
          )}>
            <span className="text-gray-400">{stats.total}</span>
            <div className="w-px h-4 bg-gray-700" />
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              <span className="text-white">{stats.operational}</span>
            </div>
            {stats.degraded > 0 && (
              <div className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-500" />
                <span className="text-white">{stats.degraded}</span>
              </div>
            )}
            {stats.down > 0 && (
              <div className="flex items-center gap-1">
                <XCircle className="w-3 h-3 text-red-500" />
                <span className="text-white">{stats.down}</span>
              </div>
            )}
          </div>
          
          {!isMobile && (
            <>
              <ViewModeToggle mode={viewMode} onChange={setViewMode} />
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar..."
                  className="pl-8 h-8 w-40 bg-gray-900/95 border-gray-800 text-sm"
                />
              </div>
            </>
          )}
        </div>

        {/* Toolbar - Hidden on mobile */}
        {!isMobile && (
          <CanvasToolbar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          scale={scale}
          onZoom={handleZoom}
          onReset={() => { setScale(0.55); setOffset({ x: 30, y: 30 }); }}
          onRefresh={() => { refetchNodes(); refetchEdges(); }}
          onAutoLayout={handleAutoLayout}
          onAutoLink={handleAutoLink}
          onExport={async () => {
            const data = { nodes, edges, shapes, exportedAt: new Date().toISOString() };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = `architecture-${new Date().toISOString().split('T')[0]}.json`; a.click();
            toast.success('Exportado!');
          }}
          onShowChangelog={() => setShowChangelog(true)}
          onImport={() => toast.info('Em breve')}
          onUndo={() => {}}
          onRedo={() => {}}
          canUndo={false}
          canRedo={false}
          showGrid={showGrid}
          setShowGrid={setShowGrid}
          showLabels={showLabels}
          setShowLabels={setShowLabels}
          onAddShape={handleAddShape}
          onAddAnnotation={handleAddAnnotation}
          selectedColor={selectedColor}
          setSelectedColor={setSelectedColor}
        />
        )}

        {/* Category Legend - Hidden on mobile */}
        {!isMobile && (
        <CategoryLegend
          nodes={nodes}
          visibleCategories={visibleCategories}
          toggleCategory={(cat) => setVisibleCategories(prev => ({ ...prev, [cat]: prev[cat] !== false ? false : true }))}
        />
        )}

        {/* Canvas Area */}
        <div
          ref={canvasRef}
          className={cn(
            "flex-1 relative", 
            isPanning ? "cursor-grabbing" : activeTool === 'pan' ? "cursor-grab" : activeTool === 'node' ? "cursor-crosshair" : "cursor-default"
          )}
          onMouseDown={handleCanvasMouseDown}
        >
          {/* Grid */}
          {showGrid && (
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(circle, rgba(99, 102, 241, 0.18) 1.5px, transparent 1.5px)`,
                backgroundSize: `${20 * scale}px ${20 * scale}px`,
                backgroundPosition: `${offset.x}px ${offset.y}px`
              }}
            />
          )}

          {/* Zones */}
          <div className="absolute inset-0" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
            {Object.entries(ZONE_LAYOUT).map(([zone, config]) => (
              <ZoneBackground key={zone} zone={zone} config={config} isVisible={visibleCategories[zone] !== false} />
            ))}
          </div>

          {/* SVG Connections */}
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none" 
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}
          >
            {edgePositions.map(({ edge, from, to }) => (
              <ConnectionLine key={edge.id} edge={edge} from={from} to={to} />
            ))}
          </svg>

          {/* Shapes */}
          <div className="absolute inset-0" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
            {shapes.map(shape => (
              <CanvasShape
                key={shape.id}
                shape={shape}
                isSelected={selectedShape?.id === shape.id}
                onSelect={setSelectedShape}
                onUpdate={(id, data) => setShapes(prev => prev.map(s => s.id === id ? { ...s, ...data } : s))}
                onDelete={(id) => setShapes(prev => prev.filter(s => s.id !== id))}
                onDragStart={handleShapeDragStart}
                scale={scale}
              />
            ))}
          </div>

          {/* Nodes */}
          <div className="absolute inset-0" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
            {filteredNodes.map(node => (
              <ArchNodeCompact
                key={node.id}
                node={node}
                isSelected={selectedNode?.id === node.id}
                onSelect={setSelectedNode}
                onDragStart={handleDragStart}
                localPosition={localPositions[node.id]}
                healthResult={healthResults[node.id]}
                isDrawingEdge={isDrawingEdgeMode}
                onStartDrawEdge={startDrawingEdge}
                completeness={nodeCompleteness[node.id]}
              />
            ))}
          </div>

          {/* Draw Edge Preview Line */}
          {isDrawingEdgeMode && drawLinePositions && (
            <svg 
              className="absolute inset-0 w-full h-full pointer-events-none z-50" 
              style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}
            >
              <DrawEdgeLine
                startPos={drawLinePositions.startPos}
                endPos={drawLinePositions.endPos}
                isValid={!!drawTargetNode}
                scale={scale}
              />
            </svg>
          )}

          {/* Empty State */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Network className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">Nenhum node na arquitetura</p>
                <JButton onClick={() => setShowCreateModal(true)} className="pointer-events-auto">
                  <Plus className="w-4 h-4 mr-2" />Criar Node
                </JButton>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions FAB - Responsive */}
        <div className={cn(
          "absolute flex flex-col gap-2",
          isMobile || isTablet ? "bottom-20 right-4" : "bottom-6 right-6"
        )}>
          <JButton 
            size="icon" 
            className="rounded-full w-12 h-12 shadow-lg"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-5 h-5" />
          </JButton>
          {selectedNode && (
            <JButton 
              size="icon" 
              variant="secondary"
              className="rounded-full w-10 h-10 shadow-lg"
              onClick={() => {
                setEdgeFromNode(selectedNode);
                setShowEdgeModal(true);
              }}
            >
              <Link2 className="w-4 h-4" />
            </JButton>
          )}
        </div>
      </div>

      {/* Editor Panel - Hidden on mobile (uses sheet) */}
      <AnimatePresence>
        {selectedNodeData && isDesktop && (
          <NodeDetailPanel
            node={selectedNodeData}
            edges={edges}
            allNodes={nodes}
            files={nodeFiles}
            roadmapLinks={roadmapLinks}
            onClose={() => setSelectedNode(null)}
            onUpdate={(id, data) => updateNodeMutation.mutate({ id, data })}
            onDelete={(id) => deleteNodeMutation.mutate(id)}
            onToggleEdge={(id, isActive) => updateEdgeMutation.mutate({ id, data: { is_active: isActive } })}
            onDeleteEdge={(id) => deleteEdgeMutation.mutate(id)}
            onHighlightNode={(nodeId) => {
              const node = nodes.find(n => n.id === nodeId);
              if (node) {
                setOffset({ x: -node.position_x * scale + 400, y: -node.position_y * scale + 300 });
                setSelectedNode(node);
              }
            }}
            onOpenCodeEditor={(file) => setCodeEditorFile(file)}
            onCreateEdge={() => {
              setEdgeFromNode(selectedNodeData);
              setShowEdgeModal(true);
            }}
            onGenerateCode={handleGenerateCode}
            isGeneratingCode={generatingCode === selectedNodeData?.id}
          />
        )}
      </AnimatePresence>

      {/* Code Editor Modal */}
      <CodeEditorModal
        isOpen={!!codeEditorFile}
        onClose={() => setCodeEditorFile(null)}
        file={codeEditorFile}
        onSave={(path, content) => {
          console.log('Save file:', path);
          setCodeEditorFile(null);
        }}
      />

      {/* Create Node Modal */}
      <CreateNodeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={(data) => createNodeMutation.mutate(data)}
        position={createPosition}
        allNodes={nodes}
      />

      {/* Create Edge Modal */}
      <CreateEdgeModal
        isOpen={showEdgeModal}
        onClose={() => { setShowEdgeModal(false); setEdgeFromNode(null); }}
        onCreate={(data) => createEdgeMutation.mutate(data)}
        fromNode={edgeFromNode}
        allNodes={nodes}
      />

      {/* Changelog Panel */}
      <AnimatePresence>
        {showChangelog && (
          <ArchitectureChangelogPanel
            isOpen={showChangelog}
            onClose={() => setShowChangelog(false)}
            nodeId={selectedNode?.id}
          />
        )}
      </AnimatePresence>

      {/* Mobile Touch Controls */}
      {(isMobile || isTablet) && (
        <TouchCanvasControls
          scale={scale}
          onZoom={handleZoom}
          onReset={() => { setScale(0.55); setOffset({ x: 30, y: 30 }); }}
        />
      )}

      {/* Quick Edge Panel (after draw) */}
      <AnimatePresence>
        {showDrawQuickPanel && drawSourceNode && drawTargetNode && (
          <QuickEdgePanel
            fromNode={drawSourceNode}
            toNode={drawTargetNode}
            onConfirm={confirmDrawEdge}
            onCancel={cancelDrawingEdge}
            position={{
              x: (drawTargetNode.position_x || 0) * scale + offset.x + 220,
              y: (drawTargetNode.position_y || 0) * scale + offset.y
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}