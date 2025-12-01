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
  Bot, Zap, Lock, Unlock, ArrowRight, GitBranch, Network
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// === ICON MAPPING ===
const iconMap = {
  Layers, Database, Code2, Monitor, Server, Plug, Shield, Settings,
  FileText, Clock, Box, FolderKanban, Component, Table2, LayoutGrid,
  Users, TrendingUp, Globe, Bot, Zap, Power, Activity, Network, GitBranch,
  Eye, Lock, AlertTriangle, CheckCircle2
};

const getIcon = (key) => iconMap[key] || Box;

// === TYPE CONFIG ===
const TYPE_CONFIG = {
  product: { color: '#8B5CF6', icon: 'Layers', label: 'Produto' },
  domain: { color: '#6366F1', icon: 'FolderKanban', label: 'Domínio' },
  module: { color: '#3B82F6', icon: 'Component', label: 'Módulo' },
  submodule: { color: '#0EA5E9', icon: 'Box', label: 'Submódulo' },
  entity: { color: '#F59E0B', icon: 'Database', label: 'Entidade' },
  db_table: { color: '#F97316', icon: 'Table2', label: 'Tabela DB' },
  api_endpoint: { color: '#14B8A6', icon: 'Server', label: 'API' },
  service: { color: '#10B981', icon: 'Zap', label: 'Serviço' },
  job: { color: '#84CC16', icon: 'Clock', label: 'Job' },
  ui_screen: { color: '#A855F7', icon: 'Monitor', label: 'Tela UI' },
  ui_component: { color: '#D946EF', icon: 'LayoutGrid', label: 'Componente' },
  integration: { color: '#EC4899', icon: 'Plug', label: 'Integração' },
  config: { color: '#6B7280', icon: 'Settings', label: 'Config' },
  security_policy: { color: '#EF4444', icon: 'Shield', label: 'Segurança' },
  other: { color: '#9CA3AF', icon: 'Box', label: 'Outro' }
};

const HEALTH_CONFIG = {
  operational: { color: '#22C55E', label: 'Operacional', icon: CheckCircle2 },
  degraded: { color: '#F59E0B', label: 'Degradado', icon: AlertTriangle },
  down: { color: '#EF4444', label: 'Offline', icon: XCircle },
  maintenance: { color: '#6B7280', label: 'Manutenção', icon: Settings }
};

// === CONNECTION LINE ===
function ConnectionLine({ from, to, edge, isSelected, onClick }) {
  if (!from || !to) return null;
  
  const dx = to.x - from.x;
  const cpOffset = Math.min(Math.abs(dx) * 0.5, 120);
  const path = `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y}, ${to.x - cpOffset} ${to.y}, ${to.x} ${to.y}`;
  
  const colors = {
    critical: '#EF4444',
    high: '#F59E0B',
    medium: '#3B82F6',
    low: '#6B7280'
  };
  
  const strokeColor = edge?.is_active !== false 
    ? (colors[edge?.criticality] || '#6366F1')
    : '#374151';

  return (
    <g onClick={onClick} className="cursor-pointer group">
      {/* Hover area */}
      <path d={path} fill="none" stroke="transparent" strokeWidth={20} />
      {/* Shadow */}
      <path d={path} fill="none" stroke={strokeColor} strokeWidth={6} opacity={0.15} />
      {/* Main line */}
      <path 
        d={path} 
        fill="none" 
        stroke={strokeColor} 
        strokeWidth={edge?.is_active !== false ? 3 : 2}
        strokeDasharray={edge?.is_active !== false ? "0" : "8,4"}
        opacity={edge?.is_active !== false ? 1 : 0.4}
        className="transition-all group-hover:stroke-[4px]"
      />
      {/* Animated particle */}
      {edge?.is_active !== false && (
        <circle r="4" fill={strokeColor}>
          <animateMotion dur="2s" repeatCount="indefinite" path={path} />
        </circle>
      )}
      {/* Arrow */}
      <polygon
        points={`${to.x - 8},${to.y - 5} ${to.x},${to.y} ${to.x - 8},${to.y + 5}`}
        fill={strokeColor}
        opacity={edge?.is_active !== false ? 1 : 0.4}
      />
      {/* Label */}
      {edge?.relation_type && (
        <text
          x={(from.x + to.x) / 2}
          y={(from.y + to.y) / 2 - 12}
          fill="#9CA3AF"
          fontSize="10"
          textAnchor="middle"
          className="pointer-events-none select-none"
        >
          {edge.relation_type.replace('_', ' ')}
        </text>
      )}
    </g>
  );
}

