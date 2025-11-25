import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Save, ZoomIn, ZoomOut, Maximize2, Undo2, Redo2,
  Play, Loader2, X, MousePointer, Hand, Download, Upload, Layers,
  PanelLeftClose, PanelLeft, Square, Circle, Type, StickyNote, Smile,
  Pencil, Eraser
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import NodeSidebar, { NODE_CATEGORIES } from './NodeSidebar';
import FlowNode, { NODE_CONFIG } from './FlowNode';
import MiniMap from './MiniMap';
import ShapesToolbar, { SHAPE_TYPES, CanvasShape } from './ShapesToolbar';

// Connection line with animated flow
function ConnectionLine({ from, to, isTemp = false, isSelected = false }) {
  const dx = to.x - from.x;
  const cpOffset = Math.min(Math.abs(dx) * 0.5, 150);
  const cx1 = from.x + cpOffset;
  const cy1 = from.y;
  const cx2 = to.x - cpOffset;
  const cy2 = to.y;
  const path = `M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`;

  return (
    <g>
      <path d={path} fill="none" stroke="rgba(79, 70, 229, 0.15)" strokeWidth={8} />
      <path
        d={path}
        fill="none"
        stroke={isTemp ? "rgba(79, 70, 229, 0.6)" : isSelected ? "#8b5cf6" : "rgba(79, 70, 229, 0.5)"}
        strokeWidth={isTemp ? 2 : 3}
        strokeDasharray={isTemp ? "8,4" : "none"}
        className={isTemp ? "animate-dash" : ""}
      />
      {!isTemp && (
        <circle r="3" fill="#8b5cf6">
          <animateMotion dur="2s" repeatCount="indefinite" path={path} />
        </circle>
      )}
    </g>
  );
}

// Note selector modal
function NoteSelectorModal({ notes, onSelect, onClose, position }) {
  const [search, setSearch] = useState('');
  const filtered = notes.filter(n => 
    n.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div 
      className="fixed z-[100] w-80 bg-surface border border-borderSubtle rounded-xl shadow-2xl overflow-hidden"
      style={{ left: position.x, top: position.y }}
    >
      <div className="p-3 border-b border-borderSubtle flex items-center justify-between">
        <h3 className="font-semibold text-textPrimary">Select Note</h3>
        <button onClick={onClose}>
          <X className="w-4 h-4 text-textSecondary" />
        </button>
      </div>
      <div className="p-2">
        <Input
          placeholder="Search notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 text-sm"
          autoFocus
        />
      </div>
      <div className="max-h-64 overflow-y-auto p-2 space-y-1">
        {filtered.length === 0 ? (
          <p className="text-sm text-textSecondary text-center py-4">No notes found</p>
        ) : (
          filtered.map(note => (
            <button
              key={note.id}
              onClick={() => onSelect(note)}
              className="w-full text-left p-3 rounded-lg hover:bg-surfaceAlt transition-colors"
            >
              <p className="font-medium text-textPrimary truncate">{note.title}</p>
              <p className="text-xs text-textSecondary truncate mt-0.5">
                {note.content?.replace(/<[^>]*>/g, '').slice(0, 60) || 'Empty'}
              </p>
            </button>
          ))
        )}
        <button
          onClick={() => onSelect({ isNew: true, title: 'New Note', content: '' })}
          className="w-full text-left p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors border border-primary/30"
        >
          <p className="font-medium text-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create New Note
          </p>
        </button>
      </div>
    </div>
  );
}

