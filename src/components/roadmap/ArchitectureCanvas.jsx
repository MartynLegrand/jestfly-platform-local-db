import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ZoomIn, ZoomOut, Maximize2, Plus, Eye, EyeOff,
  Layers, Package, Database, Code2, Monitor, Server, Plug, Shield,
  Settings, FileText, Clock, Box, ChevronRight, X, Edit2, Trash2,
  Loader2, FolderKanban, Component, Table2, LayoutGrid
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ArchitectureService from './ArchitectureService';

// Icon mapping
const iconMap = {
  Layers, Package, Database, Code2, Monitor, Server, Plug, Shield,
  Settings, FileText, Clock, Box, FolderKanban, Component, Table2, LayoutGrid, Eye
};

const getIcon = (iconKey) => iconMap[iconKey] || Box;

const levelLabels = {
  0: 'Produto',
  1: 'Domínio',
  2: 'Módulo',
  3: 'Submódulo',
  4: 'Recurso'
};

const typeLabels = {
  product: 'Produto',
  domain: 'Domínio',
  module: 'Módulo',
  submodule: 'Submódulo',
  entity: 'Entidade',
  db_table: 'Tabela DB',
  db_view: 'View DB',
  api_endpoint: 'Endpoint API',
  service: 'Serviço',
  job: 'Job/Worker',
  ui_screen: 'Tela',
  ui_component: 'Componente UI',
  integration: 'Integração',
  config: 'Configuração',
  log_stream: 'Logs',
  security_policy: 'Segurança',
  other: 'Outro'
};

