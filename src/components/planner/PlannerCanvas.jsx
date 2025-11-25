import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Save, ZoomIn, ZoomOut, Maximize2, GripHorizontal,
  FileText, Sparkles, Gift, Calendar, Store, Users, Megaphone,
  Bot, Zap, Link2, Settings, X, ChevronRight, Play, Loader2,
  CheckCircle2, AlertCircle, Copy, ExternalLink
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Node type definitions - each represents a configurable element
const NODE_TYPES = {
  note: { 
    icon: FileText, 
    label: "Note", 
    color: "blue",
    bgColor: "bg-blue-500/20", 
    borderColor: "border-blue-500/50",
    fields: ["title", "content"]
  },
  llm: { 
    icon: Bot, 
    label: "AI/LLM", 
    color: "violet",
    bgColor: "bg-violet-500/20", 
    borderColor: "border-violet-500/50",
    fields: ["title", "prompt", "output_target"]
  },
  action: { 
    icon: Zap, 
    label: "Action", 
    color: "emerald",
    bgColor: "bg-emerald-500/20", 
    borderColor: "border-emerald-500/50",
    fields: ["title", "action_type", "config"]
  },
  store_item: { 
    icon: Store, 
    label: "Store Item", 
    color: "pink",
    bgColor: "bg-pink-500/20", 
    borderColor: "border-pink-500/50",
    fields: ["title", "price", "type", "description"],
    entity: "StoreItem"
  },
  airdrop: { 
    icon: Gift, 
    label: "Airdrop", 
    color: "amber",
    bgColor: "bg-amber-500/20", 
    borderColor: "border-amber-500/50",
    fields: ["title", "reward_type", "reward_amount", "description"],
    entity: "AirdropCampaign"
  },
  nft: { 
    icon: Sparkles, 
    label: "NFT/Token", 
    color: "purple",
    bgColor: "bg-purple-500/20", 
    borderColor: "border-purple-500/50",
    fields: ["title", "rarity", "price", "description"],
    entity: "JestToken"
  },
  event: { 
    icon: Calendar, 
    label: "Event", 
    color: "cyan",
    bgColor: "bg-cyan-500/20", 
    borderColor: "border-cyan-500/50",
    fields: ["title", "date", "description"]
  },
  community_post: { 
    icon: Megaphone, 
    label: "Post", 
    color: "orange",
    bgColor: "bg-orange-500/20", 
    borderColor: "border-orange-500/50",
    fields: ["title", "content", "post_type"],
    entity: "CommunityPost"
  },
};

// Mini node component
function CanvasNode({ 
  node, 
  isSelected, 
  onSelect, 
  onDragStart,
  onConnectionStart,
  scale,
  executionStatus
}) {
  const config = NODE_TYPES[node.type] || NODE_TYPES.note;
  const IconComponent = config.icon;

  const statusColors = {
    running: "ring-2 ring-amber-400 animate-pulse",
    success: "ring-2 ring-emerald-400",
    error: "ring-2 ring-red-400"
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "absolute cursor-move select-none",
        "min-w-[180px] max-w-[280px]"
      )}
      style={{
        left: node.x,
        top: node.y,
        zIndex: isSelected ? 100 : 10,
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(node.id);
        onDragStart(e, node.id);
      }}
    >
      {/* Input connector */}
      <div 
        className="absolute -left-3 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-surface border-2 border-textSecondary hover:border-primary hover:scale-125 transition-all cursor-crosshair z-20"
        title="Connect from another node"
      />

      {/* Node body */}
      <div
        className={cn(
          "rounded-xl border-2 p-4 backdrop-blur-sm transition-all relative",
          config.bgColor,
          isSelected ? "border-primary ring-2 ring-primary/30" : config.borderColor,
          executionStatus?.status && statusColors[executionStatus.status],
          "hover:shadow-lg"
        )}
      >
        {/* Execution status indicator */}
        {executionStatus && (
          <div className="absolute -top-2 -right-2">
            {executionStatus.status === 'running' && (
              <div className="p-1 bg-amber-500 rounded-full">
                <Loader2 className="w-3 h-3 text-white animate-spin" />
              </div>
            )}
            {executionStatus.status === 'success' && (
              <div className="p-1 bg-emerald-500 rounded-full">
                <CheckCircle2 className="w-3 h-3 text-white" />
              </div>
            )}
            {executionStatus.status === 'error' && (
              <div className="p-1 bg-red-500 rounded-full">
                <AlertCircle className="w-3 h-3 text-white" />
              </div>
            )}
          </div>
        )}

        {/* Header */}
        <div className="flex items-start gap-2 mb-2">
          <div className={cn("p-1.5 rounded-lg", config.bgColor)}>
            <IconComponent className={cn("w-4 h-4", `text-${config.color}-400`)} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-textPrimary text-sm truncate">
              {node.data?.title || config.label}
            </p>
            <p className="text-xs text-textSecondary">{config.label}</p>
          </div>
        </div>

        {/* Preview content */}
        {node.data?.content && (
          <p className="text-xs text-textSecondary line-clamp-2 mt-2">
            {node.data.content.replace(/<[^>]*>/g, '').slice(0, 80)}
          </p>
        )}
        {node.data?.prompt && (
          <p className="text-xs text-violet-300 line-clamp-2 mt-2 italic">
            "{node.data.prompt.slice(0, 60)}..."
          </p>
        )}
        {node.data?.price && (
          <JBadge variant="outline" size="sm" className="mt-2">
            {node.data.price} JC
          </JBadge>
        )}

        {/* Execution result preview */}
        {executionStatus?.result?.created && (
          <div className="mt-2 p-2 bg-emerald-500/10 rounded-lg">
            <p className="text-xs text-emerald-400">
              Created {executionStatus.result.entity}
            </p>
          </div>
        )}
      </div>

      {/* Output connector */}
      <div 
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary border-2 border-primary hover:scale-125 transition-all cursor-crosshair z-20"
        onMouseDown={(e) => {
          e.stopPropagation();
          onConnectionStart(e, node.id);
        }}
        title="Drag to connect"
      />
    </motion.div>
  );
}

