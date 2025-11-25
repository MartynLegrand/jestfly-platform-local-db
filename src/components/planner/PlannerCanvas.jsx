import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Save, ZoomIn, ZoomOut, Maximize2, Undo2, Redo2,
  Play, Loader2, X, MousePointer, Hand, Lock, Unlock, Download,
  Upload, Copy, Clipboard, Settings2, Layers, PanelLeftClose, PanelLeft
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

import NodeSidebar, { NODE_CATEGORIES } from './NodeSidebar';
import FlowNode, { NODE_CONFIG } from './FlowNode';
import MiniMap from './MiniMap';

// Connection line with animated flow
function ConnectionLine({ from, to, isTemp = false, isSelected = false }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  
  // Bezier curve for smooth connections
  const cpOffset = Math.min(Math.abs(dx) * 0.5, 150);
  const cx1 = from.x + cpOffset;
  const cy1 = from.y;
  const cx2 = to.x - cpOffset;
  const cy2 = to.y;

  const path = `M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`;

  return (
    <g>
      {/* Shadow/glow */}
      <path
        d={path}
        fill="none"
        stroke={isTemp ? "rgba(79, 70, 229, 0.2)" : "rgba(79, 70, 229, 0.15)"}
        strokeWidth={isTemp ? 4 : 8}
        className="pointer-events-none"
      />
      {/* Main line */}
      <path
        d={path}
        fill="none"
        stroke={isTemp ? "rgba(79, 70, 229, 0.6)" : isSelected ? "#8b5cf6" : "rgba(79, 70, 229, 0.5)"}
        strokeWidth={isTemp ? 2 : 3}
        strokeDasharray={isTemp ? "8,4" : "none"}
        className={cn(
          isTemp ? "animate-dash" : "",
          !isTemp && "hover:stroke-[#8b5cf6] cursor-pointer"
        )}
        style={{
          filter: isSelected ? 'drop-shadow(0 0 4px rgba(139, 92, 246, 0.5))' : 'none'
        }}
      />
      {/* Animated dots for active connections */}
      {!isTemp && (
        <circle r="3" fill="#8b5cf6">
          <animateMotion dur="2s" repeatCount="indefinite" path={path} />
        </circle>
      )}
    </g>
  );
}

