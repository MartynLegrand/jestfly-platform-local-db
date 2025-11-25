import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import ReactQuill from 'react-quill';
import {
  Plus, Trash2, Save, Loader2, X, Layers, ChevronLeft, 
  FileText, Grid3X3, Search, Pin, MoreHorizontal, Edit2
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import NodeSidebar from './NodeSidebar';
import FlowNode, { NODE_CONFIG } from './FlowNode';
import MiniMap from './MiniMap';
import FriendlyNodeEditor from './FriendlyNodeEditor';
import CanvasToolbar, { SHAPE_TYPES, COLORS, EMOJIS } from './CanvasToolbar';

// Quill config
const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    ['blockquote', 'code-block'],
    ['link'],
    ['clean']
  ],
};

// Connection line
function ConnectionLine({ from, to, isTemp = false }) {
  const dx = to.x - from.x;
  const cpOffset = Math.min(Math.abs(dx) * 0.5, 150);
  const path = `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y}, ${to.x - cpOffset} ${to.y}, ${to.x} ${to.y}`;

  return (
    <g>
      <path d={path} fill="none" stroke="rgba(79, 70, 229, 0.15)" strokeWidth={8} />
      <path d={path} fill="none" stroke={isTemp ? "rgba(79, 70, 229, 0.6)" : "rgba(99, 102, 241, 0.7)"} strokeWidth={isTemp ? 2 : 3} strokeDasharray={isTemp ? "8,4" : "none"} />
      {!isTemp && <circle r="4" fill="#818cf8"><animateMotion dur="2s" repeatCount="indefinite" path={path} /></circle>}
    </g>
  );
}

