import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import {
  Plus, Trash2, Save, Loader2, X, Layers, ChevronRight, ChevronDown,
  ZoomIn, ZoomOut, Maximize2, Power, PowerOff, RefreshCw, Download,
  Upload, Settings, Edit2, AlertTriangle, CheckCircle2, XCircle, Activity,
  Link2, Unlink2, Search, Filter, Eye, EyeOff, Copy, MoreVertical,
  Database, Code2, Monitor, Server, Plug, Shield, FileText, Clock, Box,
  FolderKanban, Component, Table2, LayoutGrid, Users, TrendingUp, Globe, 
  Bot, Zap, Lock, Unlock, ArrowRight, GitBranch, Network, Grip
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

// === HEALTH CONFIG ===
const HEALTH_CONFIG = {
  operational: { color: '#22C55E', label: 'Operacional', icon: CheckCircle2 },
  degraded: { color: '#F59E0B', label: 'Degradado', icon: AlertTriangle },
  down: { color: '#EF4444', label: 'Offline', icon: XCircle },
  maintenance: { color: '#6B7280', label: 'Manutenção', icon: Settings }
};

// === ICON MAPPING ===
const iconMap = {
  Layers, Database, Code2, Monitor, Server, Plug, Shield, Settings,
  FileText, Clock, Box, FolderKanban, Component, Table2, LayoutGrid,
  Users, TrendingUp, Globe, Bot, Zap, Power, Activity, Network, GitBranch,
  Eye, Lock, AlertTriangle, CheckCircle2
};

const getIcon = (key) => iconMap[key] || Box;

// === CATEGORY ZONES - Usa config do AutoLayout ===
const ZONE_LAYOUT = ZONE_CONFIG;

// === CONNECTION LINE WITH FLOW ANIMATION ===
function ConnectionLine({ from, to, edge, isSelected }) {
  if (!from || !to) return null;
  
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Bezier curve for smooth connection
  const cpOffset = Math.min(Math.abs(dx) * 0.4, 80);
  const cpY = dy > 0 ? Math.min(dy * 0.2, 40) : Math.max(dy * 0.2, -40);
  const path = `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y + cpY}, ${to.x - cpOffset} ${to.y - cpY}, ${to.x} ${to.y}`;
  
  const colors = { critical: '#EF4444', high: '#F59E0B', medium: '#3B82F6', low: '#6B7280' };
  const strokeColor = edge?.is_active !== false ? (colors[edge?.criticality] || '#6366F1') : '#374151';
  const animDuration = Math.max(1.5, distance / 150) + 's';

  return (
    <g className="pointer-events-none">
      {/* Glow effect */}
      <path 
        d={path} 
        fill="none" 
        stroke={strokeColor} 
        strokeWidth={6} 
        opacity={0.08}
        filter="blur(3px)"
      />
      
      {/* Main path */}
      <path 
        d={path} 
        fill="none" 
        stroke={strokeColor} 
        strokeWidth={edge?.is_active !== false ? 2 : 1.5}
        strokeDasharray={edge?.is_active !== false ? "0" : "6,4"}
        opacity={edge?.is_active !== false ? 0.7 : 0.25}
        strokeLinecap="round"
      />
      
      {/* Animated flow particles */}
      {edge?.is_active !== false && (
        <>
          <circle r="4" fill={strokeColor} opacity={0.9}>
            <animateMotion dur={animDuration} repeatCount="indefinite" path={path} />
          </circle>
          <circle r="3" fill="#fff" opacity={0.6}>
            <animateMotion dur={animDuration} repeatCount="indefinite" path={path} begin="0.3s" />
          </circle>
          <circle r="2" fill={strokeColor} opacity={0.8}>
            <animateMotion dur={animDuration} repeatCount="indefinite" path={path} begin="0.6s" />
          </circle>
        </>
      )}
      
      {/* Arrow head */}
      <polygon
        points={`${to.x - 8},${to.y - 5} ${to.x},${to.y} ${to.x - 8},${to.y + 5}`}
        fill={strokeColor}
        opacity={edge?.is_active !== false ? 0.85 : 0.25}
      />
    </g>
  );
}

// === ZONE BACKGROUND ===
function ZoneBackground({ zone, config, isVisible }) {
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
      {/* Subtle gradient */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          background: `linear-gradient(135deg, ${zoneColor}08 0%, transparent 60%)`
        }}
      />
      
      {/* Dot pattern */}
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(${zoneColor}30 1px, transparent 1px)`,
          backgroundSize: '16px 16px'
        }}
      />
      
      {/* Label */}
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
}

// === COMPACT NODE ===
function ArchNodeCompact({ node, isSelected, onSelect, onDragStart, scale }) {
  const typeConfig = TYPE_CONFIG[node.type] || TYPE_CONFIG.other;
  const healthConfig = HEALTH_CONFIG[node.health_status] || HEALTH_CONFIG.operational;
  const Icon = getIcon(node.icon_key || typeConfig.icon);

  return (
    <motion.div
      layoutId={`node-${node.id}`}
      className={cn(
        "absolute select-none cursor-move group",
        node.health_status === 'down' && "opacity-50"
      )}
      style={{
        left: node.position_x || 100,
        top: node.position_y || 100,
        width: 200,
        zIndex: isSelected ? 100 : 10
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
        node.health_status === 'down' && "border-red-500/40"
      )}>
        {/* Health bar */}
        <div className="h-1 w-full" style={{ backgroundColor: healthConfig.color }} />
        
        <div className="p-3">
          <div className="flex items-center gap-2.5">
            <div 
              className="p-2 rounded-lg shrink-0 relative"
              style={{ backgroundColor: `${typeConfig.color}15`, borderColor: `${typeConfig.color}30` }}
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
                {node.config_payload?.file_path && (
                  <code className="text-[9px] text-blue-400/80 truncate max-w-[100px]">
                    {node.config_payload.file_path.split('/').pop()}
                  </code>
                )}
              </div>
            </div>
            
            {node.is_critical && (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            )}
          </div>
          
          {/* Progress bar */}
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full"
                style={{ width: `${node.completion_score || 0}%`, backgroundColor: typeConfig.color }}
              />
            </div>
            <span className="text-[10px] text-gray-500">{node.completion_score || 0}%</span>
          </div>
        </div>
      </div>
      
      {/* Handles */}
      <div className="node-handle absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gray-800 border-2 border-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="node-handle absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gray-800 border-2 border-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <ArrowRight className="w-2 h-2 text-primary" />
      </div>
    </motion.div>
  );
}

// === NODE EDITOR PANEL ===
function NodeEditorPanel({ node, edges, allNodes, onClose, onUpdate, onDelete, onCreateEdge, onToggleEdge, onDeleteEdge }) {
  const [activeTab, setActiveTab] = useState('general');
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [configJson, setConfigJson] = useState('');

  const typeConfig = TYPE_CONFIG[node?.type] || TYPE_CONFIG.other;
  const healthConfig = HEALTH_CONFIG[node?.health_status] || HEALTH_CONFIG.operational;
  const Icon = getIcon(node?.icon_key || typeConfig.icon);

  useEffect(() => {
    if (node) {
      setEditData({
        name: node.name || '',
        short_label: node.short_label || '',
        type: node.type || 'module',
        level: node.level || 0,
        description_simple: node.description_simple || '',
        description_technical: node.description_technical || '',
        health_status: node.health_status || 'operational',
        is_critical: node.is_critical || false,
        completion_score: node.completion_score || 0,
      });
      setConfigJson(JSON.stringify(node.config_payload || {}, null, 2));
      setIsEditing(false);
    }
  }, [node?.id]);

  if (!node) return null;

  const nodeEdges = {
    incoming: edges?.filter(e => e.to_node_id === node.id) || [],
    outgoing: edges?.filter(e => e.from_node_id === node.id) || []
  };

  const getNodeName = (id) => allNodes?.find(n => n.id === id)?.name || 'Unknown';

  const handleSave = async () => {
    let configPayload = node.config_payload;
    try {
      configPayload = JSON.parse(configJson);
    } catch (e) {
      toast.error('JSON inválido');
      return;
    }
    await onUpdate(node.id, { ...editData, config_payload: configPayload });
    setIsEditing(false);
    toast.success('Salvo!');
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="w-[400px] bg-gray-900 border-l border-gray-800 h-full flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-800/30 shrink-0">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div 
              className="p-2.5 rounded-xl relative"
              style={{ backgroundColor: `${typeConfig.color}15` }}
            >
              <Icon className="w-5 h-5" style={{ color: typeConfig.color }} />
              <div 
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-gray-900"
                style={{ backgroundColor: healthConfig.color }}
              />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm">{node.name}</h2>
              <p className="text-xs text-gray-500">{typeConfig.label} • Level {node.level}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-800 rounded-lg">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        <div className="flex gap-2">
          <JButton 
            variant={isEditing ? "default" : "ghost"}
            size="sm" 
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          >
            {isEditing ? <Save className="w-3 h-3 mr-1" /> : <Edit2 className="w-3 h-3 mr-1" />}
            {isEditing ? 'Salvar' : 'Editar'}
          </JButton>
          {!isEditing && (
            <JButton 
              variant={node.health_status === 'operational' ? 'danger' : 'success'}
              size="sm"
              onClick={() => onUpdate(node.id, { 
                health_status: node.health_status === 'operational' ? 'down' : 'operational' 
              })}
            >
              {node.health_status === 'operational' ? <PowerOff className="w-3 h-3" /> : <Power className="w-3 h-3" />}
            </JButton>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-4 mt-3 bg-gray-800/50 shrink-0">
          <TabsTrigger value="general" className="text-xs">Geral</TabsTrigger>
          <TabsTrigger value="connections" className="text-xs">Conexões</TabsTrigger>
          <TabsTrigger value="config" className="text-xs">Config</TabsTrigger>
          <TabsTrigger value="code" className="text-xs">Código</TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          <TabsContent value="general" className="p-4 space-y-4 m-0">
            {isEditing ? (
              <>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Nome</label>
                  <Input
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Tipo</label>
                    <Select value={editData.type} onValueChange={(v) => setEditData({ ...editData, type: v })}>
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                          <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Status</label>
                    <Select value={editData.health_status} onValueChange={(v) => setEditData({ ...editData, health_status: v })}>
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(HEALTH_CONFIG).map(([key, cfg]) => (
                          <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Crítico</span>
                  <Switch
                    checked={editData.is_critical}
                    onCheckedChange={(v) => setEditData({ ...editData, is_critical: v })}
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Descrição</label>
                  <Textarea
                    value={editData.description_simple}
                    onChange={(e) => setEditData({ ...editData, description_simple: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-sm"
                    rows={2}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="bg-gray-800/50 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <JBadge variant={node.health_status === 'operational' ? 'success' : node.health_status === 'degraded' ? 'warning' : 'danger'}>
                      {healthConfig.label}
                    </JBadge>
                    {node.is_critical && <JBadge variant="warning">Crítico</JBadge>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${node.completion_score}%`, backgroundColor: typeConfig.color }} />
                    </div>
                    <span className="text-xs text-gray-400">{node.completion_score}%</span>
                  </div>
                </div>
                {node.description_simple && (
                  <div>
                    <h4 className="text-xs text-gray-500 mb-1">Descrição</h4>
                    <p className="text-sm text-gray-300">{node.description_simple}</p>
                  </div>
                )}
                {node.description_technical && (
                  <div>
                    <h4 className="text-xs text-gray-500 mb-1">Técnico</h4>
                    <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-2 whitespace-pre-wrap">{node.description_technical}</pre>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="connections" className="p-4 space-y-4 m-0">
            <div>
              <h4 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1">
                <ArrowRight className="w-3 h-3" /> Saindo ({nodeEdges.outgoing.length})
              </h4>
              {nodeEdges.outgoing.length === 0 ? (
                <p className="text-xs text-gray-600">Nenhuma</p>
              ) : (
                <div className="space-y-1">
                  {nodeEdges.outgoing.map(edge => (
                    <div key={edge.id} className={cn(
                      "flex items-center justify-between p-2 rounded-lg border text-sm",
                      edge.is_active ? "bg-gray-800/30 border-gray-700" : "bg-red-500/10 border-red-500/30"
                    )}>
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", edge.is_active ? "bg-emerald-500" : "bg-red-500")} />
                        <span className="truncate text-white">{getNodeName(edge.to_node_id)}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button onClick={() => onToggleEdge(edge.id, !edge.is_active)} className="p-1 hover:bg-gray-700 rounded">
                          {edge.is_active ? <Unlink2 className="w-3 h-3 text-gray-400" /> : <Link2 className="w-3 h-3 text-emerald-400" />}
                        </button>
                        <button onClick={() => onDeleteEdge(edge.id)} className="p-1 hover:bg-red-500/20 rounded">
                          <Trash2 className="w-3 h-3 text-gray-400 hover:text-red-400" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1">
                <ChevronRight className="w-3 h-3 rotate-180" /> Entrando ({nodeEdges.incoming.length})
              </h4>
              {nodeEdges.incoming.length === 0 ? (
                <p className="text-xs text-gray-600">Nenhuma</p>
              ) : (
                <div className="space-y-1">
                  {nodeEdges.incoming.map(edge => (
                    <div key={edge.id} className="flex items-center gap-2 p-2 rounded-lg bg-gray-800/30 border border-gray-700 text-sm">
                      <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", edge.is_active ? "bg-emerald-500" : "bg-red-500")} />
                      <span className="truncate text-white flex-1">{getNodeName(edge.from_node_id)}</span>
                      <JBadge variant={edge.criticality === 'critical' ? 'danger' : 'outline'} size="sm">{edge.criticality}</JBadge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="config" className="p-4 m-0">
            <h4 className="text-xs font-medium text-gray-400 mb-2">Config Payload</h4>
            {isEditing ? (
              <Textarea
                value={configJson}
                onChange={(e) => setConfigJson(e.target.value)}
                className="bg-gray-800 border-gray-700 font-mono text-xs"
                rows={12}
              />
            ) : (
              <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3 overflow-auto max-h-80 font-mono">
                {JSON.stringify(node.config_payload || {}, null, 2)}
              </pre>
            )}
          </TabsContent>

          <TabsContent value="code" className="p-4 m-0">
            {node.config_payload?.file_path ? (
              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-medium text-gray-400 mb-1">Arquivo</h4>
                  <code className="text-sm text-blue-400 bg-blue-500/10 px-2 py-1 rounded block">
                    {node.config_payload.file_path}
                  </code>
                </div>
                {node.config_payload.component_name && (
                  <div>
                    <h4 className="text-xs font-medium text-gray-400 mb-1">Componente</h4>
                    <code className="text-sm text-purple-400 bg-purple-500/10 px-2 py-1 rounded block">
                      {node.config_payload.component_name}
                    </code>
                  </div>
                )}
                {node.config_payload.entity_name && (
                  <div>
                    <h4 className="text-xs font-medium text-gray-400 mb-1">Entidade</h4>
                    <code className="text-sm text-amber-400 bg-amber-500/10 px-2 py-1 rounded block">
                      {node.config_payload.entity_name}
                    </code>
                  </div>
                )}
                <div className="text-xs text-gray-500 mt-4">
                  <p>Este node está vinculado a um arquivo real da plataforma.</p>
                  <p className="mt-1">Edite o config_payload para alterar comportamentos.</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Nenhum arquivo vinculado</p>
                <p className="text-xs text-gray-600 mt-1">Edite o config_payload para vincular</p>
              </div>
            )}
          </TabsContent>
        </div>
      </Tabs>

      {/* Footer */}
      <div className="p-3 border-t border-gray-800 shrink-0">
        <JButton variant="danger" size="sm" className="w-full" onClick={() => onDelete(node.id)}>
          <Trash2 className="w-3 h-3 mr-1" /> Excluir Node
        </JButton>
      </div>
    </motion.div>
  );
}

// === CREATE NODE MODAL ===
function CreateNodeModal({ isOpen, onClose, onCreate, position }) {
  const [data, setData] = useState({
    name: '',
    type: 'module',
    short_label: '',
    description_simple: '',
    is_critical: false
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
      status: 'active',
      completion_score: 0,
      config_payload: {}
    });
    onClose();
    setData({ name: '', type: 'module', short_label: '', description_simple: '', is_critical: false });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-md p-5"
      >
        <h2 className="text-lg font-bold text-white mb-4">Novo Node</h2>
        <div className="space-y-3">
          <Input value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })} placeholder="Nome" className="bg-gray-800 border-gray-700" />
          <Select value={data.type} onValueChange={(v) => setData({ ...data, type: v })}>
            <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input value={data.short_label} onChange={(e) => setData({ ...data, short_label: e.target.value })} placeholder="Label curto" className="bg-gray-800 border-gray-700" />
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Crítico?</span>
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
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createPosition, setCreatePosition] = useState({ x: 100, y: 100 });
  const [activeTool, setActiveTool] = useState('select');
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedColor, setSelectedColor] = useState('#3B82F6');
  const [shapes, setShapes] = useState([]);
  const [draggingShape, setDraggingShape] = useState(null);
  const [selectedShape, setSelectedShape] = useState(null);
  const [visibleCategories, setVisibleCategories] = useState({});
  const [viewMode, setViewMode] = useState('simplified'); // 'simplified' | 'advanced'
  const [codeEditorFile, setCodeEditorFile] = useState(null);

  // Data
  const { data: nodes = [], isLoading: loadingNodes, refetch: refetchNodes } = useQuery({
    queryKey: ['arch-nodes-v3'],
    queryFn: () => base44.entities.ArchitectureNode.filter({ is_active: true })
  });

  const { data: edges = [], refetch: refetchEdges } = useQuery({
    queryKey: ['arch-edges-v3'],
    queryFn: () => base44.entities.ArchitectureEdge.list()
  });

  // Fetch node files
  const { data: nodeFiles = [] } = useQuery({
    queryKey: ['arch-node-files', selectedNode?.id],
    queryFn: () => base44.entities.ArchitectureNodeFile.filter({ node_id: selectedNode?.id }),
    enabled: !!selectedNode?.id
  });

  // Fetch roadmap links
  const { data: roadmapLinks = [] } = useQuery({
    queryKey: ['arch-roadmap-links', selectedNode?.id],
    queryFn: () => base44.entities.ArchitectureNodeRoadmapItem.filter({ node_id: selectedNode?.id }),
    enabled: !!selectedNode?.id
  });

  // Mutations
  const createNodeMutation = useMutation({
    mutationFn: (data) => base44.entities.ArchitectureNode.create(data),
    onSuccess: () => { refetchNodes(); toast.success('Node criado!'); }
  });

  const updateNodeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ArchitectureNode.update(id, data),
    onSuccess: () => refetchNodes()
  });

  const deleteNodeMutation = useMutation({
    mutationFn: (id) => base44.entities.ArchitectureNode.update(id, { is_active: false }),
    onSuccess: () => { refetchNodes(); refetchEdges(); setSelectedNode(null); toast.success('Node removido'); }
  });

  const createEdgeMutation = useMutation({
    mutationFn: (data) => base44.entities.ArchitectureEdge.create(data),
    onSuccess: () => refetchEdges()
  });

  const updateEdgeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ArchitectureEdge.update(id, data),
    onSuccess: () => refetchEdges()
  });

  const deleteEdgeMutation = useMutation({
    mutationFn: (id) => base44.entities.ArchitectureEdge.delete(id),
    onSuccess: () => { refetchEdges(); toast.success('Conexão removida'); }
  });

  // Filtered nodes by category and view mode
  const filteredNodes = filterNodesByViewMode(nodes, viewMode).filter(node => {
    const cat = getCategoryForType(node.type);
    return visibleCategories[cat] !== false;
  });

  const nodeMap = nodes.reduce((acc, n) => { acc[n.id] = n; return acc; }, {});

  // Handlers
  const handleDragStart = (e, nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    setDraggingNode(nodeId);
    const rect = canvasRef.current.getBoundingClientRect();
    setDragOffset({
      x: (e.clientX - rect.left - offset.x) / scale - node.position_x,
      y: (e.clientY - rect.top - offset.y) / scale - node.position_y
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

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingNode) {
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      updateNodeMutation.mutate({ id: draggingNode, data: { position_x: Math.round(x), position_y: Math.round(y) } });
    }

    if (draggingShape) {
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      setShapes(prev => prev.map(s => s.id === draggingShape ? { ...s, x, y } : s));
    }

    if (isPanning) {
      setOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  }, [draggingNode, draggingShape, dragOffset, scale, offset, isPanning, panStart]);

  const handleMouseUp = useCallback(() => {
    setDraggingNode(null);
    setDraggingShape(null);
    setIsPanning(false);
  }, []);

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

  const handleZoom = (delta) => setScale(prev => Math.max(0.2, Math.min(2, prev + delta)));

  // Auto-layout handler
  const handleAutoLayout = useCallback(async () => {
    const positions = calculateAutoLayout(nodes);
    
    // Batch update all node positions
    for (const node of nodes) {
      const pos = positions[node.id];
      if (pos && (pos.x !== node.position_x || pos.y !== node.position_y)) {
        await base44.entities.ArchitectureNode.update(node.id, {
          position_x: Math.round(pos.x),
          position_y: Math.round(pos.y)
        });
      }
    }
    
    refetchNodes();
    toast.success('Layout reorganizado automaticamente!');
  }, [nodes, refetchNodes]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    // Zoom com scroll do mouse (sem precisar de Ctrl)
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

  const getNodeOutput = (nodeId) => {
    const node = nodeMap[nodeId];
    if (!node) return { x: 0, y: 0 };
    return { x: (node.position_x || 100) + 200, y: (node.position_y || 100) + 40 };
  };

  const getNodeInput = (nodeId) => {
    const node = nodeMap[nodeId];
    if (!node) return { x: 0, y: 0 };
    return { x: node.position_x || 100, y: (node.position_y || 100) + 40 };
  };

  const stats = {
    total: nodes.length,
    operational: nodes.filter(n => n.health_status === 'operational').length,
    degraded: nodes.filter(n => n.health_status === 'degraded').length,
    down: nodes.filter(n => n.health_status === 'down').length
  };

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
        {/* Stats Bar */}
        <div className="absolute top-4 left-16 z-20 flex items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm px-3 py-2 rounded-xl border border-gray-800">
            <span className="text-sm text-gray-400">{stats.total} nodes</span>
            <div className="w-px h-4 bg-gray-700" />
            <div className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /><span className="text-sm text-white">{stats.operational}</span></div>
            <div className="flex items-center gap-1"><AlertTriangle className="w-4 h-4 text-amber-500" /><span className="text-sm text-white">{stats.degraded}</span></div>
            <div className="flex items-center gap-1"><XCircle className="w-4 h-4 text-red-500" /><span className="text-sm text-white">{stats.down}</span></div>
          </div>
          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </div>

        {/* Toolbar */}
        <CanvasToolbar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          scale={scale}
          onZoom={handleZoom}
          onReset={() => { setScale(0.55); setOffset({ x: 30, y: 30 }); }}
          onRefresh={() => { refetchNodes(); refetchEdges(); }}
          onAutoLayout={handleAutoLayout}
          onExport={async () => {
            const data = { nodes, edges, shapes, exportedAt: new Date().toISOString() };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = `architecture-${new Date().toISOString().split('T')[0]}.json`; a.click();
            toast.success('Exportado!');
          }}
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

        {/* Category Legend */}
        <CategoryLegend
          nodes={nodes}
          visibleCategories={visibleCategories}
          toggleCategory={(cat) => setVisibleCategories(prev => ({ ...prev, [cat]: prev[cat] !== false ? false : true }))}
        />

        {/* Canvas Area */}
        <div
          ref={canvasRef}
          className={cn("flex-1 relative", isPanning ? "cursor-grabbing" : activeTool === 'pan' ? "cursor-grab" : activeTool === 'node' ? "cursor-crosshair" : "cursor-default")}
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
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
            {edges.map(edge => (
              <ConnectionLine key={edge.id} edge={edge} from={getNodeOutput(edge.from_node_id)} to={getNodeInput(edge.to_node_id)} />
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
                scale={scale}
              />
            ))}
          </div>

          {/* Empty State */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Network className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">Nenhum node na arquitetura</p>
                <JButton onClick={() => setShowCreateModal(true)} className="pointer-events-auto"><Plus className="w-4 h-4 mr-2" />Criar Node</JButton>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Editor Panel */}
      <AnimatePresence>
        {selectedNodeData && (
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

      {/* Create Modal */}
      <CreateNodeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={(data) => createNodeMutation.mutate(data)}
        position={createPosition}
      />
    </div>
  );
}