// Node editor panel (Flowise-style)
function NodeEditor({ node, onUpdate, onDelete, onClose, onDuplicate }) {
  const [data, setData] = useState(node.data || {});
  const config = NODE_CONFIG[node.type] || NODE_CONFIG.note;
  const Icon = config.icon;

  const handleChange = (field, value) => {
    const newData = { ...data, [field]: value };
    setData(newData);
    onUpdate(node.id, { data: newData });
  };

  return (
    <motion.div 
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      className="w-80 bg-surface border-l border-borderSubtle h-full flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-borderSubtle bg-surfaceAlt/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={cn("p-2.5 rounded-xl", config.bgColor)}>
              <Icon className={cn("w-5 h-5", `text-${config.color}-400`)} />
            </div>
            <div>
              <Input
                value={data.title || config.label}
                onChange={(e) => handleChange('title', e.target.value)}
                className="bg-transparent border-none p-0 h-auto text-lg font-semibold text-textPrimary focus:ring-0"
              />
              <p className="text-xs text-textSecondary">{config.label}</p>
            </div>
          </div>
          <JButton variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </JButton>
        </div>
        
        {/* Quick actions */}
        <div className="flex gap-2">
          <JButton variant="outline" size="sm" className="flex-1" onClick={onDuplicate}>
            <Copy className="w-3 h-3 mr-1" /> Duplicate
          </JButton>
          <JButton variant="danger" size="sm" className="flex-1" onClick={() => onDelete(node.id)}>
            <Trash2 className="w-3 h-3 mr-1" /> Delete
          </JButton>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* Note type */}
        {node.type === 'note' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Content</label>
            <Textarea
              value={data.content || ''}
              onChange={(e) => handleChange('content', e.target.value)}
              placeholder="Write your note or markdown..."
              rows={8}
              className="bg-surfaceAlt font-mono text-sm"
            />
          </div>
        )}

        {/* LLM type */}
        {(node.type === 'llm' || node.type === 'analyzer') && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">System Prompt</label>
              <Textarea
                value={data.system_prompt || ''}
                onChange={(e) => handleChange('system_prompt', e.target.value)}
                placeholder="You are a helpful assistant..."
                rows={3}
                className="bg-surfaceAlt text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Prompt Template</label>
              <Textarea
                value={data.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                placeholder="Create a promotional post about {{input}}..."
                rows={4}
                className="bg-surfaceAlt text-sm"
              />
              <p className="text-xs text-textSecondary mt-1">
                Use <code className="bg-violet-500/20 px-1 rounded">{"{{variable}}"}</code> for dynamic values
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Temperature</label>
              <div className="flex items-center gap-3">
                <Slider
                  value={[data.temperature || 0.7]}
                  onValueChange={([v]) => handleChange('temperature', v)}
                  min={0}
                  max={1}
                  step={0.1}
                  className="flex-1"
                />
                <span className="text-sm text-textPrimary w-8">{data.temperature || 0.7}</span>
              </div>
            </div>
          </>
        )}

        {/* Image Gen type */}
        {node.type === 'image_gen' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Image Prompt</label>
              <Textarea
                value={data.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                placeholder="A futuristic cityscape at sunset..."
                rows={4}
                className="bg-surfaceAlt text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Style</label>
              <Select value={data.style || 'vivid'} onValueChange={(v) => handleChange('style', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vivid">Vivid</SelectItem>
                  <SelectItem value="natural">Natural</SelectItem>
                  <SelectItem value="artistic">Artistic</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Store Item type */}
        {node.type === 'store_item' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Price (JestCoin)</label>
              <Input
                type="number"
                value={data.price || ''}
                onChange={(e) => handleChange('price', Number(e.target.value))}
                placeholder="100"
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Item Type</label>
              <Select value={data.item_type || 'digital'} onValueChange={(v) => handleChange('item_type', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="digital">Digital</SelectItem>
                  <SelectItem value="physical">Physical</SelectItem>
                  <SelectItem value="nft">NFT</SelectItem>
                  <SelectItem value="ticket">Ticket</SelectItem>
                  <SelectItem value="merch">Merch</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Description</label>
              <Textarea
                value={data.description || ''}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Describe this item..."
                rows={3}
                className="bg-surfaceAlt text-sm"
              />
            </div>
          </>
        )}

        {/* NFT type */}
        {node.type === 'nft' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Rarity</label>
              <Select value={data.rarity || 'common'} onValueChange={(v) => handleChange('rarity', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="common">Common</SelectItem>
                  <SelectItem value="uncommon">Uncommon</SelectItem>
                  <SelectItem value="rare">Rare</SelectItem>
                  <SelectItem value="epic">Epic</SelectItem>
                  <SelectItem value="legendary">Legendary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Price (JestCoin)</label>
              <Input
                type="number"
                value={data.price || ''}
                onChange={(e) => handleChange('price', Number(e.target.value))}
                placeholder="500"
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Total Editions</label>
              <Input
                type="number"
                value={data.total_editions || ''}
                onChange={(e) => handleChange('total_editions', Number(e.target.value))}
                placeholder="100"
                className="bg-surfaceAlt"
              />
            </div>
          </>
        )}

        {/* Airdrop type */}
        {node.type === 'airdrop' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Reward Type</label>
              <Select value={data.reward_type || 'jestcoin'} onValueChange={(v) => handleChange('reward_type', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="jestcoin">JestCoin</SelectItem>
                  <SelectItem value="nft">NFT</SelectItem>
                  <SelectItem value="merch">Merch</SelectItem>
                  <SelectItem value="access">Access Pass</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Reward Amount</label>
              <Input
                type="number"
                value={data.reward_amount || ''}
                onChange={(e) => handleChange('reward_amount', Number(e.target.value))}
                placeholder="100"
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Max Claims</label>
              <Input
                type="number"
                value={data.max_claims || ''}
                onChange={(e) => handleChange('max_claims', Number(e.target.value))}
                placeholder="1000"
                className="bg-surfaceAlt"
              />
            </div>
          </>
        )}

        {/* Community Post type */}
        {node.type === 'community_post' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Post Content</label>
              <Textarea
                value={data.content || ''}
                onChange={(e) => handleChange('content', e.target.value)}
                placeholder="Write your post..."
                rows={5}
                className="bg-surfaceAlt text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Post Type</label>
              <Select value={data.post_type || 'general'} onValueChange={(v) => handleChange('post_type', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="announcement">Announcement</SelectItem>
                  <SelectItem value="question">Question</SelectItem>
                  <SelectItem value="showcase">Showcase</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Event type */}
        {node.type === 'event' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Event Date</label>
              <Input
                type="datetime-local"
                value={data.date || ''}
                onChange={(e) => handleChange('date', e.target.value)}
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Description</label>
              <Textarea
                value={data.description || ''}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Event description..."
                rows={3}
                className="bg-surfaceAlt text-sm"
              />
            </div>
          </>
        )}

        {/* Condition type */}
        {node.type === 'condition' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Condition</label>
              <Input
                value={data.condition || ''}
                onChange={(e) => handleChange('condition', e.target.value)}
                placeholder="{{input}} > 100"
                className="bg-surfaceAlt font-mono"
              />
            </div>
            <p className="text-xs text-textSecondary">
              Outputs: <span className="text-emerald-400">True</span> / <span className="text-red-400">False</span>
            </p>
          </>
        )}

        {/* Action type */}
        {node.type === 'action' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Action Type</label>
            <Select value={data.action_type || ''} onValueChange={(v) => handleChange('action_type', v)}>
              <SelectTrigger className="bg-surfaceAlt">
                <SelectValue placeholder="Select action..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="create_entity">Create Entity</SelectItem>
                <SelectItem value="update_entity">Update Entity</SelectItem>
                <SelectItem value="delete_entity">Delete Entity</SelectItem>
                <SelectItem value="send_email">Send Email</SelectItem>
                <SelectItem value="webhook">Call Webhook</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Email type */}
        {node.type === 'email' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">To</label>
              <Input
                value={data.to || ''}
                onChange={(e) => handleChange('to', e.target.value)}
                placeholder="{{user_email}} or email@example.com"
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Subject</label>
              <Input
                value={data.subject || ''}
                onChange={(e) => handleChange('subject', e.target.value)}
                placeholder="Email subject..."
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Body</label>
              <Textarea
                value={data.body || ''}
                onChange={(e) => handleChange('body', e.target.value)}
                placeholder="Email body..."
                rows={4}
                className="bg-surfaceAlt text-sm"
              />
            </div>
          </>
        )}

        {/* Webhook type */}
        {node.type === 'webhook' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">URL</label>
              <Input
                value={data.url || ''}
                onChange={(e) => handleChange('url', e.target.value)}
                placeholder="https://api.example.com/webhook"
                className="bg-surfaceAlt font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Method</label>
              <Select value={data.method || 'POST'} onValueChange={(v) => handleChange('method', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Code type */}
        {node.type === 'code' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">JavaScript Code</label>
            <Textarea
              value={data.code || ''}
              onChange={(e) => handleChange('code', e.target.value)}
              placeholder="return input.toUpperCase();"
              rows={8}
              className="bg-surfaceAlt font-mono text-sm"
            />
            <p className="text-xs text-textSecondary mt-1">
              Use <code className="bg-surfaceAlt px-1 rounded">input</code> for incoming data
            </p>
          </div>
        )}

      </div>

      {/* Footer */}
      <div className="p-3 border-t border-borderSubtle bg-surfaceAlt/30">
        <p className="text-xs text-textSecondary text-center">
          Node ID: <code className="bg-surfaceAlt px-1 rounded">{node.id.slice(-8)}</code>
        </p>
      </div>
    </motion.div>
  );
}

// Main canvas component
export default function PlannerCanvas({ flow, onSave }) {
  const queryClient = useQueryClient();
  const canvasRef = useRef(null);
  
  // Canvas state
  const [nodes, setNodes] = useState(flow?.nodes || []);
  const [edges, setEdges] = useState(flow?.edges || []);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 100, y: 100 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  // UI state
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connecting, setConnecting] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResults, setExecutionResults] = useState({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tool, setTool] = useState('select'); // 'select' | 'pan'
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // History for undo/redo
  const [history, setHistory] = useState([{ nodes: [], edges: [] }]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Update canvas size
  useEffect(() => {
    const updateSize = () => {
      if (canvasRef.current) {
        setCanvasSize({
          width: canvasRef.current.offsetWidth,
          height: canvasRef.current.offsetHeight
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Save to history
  const saveToHistory = useCallback((newNodes, newEdges) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ nodes: newNodes, edges: newEdges });
    setHistory(newHistory.slice(-50)); // Keep last 50 states
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  // Undo/Redo
  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      const state = history[historyIndex - 1];
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      const state = history[historyIndex + 1];
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  };

  // Handle drag and drop from sidebar
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;

    const { type, label } = JSON.parse(data);
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;

    const newNode = {
      id: `node-${Date.now()}`,
      type,
      x,
      y,
      data: { title: label }
    };

    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    saveToHistory(newNodes, edges);
  }, [nodes, edges, offset, scale, saveToHistory]);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  // Handle node drag
  const handleDragStart = (e, nodeId) => {
    if (tool === 'pan') return;
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    
    setDraggingNode(nodeId);
    const rect = canvasRef.current.getBoundingClientRect();
    setDragOffset({
      x: (e.clientX - rect.left - offset.x) / scale - node.x,
      y: (e.clientY - rect.top - offset.y) / scale - node.y
    });
  };

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Handle node dragging
    if (draggingNode) {
      const newX = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const newY = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      
      setNodes(prev => prev.map(n => 
        n.id === draggingNode 
          ? { ...n, x: newX, y: newY }
          : n
      ));
    }
    
    // Handle canvas panning
    if (isPanning) {
      setOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    }

    // Handle connection drawing
    if (connecting) {
      setTempConnection({
        x: (e.clientX - rect.left - offset.x) / scale,
        y: (e.clientY - rect.top - offset.y) / scale
      });
    }
  }, [draggingNode, dragOffset, scale, offset, isPanning, panStart, connecting]);

  const handleMouseUp = useCallback((e) => {
    if (draggingNode) {
      saveToHistory(nodes, edges);
      setDraggingNode(null);
    }
    
    if (isPanning) {
      setIsPanning(false);
    }

    if (connecting && tempConnection) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offset.x) / scale;
      const mouseY = (e.clientY - rect.top - offset.y) / scale;

      // Find target node
      const targetNode = nodes.find(n => {
        const dx = mouseX - n.x;
        const dy = mouseY - (n.y + 50);
        return dx >= -20 && dx <= 30 && Math.abs(dy) <= 40;
      });

      if (targetNode && targetNode.id !== connecting.nodeId) {
        // Check for duplicate edges
        const exists = edges.some(e => 
          e.source === connecting.nodeId && e.target === targetNode.id
        );
        
        if (!exists) {
          const newEdge = {
            id: `edge-${Date.now()}`,
            source: connecting.nodeId,
            sourceHandle: connecting.handle,
            target: targetNode.id,
            targetHandle: 'input'
          };
          const newEdges = [...edges, newEdge];
          setEdges(newEdges);
          saveToHistory(nodes, newEdges);
        }
      }

      setConnecting(null);
      setTempConnection(null);
    }
  }, [draggingNode, isPanning, connecting, tempConnection, nodes, edges, offset, scale, saveToHistory]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNode) {
          deleteNode(selectedNode);
        } else if (selectedEdge) {
          deleteEdge(selectedEdge);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
      if (e.key === ' ') {
        setTool(t => t === 'pan' ? 'select' : 'pan');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNode, selectedEdge]);

  // Canvas interactions
  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.closest('svg')) {
      setSelectedNode(null);
      setSelectedEdge(null);
      
      if (tool === 'pan' || e.button === 1 || e.altKey) {
        setIsPanning(true);
        setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
      }
    }
  };

  const handleCanvasDoubleClick = (e) => {
    // Open node picker at position - for now just add a note
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    
    const newNode = {
      id: `node-${Date.now()}`,
      type: 'note',
      x,
      y,
      data: { title: 'New Note' }
    };
    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    saveToHistory(newNodes, edges);
  };

  const handleConnectionStart = (e, nodeId, handle) => {
    e.stopPropagation();
    setConnecting({ nodeId, handle });
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
      setTempConnection({ x: node.x + 220, y: node.y + 50 });
    }
  };

  // Node operations
  const updateNode = (nodeId, updates) => {
    const newNodes = nodes.map(n => 
      n.id === nodeId ? { ...n, ...updates } : n
    );
    setNodes(newNodes);
  };

  const deleteNode = (nodeId) => {
    const newNodes = nodes.filter(n => n.id !== nodeId);
    const newEdges = edges.filter(e => e.source !== nodeId && e.target !== nodeId);
    setNodes(newNodes);
    setEdges(newEdges);
    setSelectedNode(null);
    saveToHistory(newNodes, newEdges);
  };

  const deleteEdge = (edgeId) => {
    const newEdges = edges.filter(e => e.id !== edgeId);
    setEdges(newEdges);
    setSelectedEdge(null);
    saveToHistory(nodes, newEdges);
  };

  const duplicateNode = (nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    
    const newNode = {
      ...node,
      id: `node-${Date.now()}`,
      x: node.x + 50,
      y: node.y + 50,
      data: { ...node.data }
    };
    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    saveToHistory(newNodes, edges);
  };

  // Zoom controls
  const handleZoom = (direction) => {
    setScale(prev => Math.max(0.25, Math.min(2, prev + direction * 0.1)));
  };

  const handleWheel = useCallback((e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale(prev => Math.max(0.25, Math.min(2, prev + delta)));
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  // Save flow
  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (flow?.id) {
        return base44.entities.PlannerFlow.update(flow.id, data);
      }
      return base44.entities.PlannerFlow.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-flows']);
      toast.success("Flow saved!");
    }
  });

  const handleSave = () => {
    saveMutation.mutate({
      title: flow?.title || "Untitled Flow",
      nodes,
      edges,
      status: "draft"
    });
  };

  // Execute flow
  const executeFlow = async () => {
    if (nodes.length === 0) return;
    
    setIsExecuting(true);
    setExecutionResults({});
    
    // Topological sort for execution order
    const getExecutionOrder = () => {
      const visited = new Set();
      const order = [];
      const hasIncoming = new Set(edges.map(e => e.target));
      const roots = nodes.filter(n => !hasIncoming.has(n.id));
      
      const visit = (nodeId) => {
        if (visited.has(nodeId)) return;
        visited.add(nodeId);
        edges.filter(e => e.source === nodeId).forEach(e => visit(e.target));
        order.unshift(nodeId);
      };
      
      roots.forEach(r => visit(r.id));
      nodes.forEach(n => { if (!visited.has(n.id)) order.push(n.id); });
      return order;
    };

    const executionOrder = getExecutionOrder();
    const context = {};

    for (const nodeId of executionOrder) {
      const node = nodes.find(n => n.id === nodeId);
      if (!node) continue;

      setExecutionResults(prev => ({ ...prev, [nodeId]: { status: 'running' } }));

      try {
        let result = null;

        switch (node.type) {
          case 'llm':
          case 'analyzer':
            const prompt = node.data?.prompt?.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] || '');
            if (prompt) {
              const llmResult = await base44.integrations.Core.InvokeLLM({ prompt });
              result = { output: llmResult };
              context[node.data.title || 'llm_output'] = llmResult;
            }
            break;

          case 'image_gen':
            if (node.data?.prompt) {
              const imgResult = await base44.integrations.Core.GenerateImage({ 
                prompt: node.data.prompt.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] || '')
              });
              result = { output: imgResult.url };
              context[node.data.title || 'image_url'] = imgResult.url;
            }
            break;

          case 'store_item':
            if (node.data?.title) {
              const item = await base44.entities.StoreItem.create({
                title: node.data.title,
                description: node.data.description || context.description || '',
                price: node.data.price || 100,
                type: node.data.item_type || 'digital',
                status: 'active'
              });
              result = { created: item, entity: 'StoreItem' };
            }
            break;

          case 'airdrop':
            if (node.data?.title) {
              const airdrop = await base44.entities.AirdropCampaign.create({
                title: node.data.title,
                description: node.data.description || '',
                reward_type: node.data.reward_type || 'jestcoin',
                reward_amount: node.data.reward_amount || 100,
                max_claims: node.data.max_claims || 100,
                status: 'active'
              });
              result = { created: airdrop, entity: 'AirdropCampaign' };
            }
            break;

          case 'nft':
            if (node.data?.title) {
              const token = await base44.entities.JestToken.create({
                name: node.data.title,
                description: node.data.description || '',
                token_type: 'collectible',
                rarity: node.data.rarity || 'common',
                price: node.data.price || 100,
                is_for_sale: true,
                total_editions: node.data.total_editions || 100
              });
              result = { created: token, entity: 'JestToken' };
            }
            break;

          case 'community_post':
            if (node.data?.content || context.post_content) {
              const post = await base44.entities.CommunityPost.create({
                content: node.data.content || context.post_content || '',
                author_id: 'flow',
                author_name: 'Flow Bot',
                author_persona: 'artist',
                post_type: node.data.post_type || 'general'
              });
              result = { created: post, entity: 'CommunityPost' };
            }
            break;

          case 'email':
            if (node.data?.to && node.data?.subject) {
              await base44.integrations.Core.SendEmail({
                to: node.data.to.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] || ''),
                subject: node.data.subject.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] || ''),
                body: (node.data.body || '').replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] || '')
              });
              result = { sent: true };
            }
            break;

          case 'note':
            if (node.data?.content) {
              context[node.data.title || 'note'] = node.data.content.replace(/<[^>]*>/g, '');
            }
            result = { processed: true };
            break;

          default:
            result = { executed: true };
        }

        setExecutionResults(prev => ({ ...prev, [nodeId]: { status: 'success', result } }));
        await new Promise(r => setTimeout(r, 300));

      } catch (error) {
        setExecutionResults(prev => ({ ...prev, [nodeId]: { status: 'error', error: error.message } }));
      }
    }

    setIsExecuting(false);
    queryClient.invalidateQueries();
    toast.success("Flow executed successfully!");
  };

  const selectedNodeData = nodes.find(n => n.id === selectedNode);

  return (
    <div className="flex h-full bg-gray-950 overflow-hidden">
      {/* Node sidebar */}
      <NodeSidebar 
        collapsed={sidebarCollapsed} 
        onDragStart={() => {}}
      />

      {/* Main canvas area */}
      <div className="flex-1 flex flex-col relative">
        {/* Top toolbar */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between">
          {/* Left tools */}
          <div className="flex items-center gap-1 bg-surface/95 backdrop-blur-sm rounded-lg border border-borderSubtle p-1">
            <JButton 
              variant={sidebarCollapsed ? "secondary" : "ghost"} 
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title="Toggle sidebar"
            >
              {sidebarCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </JButton>
            <div className="w-px h-5 bg-borderSubtle" />
            <JButton 
              variant={tool === 'select' ? "default" : "ghost"} 
              size="sm"
              onClick={() => setTool('select')}
              title="Select (V)"
            >
              <MousePointer className="w-4 h-4" />
            </JButton>
            <JButton 
              variant={tool === 'pan' ? "default" : "ghost"} 
              size="sm"
              onClick={() => setTool('pan')}
              title="Pan (Space)"
            >
              <Hand className="w-4 h-4" />
            </JButton>
            <div className="w-px h-5 bg-borderSubtle" />
            <JButton variant="ghost" size="sm" onClick={undo} disabled={historyIndex <= 0} title="Undo (Cmd+Z)">
              <Undo2 className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={redo} disabled={historyIndex >= history.length - 1} title="Redo (Cmd+Shift+Z)">
              <Redo2 className="w-4 h-4" />
            </JButton>
          </div>

          {/* Center - zoom */}
          <div className="flex items-center gap-1 bg-surface/95 backdrop-blur-sm rounded-lg border border-borderSubtle p-1">
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(-1)}>
              <ZoomOut className="w-4 h-4" />
            </JButton>
            <span className="text-xs text-textSecondary w-12 text-center">{Math.round(scale * 100)}%</span>
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(1)}>
              <ZoomIn className="w-4 h-4" />
            </JButton>
            <JButton variant="ghost" size="sm" onClick={() => { setScale(1); setOffset({ x: 100, y: 100 }); }} title="Reset view">
              <Maximize2 className="w-4 h-4" />
            </JButton>
          </div>

          {/* Right - actions */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-surface/95 backdrop-blur-sm rounded-lg border border-borderSubtle p-1">
              <JButton variant="ghost" size="sm" onClick={handleSave} disabled={saveMutation.isPending}>
                <Save className="w-4 h-4 mr-1" />
                Save
              </JButton>
              <JButton 
                size="sm" 
                onClick={executeFlow} 
                disabled={isExecuting || nodes.length === 0}
                glow={!isExecuting && nodes.length > 0}
              >
                {isExecuting ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-1" />
                )}
                {isExecuting ? "Running..." : "Run Flow"}
              </JButton>
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div 
          ref={canvasRef}
          className={cn(
            "flex-1 relative overflow-hidden",
            tool === 'pan' ? "cursor-grab active:cursor-grabbing" : "cursor-default"
          )}
          onMouseDown={handleCanvasMouseDown}
          onDoubleClick={handleCanvasDoubleClick}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          {/* Grid background */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `
                radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px)
              `,
              backgroundSize: `${20 * scale}px ${20 * scale}px`,
              backgroundPosition: `${offset.x}px ${offset.y}px`
            }}
          />

          {/* SVG layer for connections */}
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: '0 0'
            }}
          >
            <style>
              {`
                @keyframes dash {
                  to { stroke-dashoffset: -12; }
                }
                .animate-dash {
                  animation: dash 0.5s linear infinite;
                }
              `}
            </style>
            
            {/* Existing edges */}
            {edges.map(edge => {
              const sourceNode = nodes.find(n => n.id === edge.source);
              const targetNode = nodes.find(n => n.id === edge.target);
              if (!sourceNode || !targetNode) return null;

              return (
                <g key={edge.id} onClick={() => setSelectedEdge(edge.id)} style={{ cursor: 'pointer' }}>
                  <ConnectionLine
                    from={{ x: sourceNode.x + 220, y: sourceNode.y + 50 }}
                    to={{ x: targetNode.x, y: targetNode.y + 50 }}
                    isSelected={selectedEdge === edge.id}
                  />
                </g>
              );
            })}

            {/* Temp connection while dragging */}
            {connecting && tempConnection && (
              <ConnectionLine
                from={{ 
                  x: nodes.find(n => n.id === connecting.nodeId)?.x + 220 || 0, 
                  y: nodes.find(n => n.id === connecting.nodeId)?.y + 50 || 0 
                }}
                to={tempConnection}
                isTemp
              />
            )}
          </svg>

          {/* Nodes layer */}
          <div 
            className="absolute inset-0"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: '0 0'
            }}
          >
            {nodes.map(node => (
              <FlowNode
                key={node.id}
                node={node}
                isSelected={selectedNode === node.id}
                onSelect={setSelectedNode}
                onDragStart={handleDragStart}
                onConnectionStart={handleConnectionStart}
                executionStatus={executionResults[node.id]}
                onDelete={deleteNode}
              />
            ))}
          </div>

          {/* Empty state */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Layers className="w-16 h-16 text-textSecondary/30 mx-auto mb-4" />
                <p className="text-textSecondary text-lg">Drag nodes from sidebar or double-click to add</p>
                <p className="text-textSecondary/60 text-sm mt-1">Connect nodes to create flows</p>
              </div>
            </div>
          )}
        </div>

        {/* Minimap */}
        <div className="absolute bottom-4 right-4 z-10">
          <MiniMap
            nodes={nodes}
            edges={edges}
            scale={scale}
            offset={offset}
            viewportBounds={canvasSize}
            onNavigate={setOffset}
          />
        </div>

        {/* Status bar */}
        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 text-xs text-textSecondary bg-surface/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-borderSubtle">
          <span>{nodes.length} nodes</span>
          <span className="w-px h-3 bg-borderSubtle" />
          <span>{edges.length} connections</span>
          {isExecuting && (
            <>
              <span className="w-px h-3 bg-borderSubtle" />
              <span className="text-amber-400 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Executing...
              </span>
            </>
          )}
        </div>
      </div>

      {/* Node editor sidebar */}
      <AnimatePresence>
        {selectedNodeData && (
          <NodeEditor
            node={selectedNodeData}
            onUpdate={updateNode}
            onDelete={deleteNode}
            onClose={() => setSelectedNode(null)}
            onDuplicate={() => duplicateNode(selectedNode)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}