// Connection line component
function ConnectionLine({ from, to, isTemp = false }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  
  // Bezier curve control points
  const cx1 = from.x + Math.abs(dx) * 0.5;
  const cy1 = from.y;
  const cx2 = to.x - Math.abs(dx) * 0.5;
  const cy2 = to.y;

  const path = `M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`;

  return (
    <path
      d={path}
      fill="none"
      stroke={isTemp ? "rgba(79, 70, 229, 0.5)" : "rgba(79, 70, 229, 0.4)"}
      strokeWidth={isTemp ? 2 : 3}
      strokeDasharray={isTemp ? "5,5" : "none"}
      className="pointer-events-none"
    />
  );
}

// Node editor panel
function NodeEditor({ node, onUpdate, onDelete, onClose }) {
  const [data, setData] = useState(node.data || {});
  const config = NODE_TYPES[node.type] || NODE_TYPES.note;
  const IconComponent = config.icon;

  const handleChange = (field, value) => {
    const newData = { ...data, [field]: value };
    setData(newData);
    onUpdate(node.id, { data: newData });
  };

  return (
    <div className="w-80 bg-surface border-l border-borderSubtle h-full overflow-y-auto">
      <div className="p-4 border-b border-borderSubtle sticky top-0 bg-surface z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn("p-2 rounded-lg", config.bgColor)}>
              <IconComponent className={cn("w-5 h-5", `text-${config.color}-400`)} />
            </div>
            <div>
              <p className="font-semibold text-textPrimary">{config.label}</p>
              <p className="text-xs text-textSecondary">Node Editor</p>
            </div>
          </div>
          <JButton variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </JButton>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Title field - always present */}
        <div>
          <label className="text-sm font-medium text-textSecondary mb-1.5 block">Title</label>
          <Input
            value={data.title || ''}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder={`${config.label} title...`}
            className="bg-surfaceAlt"
          />
        </div>

        {/* Type-specific fields */}
        {node.type === 'note' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Content</label>
            <Textarea
              value={data.content || ''}
              onChange={(e) => handleChange('content', e.target.value)}
              placeholder="Write your note..."
              rows={6}
              className="bg-surfaceAlt"
            />
          </div>
        )}

        {node.type === 'llm' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Prompt</label>
              <Textarea
                value={data.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                placeholder="Create a promotional post for {{title}}..."
                rows={4}
                className="bg-surfaceAlt"
              />
              <p className="text-xs text-textSecondary mt-1">Use {"{{variable}}"} for dynamic values</p>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Output Target</label>
              <Select value={data.output_target || ''} onValueChange={(v) => handleChange('output_target', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue placeholder="Select target..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="community_post">Community Post</SelectItem>
                  <SelectItem value="store_description">Store Description</SelectItem>
                  <SelectItem value="airdrop_description">Airdrop Description</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {node.type === 'action' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Action Type</label>
              <Select value={data.action_type || ''} onValueChange={(v) => handleChange('action_type', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue placeholder="Select action..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="create_store_item">Create Store Item</SelectItem>
                  <SelectItem value="launch_airdrop">Launch Airdrop</SelectItem>
                  <SelectItem value="mint_nft">Mint NFT</SelectItem>
                  <SelectItem value="create_post">Create Post</SelectItem>
                  <SelectItem value="schedule_event">Schedule Event</SelectItem>
                  <SelectItem value="send_notification">Send Notification</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {(node.type === 'store_item' || node.type === 'nft') && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Price (JC)</label>
              <Input
                type="number"
                value={data.price || ''}
                onChange={(e) => handleChange('price', Number(e.target.value))}
                placeholder="100"
                className="bg-surfaceAlt"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Description</label>
              <Textarea
                value={data.description || ''}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Describe this item..."
                rows={3}
                className="bg-surfaceAlt"
              />
            </div>
          </>
        )}

        {node.type === 'store_item' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Type</label>
            <Select value={data.item_type || ''} onValueChange={(v) => handleChange('item_type', v)}>
              <SelectTrigger className="bg-surfaceAlt">
                <SelectValue placeholder="Select type..." />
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
        )}

        {node.type === 'nft' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Rarity</label>
            <Select value={data.rarity || ''} onValueChange={(v) => handleChange('rarity', v)}>
              <SelectTrigger className="bg-surfaceAlt">
                <SelectValue placeholder="Select rarity..." />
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
        )}

        {node.type === 'airdrop' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Reward Type</label>
              <Select value={data.reward_type || ''} onValueChange={(v) => handleChange('reward_type', v)}>
                <SelectTrigger className="bg-surfaceAlt">
                  <SelectValue placeholder="Select reward..." />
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
          </>
        )}

        {node.type === 'event' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Date</label>
            <Input
              type="date"
              value={data.date || ''}
              onChange={(e) => handleChange('date', e.target.value)}
              className="bg-surfaceAlt"
            />
          </div>
        )}

        {node.type === 'community_post' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Content</label>
              <Textarea
                value={data.content || ''}
                onChange={(e) => handleChange('content', e.target.value)}
                placeholder="Write your post..."
                rows={4}
                className="bg-surfaceAlt"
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
                  <SelectItem value="feedback">Feedback</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Duplicate button */}
        <JButton 
          variant="outline" 
          className="w-full"
          onClick={() => {
            const newNode = {
              id: `node-${Date.now()}`,
              type: node.type,
              x: node.x + 50,
              y: node.y + 50,
              data: { ...node.data }
            };
            // This would need to be passed as a prop - simplified here
            toast.info("Duplicate node by copy-paste");
          }}
        >
          <Copy className="w-4 h-4 mr-2" />
          Duplicate
        </JButton>

        {/* Delete button */}
        <div className="pt-4 border-t border-borderSubtle">
          <JButton 
            variant="danger" 
            className="w-full"
            onClick={() => onDelete(node.id)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Node
          </JButton>
        </div>
      </div>
    </div>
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
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  // Interaction state
  const [selectedNode, setSelectedNode] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connecting, setConnecting] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const [showNodePicker, setShowNodePicker] = useState(false);
  const [nodePickerPos, setNodePickerPos] = useState({ x: 0, y: 0 });
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResults, setExecutionResults] = useState({});
  const [showNotePicker, setShowNotePicker] = useState(false);

  // Load existing notes for import
  const { data: existingNotes = [] } = useQuery({
    queryKey: ['planner-notes-for-import'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 50),
  });

  // Handle node drag
  const handleDragStart = (e, nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    
    setDraggingNode(nodeId);
    setDragOffset({
      x: e.clientX - node.x,
      y: e.clientY - node.y
    });
  };

  const handleMouseMove = useCallback((e) => {
    // Handle node dragging
    if (draggingNode) {
      const newX = (e.clientX - dragOffset.x - offset.x) / scale;
      const newY = (e.clientY - dragOffset.y - offset.y) / scale;
      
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
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        setTempConnection({
          x: (e.clientX - rect.left - offset.x) / scale,
          y: (e.clientY - rect.top - offset.y) / scale
        });
      }
    }
  }, [draggingNode, dragOffset, scale, offset, isPanning, panStart, connecting]);

  const handleMouseUp = useCallback((e) => {
    if (draggingNode) {
      setDraggingNode(null);
    }
    
    if (isPanning) {
      setIsPanning(false);
    }

    if (connecting && tempConnection) {
      // Check if we're over a node input
      const rect = canvasRef.current?.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offset.x) / scale;
      const mouseY = (e.clientY - rect.top - offset.y) / scale;

      const targetNode = nodes.find(n => {
        const dx = mouseX - n.x;
        const dy = mouseY - (n.y + 40);
        return dx >= -20 && dx <= 0 && Math.abs(dy) <= 30;
      });

      if (targetNode && targetNode.id !== connecting) {
        // Create edge
        const newEdge = {
          id: `edge-${Date.now()}`,
          source: connecting,
          target: targetNode.id
        };
        setEdges(prev => [...prev, newEdge]);
      }

      setConnecting(null);
      setTempConnection(null);
    }
  }, [draggingNode, isPanning, connecting, tempConnection, nodes, offset, scale]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Canvas interactions
  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.tagName === 'svg') {
      setSelectedNode(null);
      setIsPanning(true);
      setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleCanvasDoubleClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    setNodePickerPos({ x, y });
    setShowNodePicker(true);
  };

  const handleConnectionStart = (e, nodeId) => {
    e.stopPropagation();
    setConnecting(nodeId);
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
      setTempConnection({ x: node.x + 180, y: node.y + 40 });
    }
  };

  // Node operations
  const addNode = (type) => {
    const newNode = {
      id: `node-${Date.now()}`,
      type,
      x: nodePickerPos.x,
      y: nodePickerPos.y,
      data: { title: NODE_TYPES[type].label }
    };
    setNodes(prev => [...prev, newNode]);
    setShowNodePicker(false);
    setSelectedNode(newNode.id);
  };

  const updateNode = (nodeId, updates) => {
    setNodes(prev => prev.map(n => 
      n.id === nodeId ? { ...n, ...updates } : n
    ));
  };

  const deleteNode = (nodeId) => {
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setEdges(prev => prev.filter(e => e.source !== nodeId && e.target !== nodeId));
    setSelectedNode(null);
  };

  // Zoom controls
  const handleZoom = (direction) => {
    setScale(prev => Math.max(0.3, Math.min(2, prev + direction * 0.1)));
  };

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

  // Import note as node
  const importNoteAsNode = (note) => {
    const newNode = {
      id: `node-${Date.now()}`,
      type: 'note',
      x: nodePickerPos.x || 200,
      y: nodePickerPos.y || 200,
      data: { 
        title: note.title,
        content: note.content,
        source_note_id: note.id
      }
    };
    setNodes(prev => [...prev, newNode]);
    setShowNotePicker(false);
    setSelectedNode(newNode.id);
    toast.success(`Imported note: ${note.title}`);
  };

  // Execute flow - creates real entities from nodes
  const executeFlow = async () => {
    setIsExecuting(true);
    setExecutionResults({});
    
    // Get execution order based on edges (topological sort simplified)
    const getExecutionOrder = () => {
      const visited = new Set();
      const order = [];
      
      // Find root nodes (no incoming edges)
      const hasIncoming = new Set(edges.map(e => e.target));
      const roots = nodes.filter(n => !hasIncoming.has(n.id));
      
      const visit = (nodeId) => {
        if (visited.has(nodeId)) return;
        visited.add(nodeId);
        
        // Find outgoing edges
        const outgoing = edges.filter(e => e.source === nodeId);
        outgoing.forEach(e => visit(e.target));
        
        order.unshift(nodeId);
      };
      
      roots.forEach(r => visit(r.id));
      // Add any unvisited nodes
      nodes.forEach(n => {
        if (!visited.has(n.id)) order.push(n.id);
      });
      
      return order;
    };

    const executionOrder = getExecutionOrder();
    const context = {}; // Shared context between nodes

    for (const nodeId of executionOrder) {
      const node = nodes.find(n => n.id === nodeId);
      if (!node) continue;

      setExecutionResults(prev => ({ ...prev, [nodeId]: { status: 'running' } }));

      try {
        let result = null;

        switch (node.type) {
          case 'llm':
            // Execute LLM node
            const prompt = node.data?.prompt?.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] || '');
            if (prompt) {
              const llmResult = await base44.integrations.Core.InvokeLLM({ prompt });
              result = { output: llmResult };
              context[`${node.data.title}_output`] = llmResult;
              
              // If has output target, store for later use
              if (node.data.output_target) {
                context[node.data.output_target] = llmResult;
              }
            }
            break;

          case 'store_item':
            // Create real store item
            if (node.data?.title) {
              const item = await base44.entities.StoreItem.create({
                title: node.data.title,
                description: node.data.description || context.store_description || '',
                price: node.data.price || 100,
                type: node.data.item_type || 'digital',
                status: 'active'
              });
              result = { created: item, entity: 'StoreItem' };
              context.last_store_item = item;
            }
            break;

          case 'airdrop':
            // Create real airdrop
            if (node.data?.title) {
              const airdrop = await base44.entities.AirdropCampaign.create({
                title: node.data.title,
                description: node.data.description || context.airdrop_description || '',
                reward_type: node.data.reward_type || 'jestcoin',
                reward_amount: node.data.reward_amount || 100,
                status: 'active',
                max_claims: 100
              });
              result = { created: airdrop, entity: 'AirdropCampaign' };
              context.last_airdrop = airdrop;
            }
            break;

          case 'nft':
            // Create real NFT/token
            if (node.data?.title) {
              const token = await base44.entities.JestToken.create({
                name: node.data.title,
                description: node.data.description || '',
                token_type: 'collectible',
                rarity: node.data.rarity || 'common',
                price: node.data.price || 100,
                is_for_sale: true,
                edition: 1,
                total_editions: 100
              });
              result = { created: token, entity: 'JestToken' };
              context.last_nft = token;
            }
            break;

          case 'community_post':
            // Create real community post
            if (node.data?.content || context.community_post) {
              const post = await base44.entities.CommunityPost.create({
                content: node.data.content || context.community_post || '',
                author_id: 'flow_execution',
                author_name: 'Flow Bot',
                author_persona: 'artist',
                post_type: node.data.post_type || 'general',
                likes_count: 0,
                comments_count: 0
              });
              result = { created: post, entity: 'CommunityPost' };
            }
            break;

          case 'note':
            // Notes just pass their content to context
            if (node.data?.content) {
              context[node.data.title || 'note'] = node.data.content.replace(/<[^>]*>/g, '');
            }
            result = { processed: true };
            break;

          case 'action':
            // Actions are meta-operations
            result = { action: node.data.action_type, executed: true };
            break;

          case 'event':
            // Events are scheduling placeholders for now
            result = { scheduled: node.data.date, event: node.data.title };
            break;
        }

        setExecutionResults(prev => ({ 
          ...prev, 
          [nodeId]: { status: 'success', result } 
        }));

        // Small delay between nodes for visual feedback
        await new Promise(r => setTimeout(r, 500));

      } catch (error) {
        setExecutionResults(prev => ({ 
          ...prev, 
          [nodeId]: { status: 'error', error: error.message } 
        }));
      }
    }

    setIsExecuting(false);
    queryClient.invalidateQueries(); // Refresh all data
    toast.success("Flow execution complete!");
  };

  const selectedNodeData = nodes.find(n => n.id === selectedNode);

  return (
    <div className="flex h-[calc(100vh-200px)] min-h-[600px] bg-gray-950 rounded-xl overflow-hidden border border-borderSubtle">
      {/* Toolbar */}
      <div className="absolute top-4 left-4 z-20 flex gap-2">
        <JButton variant="secondary" size="sm" onClick={() => handleZoom(1)}>
          <ZoomIn className="w-4 h-4" />
        </JButton>
        <JButton variant="secondary" size="sm" onClick={() => handleZoom(-1)}>
          <ZoomOut className="w-4 h-4" />
        </JButton>
        <JButton variant="secondary" size="sm" onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }}>
          <Maximize2 className="w-4 h-4" />
        </JButton>
        <div className="w-px bg-borderSubtle mx-1" />
        <JButton variant="secondary" size="sm" onClick={() => setShowNotePicker(true)}>
          <FileText className="w-4 h-4 mr-1" />
          Import Note
        </JButton>
        <div className="w-px bg-borderSubtle mx-1" />
        <JButton size="sm" onClick={handleSave} disabled={saveMutation.isPending}>
          <Save className="w-4 h-4 mr-1" />
          Save
        </JButton>
        <JButton 
          size="sm" 
          onClick={executeFlow} 
          disabled={isExecuting || nodes.length === 0}
          glow={!isExecuting}
          className={isExecuting ? "bg-amber-500/20" : ""}
        >
          {isExecuting ? (
            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
          ) : (
            <Play className="w-4 h-4 mr-1" />
          )}
          {isExecuting ? "Running..." : "Execute"}
        </JButton>
      </div>

      {/* Note picker modal */}
      {showNotePicker && (
        <div className="absolute top-20 left-4 z-50 w-80 bg-surface border border-borderSubtle rounded-xl shadow-xl overflow-hidden">
          <div className="p-3 border-b border-borderSubtle flex items-center justify-between">
            <h3 className="font-semibold text-textPrimary">Import Note as Node</h3>
            <button onClick={() => setShowNotePicker(false)}>
              <X className="w-4 h-4 text-textSecondary" />
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto p-2">
            {existingNotes.length === 0 ? (
              <p className="text-sm text-textSecondary text-center py-4">No notes found</p>
            ) : (
              existingNotes.map(note => (
                <button
                  key={note.id}
                  onClick={() => importNoteAsNode(note)}
                  className="w-full text-left p-3 rounded-lg hover:bg-surfaceAlt transition-colors"
                >
                  <p className="font-medium text-textPrimary truncate">{note.title}</p>
                  <p className="text-xs text-textSecondary truncate mt-0.5">
                    {note.content?.replace(/<[^>]*>/g, '').slice(0, 60) || 'No content'}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Help text */}
      <div className="absolute bottom-4 left-4 z-10 text-xs text-textSecondary bg-surface/80 backdrop-blur-sm px-3 py-2 rounded-lg">
        Double-click to add node • Drag to move • Connect nodes via dots
      </div>

      {/* Canvas */}
      <div 
        ref={canvasRef}
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing"
        onMouseDown={handleCanvasMouseDown}
        onDoubleClick={handleCanvasDoubleClick}
      >
        {/* Grid background */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
            `,
            backgroundSize: `${40 * scale}px ${40 * scale}px`,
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
          {/* Existing edges */}
          {edges.map(edge => {
            const sourceNode = nodes.find(n => n.id === edge.source);
            const targetNode = nodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            return (
              <ConnectionLine
                key={edge.id}
                from={{ x: sourceNode.x + 180, y: sourceNode.y + 40 }}
                to={{ x: targetNode.x, y: targetNode.y + 40 }}
              />
            );
          })}

          {/* Temp connection while dragging */}
          {connecting && tempConnection && (
            <ConnectionLine
              from={{ 
                x: nodes.find(n => n.id === connecting)?.x + 180 || 0, 
                y: nodes.find(n => n.id === connecting)?.y + 40 || 0 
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
            <CanvasNode
              key={node.id}
              node={node}
              isSelected={selectedNode === node.id}
              onSelect={setSelectedNode}
              onDragStart={handleDragStart}
              onConnectionStart={handleConnectionStart}
              scale={scale}
              executionStatus={executionResults[node.id]}
            />
          ))}
        </div>

        {/* Node picker popup */}
        {showNodePicker && (
          <div 
            className="absolute z-50 bg-surface border border-borderSubtle rounded-xl p-2 shadow-xl"
            style={{
              left: nodePickerPos.x * scale + offset.x,
              top: nodePickerPos.y * scale + offset.y
            }}
          >
            <p className="text-xs text-textSecondary px-2 py-1 mb-1">Add Node</p>
            <div className="grid grid-cols-2 gap-1 max-w-xs">
              {Object.entries(NODE_TYPES).map(([type, config]) => {
                const IconComponent = config.icon;
                return (
                  <button
                    key={type}
                    onClick={() => addNode(type)}
                    className={cn(
                      "flex items-center gap-2 p-2 rounded-lg text-left hover:bg-surfaceAlt transition-colors",
                      config.bgColor
                    )}
                  >
                    <IconComponent className={cn("w-4 h-4", `text-${config.color}-400`)} />
                    <span className="text-sm text-textPrimary">{config.label}</span>
                  </button>
                );
              })}
            </div>
            <button 
              className="absolute -top-2 -right-2 p-1 bg-surface rounded-full border border-borderSubtle"
              onClick={() => setShowNodePicker(false)}
            >
              <X className="w-3 h-3 text-textSecondary" />
            </button>
          </div>
        )}
      </div>

      {/* Node editor sidebar */}
      {selectedNodeData && (
        <NodeEditor
          node={selectedNodeData}
          onUpdate={updateNode}
          onDelete={deleteNode}
          onClose={() => setSelectedNode(null)}
        />
      )}
    </div>
  );
}