// === ARCHITECTURE NODE ===
function ArchNode({ 
  node, 
  isSelected, 
  onSelect, 
  onDragStart, 
  onConnectionStart,
  onConnectionEnd,
  isConnecting,
  scale 
}) {
  const typeConfig = TYPE_CONFIG[node.type] || TYPE_CONFIG.other;
  const healthConfig = HEALTH_CONFIG[node.health_status] || HEALTH_CONFIG.operational;
  const Icon = getIcon(node.icon_key || typeConfig.icon);
  const HealthIcon = healthConfig.icon;
  
  const nodeWidth = 260;
  const nodeHeight = 120;

  return (
    <motion.div
      layoutId={`arch-node-${node.id}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "absolute select-none cursor-move group",
        node.health_status === 'down' && "opacity-60"
      )}
      style={{
        left: node.position_x || 100,
        top: node.position_y || 100,
        width: nodeWidth,
        zIndex: isSelected ? 100 : 10
      }}
      onMouseDown={(e) => {
        if (e.button === 0 && !e.target.closest('.node-handle')) {
          onSelect(node);
          onDragStart(e, node.id);
        }
      }}
    >
      {/* Node Card */}
      <div className={cn(
        "rounded-xl border-2 bg-gray-900/95 backdrop-blur-sm transition-all overflow-hidden",
        isSelected 
          ? "border-primary shadow-lg shadow-primary/30 ring-2 ring-primary/20" 
          : "border-gray-700/80 hover:border-gray-600",
        node.health_status === 'down' && "border-red-500/50"
      )}>
        {/* Health Bar */}
        <div className="h-1.5 w-full" style={{ backgroundColor: healthConfig.color }} />
        
        <div className="p-4">
          {/* Header */}
          <div className="flex items-start gap-3">
            {/* Icon */}
            <div 
              className="p-2.5 rounded-xl shrink-0 relative border"
              style={{ 
                backgroundColor: `${typeConfig.color}15`,
                borderColor: `${typeConfig.color}40`
              }}
            >
              <Icon className="w-5 h-5" style={{ color: typeConfig.color }} />
              {/* Health indicator */}
              <div 
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-gray-900 flex items-center justify-center"
                style={{ backgroundColor: healthConfig.color }}
              >
                {node.health_status !== 'operational' && (
                  <HealthIcon className="w-2 h-2 text-white" />
                )}
              </div>
            </div>
            
            {/* Info */}
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-white text-sm truncate">
                {node.short_label || node.name}
              </h4>
              <p className="text-xs text-gray-500 truncate">
                {typeConfig.label} • Level {node.level || 0}
              </p>
              {node.config_payload?.file_path && (
                <code className="text-[10px] text-blue-400 truncate block mt-1 bg-blue-500/10 px-1.5 py-0.5 rounded">
                  {node.config_payload.file_path}
                </code>
              )}
            </div>
            
            {/* Critical badge */}
            {node.is_critical && (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
          </div>
          
          {/* Status & Progress */}
          <div className="mt-3 flex items-center gap-2">
            <JBadge 
              variant={
                node.health_status === 'operational' ? 'success' : 
                node.health_status === 'degraded' ? 'warning' : 
                node.health_status === 'down' ? 'danger' : 'secondary'
              }
              size="sm"
            >
              {healthConfig.label}
            </JBadge>
            
            <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all"
                style={{ 
                  width: `${node.completion_score || 0}%`,
                  backgroundColor: typeConfig.color
                }}
              />
            </div>
            <span className="text-xs text-gray-500">{node.completion_score || 0}%</span>
          </div>
        </div>
      </div>
      
      {/* Input Handle (Left) */}
      <div 
        className="node-handle absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-800 border-2 border-gray-600 cursor-crosshair hover:border-primary hover:bg-primary/20 transition-all z-20 flex items-center justify-center"
        onMouseUp={() => isConnecting && onConnectionEnd(node.id)}
      >
        <div className="w-2 h-2 rounded-full bg-gray-600" />
      </div>
      
      {/* Output Handle (Right) */}
      <div 
        className="node-handle absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-800 border-2 border-primary cursor-crosshair hover:bg-primary hover:scale-110 transition-all z-20 flex items-center justify-center"
        onMouseDown={(e) => {
          e.stopPropagation();
          onConnectionStart(e, node.id);
        }}
      >
        <ArrowRight className="w-2.5 h-2.5 text-primary" />
      </div>
    </motion.div>
  );
}

// === NODE EDITOR PANEL ===
function NodeEditorPanel({ node, edges, allNodes, onClose, onUpdate, onDelete, onCreateEdge, onToggleEdge, onDeleteEdge }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [configJson, setConfigJson] = useState('');
  const [showAddEdge, setShowAddEdge] = useState(false);
  const [newEdgeTarget, setNewEdgeTarget] = useState('');
  const [newEdgeType, setNewEdgeType] = useState('hard_dependency');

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
        business_purpose: node.business_purpose || '',
        health_status: node.health_status || 'operational',
        status: node.status || 'active',
        is_critical: node.is_critical || false,
        completion_score: node.completion_score || 0,
        icon_key: node.icon_key || '',
        color_hex: node.color_hex || ''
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

  const getNodeName = (id) => allNodes?.find(n => n.id === id)?.name || id;

  const handleSave = async () => {
    let configPayload = node.config_payload;
    try {
      configPayload = JSON.parse(configJson);
    } catch (e) {
      toast.error('JSON de config inválido');
      return;
    }
    await onUpdate(node.id, { ...editData, config_payload: configPayload });
    setIsEditing(false);
    toast.success('Node atualizado!');
  };

  const handleAddEdge = async () => {
    if (!newEdgeTarget) return;
    await onCreateEdge({
      from_node_id: node.id,
      to_node_id: newEdgeTarget,
      relation_type: newEdgeType,
      criticality: 'medium',
      is_active: true
    });
    setShowAddEdge(false);
    setNewEdgeTarget('');
    toast.success('Conexão criada!');
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="w-[420px] bg-gray-900 border-l border-gray-800 h-full flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-800/50 flex-shrink-0">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl relative border"
              style={{ 
                backgroundColor: `${typeConfig.color}15`,
                borderColor: `${typeConfig.color}40`
              }}
            >
              <Icon className="w-6 h-6" style={{ color: typeConfig.color }} />
              <div 
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-gray-900"
                style={{ backgroundColor: healthConfig.color }}
              />
            </div>
            <div>
              <h2 className="font-bold text-white">{node.name}</h2>
              <p className="text-sm text-gray-500">{typeConfig.label} • Level {node.level}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-wrap">
          <JButton 
            variant={isEditing ? "default" : "ghost"}
            size="sm" 
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          >
            {isEditing ? <Save className="w-4 h-4 mr-1" /> : <Edit2 className="w-4 h-4 mr-1" />}
            {isEditing ? 'Salvar' : 'Editar'}
          </JButton>
          
          {isEditing && (
            <JButton variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
              Cancelar
            </JButton>
          )}
          
          {!isEditing && (
            <>
              <JButton 
                variant={node.health_status === 'operational' ? 'danger' : 'success'}
                size="sm"
                onClick={() => onUpdate(node.id, { 
                  health_status: node.health_status === 'operational' ? 'down' : 'operational' 
                })}
              >
                {node.health_status === 'operational' ? (
                  <><PowerOff className="w-4 h-4 mr-1" /> Desligar</>
                ) : (
                  <><Power className="w-4 h-4 mr-1" /> Ligar</>
                )}
              </JButton>
              
              <JButton 
                variant="outline"
                size="sm"
                onClick={() => setShowAddEdge(!showAddEdge)}
              >
                <Link2 className="w-4 h-4 mr-1" /> Conectar
              </JButton>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        
        {/* Add Edge Form */}
        {showAddEdge && (
          <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
            <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary" />
              Nova Conexão
            </h3>
            <div className="space-y-3">
              <Select value={newEdgeTarget} onValueChange={setNewEdgeTarget}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue placeholder="Selecione o destino..." />
                </SelectTrigger>
                <SelectContent>
                  {allNodes?.filter(n => n.id !== node.id).map(n => (
                    <SelectItem key={n.id} value={n.id}>
                      {n.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={newEdgeType} onValueChange={setNewEdgeType}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hard_dependency">Hard Dependency</SelectItem>
                  <SelectItem value="soft_dependency">Soft Dependency</SelectItem>
                  <SelectItem value="data_flow">Data Flow</SelectItem>
                  <SelectItem value="api_call">API Call</SelectItem>
                  <SelectItem value="event_trigger">Event Trigger</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <JButton size="sm" onClick={handleAddEdge} disabled={!newEdgeTarget}>
                  <Plus className="w-4 h-4 mr-1" /> Criar
                </JButton>
                <JButton variant="ghost" size="sm" onClick={() => setShowAddEdge(false)}>
                  Cancelar
                </JButton>
              </div>
            </div>
          </div>
        )}

        {/* Basic Info */}
        {isEditing && (
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Nome</label>
              <Input
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                className="bg-gray-800 border-gray-700"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Label Curto</label>
              <Input
                value={editData.short_label}
                onChange={(e) => setEditData({ ...editData, short_label: e.target.value })}
                className="bg-gray-800 border-gray-700"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Tipo</label>
                <Select value={editData.type} onValueChange={(v) => setEditData({ ...editData, type: v })}>
                  <SelectTrigger className="bg-gray-800 border-gray-700">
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
                <label className="text-sm text-gray-400 mb-1 block">Level</label>
                <Input
                  type="number"
                  value={editData.level}
                  onChange={(e) => setEditData({ ...editData, level: Number(e.target.value) })}
                  className="bg-gray-800 border-gray-700"
                />
              </div>
            </div>
          </div>
        )}

        {/* Health Control */}
        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            Status & Saúde
          </h3>
          
          {isEditing ? (
            <div className="space-y-3">
              <Select 
                value={editData.health_status} 
                onValueChange={(v) => setEditData({ ...editData, health_status: v })}
              >
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(HEALTH_CONFIG).map(([key, cfg]) => (
                    <SelectItem key={key} value={key}>
                      <span className="flex items-center gap-2">
                        <cfg.icon className="w-4 h-4" style={{ color: cfg.color }} />
                        {cfg.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">Componente Crítico</span>
                <Switch
                  checked={editData.is_critical}
                  onCheckedChange={(v) => setEditData({ ...editData, is_critical: v })}
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Completude (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={editData.completion_score}
                  onChange={(e) => setEditData({ ...editData, completion_score: Number(e.target.value) })}
                  className="bg-gray-800 border-gray-700"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <JBadge 
                  variant={
                    node.health_status === 'operational' ? 'success' : 
                    node.health_status === 'degraded' ? 'warning' : 
                    node.health_status === 'down' ? 'danger' : 'secondary'
                  }
                >
                  {healthConfig.label}
                </JBadge>
                {node.is_critical && (
                  <JBadge variant="warning">
                    <AlertTriangle className="w-3 h-3 mr-1" /> Crítico
                  </JBadge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full"
                    style={{ 
                      width: `${node.completion_score || 0}%`,
                      backgroundColor: typeConfig.color
                    }}
                  />
                </div>
                <span className="text-sm text-gray-400">{node.completion_score || 0}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Connections - Outgoing */}
        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <ArrowRight className="w-4 h-4 text-cyan-400" />
            Conexões Saindo ({nodeEdges.outgoing.length})
          </h3>
          {nodeEdges.outgoing.length === 0 ? (
            <p className="text-xs text-gray-500">Nenhuma conexão</p>
          ) : (
            <div className="space-y-2">
              {nodeEdges.outgoing.map(edge => (
                <div 
                  key={edge.id}
                  className={cn(
                    "flex items-center justify-between p-2.5 rounded-lg border",
                    edge.is_active ? "bg-gray-800/50 border-gray-700" : "bg-red-500/10 border-red-500/30"
                  )}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      edge.is_active ? "bg-emerald-500" : "bg-red-500"
                    )} />
                    <span className="text-sm text-white truncate">{getNodeName(edge.to_node_id)}</span>
                    <JBadge variant="outline" size="sm" className="shrink-0">
                      {edge.relation_type?.replace('_', ' ')}
                    </JBadge>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onToggleEdge(edge.id, !edge.is_active)}
                      className={cn(
                        "p-1.5 rounded transition-colors",
                        edge.is_active 
                          ? "hover:bg-red-500/20 text-gray-400 hover:text-red-400"
                          : "hover:bg-emerald-500/20 text-red-400 hover:text-emerald-400"
                      )}
                      title={edge.is_active ? "Desligar" : "Ligar"}
                    >
                      {edge.is_active ? <Unlink2 className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => onDeleteEdge(edge.id)}
                      className="p-1.5 rounded hover:bg-red-500/20 text-gray-400 hover:text-red-400"
                      title="Remover"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Connections - Incoming */}
        <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <ChevronRight className="w-4 h-4 text-purple-400 rotate-180" />
            Dependências ({nodeEdges.incoming.length})
          </h3>
          {nodeEdges.incoming.length === 0 ? (
            <p className="text-xs text-gray-500">Nenhuma dependência</p>
          ) : (
            <div className="space-y-2">
              {nodeEdges.incoming.map(edge => (
                <div 
                  key={edge.id}
                  className={cn(
                    "flex items-center gap-2 p-2.5 rounded-lg border",
                    edge.is_active ? "bg-gray-800/50 border-gray-700" : "bg-red-500/10 border-red-500/30"
                  )}
                >
                  <div className={cn(
                    "w-2 h-2 rounded-full shrink-0",
                    edge.is_active ? "bg-emerald-500" : "bg-red-500"
                  )} />
                  <span className="text-sm text-white truncate flex-1">{getNodeName(edge.from_node_id)}</span>
                  <JBadge 
                    variant={edge.criticality === 'critical' ? 'danger' : 'outline'} 
                    size="sm"
                  >
                    {edge.criticality}
                  </JBadge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Descriptions */}
        {isEditing ? (
          <>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Descrição Simples</label>
              <Textarea
                value={editData.description_simple}
                onChange={(e) => setEditData({ ...editData, description_simple: e.target.value })}
                className="bg-gray-800 border-gray-700"
                rows={2}
                placeholder="Descrição para usuários não técnicos..."
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Descrição Técnica</label>
              <Textarea
                value={editData.description_technical}
                onChange={(e) => setEditData({ ...editData, description_technical: e.target.value })}
                className="bg-gray-800 border-gray-700 font-mono text-sm"
                rows={3}
                placeholder="Detalhes técnicos de implementação..."
              />
            </div>
          </>
        ) : (
          <>
            {node.description_simple && (
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">Descrição</h4>
                <p className="text-sm text-gray-300">{node.description_simple}</p>
              </div>
            )}
            {node.description_technical && (
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">Detalhes Técnicos</h4>
                <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3 whitespace-pre-wrap overflow-auto">
                  {node.description_technical}
                </pre>
              </div>
            )}
          </>
        )}

        {/* Config Payload */}
        <div>
          <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
            <Settings className="w-4 h-4 text-purple-400" />
            Config Payload
          </h4>
          {isEditing ? (
            <Textarea
              value={configJson}
              onChange={(e) => setConfigJson(e.target.value)}
              className="bg-gray-800 border-gray-700 font-mono text-xs"
              rows={8}
            />
          ) : (
            <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3 overflow-auto max-h-48">
              {JSON.stringify(node.config_payload || {}, null, 2)}
            </pre>
          )}
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-gray-800">
          <JButton 
            variant="danger" 
            size="sm"
            className="w-full"
            onClick={() => onDelete(node.id)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Excluir Node
          </JButton>
        </div>
      </div>
    </motion.div>
  );
}

// === CREATE NODE MODAL ===
function CreateNodeModal({ isOpen, onClose, onCreate, parentNode }) {
  const [data, setData] = useState({
    name: '',
    type: 'module',
    short_label: '',
    description_simple: '',
    is_critical: false
  });

  const handleCreate = async () => {
    if (!data.name.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }

    const nodeData = {
      ...data,
      parent_id: parentNode?.id,
      level: parentNode ? (parentNode.level + 1) : 0,
      position_x: parentNode ? (parentNode.position_x + 320) : 100 + Math.random() * 200,
      position_y: parentNode ? (parentNode.position_y + 50) : 100 + Math.random() * 200,
      health_status: 'operational',
      status: 'active',
      completion_score: 0,
      config_payload: {}
    };

    await onCreate(nodeData);
    onClose();
    setData({ name: '', type: 'module', short_label: '', description_simple: '', is_critical: false });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-md p-6"
      >
        <h2 className="text-xl font-bold text-white mb-6">Novo Node</h2>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 mb-1 block">Nome</label>
            <Input
              value={data.name}
              onChange={(e) => setData({ ...data, name: e.target.value })}
              className="bg-gray-800 border-gray-700"
              placeholder="Ex: AuthService, UserProfile..."
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1 block">Tipo</label>
            <Select value={data.type} onValueChange={(v) => setData({ ...data, type: v })}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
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
            <label className="text-sm text-gray-400 mb-1 block">Label Curto</label>
            <Input
              value={data.short_label}
              onChange={(e) => setData({ ...data, short_label: e.target.value })}
              className="bg-gray-800 border-gray-700"
              placeholder="Ex: Auth, Users..."
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1 block">Descrição</label>
            <Textarea
              value={data.description_simple}
              onChange={(e) => setData({ ...data, description_simple: e.target.value })}
              className="bg-gray-800 border-gray-700"
              rows={2}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Componente Crítico?</span>
            <Switch
              checked={data.is_critical}
              onCheckedChange={(v) => setData({ ...data, is_critical: v })}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <JButton className="flex-1" onClick={handleCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Criar Node
          </JButton>
          <JButton variant="ghost" onClick={onClose}>Cancelar</JButton>
        </div>
      </motion.div>
    </div>
  );
}

// === MAIN CANVAS ===
export default function ArchitectureCanvasV2() {
  const canvasRef = useRef(null);
  const queryClient = useQueryClient();
  
  // State
  const [scale, setScale] = useState(0.8);
  const [offset, setOffset] = useState({ x: 100, y: 100 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connecting, setConnecting] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterHealth, setFilterHealth] = useState('all');

  // Data
  const { data: nodes = [], isLoading: loadingNodes, refetch: refetchNodes } = useQuery({
    queryKey: ['arch-nodes'],
    queryFn: () => base44.entities.ArchitectureNode.filter({ is_active: true })
  });

  const { data: edges = [], isLoading: loadingEdges, refetch: refetchEdges } = useQuery({
    queryKey: ['arch-edges'],
    queryFn: () => base44.entities.ArchitectureEdge.list()
  });

  // Mutations
  const createNodeMutation = useMutation({
    mutationFn: (data) => base44.entities.ArchitectureNode.create(data),
    onSuccess: () => {
      refetchNodes();
      toast.success('Node criado!');
    }
  });

  const updateNodeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ArchitectureNode.update(id, data),
    onSuccess: () => {
      refetchNodes();
    }
  });

  const deleteNodeMutation = useMutation({
    mutationFn: (id) => base44.entities.ArchitectureNode.update(id, { is_active: false }),
    onSuccess: () => {
      refetchNodes();
      refetchEdges();
      setSelectedNode(null);
      toast.success('Node removido');
    }
  });

  const createEdgeMutation = useMutation({
    mutationFn: (data) => base44.entities.ArchitectureEdge.create(data),
    onSuccess: () => {
      refetchEdges();
    }
  });

  const updateEdgeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ArchitectureEdge.update(id, data),
    onSuccess: () => refetchEdges()
  });

  const deleteEdgeMutation = useMutation({
    mutationFn: (id) => base44.entities.ArchitectureEdge.delete(id),
    onSuccess: () => {
      refetchEdges();
      toast.success('Conexão removida');
    }
  });

  // Filtered nodes
  const filteredNodes = nodes.filter(node => {
    if (searchQuery && !node.name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterType !== 'all' && node.type !== filterType) return false;
    if (filterHealth !== 'all' && node.health_status !== filterHealth) return false;
    return true;
  });

  // Node map for quick lookup
  const nodeMap = nodes.reduce((acc, n) => { acc[n.id] = n; return acc; }, {});

  // Drag handlers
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

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingNode) {
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      updateNodeMutation.mutate({ 
        id: draggingNode, 
        data: { position_x: Math.round(x), position_y: Math.round(y) } 
      });
    }

    if (isPanning) {
      setOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    }

    if (connecting) {
      setTempConnection({
        x: (e.clientX - rect.left - offset.x) / scale,
        y: (e.clientY - rect.top - offset.y) / scale
      });
    }
  }, [draggingNode, dragOffset, scale, offset, isPanning, panStart, connecting]);

  const handleMouseUp = useCallback((e) => {
    if (connecting && tempConnection) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offset.x) / scale;
      const mouseY = (e.clientY - rect.top - offset.y) / scale;
      
      const targetNode = nodes.find(n => {
        const nx = n.position_x || 100;
        const ny = n.position_y || 100;
        return mouseX >= nx - 20 && mouseX <= nx + 280 && mouseY >= ny && mouseY <= ny + 140;
      });

      if (targetNode && targetNode.id !== connecting) {
        const exists = edges.some(e => e.from_node_id === connecting && e.to_node_id === targetNode.id);
        if (!exists) {
          createEdgeMutation.mutate({
            from_node_id: connecting,
            to_node_id: targetNode.id,
            relation_type: 'hard_dependency',
            criticality: 'medium',
            is_active: true
          });
        }
      }
    }

    setDraggingNode(null);
    setIsPanning(false);
    setConnecting(null);
    setTempConnection(null);
  }, [connecting, tempConnection, nodes, edges, offset, scale]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Canvas mouse down
  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.closest('svg')) {
      setSelectedNode(null);
      setIsPanning(true);
      setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  // Zoom
  const handleZoom = (delta) => {
    setScale(prev => Math.max(0.25, Math.min(2, prev + delta)));
  };

  const handleWheel = useCallback((e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setScale(prev => Math.max(0.25, Math.min(2, prev + (e.deltaY > 0 ? -0.1 : 0.1))));
    }
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (c) {
      c.addEventListener('wheel', handleWheel, { passive: false });
      return () => c.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  // Get edge positions
  const getNodeOutput = (nodeId) => {
    const node = nodeMap[nodeId];
    if (!node) return { x: 0, y: 0 };
    return { x: (node.position_x || 100) + 260, y: (node.position_y || 100) + 60 };
  };

  const getNodeInput = (nodeId) => {
    const node = nodeMap[nodeId];
    if (!node) return { x: 0, y: 0 };
    return { x: node.position_x || 100, y: (node.position_y || 100) + 60 };
  };

  // Stats
  const stats = {
    total: nodes.length,
    operational: nodes.filter(n => n.health_status === 'operational').length,
    degraded: nodes.filter(n => n.health_status === 'degraded').length,
    down: nodes.filter(n => n.health_status === 'down').length
  };

  if (loadingNodes || loadingEdges) {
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
        {/* Top Bar */}
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-4">
          {/* Stats */}
          <div className="flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm px-3 py-2 rounded-xl border border-gray-800">
            <span className="text-sm text-gray-400">{stats.total} nodes</span>
            <div className="w-px h-4 bg-gray-700" />
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-sm text-white">{stats.operational}</span>
            </div>
            <div className="flex items-center gap-1">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span className="text-sm text-white">{stats.degraded}</span>
            </div>
            <div className="flex items-center gap-1">
              <XCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm text-white">{stats.down}</span>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar..."
                className="pl-9 bg-gray-900/95 border-gray-800 w-48"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="bg-gray-900/95 border-gray-800 w-36">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Tipos</SelectItem>
                {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterHealth} onValueChange={setFilterHealth}>
              <SelectTrigger className="bg-gray-900/95 border-gray-800 w-36">
                <SelectValue placeholder="Saúde" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Status</SelectItem>
                {Object.entries(HEALTH_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Toolbar - Bottom */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-800 p-2">
          <button onClick={() => handleZoom(-0.1)} className="p-2 hover:bg-gray-800 rounded-lg" title="Zoom out">
            <ZoomOut className="w-4 h-4 text-gray-400" />
          </button>
          <span className="text-xs text-gray-500 w-12 text-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => handleZoom(0.1)} className="p-2 hover:bg-gray-800 rounded-lg" title="Zoom in">
            <ZoomIn className="w-4 h-4 text-gray-400" />
          </button>
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button onClick={() => { setScale(0.8); setOffset({ x: 100, y: 100 }); }} className="p-2 hover:bg-gray-800 rounded-lg" title="Reset">
            <Maximize2 className="w-4 h-4 text-gray-400" />
          </button>
          <button onClick={() => { refetchNodes(); refetchEdges(); }} className="p-2 hover:bg-gray-800 rounded-lg" title="Refresh">
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button onClick={() => setShowCreateModal(true)} className="p-2 hover:bg-gray-800 rounded-lg" title="Novo Node">
            <Plus className="w-4 h-4 text-gray-400" />
          </button>
          
          <button 
            onClick={async () => {
              const data = { nodes, edges, exportedAt: new Date().toISOString() };
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `architecture-${new Date().toISOString().split('T')[0]}.json`;
              a.click();
              toast.success('Exportado!');
            }} 
            className="p-2 hover:bg-gray-800 rounded-lg" 
            title="Exportar"
          >
            <Download className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Canvas Area */}
        <div
          ref={canvasRef}
          className={cn(
            "flex-1 relative",
            isPanning ? "cursor-grabbing" : "cursor-grab"
          )}
          onMouseDown={handleCanvasMouseDown}
        >
          {/* Grid */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle, rgba(99, 102, 241, 0.2) 1.5px, transparent 1.5px)`,
              backgroundSize: `${24 * scale}px ${24 * scale}px`,
              backgroundPosition: `${offset.x}px ${offset.y}px`
            }}
          />

          {/* SVG Connections */}
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}
          >
            {edges.map(edge => (
              <ConnectionLine
                key={edge.id}
                edge={edge}
                from={getNodeOutput(edge.from_node_id)}
                to={getNodeInput(edge.to_node_id)}
                isSelected={false}
                onClick={() => {}}
              />
            ))}
            {connecting && tempConnection && (
              <ConnectionLine
                from={getNodeOutput(connecting)}
                to={tempConnection}
                edge={{ is_active: true }}
              />
            )}
          </svg>

          {/* Nodes */}
          <div
            className="absolute inset-0"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}
          >
            {filteredNodes.map(node => (
              <ArchNode
                key={node.id}
                node={node}
                isSelected={selectedNode?.id === node.id}
                onSelect={setSelectedNode}
                onDragStart={handleDragStart}
                onConnectionStart={(e, nodeId) => {
                  e.stopPropagation();
                  setConnecting(nodeId);
                  setTempConnection(getNodeOutput(nodeId));
                }}
                onConnectionEnd={(targetId) => {
                  if (connecting && targetId !== connecting) {
                    const exists = edges.some(e => e.from_node_id === connecting && e.to_node_id === targetId);
                    if (!exists) {
                      createEdgeMutation.mutate({
                        from_node_id: connecting,
                        to_node_id: targetId,
                        relation_type: 'hard_dependency',
                        criticality: 'medium',
                        is_active: true
                      });
                    }
                  }
                }}
                isConnecting={!!connecting}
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
                <JButton onClick={() => setShowCreateModal(true)} className="pointer-events-auto">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Node
                </JButton>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Editor Panel */}
      <AnimatePresence>
        {selectedNodeData && (
          <NodeEditorPanel
            node={selectedNodeData}
            edges={edges}
            allNodes={nodes}
            onClose={() => setSelectedNode(null)}
            onUpdate={(id, data) => updateNodeMutation.mutate({ id, data })}
            onDelete={(id) => deleteNodeMutation.mutate(id)}
            onCreateEdge={(data) => createEdgeMutation.mutate(data)}
            onToggleEdge={(id, isActive) => updateEdgeMutation.mutate({ id, data: { is_active: isActive } })}
            onDeleteEdge={(id) => deleteEdgeMutation.mutate(id)}
          />
        )}
      </AnimatePresence>

      {/* Create Modal */}
      <CreateNodeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={(data) => createNodeMutation.mutate(data)}
      />
    </div>
  );
}