import React, { useState, useCallback, useEffect, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link2, X, ArrowRight, Zap, Database, Code2, Eye } from 'lucide-react';
import { cn } from "@/lib/utils";

// Relation type suggestions based on node types
const RELATION_SUGGESTIONS = {
  'api_endpoint->entity': 'persists_data_in',
  'api_endpoint->service': 'api_call',
  'service->entity': 'persists_data_in',
  'service->service': 'api_call',
  'ui_component->entity': 'data_flow',
  'ui_component->service': 'api_call',
  'ui_component->ui_component': 'renders',
  'ui_screen->ui_component': 'renders',
  'ui_screen->entity': 'data_flow',
  'module->entity': 'data_flow',
  'module->service': 'hard_dependency',
  'integration->service': 'api_call',
  'config->module': 'config_source',
  'default': 'hard_dependency'
};

// Get suggested relation type
const getSuggestedRelation = (fromType, toType) => {
  const key = `${fromType}->${toType}`;
  return RELATION_SUGGESTIONS[key] || RELATION_SUGGESTIONS.default;
};

// Draw Edge Preview Line
export const DrawEdgeLine = memo(function DrawEdgeLine({ 
  startPos, 
  endPos, 
  isValid,
  scale 
}) {
  if (!startPos || !endPos) return null;

  const dx = endPos.x - startPos.x;
  const dy = endPos.y - startPos.y;
  const cpOffset = Math.min(Math.abs(dx) * 0.4, 80);

  const path = `M ${startPos.x} ${startPos.y} C ${startPos.x + cpOffset} ${startPos.y}, ${endPos.x - cpOffset} ${endPos.y}, ${endPos.x} ${endPos.y}`;

  return (
    <g className="pointer-events-none">
      {/* Glow */}
      <path
        d={path}
        fill="none"
        stroke={isValid ? '#22C55E' : '#6366F1'}
        strokeWidth={8}
        opacity={0.2}
        strokeLinecap="round"
      />
      
      {/* Main line */}
      <path
        d={path}
        fill="none"
        stroke={isValid ? '#22C55E' : '#6366F1'}
        strokeWidth={3}
        strokeDasharray="8,4"
        opacity={0.8}
        strokeLinecap="round"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="24"
          to="0"
          dur="0.5s"
          repeatCount="indefinite"
        />
      </path>

      {/* Start circle */}
      <circle
        cx={startPos.x}
        cy={startPos.y}
        r={8}
        fill={isValid ? '#22C55E' : '#6366F1'}
        opacity={0.9}
      >
        <animate
          attributeName="r"
          values="6;10;6"
          dur="1s"
          repeatCount="indefinite"
        />
      </circle>

      {/* End circle/arrow */}
      <circle
        cx={endPos.x}
        cy={endPos.y}
        r={isValid ? 12 : 6}
        fill={isValid ? '#22C55E' : '#6366F1'}
        opacity={isValid ? 0.9 : 0.5}
      />
      
      {isValid && (
        <text
          x={endPos.x}
          y={endPos.y + 4}
          textAnchor="middle"
          className="text-xs fill-white font-bold"
        >
          ✓
        </text>
      )}
    </g>
  );
});

// Node highlight for draw mode
export const NodeHighlight = memo(function NodeHighlight({ 
  node, 
  isSource, 
  isTarget, 
  isHovered 
}) {
  const x = node.position_x || 0;
  const y = node.position_y || 0;

  if (!isSource && !isTarget && !isHovered) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "absolute pointer-events-none rounded-xl",
        isSource && "ring-4 ring-primary ring-offset-2 ring-offset-gray-950",
        isTarget && "ring-4 ring-emerald-500 ring-offset-2 ring-offset-gray-950",
        isHovered && !isSource && !isTarget && "ring-2 ring-blue-400"
      )}
      style={{
        left: x - 4,
        top: y - 4,
        width: 208,
        height: 90
      }}
    />
  );
});

