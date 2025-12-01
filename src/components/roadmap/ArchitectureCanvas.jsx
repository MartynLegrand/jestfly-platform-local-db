import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ZoomIn, ZoomOut, Maximize2, Plus, Eye, EyeOff, Power, PowerOff,
  Layers, Package, Database, Code2, Monitor, Server, Plug, Shield,
  Settings, FileText, Clock, Box, ChevronRight, X, Edit2, Trash2,
  Loader2, FolderKanban, Component, Table2, LayoutGrid, AlertTriangle,
  CheckCircle2, XCircle, Activity, Link2, Unlink2, Save, RefreshCw,
  Download, Upload, Zap, Users, TrendingUp, Globe, Bot
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import ArchitectureService from './ArchitectureService';

// Icon mapping - Todos os ícones disponíveis
const iconMap = {
  Layers, Package, Database, Code2, Monitor, Server, Plug, Shield,
  Settings, FileText, Clock, Box, FolderKanban, Component, Table2, 
  LayoutGrid, Eye, AlertTriangle, CheckCircle2, XCircle, Activity,
  Users, TrendingUp, Globe, Bot, Zap, Power
};

const getIcon = (iconKey) => iconMap[iconKey] || Box;

// Node Component - Representa um componente REAL da plataforma
function ArchNode({ node, edges, isSelected, onSelect, scale, onToggleHealth }) {
  const Icon = getIcon(node.icon_key || ArchitectureService.getIconForType(node.type));
  const color = node.color_hex || ArchitectureService.getColorForType(node.type);
  const healthColor = ArchitectureService.getHealthColor(node.health_status);
  
  // Conexões que entram neste node
  const incomingEdges = edges.filter(e => e.to_node_id === node.id && e.is_active);
  const hasDisabledDependency = edges.some(e => 
    e.to_node_id === node.id && 
    !e.is_active && 
    (e.relation_type === 'hard_dependency' || e.criticality === 'critical')
  );

  return (
    <motion.div
      layoutId={`node-${node.id}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      onClick={() => onSelect(node)}
      className={cn(
        "absolute cursor-pointer transition-all",
        isSelected && "z-50",
        node.health_status === 'down' && "opacity-50"
      )}
      style={{
        left: node.position_x || 100,
        top: node.position_y || 100,
        width: 240,
      }}
    >
      <div className={cn(
        "rounded-xl border-2 bg-gray-900/95 backdrop-blur-sm transition-all overflow-hidden",
        isSelected 
          ? "border-primary shadow-lg shadow-primary/20" 
          : "border-gray-700 hover:border-gray-600",
        node.health_status === 'down' && "border-red-500/50",
        hasDisabledDependency && "border-amber-500/50"
      )}>
        {/* Health Status Bar */}
        <div 
          className="h-1 w-full"
          style={{ backgroundColor: healthColor }}
        />

        <div className="p-4">
          {/* Header */}
          <div className="flex items-start gap-3">
            <div 
              className="p-2 rounded-lg shrink-0 relative"
              style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, borderWidth: 1 }}
            >
              <Icon className="w-5 h-5" style={{ color }} />
              {/* Health indicator */}
              <div 
                className={cn(
                  "absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-gray-900",
                  node.health_status === 'operational' && "bg-emerald-500",
                  node.health_status === 'degraded' && "bg-amber-500 animate-pulse",
                  node.health_status === 'down' && "bg-red-500",
                  node.health_status === 'maintenance' && "bg-gray-500"
                )}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-white text-sm truncate">{node.short_label || node.name}</p>
              <p className="text-xs text-gray-500">{node.type} • Nível {node.level}</p>
            </div>
            {node.is_critical && (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
          </div>

          {/* Status Info */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <JBadge 
              variant={
                node.health_status === 'operational' ? 'success' : 
                node.health_status === 'degraded' ? 'warning' : 
                node.health_status === 'down' ? 'danger' : 'secondary'
              }
              size="sm"
            >
              {ArchitectureService.getHealthLabel(node.health_status)}
            </JBadge>
            
            {node.config_payload?.file_path && (
              <code className="text-[10px] bg-gray-800 px-1.5 py-0.5 rounded text-blue-400 truncate max-w-[120px]">
                {node.config_payload.file_path}
              </code>
            )}
          </div>

          {/* Progress */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all"
                style={{ width: `${node.completion_score || 0}%`, backgroundColor: color }}
              />
            </div>
            <span className="text-xs text-gray-500">{node.completion_score || 0}%</span>
          </div>

          {/* Dependencies count */}
          {incomingEdges.length > 0 && (
            <div className="mt-2 flex items-center gap-1 text-xs text-gray-600">
              <Link2 className="w-3 h-3" />
              <span>{incomingEdges.length} dependências</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Edge/Connection Line Component
function EdgeLine({ edge, fromNode, toNode, isSelected, onSelect }) {
  if (!fromNode || !toNode) return null;

  const fromX = (fromNode.position_x || 100) + 240;
  const fromY = (fromNode.position_y || 100) + 60;
  const toX = (toNode.position_x || 100);
  const toY = (toNode.position_y || 100) + 60;

  const color = edge.is_active 
    ? (edge.criticality === 'critical' ? '#EF4444' : '#6B7280')
    : '#374151';

  return (
    <g onClick={() => onSelect(edge)} className="cursor-pointer">
      <line
        x1={fromX}
        y1={fromY}
        x2={toX}
        y2={toY}
        stroke={color}
        strokeWidth={edge.criticality === 'critical' ? 3 : 2}
        strokeDasharray={edge.is_active ? "0" : "5,5"}
        opacity={edge.is_active ? 1 : 0.5}
      />
      {/* Arrow */}
      <polygon
        points={`${toX},${toY} ${toX-10},${toY-5} ${toX-10},${toY+5}`}
        fill={color}
        opacity={edge.is_active ? 1 : 0.5}
      />
      {/* Label */}
      <text
        x={(fromX + toX) / 2}
        y={(fromY + toY) / 2 - 8}
        fill="#9CA3AF"
        fontSize="10"
        textAnchor="middle"
      >
        {edge.relation_type}
      </text>
    </g>
  );
}

// Node Detail Panel
function NodeDetailPanel({ node, edges, onClose, onUpdate, onDelete, onToggleEdge }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [configJson, setConfigJson] = useState('');

  const Icon = getIcon(node?.icon_key || ArchitectureService.getIconForType(node?.type));
  const color = node?.color_hex || ArchitectureService.getColorForType(node?.type);

  useEffect(() => {
    if (node) {
      setEditData({
        name: node.name || '',
        short_label: node.short_label || '',
        description_simple: node.description_simple || '',
        description_technical: node.description_technical || '',
        business_purpose: node.business_purpose || '',
        health_status: node.health_status || 'operational',
        status: node.status || 'active',
        is_critical: node.is_critical || false
      });
      setConfigJson(JSON.stringify(node.config_payload || {}, null, 2));
    }
  }, [node]);

  if (!node) return null;

  const nodeEdges = edges ? {
    incoming: edges.filter(e => e.to_node_id === node.id),
    outgoing: edges.filter(e => e.from_node_id === node.id)
  } : { incoming: [], outgoing: [] };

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
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="w-[420px] bg-gray-900 border-l border-gray-800 h-full overflow-y-auto"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl relative"
              style={{ backgroundColor: `${color}20` }}
            >
              <Icon className="w-6 h-6" style={{ color }} />
              <div 
                className={cn(
                  "absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-gray-900",
                  node.health_status === 'operational' && "bg-emerald-500",
                  node.health_status === 'degraded' && "bg-amber-500",
                  node.health_status === 'down' && "bg-red-500",
                  node.health_status === 'maintenance' && "bg-gray-500"
                )}
              />
            </div>
            <div>
              <h2 className="font-bold text-white">{node.name}</h2>
              <p className="text-sm text-gray-500">{node.type} • Nível {node.level}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex gap-2 mt-4">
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
          
          {/* Toggle Module Button */}
          {!isEditing && ArchitectureService.canDisableNode(node) && (
            <JButton 
              variant={node.health_status === 'operational' ? 'danger' : 'success'}
              size="sm"
              onClick={async () => {
                try {
                  if (node.health_status === 'operational') {
                    await onUpdate(node.id, { health_status: 'down' });
                    toast.success(`Módulo ${node.name} desabilitado`);
                  } else {
                    await onUpdate(node.id, { health_status: 'operational' });
                    toast.success(`Módulo ${node.name} habilitado`);
                  }
                } catch (err) {
                  toast.error(err.message);
                }
              }}
            >
              {node.health_status === 'operational' ? (
                <><PowerOff className="w-4 h-4 mr-1" /> Desligar</>
              ) : (
                <><Power className="w-4 h-4 mr-1" /> Ligar</>
              )}
            </JButton>
          )}
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Health Control */}
        <div className="bg-gray-800/50 rounded-xl p-4">
          <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            Controle de Saúde
          </h3>
          
          {isEditing ? (
            <Select 
              value={editData.health_status} 
              onValueChange={(v) => setEditData({ ...editData, health_status: v })}
            >
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="operational">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Operacional
                  </span>
                </SelectItem>
                <SelectItem value="degraded">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> Degradado
                  </span>
                </SelectItem>
                <SelectItem value="down">
                  <span className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-500" /> Offline
                  </span>
                </SelectItem>
                <SelectItem value="maintenance">
                  <span className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-gray-500" /> Manutenção
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <div className="flex items-center justify-between">
              <JBadge 
                variant={
                  node.health_status === 'operational' ? 'success' : 
                  node.health_status === 'degraded' ? 'warning' : 
                  node.health_status === 'down' ? 'danger' : 'secondary'
                }
              >
                {ArchitectureService.getHealthLabel(node.health_status)}
              </JBadge>
              
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Crítico</span>
                <div className={cn(
                  "w-3 h-3 rounded-full",
                  node.is_critical ? "bg-amber-500" : "bg-gray-600"
                )} />
              </div>
            </div>
          )}

          {isEditing && (
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Componente Crítico</span>
              <Switch
                checked={editData.is_critical}
                onCheckedChange={(v) => setEditData({ ...editData, is_critical: v })}
              />
            </div>
          )}
        </div>

        {/* Real Files */}
        {node.config_payload?.file_path && (
          <div>
            <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              Arquivo Real
            </h3>
            <code className="text-xs bg-gray-800 px-3 py-2 rounded-lg text-blue-400 block">
              {node.config_payload.file_path}
            </code>
          </div>
        )}

        {/* Config Payload (Controle Real) */}
        <div>
          <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
            <Settings className="w-4 h-4 text-purple-400" />
            Config Payload (Controle Real)
          </h3>
          {isEditing ? (
            <Textarea
              value={configJson}
              onChange={(e) => setConfigJson(e.target.value)}
              className="bg-gray-800 border-gray-700 font-mono text-xs"
              rows={10}
              placeholder='{"component_name": "...", "file_path": "...", "feature_flags": {}}'
            />
          ) : (
            <pre className="text-xs bg-gray-800 rounded-lg p-3 overflow-auto max-h-48 text-gray-300">
              {JSON.stringify(node.config_payload || {}, null, 2) || 'Sem configuração'}
            </pre>
          )}
        </div>

        {/* Dependencies (Conexões) */}
        <div>
          <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-cyan-400" />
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
                    "flex items-center justify-between p-2 rounded-lg border",
                    edge.is_active ? "bg-gray-800/50 border-gray-700" : "bg-red-500/10 border-red-500/30"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      edge.is_active ? "bg-emerald-500" : "bg-red-500"
                    )} />
                    <span className="text-xs text-gray-400">{edge.relation_type}</span>
                    {edge.criticality === 'critical' && (
                      <JBadge variant="danger" size="sm">Crítico</JBadge>
                    )}
                  </div>
                  <button
                    onClick={() => onToggleEdge(edge.id, !edge.is_active)}
                    className={cn(
                      "p-1.5 rounded transition-colors",
                      edge.is_active 
                        ? "hover:bg-red-500/20 text-gray-400 hover:text-red-400"
                        : "hover:bg-emerald-500/20 text-red-400 hover:text-emerald-400"
                    )}
                    title={edge.is_active ? "Desligar conexão" : "Ligar conexão"}
                  >
                    {edge.is_active ? <Unlink2 className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Descriptions */}
        <div>
          <h3 className="text-sm font-medium text-white mb-2">Descrição Simples</h3>
          {isEditing ? (
            <Textarea
              value={editData.description_simple}
              onChange={(e) => setEditData({ ...editData, description_simple: e.target.value })}
              className="bg-gray-800 border-gray-700 text-sm"
              rows={2}
            />
          ) : (
            <p className="text-sm text-gray-400 bg-gray-800/50 rounded-lg p-3">
              {node.description_simple || 'Sem descrição'}
            </p>
          )}
        </div>

        <div>
          <h3 className="text-sm font-medium text-white mb-2">Detalhes Técnicos</h3>
          {isEditing ? (
            <Textarea
              value={editData.description_technical}
              onChange={(e) => setEditData({ ...editData, description_technical: e.target.value })}
              className="bg-gray-800 border-gray-700 text-sm font-mono"
              rows={3}
            />
          ) : (
            <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3 whitespace-pre-wrap">
              {node.description_technical || 'Sem detalhes'}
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
            Arquivar Node
          </JButton>
        </div>
      </div>
    </motion.div>
  );
}

// Create Node Modal
function CreateNodeModal({ isOpen, onClose, parentNode, onCreated }) {
  const [data, setData] = useState({
    name: '',
    type: 'module',
    short_label: '',
    description_simple: '',
    is_critical: false
  });

  const handleCreate = async () => {
    if (!data.name) {
      toast.error('Nome é obrigatório');
      return;
    }

    const nodeData = {
      ...data,
      parent_id: parentNode?.id,
      level: parentNode ? (parentNode.level + 1) : 0,
      position_x: parentNode ? (parentNode.position_x + 300) : 100,
      position_y: parentNode ? parentNode.position_y : 100,
      config_payload: {
        file_path: '',
        component_name: '',
        feature_flags: {}
      }
    };

    await onCreated(nodeData);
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
                <SelectItem value="product">Produto</SelectItem>
                <SelectItem value="domain">Domínio</SelectItem>
                <SelectItem value="module">Módulo</SelectItem>
                <SelectItem value="submodule">Submódulo</SelectItem>
                <SelectItem value="entity">Entidade</SelectItem>
                <SelectItem value="ui_screen">Tela UI</SelectItem>
                <SelectItem value="ui_component">Componente UI</SelectItem>
                <SelectItem value="service">Serviço</SelectItem>
                <SelectItem value="api_endpoint">Endpoint API</SelectItem>
                <SelectItem value="integration">Integração</SelectItem>
                <SelectItem value="config">Configuração</SelectItem>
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

// Main Canvas Component
export default function ArchitectureCanvas() {
  const [scale, setScale] = useState(0.7);
  const [offset, setOffset] = useState({ x: 50, y: 50 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createParentNode, setCreateParentNode] = useState(null);
  const canvasRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: treeData, isLoading, refetch } = useQuery({
    queryKey: ['architecture-tree'],
    queryFn: () => ArchitectureService.getFullTree()
  });

  const createNodeMutation = useMutation({
    mutationFn: (data) => ArchitectureService.createNode(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-tree']);
      toast.success('Node criado!');
    }
  });

  const updateNodeMutation = useMutation({
    mutationFn: ({ id, data }) => ArchitectureService.updateNode(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-tree']);
      toast.success('Node atualizado!');
    }
  });

  const archiveNodeMutation = useMutation({
    mutationFn: (id) => ArchitectureService.archiveNode(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-tree']);
      setSelectedNode(null);
      toast.success('Node arquivado');
    }
  });

  const toggleEdgeMutation = useMutation({
    mutationFn: ({ id, isActive }) => ArchitectureService.toggleEdge(id, isActive),
    onSuccess: (_, { isActive }) => {
      queryClient.invalidateQueries(['architecture-tree']);
      toast.success(isActive ? 'Conexão ativada' : 'Conexão desligada - impacto propagado');
    }
  });

  const handleZoom = (delta) => {
    setScale(prev => Math.max(0.2, Math.min(2, prev + delta)));
  };

  const handleMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.classList.contains('canvas-bg')) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = useCallback((e) => {
    if (isPanning) {
      setOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  }, [isPanning, panStart]);

  const handleMouseUp = () => setIsPanning(false);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove]);

  const handleWheel = useCallback((e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      handleZoom(e.deltaY > 0 ? -0.1 : 0.1);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const allNodes = treeData?.nodes || [];
  const allEdges = treeData?.edges || [];
  const nodeMap = treeData?.nodeMap || {};

  // Stats
  const operationalCount = allNodes.filter(n => n.health_status === 'operational').length;
  const degradedCount = allNodes.filter(n => n.health_status === 'degraded').length;
  const downCount = allNodes.filter(n => n.health_status === 'down').length;

  return (
    <div className="flex h-full bg-gray-950">
      {/* Canvas */}
      <div 
        ref={canvasRef}
        className={cn(
          "flex-1 relative overflow-hidden",
          isPanning ? "cursor-grabbing" : "cursor-grab"
        )}
        onMouseDown={handleMouseDown}
      >
        {/* Grid Background */}
        <div 
          className="canvas-bg absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle, rgba(99, 102, 241, 0.15) 1px, transparent 1px)`,
            backgroundSize: `${24 * scale}px ${24 * scale}px`,
            backgroundPosition: `${offset.x}px ${offset.y}px`
          }}
        />

        {/* SVG for Edges */}
        <svg 
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '0 0'
          }}
        >
          {allEdges.map(edge => (
            <EdgeLine
              key={edge.id}
              edge={edge}
              fromNode={nodeMap[edge.from_node_id]}
              toNode={nodeMap[edge.to_node_id]}
              isSelected={false}
              onSelect={() => {}}
            />
          ))}
        </svg>

        {/* Nodes */}
        <div
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '0 0'
          }}
        >
          {allNodes.map((node) => (
            <ArchNode
              key={node.id}
              node={node}
              edges={allEdges}
              isSelected={selectedNode?.id === node.id}
              onSelect={setSelectedNode}
              scale={scale}
            />
          ))}
        </div>

        {/* Empty State */}
        {allNodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Layers className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Nenhum node na arquitetura</p>
              <JButton onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Criar Primeiro Node
              </JButton>
            </div>
          </div>
        )}

        {/* Health Stats */}
        <div className="absolute top-4 left-4 flex gap-2">
          <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg border border-gray-700 px-3 py-2 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span className="text-sm text-white font-medium">{operationalCount}</span>
          </div>
          <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg border border-gray-700 px-3 py-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span className="text-sm text-white font-medium">{degradedCount}</span>
          </div>
          <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg border border-gray-700 px-3 py-2 flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-sm text-white font-medium">{downCount}</span>
          </div>
        </div>

        {/* Toolbar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-700 p-2">
          <button onClick={() => handleZoom(-0.1)} className="p-2 hover:bg-gray-800 rounded-lg" title="Zoom out">
            <ZoomOut className="w-4 h-4 text-gray-400" />
          </button>
          <span className="text-xs text-gray-500 w-12 text-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => handleZoom(0.1)} className="p-2 hover:bg-gray-800 rounded-lg" title="Zoom in">
            <ZoomIn className="w-4 h-4 text-gray-400" />
          </button>
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button onClick={() => { setScale(0.7); setOffset({ x: 50, y: 50 }); }} className="p-2 hover:bg-gray-800 rounded-lg" title="Reset view">
            <Maximize2 className="w-4 h-4 text-gray-400" />
          </button>
          
          <button onClick={() => refetch()} className="p-2 hover:bg-gray-800 rounded-lg" title="Refresh">
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button 
            onClick={() => { setCreateParentNode(null); setShowCreateModal(true); }} 
            className="p-2 hover:bg-gray-800 rounded-lg"
            title="Adicionar node"
          >
            <Plus className="w-4 h-4 text-gray-400" />
          </button>
          
          <button 
            onClick={async () => {
              const data = await ArchitectureService.exportArchitecture();
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `architecture-${new Date().toISOString().split('T')[0]}.json`;
              a.click();
              toast.success('Arquitetura exportada!');
            }} 
            className="p-2 hover:bg-gray-800 rounded-lg"
            title="Exportar arquitetura"
          >
            <Download className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            edges={allEdges}
            onClose={() => setSelectedNode(null)}
            onUpdate={(id, data) => updateNodeMutation.mutate({ id, data })}
            onDelete={(id) => archiveNodeMutation.mutate(id)}
            onToggleEdge={(id, isActive) => toggleEdgeMutation.mutate({ id, isActive })}
          />
        )}
      </AnimatePresence>

      {/* Create Modal */}
      <CreateNodeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        parentNode={createParentNode}
        onCreated={(data) => createNodeMutation.mutate(data)}
      />
    </div>
  );
}