// Canvas Shape component
function CanvasShape({ shape, isSelected, onSelect, onDragStart, onDelete, onTextChange, onResizeStart, onUpdateStyle }) {
  const [showTextEditor, setShowTextEditor] = useState(false);
  const { shapeType, x, y, width, height, color, text, emoji, fontSize, fontWeight, textAlign } = shape;
  const fill = color || '#4F46E5';
  const textStyle = {
    fontSize: fontSize || 16,
    fontWeight: fontWeight || 'normal',
    textAlign: textAlign || 'left',
    color: fill
  };

  const renderShape = () => {
    switch (shapeType) {
      case 'rectangle':
        return <div className="rounded-lg w-full h-full" style={{ backgroundColor: fill }} />;
      case 'circle':
        return <div className="rounded-full w-full h-full" style={{ backgroundColor: fill }} />;
      case 'triangle':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon points="50,10 90,90 10,90" fill={fill} />
          </svg>
        );
      case 'star':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35" fill={fill} />
          </svg>
        );
      case 'hexagon':
        return (
          <svg width={width} height={height} viewBox="0 0 100 100">
            <polygon points="50,5 93,25 93,75 50,95 7,75 7,25" fill={fill} />
          </svg>
        );
      case 'line':
        return <div className="w-full" style={{ height: 4, backgroundColor: fill, marginTop: height / 2 - 2 }} />;
      case 'arrow':
        return (
          <svg width={width} height={20} style={{ overflow: 'visible' }}>
            <defs><marker id={`arrow-${shape.id}`} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0, 10 3.5, 0 7" fill={fill} /></marker></defs>
            <line x1="0" y1="10" x2={width - 10} y2="10" stroke={fill} strokeWidth="3" markerEnd={`url(#arrow-${shape.id})`} />
          </svg>
        );
      case 'text':
        return (
          <div 
            className="w-full h-full flex items-center cursor-text select-none" 
            style={textStyle}
            onDoubleClick={() => setShowTextEditor(true)}
          >
            {text || 'Clique duplo para editar'}
          </div>
        );
      case 'sticky':
        return (
          <div 
            className="w-full h-full rounded-lg p-3 shadow-lg cursor-text" 
            style={{ backgroundColor: fill, color: ['#FFFFFF', '#F59E0B', '#10B981'].includes(fill) ? '#000' : '#fff' }}
            onDoubleClick={() => setShowTextEditor(true)}
          >
            <p className="text-sm whitespace-pre-wrap">{text || 'Clique duplo para editar...'}</p>
          </div>
        );
      case 'emoji':
        return <div className="flex items-center justify-center" style={{ fontSize: Math.min(width, height) * 0.8 }}>{emoji}</div>;
      default:
        return null;
    }
  };

  return (
    <>
      <div
        className={cn("absolute select-none", isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-transparent rounded-lg")}
        style={{ left: x, top: y, width, height, zIndex: isSelected ? 50 : 5, cursor: 'move' }}
        onMouseDown={(e) => { e.stopPropagation(); onSelect(shape.id); onDragStart(e, shape.id); }}
      >
        {renderShape()}
        
        {/* Invisible resize handles */}
        <div className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize" onMouseDown={(e) => { e.stopPropagation(); onResizeStart?.(e, shape.id); }} />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-8 cursor-e-resize" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-2 cursor-s-resize" />
        
        {isSelected && (
          <button
            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 z-40"
            onClick={(e) => { e.stopPropagation(); onDelete(shape.id); }}
          >
            <X className="w-3 h-3 text-white" />
          </button>
        )}
      </div>

      {/* Text Editor Popup */}
      {showTextEditor && (shapeType === 'text' || shapeType === 'sticky') && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50"
          onClick={() => setShowTextEditor(false)}
        >
          <div 
            className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl p-4 min-w-[320px] max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-white">Editar Texto</span>
              <button onClick={() => setShowTextEditor(false)} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {shapeType === 'text' ? (
              <input
                autoFocus
                value={text || ''}
                onChange={(e) => onTextChange(shape.id, e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white mb-3"
                placeholder="Digite seu texto..."
              />
            ) : (
              <textarea
                autoFocus
                value={text || ''}
                onChange={(e) => onTextChange(shape.id, e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white mb-3 resize-none"
                rows={4}
                placeholder="Digite seu texto..."
              />
            )}

            {/* Typography controls */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 w-16">Tamanho</span>
                <div className="flex items-center gap-1 flex-1">
                  {[12, 14, 16, 20, 24, 32, 48].map(size => (
                    <button
                      key={size}
                      onClick={() => onUpdateStyle(shape.id, { fontSize: size })}
                      className={cn(
                        "px-2 py-1 text-xs rounded",
                        (fontSize || 16) === size ? "bg-primary text-white" : "bg-gray-800 text-gray-400 hover:text-white"
                      )}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 w-16">Peso</span>
                <div className="flex items-center gap-1">
                  {[
                    { value: 'normal', label: 'Regular' },
                    { value: '500', label: 'Medium' },
                    { value: 'bold', label: 'Bold' }
                  ].map(w => (
                    <button
                      key={w.value}
                      onClick={() => onUpdateStyle(shape.id, { fontWeight: w.value })}
                      className={cn(
                        "px-3 py-1 text-xs rounded",
                        (fontWeight || 'normal') === w.value ? "bg-primary text-white" : "bg-gray-800 text-gray-400 hover:text-white"
                      )}
                      style={{ fontWeight: w.value }}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 w-16">Cor</span>
                <div className="flex items-center gap-1">
                  {COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => onUpdateStyle(shape.id, { color: c })}
                      className={cn(
                        "w-6 h-6 rounded border",
                        fill === c ? "ring-2 ring-primary ring-offset-1 ring-offset-gray-900" : "border-gray-700"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button 
              onClick={() => setShowTextEditor(false)}
              className="w-full mt-4 bg-primary text-white py-2 rounded-lg text-sm font-medium hover:bg-primary/90"
            >
              Concluído
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// Main workspace component with tabs for Canvas and Notes
export default function PlannerWorkspace({ flow, onBack }) {
  const queryClient = useQueryClient();
  const canvasRef = useRef(null);
  
  // View mode: 'canvas' or 'notes'
  const [viewMode, setViewMode] = useState('canvas');
  const [selectedNote, setSelectedNote] = useState(null);
  
  // Canvas state
  const [nodes, setNodes] = useState(flow?.nodes || []);
  const [edges, setEdges] = useState(flow?.edges || []);
  const [shapes, setShapes] = useState(flow?.shapes || []);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 100, y: 100 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedShape, setSelectedShape] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [draggingShape, setDraggingShape] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connecting, setConnecting] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [resizingShape, setResizingShape] = useState(null);
  const [resizeStart, setResizeStart] = useState({ width: 0, height: 0, mouseX: 0, mouseY: 0 });
  const [executionResults, setExecutionResults] = useState({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tool, setTool] = useState('select');
  const [activeColor, setActiveColor] = useState('#4F46E5');
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [history, setHistory] = useState([{ nodes: [], edges: [], shapes: [] }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  // Notes
  const { data: allNotes = [], isLoading: notesLoading } = useQuery({
    queryKey: ['planner-notes'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 100),
  });

  const [noteSearch, setNoteSearch] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const filteredNotes = allNotes.filter(n => 
    n.title?.toLowerCase().includes(noteSearch.toLowerCase()) ||
    n.content?.toLowerCase().includes(noteSearch.toLowerCase())
  );

  // Canvas size
  useEffect(() => {
    const updateSize = () => {
      if (canvasRef.current) setCanvasSize({ width: canvasRef.current.offsetWidth, height: canvasRef.current.offsetHeight });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // History
  const saveHistory = useCallback((n, e, s) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ nodes: n, edges: e, shapes: s });
    setHistory(newHistory.slice(-50));
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = () => { if (historyIndex > 0) { const s = history[historyIndex - 1]; setNodes(s.nodes); setEdges(s.edges); setShapes(s.shapes || []); setHistoryIndex(historyIndex - 1); } };
  const redo = () => { if (historyIndex < history.length - 1) { const s = history[historyIndex + 1]; setNodes(s.nodes); setEdges(s.edges); setShapes(s.shapes || []); setHistoryIndex(historyIndex + 1); } };

  // Handle drop
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    if (isLocked) return;
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;
    const { type, label } = JSON.parse(data);
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    const newNode = { id: `node-${Date.now()}`, type, x, y, data: { title: label } };
    const newNodes = [...nodes, newNode];
    setNodes(newNodes);
    setSelectedNode(newNode.id);
    saveHistory(newNodes, edges, shapes);
  }, [nodes, edges, shapes, offset, scale, saveHistory, isLocked]);

  // Add shape
  const addShape = (shapeType) => {
    if (isLocked) return;
    const config = SHAPE_TYPES[shapeType];
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (rect.width / 2 - offset.x) / scale;
    const y = (rect.height / 2 - offset.y) / scale;
    const newShape = {
      id: `shape-${Date.now()}`,
      shapeType,
      x, y,
      width: config?.size?.w || 100,
      height: config?.size?.h || 100,
      color: activeColor,
      text: shapeType === 'text' ? 'Text' : shapeType === 'sticky' ? '' : ''
    };
    const newShapes = [...shapes, newShape];
    setShapes(newShapes);
    setSelectedShape(newShape.id);
    saveHistory(nodes, edges, newShapes);
  };

  const addEmoji = (emoji) => {
    if (isLocked) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const newShape = { id: `shape-${Date.now()}`, shapeType: 'emoji', x: (rect.width / 2 - offset.x) / scale, y: (rect.height / 2 - offset.y) / scale, width: 60, height: 60, emoji };
    setShapes([...shapes, newShape]);
    saveHistory(nodes, edges, [...shapes, newShape]);
  };

  const updateShapeText = (id, text) => {
    setShapes(prev => prev.map(s => s.id === id ? { ...s, text } : s));
  };

  const updateShapeStyle = (id, styles) => {
    setShapes(prev => prev.map(s => s.id === id ? { ...s, ...styles } : s));
  };

  // Drag handlers
  const handleDragStart = (e, id, isShape = false) => {
    if (tool === 'pan' || isLocked) return;
    const item = isShape ? shapes.find(s => s.id === id) : nodes.find(n => n.id === id);
    if (!item) return;
    if (isShape) { setDraggingShape(id); setSelectedShape(id); setSelectedNode(null); }
    else { setDraggingNode(id); setSelectedNode(id); setSelectedShape(null); }
    const rect = canvasRef.current.getBoundingClientRect();
    setDragOffset({ x: (e.clientX - rect.left - offset.x) / scale - item.x, y: (e.clientY - rect.top - offset.y) / scale - item.y });
  };

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (draggingNode) { setNodes(prev => prev.map(n => n.id === draggingNode ? { ...n, x: (e.clientX - rect.left - offset.x) / scale - dragOffset.x, y: (e.clientY - rect.top - offset.y) / scale - dragOffset.y } : n)); }
    if (draggingShape) { setShapes(prev => prev.map(s => s.id === draggingShape ? { ...s, x: (e.clientX - rect.left - offset.x) / scale - dragOffset.x, y: (e.clientY - rect.top - offset.y) / scale - dragOffset.y } : s)); }
    if (isPanning) { setOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y }); }
    if (connecting) { setTempConnection({ x: (e.clientX - rect.left - offset.x) / scale, y: (e.clientY - rect.top - offset.y) / scale }); }
    if (resizingShape) {
      const deltaX = (e.clientX - resizeStart.mouseX) / scale;
      const deltaY = (e.clientY - resizeStart.mouseY) / scale;
      const newWidth = Math.max(40, resizeStart.width + deltaX);
      const newHeight = Math.max(40, resizeStart.height + deltaY);
      setShapes(prev => prev.map(s => s.id === resizingShape ? { ...s, width: newWidth, height: newHeight } : s));
    }
  }, [draggingNode, draggingShape, dragOffset, scale, offset, isPanning, panStart, connecting, resizingShape, resizeStart]);

  const handleMouseUp = useCallback((e) => {
    if (draggingNode || draggingShape || resizingShape) saveHistory(nodes, edges, shapes);
    setDraggingNode(null);
    setDraggingShape(null);
    setIsPanning(false);
    setResizingShape(null);
    if (connecting && tempConnection) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offset.x) / scale;
      const mouseY = (e.clientY - rect.top - offset.y) / scale;
      const targetNode = nodes.find(n => mouseX >= n.x - 20 && mouseX <= n.x + 30 && Math.abs(mouseY - (n.y + 50)) <= 40);
      const targetShape = shapes.find(s => mouseX >= s.x && mouseX <= s.x + s.width && mouseY >= s.y && mouseY <= s.y + s.height);
      const target = targetNode || targetShape;
      if (target && target.id !== connecting.id) {
        const exists = edges.some(ed => ed.source === connecting.id && ed.target === target.id);
        if (!exists) {
          const newEdges = [...edges, { id: `edge-${Date.now()}`, source: connecting.id, target: target.id }];
          setEdges(newEdges);
          saveHistory(nodes, newEdges, shapes);
        }
      }
    }
    setConnecting(null);
    setTempConnection(null);
  }, [draggingNode, draggingShape, isPanning, connecting, tempConnection, nodes, edges, shapes, offset, scale, saveHistory]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, [handleMouseMove, handleMouseUp]);

  // Keyboard
  useEffect(() => {
    const handleKey = (e) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isLocked) {
        if (selectedNode) deleteNode(selectedNode);
        if (selectedShape) deleteShape(selectedShape);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); handleSave(); }
      if (e.key === 'v' || e.key === 'V') setTool('select');
      if (e.key === 'h' || e.key === 'H') setTool('pan');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedNode, selectedShape, isLocked]);

  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.closest('svg')) {
      setSelectedNode(null);
      setSelectedShape(null);
      if (tool === 'pan' || e.button === 1) { setIsPanning(true); setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y }); }
    }
  };

  // Operations
  const updateNode = (id, updates) => setNodes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  const deleteNode = (id) => { setNodes(nodes.filter(n => n.id !== id)); setEdges(edges.filter(e => e.source !== id && e.target !== id)); setSelectedNode(null); saveHistory(nodes.filter(n => n.id !== id), edges.filter(e => e.source !== id && e.target !== id), shapes); };
  const deleteShape = (id) => { setShapes(shapes.filter(s => s.id !== id)); setEdges(edges.filter(e => e.source !== id && e.target !== id)); setSelectedShape(null); saveHistory(nodes, edges.filter(e => e.source !== id && e.target !== id), shapes.filter(s => s.id !== id)); };

  // Zoom
  const handleWheel = useCallback((e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setScale(prev => Math.max(0.25, Math.min(2, prev + (e.deltaY > 0 ? -0.1 : 0.1)))); } }, []);
  useEffect(() => { const c = canvasRef.current; if (c) { c.addEventListener('wheel', handleWheel, { passive: false }); return () => c.removeEventListener('wheel', handleWheel); } }, [handleWheel]);

  // Save
  const saveMutation = useMutation({
    mutationFn: (data) => flow?.id ? base44.entities.PlannerFlow.update(flow.id, data) : base44.entities.PlannerFlow.create(data),
    onSuccess: () => { queryClient.invalidateQueries(['planner-flows']); toast.success("Salvo!"); }
  });
  const handleSave = () => { saveMutation.mutate({ title: flow?.title || "Untitled", nodes, edges, shapes, status: "draft" }); };

  // Execute
  const executeFlow = async () => {
    if (nodes.length === 0) return;
    setIsExecuting(true);
    for (const node of nodes) {
      setExecutionResults(prev => ({ ...prev, [node.id]: { status: 'running' } }));
      try {
        let result = null;
        if (node.type === 'llm' && node.data?.prompt) {
          const r = await base44.integrations.Core.InvokeLLM({ prompt: node.data.prompt });
          result = { output: r };
        }
        setExecutionResults(prev => ({ ...prev, [node.id]: { status: 'success', result } }));
        await new Promise(r => setTimeout(r, 300));
      } catch (err) {
        setExecutionResults(prev => ({ ...prev, [node.id]: { status: 'error', error: err.message } }));
      }
    }
    setIsExecuting(false);
    toast.success("Flow executed!");
  };

  // Get edge positions
  const getItemCenter = (id) => {
    const node = nodes.find(n => n.id === id);
    if (node) return { x: node.x + 240, y: node.y + 50 };
    const shape = shapes.find(s => s.id === id);
    if (shape) return { x: shape.x + shape.width, y: shape.y + shape.height / 2 };
    return { x: 0, y: 0 };
  };

  const getItemInput = (id) => {
    const node = nodes.find(n => n.id === id);
    if (node) return { x: node.x, y: node.y + 50 };
    const shape = shapes.find(s => s.id === id);
    if (shape) return { x: shape.x, y: shape.y + shape.height / 2 };
    return { x: 0, y: 0 };
  };

  const selectedNodeData = nodes.find(n => n.id === selectedNode);

  // Note operations
  const saveNote = async () => {
    setSavingNote(true);
    try {
      if (selectedNote?.id) {
        await base44.entities.PlannerNote.update(selectedNote.id, { title: noteTitle, content: noteContent });
      } else {
        await base44.entities.PlannerNote.create({ title: noteTitle, content: noteContent });
      }
      queryClient.invalidateQueries(['planner-notes']);
      toast.success('Nota salva!');
      setSelectedNote(null);
      setNoteTitle('');
      setNoteContent('');
    } catch (e) {
      toast.error('Erro ao salvar');
    }
    setSavingNote(false);
  };

  const deleteNote = async (id) => {
    if (!confirm('Excluir esta nota?')) return;
    await base44.entities.PlannerNote.delete(id);
    queryClient.invalidateQueries(['planner-notes']);
    if (selectedNote?.id === id) {
      setSelectedNote(null);
      setNoteTitle('');
      setNoteContent('');
    }
    toast.success('Nota excluída');
  };

  const openNote = (note) => {
    setSelectedNote(note);
    setNoteTitle(note.title || '');
    setNoteContent(note.content || '');
  };

  const createNewNote = () => {
    setSelectedNote({ id: null });
    setNoteTitle('');
    setNoteContent('');
  };

  return (
    <div className="flex h-full bg-gray-950 overflow-hidden">
      {/* Left Sidebar - Tabs for Canvas/Notes */}
      <div className="w-64 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
        {/* View Mode Tabs */}
        <div className="flex border-b border-gray-800">
          <button
            onClick={() => setViewMode('canvas')}
            className={cn(
              "flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors",
              viewMode === 'canvas' 
                ? "text-white bg-gray-800 border-b-2 border-primary" 
                : "text-gray-500 hover:text-white"
            )}
          >
            <Grid3X3 className="w-4 h-4" />
            Canvas
          </button>
          <button
            onClick={() => setViewMode('notes')}
            className={cn(
              "flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors",
              viewMode === 'notes' 
                ? "text-white bg-gray-800 border-b-2 border-primary" 
                : "text-gray-500 hover:text-white"
            )}
          >
            <FileText className="w-4 h-4" />
            Notes
          </button>
        </div>

        {/* Content based on view mode */}
        {viewMode === 'canvas' ? (
          <NodeSidebar 
            collapsed={false}
            onAddNote={(note) => {
              const newNode = { id: `node-${Date.now()}`, type: 'note', x: 200, y: 200, data: { title: note.title, content: note.content } };
              setNodes([...nodes, newNode]);
              setSelectedNode(newNode.id);
              saveHistory([...nodes, newNode], edges, shapes);
            }}
            onEditNote={(note) => {
              setViewMode('notes');
              openNote(note);
            }}
            embedded
          />
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Notes Search & New */}
            <div className="p-3 border-b border-gray-800">
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <Input
                  value={noteSearch}
                  onChange={(e) => setNoteSearch(e.target.value)}
                  placeholder="Buscar notas..."
                  className="pl-9 bg-gray-800 border-gray-700 text-sm"
                />
              </div>
              <button
                onClick={createNewNote}
                className="w-full py-2 text-sm text-primary hover:bg-primary/10 rounded-lg flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Nova Nota
              </button>
            </div>

            {/* Notes List */}
            <div className="flex-1 overflow-y-auto p-2">
              {notesLoading ? (
                <div className="text-center py-8 text-gray-500">Carregando...</div>
              ) : filteredNotes.length === 0 ? (
                <div className="text-center py-8 text-gray-500 text-sm">Nenhuma nota</div>
              ) : (
                <div className="space-y-1">
                  {filteredNotes.map(note => (
                    <div
                      key={note.id}
                      onClick={() => openNote(note)}
                      className={cn(
                        "p-3 rounded-lg cursor-pointer group",
                        selectedNote?.id === note.id 
                          ? "bg-primary/20 border border-primary/30" 
                          : "hover:bg-gray-800"
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {note.is_pinned && <Pin className="w-3 h-3 text-primary" />}
                            <h4 className="text-sm font-medium text-white truncate">{note.title || 'Sem título'}</h4>
                          </div>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {note.content?.replace(/<[^>]*>/g, '').slice(0, 60) || 'Vazio'}
                          </p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <button className="p-1 opacity-0 group-hover:opacity-100 hover:bg-gray-700 rounded">
                              <MoreHorizontal className="w-4 h-4 text-gray-500" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700">
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }} className="text-red-400">
                              <Trash2 className="w-4 h-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {viewMode === 'canvas' ? (
          <>
            {/* Toolbar */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20">
              <CanvasToolbar
                tool={tool}
                setTool={setTool}
                scale={scale}
                setScale={setScale}
                setOffset={setOffset}
                activeColor={activeColor}
                setActiveColor={setActiveColor}
                onUndo={undo}
                onRedo={redo}
                canUndo={historyIndex > 0}
                canRedo={historyIndex < history.length - 1}
                onAddShape={addShape}
                onAddEmoji={addEmoji}
                onSave={handleSave}
                onExecute={executeFlow}
                isSaving={saveMutation.isPending}
                isExecuting={isExecuting}
                hasNodes={nodes.length > 0}
                isLocked={isLocked}
                setIsLocked={setIsLocked}
              />
            </div>

            {/* Canvas */}
            <div 
              ref={canvasRef}
              className={cn("flex-1 relative", tool === 'pan' ? "cursor-grab active:cursor-grabbing" : "cursor-default")}
              style={{ overflow: 'hidden' }}
              onMouseDown={handleCanvasMouseDown}
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
            >
              {/* Grid */}
              <div className="absolute inset-0 pointer-events-none" style={{ 
                backgroundImage: `radial-gradient(circle, rgba(99, 102, 241, 0.2) 1.5px, transparent 1.5px)`,
                backgroundSize: `${24 * scale}px ${24 * scale}px`,
                backgroundPosition: `${offset.x}px ${offset.y}px`
              }} />

              {/* SVG connections */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
                {edges.map(edge => {
                  const from = getItemCenter(edge.source);
                  const to = getItemInput(edge.target);
                  return <ConnectionLine key={edge.id} from={from} to={to} />;
                })}
                {connecting && tempConnection && (
                  <ConnectionLine from={getItemCenter(connecting.id)} to={tempConnection} isTemp />
                )}
              </svg>

              {/* Items */}
              <div className="absolute inset-0" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
                {shapes.map(shape => (
                  <CanvasShape
                    key={shape.id}
                    shape={shape}
                    isSelected={selectedShape === shape.id}
                    onSelect={setSelectedShape}
                    onDragStart={(e, id) => handleDragStart(e, id, true)}
                    onDelete={deleteShape}
                    onTextChange={updateShapeText}
                    onUpdateStyle={updateShapeStyle}
                    onResizeStart={(e, id) => {
                      e.stopPropagation();
                      const s = shapes.find(s => s.id === id);
                      if (s) {
                        setResizingShape(id);
                        setResizeStart({ width: s.width, height: s.height, mouseX: e.clientX, mouseY: e.clientY });
                      }
                    }}
                  />
                ))}
                {nodes.map(node => (
                  <FlowNode
                    key={node.id}
                    node={node}
                    isSelected={selectedNode === node.id}
                    onSelect={setSelectedNode}
                    onDragStart={(e, id) => handleDragStart(e, id, false)}
                    onConnectionStart={(e, nodeId) => { e.stopPropagation(); setConnecting({ id: nodeId }); setTempConnection(getItemCenter(nodeId)); }}
                    executionStatus={executionResults[node.id]}
                    onDelete={deleteNode}
                  />
                ))}
              </div>

              {/* Empty state */}
              {nodes.length === 0 && shapes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center"><Layers className="w-16 h-16 text-gray-700 mx-auto mb-4" /><p className="text-gray-500">Arraste nodes da sidebar ou adicione formas</p></div>
                </div>
              )}
            </div>

            {/* Minimap */}
            <div className="absolute bottom-4 right-4 z-10">
              <MiniMap nodes={nodes} edges={edges} scale={scale} offset={offset} viewportBounds={canvasSize} onNavigate={setOffset} />
            </div>

            {/* Status */}
            <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 text-xs text-gray-500 bg-gray-900/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-gray-800">
              <span>{nodes.length} nodes</span>
              <span className="w-px h-3 bg-gray-700" />
              <span>{shapes.length} shapes</span>
              <span className="w-px h-3 bg-gray-700" />
              <span>{edges.length} connections</span>
            </div>
          </>
        ) : (
          /* Notes Editor - Like Obsidian */
          <div className="flex-1 flex flex-col bg-gray-950">
            {selectedNote ? (
              <>
                {/* Note Header */}
                <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-800 flex-shrink-0">
                  <input
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    className="flex-1 bg-transparent text-xl font-semibold text-white focus:outline-none"
                    placeholder="Título da nota..."
                  />
                  <button
                    onClick={saveNote}
                    disabled={savingNote}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                  >
                    {savingNote ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Salvar
                  </button>
                  <button
                    onClick={() => { setSelectedNote(null); setNoteTitle(''); setNoteContent(''); }}
                    className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Note Editor */}
                <div className="flex-1 overflow-hidden">
                  <ReactQuill
                    theme="snow"
                    value={noteContent}
                    onChange={setNoteContent}
                    modules={quillModules}
                    className="h-full note-editor-workspace"
                    placeholder="Comece a escrever..."
                  />
                </div>

                <style>{`
                  .note-editor-workspace { display: flex; flex-direction: column; height: 100%; }
                  .note-editor-workspace .ql-toolbar { background: #1f2937; border: none; border-bottom: 1px solid #374151; padding: 12px; flex-shrink: 0; }
                  .note-editor-workspace .ql-toolbar button { color: #9ca3af; }
                  .note-editor-workspace .ql-toolbar button:hover, .note-editor-workspace .ql-toolbar button.ql-active { color: #818cf8; }
                  .note-editor-workspace .ql-stroke { stroke: currentColor; }
                  .note-editor-workspace .ql-fill { fill: currentColor; }
                  .note-editor-workspace .ql-picker { color: #9ca3af; }
                  .note-editor-workspace .ql-picker:hover { color: #fff; }
                  .note-editor-workspace .ql-picker-options { background: #1f2937; border-color: #374151; }
                  .note-editor-workspace .ql-container { flex: 1; overflow-y: auto; font-size: 15px; background: #030712; border: none; }
                  .note-editor-workspace .ql-editor { color: #e5e7eb; padding: 32px 48px; line-height: 1.8; min-height: 100%; }
                  .note-editor-workspace .ql-editor::before { color: #6b7280; font-style: normal; }
                  .note-editor-workspace .ql-editor h1, .note-editor-workspace .ql-editor h2, .note-editor-workspace .ql-editor h3 { color: #fff; }
                  .note-editor-workspace .ql-editor a { color: #818cf8; }
                  .note-editor-workspace .ql-editor blockquote { border-left: 4px solid #818cf8; padding-left: 16px; color: #9ca3af; margin: 16px 0; }
                  .note-editor-workspace .ql-editor pre { background: #374151; border-radius: 8px; padding: 16px; }
                  .note-editor-workspace .ql-editor code { background: #374151; padding: 2px 6px; border-radius: 4px; color: #f472b6; }
                `}</style>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <FileText className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">Selecione uma nota ou crie uma nova</p>
                  <button
                    onClick={createNewNote}
                    className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90"
                  >
                    <Plus className="w-4 h-4 inline mr-2" />
                    Nova Nota
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Node editor - Only in canvas mode */}
      <AnimatePresence>
        {viewMode === 'canvas' && selectedNodeData && (
          <FriendlyNodeEditor node={selectedNodeData} onUpdate={updateNode} onDelete={deleteNode} onClose={() => setSelectedNode(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}