// Quick Edge Creator Panel
export function QuickEdgePanel({ 
  fromNode, 
  toNode, 
  onConfirm, 
  onCancel,
  position 
}) {
  const [relationType, setRelationType] = useState(
    getSuggestedRelation(fromNode?.type, toNode?.type)
  );
  const [criticality, setCriticality] = useState('medium');

  const relationTypes = [
    { id: 'hard_dependency', label: 'Dependência', icon: Link2 },
    { id: 'data_flow', label: 'Fluxo de Dados', icon: Database },
    { id: 'api_call', label: 'Chamada API', icon: Code2 },
    { id: 'renders', label: 'Renderiza', icon: Eye },
    { id: 'event_trigger', label: 'Evento', icon: Zap }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="absolute z-50 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl p-4 w-72"
      style={{ left: position?.x || 0, top: position?.y || 0 }}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-white text-sm">Nova Conexão</h4>
        <button onClick={onCancel} className="text-gray-500 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Connection preview */}
      <div className="flex items-center gap-2 mb-4 p-2 bg-gray-800 rounded-lg">
        <div className="flex-1 text-xs text-white truncate">{fromNode?.short_label || fromNode?.name}</div>
        <ArrowRight className="w-4 h-4 text-primary" />
        <div className="flex-1 text-xs text-white truncate text-right">{toNode?.short_label || toNode?.name}</div>
      </div>

      {/* Relation type */}
      <div className="mb-3">
        <label className="text-xs text-gray-400 mb-1.5 block">Tipo de Relação</label>
        <div className="grid grid-cols-2 gap-1.5">
          {relationTypes.map(rt => (
            <button
              key={rt.id}
              onClick={() => setRelationType(rt.id)}
              className={cn(
                "flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-all",
                relationType === rt.id
                  ? "bg-primary text-white"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700"
              )}
            >
              <rt.icon className="w-3 h-3" />
              {rt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Criticality */}
      <div className="mb-4">
        <label className="text-xs text-gray-400 mb-1.5 block">Criticidade</label>
        <div className="flex gap-1.5">
          {['low', 'medium', 'high', 'critical'].map(c => (
            <button
              key={c}
              onClick={() => setCriticality(c)}
              className={cn(
                "flex-1 py-1.5 rounded-lg text-xs capitalize transition-all",
                criticality === c
                  ? c === 'critical' ? "bg-red-500 text-white"
                    : c === 'high' ? "bg-orange-500 text-white"
                    : c === 'medium' ? "bg-blue-500 text-white"
                    : "bg-gray-500 text-white"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700"
              )}
            >
              {c === 'low' ? 'Baixa' : c === 'medium' ? 'Média' : c === 'high' ? 'Alta' : 'Crítica'}
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 py-2 rounded-lg bg-gray-800 text-gray-300 text-sm hover:bg-gray-700"
        >
          Cancelar
        </button>
        <button
          onClick={() => onConfirm({ 
            from_node_id: fromNode.id, 
            to_node_id: toNode.id,
            relation_type: relationType,
            criticality,
            is_active: true,
            status: 'active'
          })}
          className="flex-1 py-2 rounded-lg bg-primary text-white text-sm hover:bg-primary/90 flex items-center justify-center gap-1.5"
        >
          <Link2 className="w-4 h-4" />
          Conectar
        </button>
      </div>
    </motion.div>
  );
}

// Custom hook for draw edge mode
export function useDrawEdgeMode({ 
  nodes, 
  canvasRef, 
  scale, 
  offset, 
  onCreateEdge 
}) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [sourceNode, setSourceNode] = useState(null);
  const [targetNode, setTargetNode] = useState(null);
  const [mousePos, setMousePos] = useState(null);
  const [showQuickPanel, setShowQuickPanel] = useState(false);

  // Start drawing from a node
  const startDrawing = useCallback((node, e) => {
    setIsDrawing(true);
    setSourceNode(node);
    setTargetNode(null);
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setMousePos({
        x: (e.clientX - rect.left - offset.x) / scale,
        y: (e.clientY - rect.top - offset.y) / scale
      });
    }
  }, [canvasRef, offset, scale]);

  // Handle mouse move while drawing
  const handleMouseMove = useCallback((e) => {
    if (!isDrawing || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    setMousePos({ x, y });

    // Check if hovering over a valid target node
    const hoveredNode = nodes.find(node => {
      if (node.id === sourceNode?.id) return false;
      const nx = node.position_x || 0;
      const ny = node.position_y || 0;
      return x >= nx && x <= nx + 200 && y >= ny && y <= ny + 80;
    });

    setTargetNode(hoveredNode || null);
  }, [isDrawing, canvasRef, offset, scale, nodes, sourceNode]);

  // End drawing
  const endDrawing = useCallback(() => {
    if (isDrawing && sourceNode && targetNode) {
      // Show quick panel for confirmation
      setShowQuickPanel(true);
    } else {
      cancelDrawing();
    }
  }, [isDrawing, sourceNode, targetNode]);

  // Cancel drawing
  const cancelDrawing = useCallback(() => {
    setIsDrawing(false);
    setSourceNode(null);
    setTargetNode(null);
    setMousePos(null);
    setShowQuickPanel(false);
  }, []);

  // Confirm edge creation
  const confirmEdge = useCallback(async (edgeData) => {
    await onCreateEdge(edgeData);
    cancelDrawing();
  }, [onCreateEdge, cancelDrawing]);

  // Calculate line positions
  const getLinePositions = useCallback(() => {
    if (!sourceNode || !mousePos) return null;

    const startPos = {
      x: (sourceNode.position_x || 0) + 200, // Right side of node
      y: (sourceNode.position_y || 0) + 40   // Middle of node
    };

    const endPos = targetNode
      ? { x: targetNode.position_x || 0, y: (targetNode.position_y || 0) + 40 }
      : mousePos;

    return { startPos, endPos };
  }, [sourceNode, targetNode, mousePos]);

  // Set up global mouse events
  useEffect(() => {
    if (isDrawing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', endDrawing);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', endDrawing);
      };
    }
  }, [isDrawing, handleMouseMove, endDrawing]);

  return {
    isDrawing,
    sourceNode,
    targetNode,
    showQuickPanel,
    linePositions: getLinePositions(),
    startDrawing,
    cancelDrawing,
    confirmEdge,
    setShowQuickPanel
  };
}

// Edge routing to avoid overlapping nodes
export function calculateRoutedPath(from, to, nodes, edges) {
  const obstacles = nodes.map(n => ({
    x: n.position_x || 0,
    y: n.position_y || 0,
    width: 200,
    height: 80,
    id: n.id
  }));

  // Simple obstacle avoidance
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;

  // Check if direct path intersects any obstacle
  const intersectsObstacle = obstacles.some(obs => {
    // Skip source and target nodes
    if (obs.x === from.x - 200 || obs.x === to.x) return false;
    
    // Simple bounding box check
    const lineMinX = Math.min(from.x, to.x);
    const lineMaxX = Math.max(from.x, to.x);
    const lineMinY = Math.min(from.y, to.y) - 20;
    const lineMaxY = Math.max(from.y, to.y) + 20;

    return (
      obs.x < lineMaxX &&
      obs.x + obs.width > lineMinX &&
      obs.y < lineMaxY &&
      obs.y + obs.height > lineMinY
    );
  });

  if (!intersectsObstacle) {
    // Direct curved path
    const cpOffset = Math.min(Math.abs(dx) * 0.4, 80);
    return `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y}, ${to.x - cpOffset} ${to.y}, ${to.x} ${to.y}`;
  }

  // Route around obstacle
  const avoidY = dy > 0 
    ? Math.max(from.y, to.y) + 60  // Go below
    : Math.min(from.y, to.y) - 60; // Go above

  return `M ${from.x} ${from.y} Q ${midX} ${avoidY}, ${to.x} ${to.y}`;
}

export default {
  DrawEdgeLine,
  NodeHighlight,
  QuickEdgePanel,
  useDrawEdgeMode,
  calculateRoutedPath
};