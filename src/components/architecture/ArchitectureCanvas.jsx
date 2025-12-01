import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { 
  Plus, ZoomIn, ZoomOut, Maximize2, Filter, Layers, Eye, EyeOff,
  Search, RefreshCw, Download, Settings, Grid3X3
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { architectureService, NODE_TYPE_CONFIG, STATUS_CONFIG, RELATION_CONFIG } from './ArchitectureService';
import ArchitectureNodeCard from './ArchitectureNodeCard';
import ArchitectureNodeDetail from './ArchitectureNodeDetail';

/**
 * ArchitectureCanvas - Canvas visual principal do grafo de arquitetura
 */
export default function ArchitectureCanvas({ onNodeSelect }) {
  const queryClient = useQueryClient();
  const canvasRef = useRef(null);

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
  const [expandedNodes, setExpandedNodes] = useState(new Set());

  // Filters
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSimplified, setShowSimplified] = useState(false);

  // Fetch data
  const { data: nodes = [], isLoading, refetch } = useQuery({
    queryKey: ['architecture-nodes'],
    queryFn: () => architectureService.listNodes(),
  });

  const { data: edges = [] } = useQuery({
    queryKey: ['architecture-edges'],
    queryFn: () => architectureService.listEdges(),
  });

  const { data: stats } = useQuery({
    queryKey: ['architecture-stats'],
    queryFn: () => architectureService.getArchitectureStats(),
  });

  // Filter nodes
  const filteredNodes = nodes.filter(node => {
    if (filterType !== 'all' && node.node_type !== filterType) return false;
    if (filterStatus !== 'all' && node.status !== filterStatus) return false;
    if (filterLevel !== 'all' && node.level !== parseInt(filterLevel)) return false;
    if (showSimplified && node.level > 2) return false;
    if (searchQuery && !node.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Build hierarchy map
  const childrenMap = nodes.reduce((acc, node) => {
    if (node.parent_id) {
      if (!acc[node.parent_id]) acc[node.parent_id] = [];
      acc[node.parent_id].push(node.id);
    }
    return acc;
  }, {});

  // Update position mutation
  const updatePositionMutation = useMutation({
    mutationFn: ({ id, x, y }) => base44.entities.ArchitectureNode.update(id, { position_x: x, position_y: y }),
    onSuccess: () => queryClient.invalidateQueries(['architecture-nodes'])
  });

  // Create edge mutation
  const createEdgeMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return architectureService.createEdge(data, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-edges']);
      toast.success('Conexao criada');
    }
  });

  // Handlers
  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.closest('svg')) {
      setSelectedNode(null);
      setIsPanning(true);
      setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingNode) {
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      // Update local position immediately for smooth dragging
      const nodeEl = document.querySelector(`[data-node-id="${draggingNode}"]`);
      if (nodeEl) {
        nodeEl.style.left = `${x}px`;
        nodeEl.style.top = `${y}px`;
      }
    }

    if (isPanning) {
      setOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }

    if (connecting) {
      setTempConnection({
        x: (e.clientX - rect.left - offset.x) / scale,
        y: (e.clientY - rect.top - offset.y) / scale
      });
    }
  }, [draggingNode, isPanning, panStart, connecting, offset, scale, dragOffset]);

  const handleMouseUp = useCallback((e) => {
    if (draggingNode) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const x = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const y = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      updatePositionMutation.mutate({ id: draggingNode, x, y });
    }

    if (connecting && tempConnection) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offset.x) / scale;
      const mouseY = (e.clientY - rect.top - offset.y) / scale;

      // Find target node
      const targetNode = filteredNodes.find(n => {
        const nodeX = n.position_x || 0;
        const nodeY = n.position_y || 0;
        return mouseX >= nodeX && mouseX <= nodeX + 240 && mouseY >= nodeY && mouseY <= nodeY + 100;
      });

      if (targetNode && targetNode.id !== connecting.id) {
        createEdgeMutation.mutate({
          from_node_id: connecting.id,
          to_node_id: targetNode.id,
          relation_type: 'DEPENDE_DE',
          is_directional: true
        });
      }
    }

    setDraggingNode(null);
    setIsPanning(false);
    setConnecting(null);
    setTempConnection(null);
  }, [draggingNode, connecting, tempConnection, filteredNodes, offset, scale, dragOffset]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Zoom
  const handleZoom = (dir) => setScale(prev => Math.max(0.3, Math.min(2, prev + dir * 0.1)));

  const handleWheel = useCallback((e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setScale(prev => Math.max(0.3, Math.min(2, prev + (e.deltaY > 0 ? -0.1 : 0.1))));
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  // Auto-layout
  const autoLayout = () => {
    const levelGroups = {};
    filteredNodes.forEach(node => {
      const level = node.level || 0;
      if (!levelGroups[level]) levelGroups[level] = [];
      levelGroups[level].push(node);
    });

    const spacing = { x: 300, y: 150 };
    Object.entries(levelGroups).forEach(([level, levelNodes]) => {
      levelNodes.forEach((node, idx) => {
        const x = idx * spacing.x;
        const y = parseInt(level) * spacing.y;
        updatePositionMutation.mutate({ id: node.id, x, y });
      });
    });

    toast.success('Layout reorganizado');
  };

  // Toggle expand
  const toggleExpand = (nodeId) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  // Get node center for edges
  const getNodeCenter = (nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    return {
      x: (node.position_x || 0) + 120,
      y: (node.position_y || 0) + 50
    };
  };

  // Render edge
  const renderEdge = (edge) => {
    const from = getNodeCenter(edge.from_node_id);
    const to = getNodeCenter(edge.to_node_id);
    const config = RELATION_CONFIG[edge.relation_type] || RELATION_CONFIG.OUTRO;

    const dx = to.x - from.x;
    const cpOffset = Math.min(Math.abs(dx) * 0.5, 100);
    const path = `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y}, ${to.x - cpOffset} ${to.y}, ${to.x} ${to.y}`;

    return (
      <g key={edge.id}>
        <path
          d={path}
          fill="none"
          stroke={config.color}
          strokeWidth={2}
          strokeDasharray={config.style === 'dashed' ? '8,4' : config.style === 'dotted' ? '2,2' : 'none'}
          opacity={0.6}
        />
        {edge.is_directional && (
          <circle r="4" fill={config.color}>
            <animateMotion dur="3s" repeatCount="indefinite" path={path} />
          </circle>
        )}
      </g>
    );
  };

  return (
    <div className="flex h-full w-full bg-gray-950 overflow-hidden">
      {/* Main Canvas */}
      <div className="flex-1 flex flex-col relative">
        {/* Toolbar */}
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-4">
          {/* Left: Search & Filters */}
          <div className="flex items-center gap-2 bg-gray-900/90 backdrop-blur-sm rounded-xl p-2 border border-gray-800">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar..."
                className="pl-8 w-48 h-8 text-sm bg-gray-800 border-gray-700"
              />
            </div>

            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-32 h-8 text-xs bg-gray-800 border-gray-700">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Tipos</SelectItem>
                {Object.entries(NODE_TYPE_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-32 h-8 text-xs bg-gray-800 border-gray-700">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Status</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterLevel} onValueChange={setFilterLevel}>
              <SelectTrigger className="w-28 h-8 text-xs bg-gray-800 border-gray-700">
                <SelectValue placeholder="Nivel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Niveis</SelectItem>
                <SelectItem value="0">Nivel 0 - Produto</SelectItem>
                <SelectItem value="1">Nivel 1 - Dominio</SelectItem>
                <SelectItem value="2">Nivel 2 - Modulo</SelectItem>
                <SelectItem value="3">Nivel 3 - Submodulo</SelectItem>
                <SelectItem value="4">Nivel 4 - Recurso</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 bg-gray-900/90 backdrop-blur-sm rounded-xl p-2 border border-gray-800">
            <div className="flex items-center gap-1.5 mr-2">
              <span className="text-xs text-gray-500">Simplificado</span>
              <Switch checked={showSimplified} onCheckedChange={setShowSimplified} />
            </div>

            <div className="w-px h-6 bg-gray-700" />

            <JButton variant="ghost" size="sm" onClick={() => handleZoom(-0.1)}>
              <ZoomOut className="w-4 h-4" />
            </JButton>
            <span className="text-xs text-gray-500 w-12 text-center">{Math.round(scale * 100)}%</span>
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(0.1)}>
              <ZoomIn className="w-4 h-4" />
            </JButton>

            <div className="w-px h-6 bg-gray-700" />

            <JButton variant="ghost" size="sm" onClick={autoLayout} title="Auto Layout">
              <Grid3X3 className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={() => { setScale(1); setOffset({ x: 100, y: 100 }); }} title="Reset View">
              <Maximize2 className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={() => refetch()} title="Atualizar">
              <RefreshCw className="w-4 h-4" />
            </JButton>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 text-xs text-gray-500 bg-gray-900/90 backdrop-blur-sm px-3 py-2 rounded-lg border border-gray-800">
          <span>{stats?.totalNodes || 0} nodes</span>
          <span className="w-px h-3 bg-gray-700" />
          <span>{stats?.totalEdges || 0} conexoes</span>
          <span className="w-px h-3 bg-gray-700" />
          <span className="text-emerald-400">{stats?.averageCompletion || 0}% completo</span>
        </div>

        {/* Canvas */}
        <div
          ref={canvasRef}
          className="flex-1 relative cursor-grab active:cursor-grabbing overflow-hidden"
          onMouseDown={handleCanvasMouseDown}
        >
          {/* Grid */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle, rgba(99, 102, 241, 0.15) 1px, transparent 1px)`,
              backgroundSize: `${24 * scale}px ${24 * scale}px`,
              backgroundPosition: `${offset.x}px ${offset.y}px`
            }}
          />

          {/* Edges SVG */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}
          >
            {edges.map(edge => renderEdge(edge))}
            {/* Temp connection line */}
            {connecting && tempConnection && (
              <line
                x1={getNodeCenter(connecting.id).x}
                y1={getNodeCenter(connecting.id).y}
                x2={tempConnection.x}
                y2={tempConnection.y}
                stroke="rgba(99, 102, 241, 0.5)"
                strokeWidth={2}
                strokeDasharray="8,4"
              />
            )}
          </svg>

          {/* Nodes */}
          <div
            className="absolute inset-0"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}
          >
            {filteredNodes.map(node => (
              <div
                key={node.id}
                data-node-id={node.id}
                className="absolute"
                style={{ left: node.position_x || 0, top: node.position_y || 0 }}
              >
                <ArchitectureNodeCard
                  node={node}
                  isSelected={selectedNode?.id === node.id}
                  isExpanded={expandedNodes.has(node.id)}
                  hasChildren={(childrenMap[node.id] || []).length > 0}
                  onSelect={(n) => { setSelectedNode(n); onNodeSelect?.(n); }}
                  onExpand={toggleExpand}
                  onDragStart={(e, id) => {
                    const n = nodes.find(x => x.id === id);
                    if (!n) return;
                    setDraggingNode(id);
                    const rect = canvasRef.current.getBoundingClientRect();
                    setDragOffset({
                      x: (e.clientX - rect.left - offset.x) / scale - (n.position_x || 0),
                      y: (e.clientY - rect.top - offset.y) / scale - (n.position_y || 0)
                    });
                  }}
                  onConnectionStart={(e, id) => {
                    e.stopPropagation();
                    setConnecting({ id });
                    setTempConnection(getNodeCenter(id));
                  }}
                />
              </div>
            ))}
          </div>

          {/* Empty State */}
          {!isLoading && filteredNodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Layers className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum node encontrado</p>
                <p className="text-xs text-gray-600 mt-1">Ajuste os filtros ou crie um novo node</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedNode && (
          <ArchitectureNodeDetail
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
            onUpdate={() => queryClient.invalidateQueries(['architecture-nodes'])}
            onNavigateToNode={(n) => {
              setSelectedNode(n);
              // Center on node
              setOffset({
                x: -(n.position_x || 0) * scale + 400,
                y: -(n.position_y || 0) * scale + 300
              });
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}