// Node component
function ArchNode({ node, isSelected, onSelect, scale, isSimplified }) {
  const Icon = getIcon(node.icon_key || ArchitectureService.getIconForType(node.type));
  const color = node.color_hex || ArchitectureService.getColorForType(node.type);
  const statusLabel = ArchitectureService.getStatusLabel(node.status);

  if (isSimplified && node.level > 2) return null;

  return (
    <motion.div
      layoutId={`node-${node.id}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      onClick={() => onSelect(node)}
      className={cn(
        "absolute cursor-pointer transition-all",
        isSelected && "z-50"
      )}
      style={{
        left: node.x || 100 + (node.level * 50),
        top: node.y || 100 + (node.sort_order * 100),
        width: 220,
      }}
    >
      <div className={cn(
        "rounded-xl border-2 bg-gray-900/95 backdrop-blur-sm p-4 transition-all",
        isSelected 
          ? "border-primary shadow-lg shadow-primary/20" 
          : "border-gray-700 hover:border-gray-600"
      )}>
        {/* Header */}
        <div className="flex items-start gap-3">
          <div 
            className="p-2 rounded-lg shrink-0"
            style={{ backgroundColor: `${color}20`, borderColor: `${color}40`, borderWidth: 1 }}
          >
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-white text-sm truncate">{node.short_label || node.name}</p>
            <p className="text-xs text-gray-500">{typeLabels[node.type]}</p>
          </div>
        </div>

        {/* Status & Progress */}
        <div className="mt-3 flex items-center gap-2">
          <JBadge 
            variant={node.status === 'active' ? 'success' : node.status === 'in_development' ? 'warning' : 'secondary'}
            size="sm"
          >
            {statusLabel}
          </JBadge>
          <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full rounded-full transition-all"
              style={{ width: `${node.completion_score || 0}%`, backgroundColor: color }}
            />
          </div>
          <span className="text-xs text-gray-500">{node.completion_score || 0}%</span>
        </div>

        {/* Risk indicator */}
        {node.risk_level && node.risk_level !== 'low' && (
          <div className={cn(
            "mt-2 text-xs px-2 py-1 rounded",
            node.risk_level === 'critical' ? "bg-red-500/20 text-red-400" :
            node.risk_level === 'high' ? "bg-amber-500/20 text-amber-400" :
            "bg-yellow-500/20 text-yellow-400"
          )}>
            Risco: {node.risk_level}
          </div>
        )}
      </div>

      {/* Connection line to parent */}
      {node.parent_id && (
        <div 
          className="absolute w-px bg-gray-700"
          style={{ left: -20, top: '50%', height: 40 }}
        />
      )}
    </motion.div>
  );
}

// Node detail panel
function NodeDetailPanel({ node, onClose, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: node?.name || '',
    short_label: node?.short_label || '',
    description_simple: node?.description_simple || '',
    description_technical: node?.description_technical || '',
    business_purpose: node?.business_purpose || '',
    status: node?.status || 'active',
    type: node?.type || 'module'
  });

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
        status: node.status || 'active',
        type: node.type || 'module'
      });
    }
  }, [node]);

  if (!node) return null;

  const handleSave = async () => {
    await onUpdate(node.id, editData);
    setIsEditing(false);
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="w-96 bg-gray-900 border-l border-gray-800 h-full overflow-y-auto"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl"
              style={{ backgroundColor: `${color}20` }}
            >
              <Icon className="w-6 h-6" style={{ color }} />
            </div>
            <div>
              <h2 className="font-bold text-white">{node.name}</h2>
              <p className="text-sm text-gray-500">{typeLabels[node.type]} • Nível {node.level}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex gap-2 mt-4">
          <JButton 
            variant="ghost" 
            size="sm" 
            onClick={() => setIsEditing(!isEditing)}
          >
            <Edit2 className="w-4 h-4 mr-1" />
            {isEditing ? 'Cancelar' : 'Editar'}
          </JButton>
          <JButton 
            variant="danger" 
            size="sm"
            onClick={() => onDelete(node.id)}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Arquivar
          </JButton>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Status & Progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Status</span>
            {isEditing ? (
              <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
                <SelectTrigger className="w-40 h-8 bg-gray-800 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="idea">Ideia</SelectItem>
                  <SelectItem value="planned">Planejado</SelectItem>
                  <SelectItem value="in_development">Em Desenvolvimento</SelectItem>
                  <SelectItem value="testing">Em Teste</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="deprecated">Depreciado</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <JBadge variant={node.status === 'active' ? 'success' : 'secondary'}>
                {ArchitectureService.getStatusLabel(node.status)}
              </JBadge>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-400">Progresso</span>
              <span className="text-sm font-medium text-white">{node.completion_score || 0}%</span>
            </div>
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all"
                style={{ width: `${node.completion_score || 0}%`, backgroundColor: color }}
              />
            </div>
          </div>
        </div>

        {/* Simple Description (for non-technical users) */}
        <div>
          <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-400" />
            Explicação Simples
          </h3>
          {isEditing ? (
            <Textarea
              value={editData.description_simple}
              onChange={(e) => setEditData({ ...editData, description_simple: e.target.value })}
              className="bg-gray-800 border-gray-700 text-sm"
              rows={3}
              placeholder="Explique o que isso faz de forma simples..."
            />
          ) : (
            <p className="text-sm text-gray-400 bg-gray-800/50 rounded-lg p-3">
              {node.description_simple || 'Sem descrição ainda'}
            </p>
          )}
        </div>

        {/* Business Purpose */}
        <div>
          <h3 className="text-sm font-medium text-white mb-2">Para que serve no negócio?</h3>
          {isEditing ? (
            <Textarea
              value={editData.business_purpose}
              onChange={(e) => setEditData({ ...editData, business_purpose: e.target.value })}
              className="bg-gray-800 border-gray-700 text-sm"
              rows={2}
              placeholder="Qual o benefício disso para o negócio..."
            />
          ) : (
            <p className="text-sm text-gray-400 bg-gray-800/50 rounded-lg p-3">
              {node.business_purpose || 'Não definido'}
            </p>
          )}
        </div>

        {/* Technical Description */}
        <div>
          <h3 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
            <Code2 className="w-4 h-4 text-emerald-400" />
            Detalhes Técnicos
          </h3>
          {isEditing ? (
            <Textarea
              value={editData.description_technical}
              onChange={(e) => setEditData({ ...editData, description_technical: e.target.value })}
              className="bg-gray-800 border-gray-700 text-sm font-mono"
              rows={4}
              placeholder="Detalhes técnicos, patterns, contratos..."
            />
          ) : (
            <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">
              {node.description_technical || 'Sem detalhes técnicos'}
            </pre>
          )}
        </div>

        {/* Files */}
        {node.files?.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-white mb-2">Arquivos Relacionados</h3>
            <div className="space-y-1">
              {node.files.map((file, i) => (
                <div key={i} className="flex items-center gap-2 text-xs bg-gray-800/50 rounded px-2 py-1.5">
                  <FileText className="w-3 h-3 text-blue-400" />
                  <code className="flex-1 text-blue-300">{file.file_path}</code>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Save Button */}
        {isEditing && (
          <JButton className="w-full" onClick={handleSave}>
            Salvar Alterações
          </JButton>
        )}
      </div>
    </motion.div>
  );
}

// Main Canvas Component
export default function ArchitectureCanvas() {
  const [scale, setScale] = useState(0.8);
  const [offset, setOffset] = useState({ x: 50, y: 50 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [isSimplified, setIsSimplified] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const canvasRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: treeData, isLoading } = useQuery({
    queryKey: ['architecture-tree'],
    queryFn: () => ArchitectureService.getFullTree()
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

  const handleZoom = (delta) => {
    setScale(prev => Math.max(0.3, Math.min(2, prev + delta)));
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

  // Auto-layout nodes
  const getNodePosition = (node, index, siblings) => {
    const baseX = 100 + (node.level * 280);
    const baseY = 100 + (index * 140);
    return { x: baseX, y: baseY };
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const allNodes = treeData?.nodes || [];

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

        {/* Nodes */}
        <div
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '0 0'
          }}
        >
          {allNodes.map((node, i) => {
            const pos = getNodePosition(node, i, allNodes.filter(n => n.parent_id === node.parent_id));
            const positionedNode = { ...node, x: pos.x, y: pos.y };
            return (
              <ArchNode
                key={node.id}
                node={positionedNode}
                isSelected={selectedNode?.id === node.id}
                onSelect={setSelectedNode}
                scale={scale}
                isSimplified={isSimplified}
              />
            );
          })}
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

        {/* Toolbar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-700 p-2">
          <button onClick={() => handleZoom(-0.1)} className="p-2 hover:bg-gray-800 rounded-lg">
            <ZoomOut className="w-4 h-4 text-gray-400" />
          </button>
          <span className="text-xs text-gray-500 w-12 text-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => handleZoom(0.1)} className="p-2 hover:bg-gray-800 rounded-lg">
            <ZoomIn className="w-4 h-4 text-gray-400" />
          </button>
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button onClick={() => { setScale(1); setOffset({ x: 50, y: 50 }); }} className="p-2 hover:bg-gray-800 rounded-lg">
            <Maximize2 className="w-4 h-4 text-gray-400" />
          </button>
          
          <button 
            onClick={() => setIsSimplified(!isSimplified)} 
            className={cn("p-2 rounded-lg", isSimplified ? "bg-primary text-white" : "hover:bg-gray-800")}
          >
            {isSimplified ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
          </button>
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button 
            onClick={() => setShowCreateModal(true)} 
            className="p-2 hover:bg-gray-800 rounded-lg"
          >
            <Plus className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Level Legend */}
        <div className="absolute top-4 left-4 bg-gray-900/90 backdrop-blur-sm rounded-lg border border-gray-700 p-3">
          <p className="text-xs text-gray-500 mb-2">Níveis</p>
          <div className="space-y-1">
            {[0, 1, 2, 3, 4].map(level => (
              <div key={level} className={cn(
                "flex items-center gap-2 text-xs",
                isSimplified && level > 2 ? "opacity-30" : ""
              )}>
                <div className="w-2 h-2 rounded-full bg-primary" style={{ opacity: 1 - level * 0.15 }} />
                <span className="text-gray-400">{levelLabels[level]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
            onUpdate={(id, data) => updateNodeMutation.mutate({ id, data })}
            onDelete={(id) => archiveNodeMutation.mutate(id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}