// Node editor panel
function NodeEditor({ node, onUpdate, onDelete, onClose, onDuplicate }) {
  const [data, setData] = useState(node.data || {});
  const config = NODE_CONFIG[node.type] || NODE_CONFIG.note;
  const Icon = config?.icon || Layers;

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
      <div className="p-4 border-b border-borderSubtle bg-surfaceAlt/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={cn("p-2.5 rounded-xl", config?.bgColor || "bg-primary/20")}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <Input
                value={data.title || config?.label || 'Node'}
                onChange={(e) => handleChange('title', e.target.value)}
                className="bg-transparent border-none p-0 h-auto text-lg font-semibold text-textPrimary"
              />
              <p className="text-xs text-textSecondary">{config?.label || 'Node'}</p>
            </div>
          </div>
          <JButton variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </JButton>
        </div>
        <div className="flex gap-2">
          <JButton variant="outline" size="sm" className="flex-1" onClick={onDuplicate}>
            Duplicate
          </JButton>
          <JButton variant="danger" size="sm" className="flex-1" onClick={() => onDelete(node.id)}>
            Delete
          </JButton>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Note with rich content */}
        {node.type === 'note' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Content (Markdown)</label>
            <Textarea
              value={data.content || ''}
              onChange={(e) => handleChange('content', e.target.value)}
              placeholder="# Heading\n\nWrite **markdown** or paste content..."
              rows={12}
              className="bg-surfaceAlt font-mono text-sm"
            />
            <p className="text-xs text-textSecondary mt-1">Supports markdown formatting</p>
          </div>
        )}

        {/* LLM */}
        {(node.type === 'llm' || node.type === 'analyzer' || node.type === 'summarizer') && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Prompt</label>
              <Textarea
                value={data.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                placeholder="Generate content about {{input}}..."
                rows={5}
                className="bg-surfaceAlt text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Temperature</label>
              <Slider
                value={[data.temperature || 0.7]}
                onValueChange={([v]) => handleChange('temperature', v)}
                min={0} max={1} step={0.1}
              />
            </div>
          </>
        )}

        {/* Store Item */}
        {node.type === 'store_item' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Price (JC)</label>
              <Input type="number" value={data.price || ''} onChange={(e) => handleChange('price', Number(e.target.value))} className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Type</label>
              <Select value={data.item_type || 'digital'} onValueChange={(v) => handleChange('item_type', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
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
              <Textarea value={data.description || ''} onChange={(e) => handleChange('description', e.target.value)} rows={3} className="bg-surfaceAlt text-sm" />
            </div>
          </>
        )}

        {/* NFT */}
        {node.type === 'nft' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Rarity</label>
              <Select value={data.rarity || 'common'} onValueChange={(v) => handleChange('rarity', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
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
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Price</label>
              <Input type="number" value={data.price || ''} onChange={(e) => handleChange('price', Number(e.target.value))} className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Editions</label>
              <Input type="number" value={data.total_editions || ''} onChange={(e) => handleChange('total_editions', Number(e.target.value))} className="bg-surfaceAlt" />
            </div>
          </>
        )}

        {/* Airdrop */}
        {node.type === 'airdrop' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Reward Type</label>
              <Select value={data.reward_type || 'jestcoin'} onValueChange={(v) => handleChange('reward_type', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="jestcoin">JestCoin</SelectItem>
                  <SelectItem value="nft">NFT</SelectItem>
                  <SelectItem value="merch">Merch</SelectItem>
                  <SelectItem value="access">Access Pass</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Amount</label>
              <Input type="number" value={data.reward_amount || ''} onChange={(e) => handleChange('reward_amount', Number(e.target.value))} className="bg-surfaceAlt" />
            </div>
          </>
        )}

        {/* User Notify */}
        {node.type === 'user_notify' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">User ID or Email</label>
              <Input value={data.user_target || ''} onChange={(e) => handleChange('user_target', e.target.value)} placeholder="{{user_id}} or email" className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Message</label>
              <Textarea value={data.message || ''} onChange={(e) => handleChange('message', e.target.value)} rows={3} className="bg-surfaceAlt text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Channel</label>
              <Select value={data.channel || 'push'} onValueChange={(v) => handleChange('channel', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="push">Push Notification</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="in_app">In-App</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Google Calendar */}
        {node.type === 'google_calendar' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Action</label>
              <Select value={data.calendar_action || 'create'} onValueChange={(v) => handleChange('calendar_action', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="create">Create Event</SelectItem>
                  <SelectItem value="list">List Events</SelectItem>
                  <SelectItem value="update">Update Event</SelectItem>
                  <SelectItem value="delete">Delete Event</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Event Title</label>
              <Input value={data.event_title || ''} onChange={(e) => handleChange('event_title', e.target.value)} className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Date/Time</label>
              <Input type="datetime-local" value={data.event_datetime || ''} onChange={(e) => handleChange('event_datetime', e.target.value)} className="bg-surfaceAlt" />
            </div>
          </>
        )}

        {/* Admin Config */}
        {node.type === 'admin_config' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Config Key</label>
              <Input value={data.config_key || ''} onChange={(e) => handleChange('config_key', e.target.value)} placeholder="platform_name" className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Value</label>
              <Textarea value={data.config_value || ''} onChange={(e) => handleChange('config_value', e.target.value)} rows={3} className="bg-surfaceAlt text-sm" />
            </div>
          </>
        )}

        {/* Condition */}
        {node.type === 'condition' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">Condition</label>
            <Input value={data.condition || ''} onChange={(e) => handleChange('condition', e.target.value)} placeholder="{{value}} > 100" className="bg-surfaceAlt font-mono" />
            <p className="text-xs text-textSecondary mt-1">True → Green | False → Red</p>
          </div>
        )}

        {/* Email */}
        {node.type === 'email' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">To</label>
              <Input value={data.to || ''} onChange={(e) => handleChange('to', e.target.value)} className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Subject</label>
              <Input value={data.subject || ''} onChange={(e) => handleChange('subject', e.target.value)} className="bg-surfaceAlt" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Body</label>
              <Textarea value={data.body || ''} onChange={(e) => handleChange('body', e.target.value)} rows={4} className="bg-surfaceAlt text-sm" />
            </div>
          </>
        )}

        {/* Community Post */}
        {node.type === 'community_post' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Content</label>
              <Textarea value={data.content || ''} onChange={(e) => handleChange('content', e.target.value)} rows={5} className="bg-surfaceAlt text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Type</label>
              <Select value={data.post_type || 'general'} onValueChange={(v) => handleChange('post_type', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="announcement">Announcement</SelectItem>
                  <SelectItem value="question">Question</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Code */}
        {node.type === 'code' && (
          <div>
            <label className="text-sm font-medium text-textSecondary mb-1.5 block">JavaScript</label>
            <Textarea value={data.code || ''} onChange={(e) => handleChange('code', e.target.value)} rows={10} className="bg-surfaceAlt font-mono text-sm" placeholder="return input.toUpperCase();" />
          </div>
        )}

        {/* Webhook */}
        {node.type === 'webhook' && (
          <>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">URL</label>
              <Input value={data.url || ''} onChange={(e) => handleChange('url', e.target.value)} className="bg-surfaceAlt font-mono text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-textSecondary mb-1.5 block">Method</label>
              <Select value={data.method || 'POST'} onValueChange={(v) => handleChange('method', v)}>
                <SelectTrigger className="bg-surfaceAlt"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}

// Colors for shapes
const SHAPE_COLORS = ['#4F46E5', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6', '#FFFFFF', 'transparent'];
const EMOJIS = ['😀', '😎', '🔥', '⭐', '❤️', '👍', '🎉', '🚀', '💡', '✅', '❌', '⚠️', '📌', '🎯', '💎', '🏆', '🎨', '🎵', '💰', '🌟'];

// Main canvas component
export default function PlannerCanvas({ flow, onSave }) {
  const queryClient = useQueryClient();
  const canvasRef = useRef(null);
  
  // Canvas state
  const [nodes, setNodes] = useState(flow?.nodes || []);
  const [edges, setEdges] = useState(flow?.edges || []);
  const [shapes, setShapes] = useState(flow?.shapes || []);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 100, y: 100 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  // UI state
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedShape, setSelectedShape] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [draggingShape, setDraggingShape] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connecting, setConnecting] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResults, setExecutionResults] = useState({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tool, setTool] = useState('select');
  const [activeColor, setActiveColor] = useState('#4F46E5');
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [showNoteSelector, setShowNoteSelector] = useState(null);
  const [history, setHistory] = useState([{ nodes: [], edges: [], shapes: [] }]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Load notes for selector
  const { data: allNotes = [] } = useQuery({
    queryKey: ['planner-notes-all'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 100),
  });

  // Canvas size
  useEffect(() => {
    const updateSize = () => {
      if (canvasRef.current) {
        setCanvasSize({ width: canvasRef.current.offsetWidth, height: canvasRef.current.offsetHeight });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Save history
  const saveHistory = useCallback((n, e, s) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ nodes: n, edges: e, shapes: s });
    setHistory(newHistory.slice(-50));
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      const state = history[historyIndex - 1];
      setNodes(state.nodes);
      setEdges(state.edges);
      setShapes(state.shapes || []);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const state = history[historyIndex + 1];
      setNodes(state.nodes);
      setEdges(state.edges);
      setShapes(state.shapes || []);
      setHistoryIndex(historyIndex + 1);
    }
  };

  // Handle drop from sidebar
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;

    const { type, label, isNode } = JSON.parse(data);
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;

    // If dropping a note node, show note selector
    if (type === 'note') {
      setShowNoteSelector({ x: e.clientX, y: e.clientY, canvasX: x, canvasY: y });
      return;
    }

    const newNode = {
      id: `node-${Date.now()}`,
      type,
      x, y,
      data: { title: label }
    };

    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    saveHistory(newNodes, edges, shapes);
  }, [nodes, edges, shapes, offset, scale, saveHistory]);

  // Handle note selection
  const handleNoteSelected = (note) => {
    if (!showNoteSelector) return;
    
    const newNode = {
      id: `node-${Date.now()}`,
      type: 'note',
      x: showNoteSelector.canvasX,
      y: showNoteSelector.canvasY,
      data: { 
        title: note.title,
        content: note.content || '',
        source_note_id: note.isNew ? null : note.id
      }
    };

    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    setShowNoteSelector(null);
    saveHistory(newNodes, edges, shapes);
  };

  // Add shape
  const addShape = (shapeType, position) => {
    const config = SHAPE_TYPES[shapeType];
    const rect = canvasRef.current.getBoundingClientRect();
    const x = position?.x || (rect.width / 2 - offset.x) / scale;
    const y = position?.y || (rect.height / 2 - offset.y) / scale;

    const newShape = {
      id: `shape-${Date.now()}`,
      shapeType,
      x, y,
      width: config?.defaultSize?.w || 100,
      height: config?.defaultSize?.h || 100,
      color: activeColor,
      text: shapeType === 'text' ? 'Text' : shapeType === 'sticky' ? 'Note...' : ''
    };

    const newShapes = [...shapes, newShape];
    setShapes(newShapes);
    setSelectedShape(newShape.id);
    saveHistory(nodes, edges, newShapes);
  };

  // Add emoji
  const addEmoji = (emoji) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (rect.width / 2 - offset.x) / scale;
    const y = (rect.height / 2 - offset.y) / scale;

    const newShape = {
      id: `shape-${Date.now()}`,
      shapeType: 'emoji',
      x, y,
      width: 50,
      height: 50,
      emoji
    };

    const newShapes = [...shapes, newShape];
    setShapes(newShapes);
    saveHistory(nodes, edges, newShapes);
  };

  // Mouse handlers
  const handleDragStart = (e, id, isShape = false) => {
    if (tool === 'pan') return;
    const item = isShape ? shapes.find(s => s.id === id) : nodes.find(n => n.id === id);
    if (!item) return;
    
    if (isShape) {
      setDraggingShape(id);
      setSelectedShape(id);
      setSelectedNode(null);
    } else {
      setDraggingNode(id);
      setSelectedNode(id);
      setSelectedShape(null);
    }
    
    const rect = canvasRef.current.getBoundingClientRect();
    setDragOffset({
      x: (e.clientX - rect.left - offset.x) / scale - item.x,
      y: (e.clientY - rect.top - offset.y) / scale - item.y
    });
  };

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingNode) {
      const newX = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const newY = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      setNodes(prev => prev.map(n => n.id === draggingNode ? { ...n, x: newX, y: newY } : n));
    }

    if (draggingShape) {
      const newX = (e.clientX - rect.left - offset.x) / scale - dragOffset.x;
      const newY = (e.clientY - rect.top - offset.y) / scale - dragOffset.y;
      setShapes(prev => prev.map(s => s.id === draggingShape ? { ...s, x: newX, y: newY } : s));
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
  }, [draggingNode, draggingShape, dragOffset, scale, offset, isPanning, panStart, connecting]);

  const handleMouseUp = useCallback((e) => {
    if (draggingNode) {
      saveHistory(nodes, edges, shapes);
      setDraggingNode(null);
    }
    if (draggingShape) {
      saveHistory(nodes, edges, shapes);
      setDraggingShape(null);
    }
    if (isPanning) setIsPanning(false);

    if (connecting && tempConnection) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offset.x) / scale;
      const mouseY = (e.clientY - rect.top - offset.y) / scale;

      const targetNode = nodes.find(n => {
        const dx = mouseX - n.x;
        const dy = mouseY - (n.y + 50);
        return dx >= -20 && dx <= 30 && Math.abs(dy) <= 40;
      });

      if (targetNode && targetNode.id !== connecting.nodeId) {
        const exists = edges.some(ed => ed.source === connecting.nodeId && ed.target === targetNode.id);
        if (!exists) {
          const newEdges = [...edges, { id: `edge-${Date.now()}`, source: connecting.nodeId, target: targetNode.id }];
          setEdges(newEdges);
          saveHistory(nodes, newEdges, shapes);
        }
      }
      setConnecting(null);
      setTempConnection(null);
    }
  }, [draggingNode, draggingShape, isPanning, connecting, tempConnection, nodes, edges, shapes, offset, scale, saveHistory]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Keyboard
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNode) deleteNode(selectedNode);
        if (selectedShape) deleteShape(selectedShape);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedNode, selectedShape]);

  // Canvas events
  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.closest('svg')) {
      setSelectedNode(null);
      setSelectedShape(null);
      if (tool === 'pan' || e.button === 1) {
        setIsPanning(true);
        setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
      }
    }
  };

  const handleCanvasDoubleClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    setShowNoteSelector({ x: e.clientX, y: e.clientY, canvasX: x, canvasY: y });
  };

  // Node/shape operations
  const updateNode = (id, updates) => setNodes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  const deleteNode = (id) => {
    const newNodes = nodes.filter(n => n.id !== id);
    const newEdges = edges.filter(e => e.source !== id && e.target !== id);
    setNodes(newNodes);
    setEdges(newEdges);
    setSelectedNode(null);
    saveHistory(newNodes, newEdges, shapes);
  };
  const deleteShape = (id) => {
    const newShapes = shapes.filter(s => s.id !== id);
    setShapes(newShapes);
    setSelectedShape(null);
    saveHistory(nodes, edges, newShapes);
  };
  const duplicateNode = (id) => {
    const node = nodes.find(n => n.id === id);
    if (!node) return;
    const newNode = { ...node, id: `node-${Date.now()}`, x: node.x + 50, y: node.y + 50, data: { ...node.data } };
    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    saveHistory(newNodes, edges, shapes);
  };

  // Zoom
  const handleZoom = (dir) => setScale(prev => Math.max(0.25, Math.min(2, prev + dir * 0.1)));
  const handleWheel = useCallback((e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setScale(prev => Math.max(0.25, Math.min(2, prev + (e.deltaY > 0 ? -0.1 : 0.1))));
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  // Save
  const saveMutation = useMutation({
    mutationFn: (data) => flow?.id ? base44.entities.PlannerFlow.update(flow.id, data) : base44.entities.PlannerFlow.create(data),
    onSuccess: () => { queryClient.invalidateQueries(['planner-flows']); toast.success("Saved!"); }
  });

  const handleSave = () => {
    saveMutation.mutate({ title: flow?.title || "Untitled", nodes, edges, shapes, status: "draft" });
  };

  // Execute
  const executeFlow = async () => {
    if (nodes.length === 0) return;
    setIsExecuting(true);
    setExecutionResults({});

    for (const node of nodes) {
      setExecutionResults(prev => ({ ...prev, [node.id]: { status: 'running' } }));
      try {
        let result = null;
        switch (node.type) {
          case 'llm':
            if (node.data?.prompt) {
              const r = await base44.integrations.Core.InvokeLLM({ prompt: node.data.prompt });
              result = { output: r };
            }
            break;
          case 'store_item':
            if (node.data?.title) {
              const item = await base44.entities.StoreItem.create({ title: node.data.title, price: node.data.price || 100, type: node.data.item_type || 'digital', status: 'active' });
              result = { created: item, entity: 'StoreItem' };
            }
            break;
          case 'airdrop':
            if (node.data?.title) {
              const a = await base44.entities.AirdropCampaign.create({ title: node.data.title, reward_type: node.data.reward_type || 'jestcoin', reward_amount: node.data.reward_amount || 100, status: 'active' });
              result = { created: a, entity: 'AirdropCampaign' };
            }
            break;
          case 'nft':
            if (node.data?.title) {
              const t = await base44.entities.JestToken.create({ name: node.data.title, rarity: node.data.rarity || 'common', price: node.data.price || 100, token_type: 'collectible', is_for_sale: true });
              result = { created: t, entity: 'JestToken' };
            }
            break;
          case 'community_post':
            if (node.data?.content) {
              const p = await base44.entities.CommunityPost.create({ content: node.data.content, author_id: 'flow', author_name: 'Flow', author_persona: 'artist', post_type: node.data.post_type || 'general' });
              result = { created: p, entity: 'CommunityPost' };
            }
            break;
          case 'email':
            if (node.data?.to) {
              await base44.integrations.Core.SendEmail({ to: node.data.to, subject: node.data.subject || '', body: node.data.body || '' });
              result = { sent: true };
            }
            break;
          default:
            result = { executed: true };
        }
        setExecutionResults(prev => ({ ...prev, [node.id]: { status: 'success', result } }));
        await new Promise(r => setTimeout(r, 300));
      } catch (err) {
        setExecutionResults(prev => ({ ...prev, [node.id]: { status: 'error', error: err.message } }));
      }
    }
    setIsExecuting(false);
    queryClient.invalidateQueries();
    toast.success("Flow executed!");
  };

  const selectedNodeData = nodes.find(n => n.id === selectedNode);

  return (
    <div className="flex h-full bg-gray-950 overflow-hidden">
      {/* Sidebar */}
      <NodeSidebar 
        collapsed={sidebarCollapsed} 
        onDragStart={() => {}}
        onAddNote={(note) => {
          const newNode = {
            id: `node-${Date.now()}`,
            type: 'note',
            x: 200, y: 200,
            data: { title: note.title, content: note.content, source_note_id: note.id }
          };
          const newNodes = [...nodes, newNode];
          setNodes(newNodes);
          setSelectedNode(newNode.id);
          saveHistory(newNodes, edges, shapes);
        }}
      />

      {/* Canvas area */}
      <div className="flex-1 flex flex-col relative">
        {/* Top toolbar */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="flex items-center gap-1 bg-surface/95 backdrop-blur-sm rounded-lg border border-borderSubtle p-1">
              <JButton variant={sidebarCollapsed ? "secondary" : "ghost"} size="sm" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
                {sidebarCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </JButton>
              <div className="w-px h-5 bg-borderSubtle" />
              <JButton variant={tool === 'select' ? "default" : "ghost"} size="sm" onClick={() => setTool('select')}><MousePointer className="w-4 h-4" /></JButton>
              <JButton variant={tool === 'pan' ? "default" : "ghost"} size="sm" onClick={() => setTool('pan')}><Hand className="w-4 h-4" /></JButton>
              <div className="w-px h-5 bg-borderSubtle" />
              <JButton variant="ghost" size="sm" onClick={undo} disabled={historyIndex <= 0}><Undo2 className="w-4 h-4" /></JButton>
              <JButton variant="ghost" size="sm" onClick={redo} disabled={historyIndex >= history.length - 1}><Redo2 className="w-4 h-4" /></JButton>
            </div>

            {/* Shapes toolbar */}
            <ShapesToolbar
              activeTool={tool}
              onToolChange={setTool}
              activeColor={activeColor}
              onColorChange={setActiveColor}
              onAddShape={addShape}
              onAddEmoji={addEmoji}
              onAddText={() => addShape('text')}
            />
          </div>

          {/* Center zoom */}
          <div className="flex items-center gap-1 bg-surface/95 backdrop-blur-sm rounded-lg border border-borderSubtle p-1 pointer-events-auto">
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(-1)}><ZoomOut className="w-4 h-4" /></JButton>
            <span className="text-xs text-textSecondary w-10 text-center">{Math.round(scale * 100)}%</span>
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(1)}><ZoomIn className="w-4 h-4" /></JButton>
            <JButton variant="ghost" size="sm" onClick={() => { setScale(1); setOffset({ x: 100, y: 100 }); }}><Maximize2 className="w-4 h-4" /></JButton>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 bg-surface/95 backdrop-blur-sm rounded-lg border border-borderSubtle p-1 pointer-events-auto">
            <JButton variant="ghost" size="sm" onClick={handleSave} disabled={saveMutation.isPending}>
              <Save className="w-4 h-4 mr-1" /> Save
            </JButton>
            <JButton size="sm" onClick={executeFlow} disabled={isExecuting || nodes.length === 0} glow={!isExecuting && nodes.length > 0}>
              {isExecuting ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
              {isExecuting ? "Running..." : "Run"}
            </JButton>
          </div>
        </div>

        {/* Canvas */}
        <div 
          ref={canvasRef}
          className={cn("flex-1 relative overflow-hidden", tool === 'pan' ? "cursor-grab active:cursor-grabbing" : "cursor-default")}
          onMouseDown={handleCanvasMouseDown}
          onDoubleClick={handleCanvasDoubleClick}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
        >
          {/* Dotted grid pattern */}
          <div 
            className="absolute inset-0 pointer-events-none" 
            style={{ 
              backgroundImage: `
                radial-gradient(circle, rgba(99, 102, 241, 0.15) 1.5px, transparent 1.5px),
                radial-gradient(circle, rgba(99, 102, 241, 0.08) 1px, transparent 1px)
              `, 
              backgroundSize: `${30 * scale}px ${30 * scale}px, ${10 * scale}px ${10 * scale}px`, 
              backgroundPosition: `${offset.x}px ${offset.y}px` 
            }} 
          />

          {/* SVG connections */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
            <style>{`@keyframes dash { to { stroke-dashoffset: -12; } } .animate-dash { animation: dash 0.5s linear infinite; }`}</style>
            {edges.map(edge => {
              const s = nodes.find(n => n.id === edge.source);
              const t = nodes.find(n => n.id === edge.target);
              if (!s || !t) return null;
              return <ConnectionLine key={edge.id} from={{ x: s.x + 220, y: s.y + 50 }} to={{ x: t.x, y: t.y + 50 }} />;
            })}
            {connecting && tempConnection && <ConnectionLine from={{ x: nodes.find(n => n.id === connecting.nodeId)?.x + 220 || 0, y: nodes.find(n => n.id === connecting.nodeId)?.y + 50 || 0 }} to={tempConnection} isTemp />}
          </svg>

          {/* Items layer */}
          <div className="absolute inset-0" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
            {/* Shapes */}
            {shapes.map(shape => (
              <CanvasShape
                key={shape.id}
                shape={shape}
                isSelected={selectedShape === shape.id}
                onSelect={setSelectedShape}
                onDragStart={(e, id) => handleDragStart(e, id, true)}
                onDelete={deleteShape}
              />
            ))}

            {/* Nodes */}
            {nodes.map(node => (
              <FlowNode
                key={node.id}
                node={node}
                isSelected={selectedNode === node.id}
                onSelect={setSelectedNode}
                onDragStart={(e, id) => handleDragStart(e, id, false)}
                onConnectionStart={(e, nodeId, handle) => { e.stopPropagation(); setConnecting({ nodeId, handle }); setTempConnection({ x: nodes.find(n => n.id === nodeId)?.x + 220 || 0, y: nodes.find(n => n.id === nodeId)?.y + 50 || 0 }); }}
                executionStatus={executionResults[node.id]}
                onDelete={deleteNode}
              />
            ))}
          </div>

          {/* Empty state */}
          {nodes.length === 0 && shapes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Layers className="w-16 h-16 text-textSecondary/30 mx-auto mb-4" />
                <p className="text-textSecondary text-lg">Double-click to add note or drag nodes from sidebar</p>
              </div>
            </div>
          )}
        </div>

        {/* Note selector modal */}
        {showNoteSelector && (
          <NoteSelectorModal
            notes={allNotes}
            position={showNoteSelector}
            onSelect={handleNoteSelected}
            onClose={() => setShowNoteSelector(null)}
          />
        )}

        {/* Minimap */}
        <div className="absolute bottom-4 right-4 z-10">
          <MiniMap nodes={nodes} edges={edges} scale={scale} offset={offset} viewportBounds={canvasSize} onNavigate={setOffset} />
        </div>

        {/* Status */}
        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 text-xs text-textSecondary bg-surface/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-borderSubtle">
          <span>{nodes.length} nodes</span>
          <span className="w-px h-3 bg-borderSubtle" />
          <span>{shapes.length} shapes</span>
          <span className="w-px h-3 bg-borderSubtle" />
          <span>{edges.length} connections</span>
        </div>
      </div>

      {/* Node editor */}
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