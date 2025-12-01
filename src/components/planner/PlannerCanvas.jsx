import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import ReactQuill from 'react-quill';
import {
  Plus, Trash2, Save, Loader2, X, Layers, ChevronLeft
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

import { NODE_CATEGORIES } from './NodeSidebar';
import FlowNode, { NODE_CONFIG } from './FlowNode';
import MiniMap from './MiniMap';
import FriendlyNodeEditor from './FriendlyNodeEditor';
import CanvasToolbar, { SHAPE_TYPES, COLORS, EMOJIS } from './CanvasToolbar';
import PlannerAI from './PlannerAI';
import FlowExporter from './FlowExporter';
import ExecutionMode from './ExecutionMode';
import { CollaborationChat, CollaboratorsPanel, ActivityNotification } from './CanvasCollaboration';
import { executeWebhook, executeApiCall } from './ApiExecutor';
import FlowTemplates from './FlowTemplates';
import { FlowContextProvider, useFlowContext, evaluateCondition } from './FlowContext';
import ExecutionHistory from './ExecutionHistory';
import { createPageUrl } from "@/utils";
import KeyboardShortcuts, { useKeyboardShortcuts } from './KeyboardShortcuts';
import OnboardingTutorial, { useTutorial } from './OnboardingTutorial';
import { useAutoSave, AutoSaveIndicator } from './AutoSave';
import { validateNode, validateFlow, ValidationBadge } from './NodeValidation';
import { FlowExecutionEngine, useFlowExecution } from './FlowExecutionEngine';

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



// Canvas Shape component - NO connection handles, invisible resize, text editor popup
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
        
        {/* Invisible resize handles - cursor changes on hover */}
        <div className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize" onMouseDown={(e) => { e.stopPropagation(); onResizeStart?.(e, shape.id); }} />
        <div className="absolute bottom-0 left-0 w-3 h-3 cursor-sw-resize" onMouseDown={(e) => { e.stopPropagation(); }} />
        <div className="absolute top-0 right-0 w-3 h-3 cursor-ne-resize" onMouseDown={(e) => { e.stopPropagation(); }} />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-8 cursor-e-resize" onMouseDown={(e) => { e.stopPropagation(); }} />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-2 cursor-s-resize" onMouseDown={(e) => { e.stopPropagation(); }} />
        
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
            
            {/* Text input */}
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
              {/* Font Size */}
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

              {/* Font Weight */}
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

              {/* Text Align */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 w-16">Alinhar</span>
                <div className="flex items-center gap-1">
                  {[
                    { value: 'left', label: 'Esq' },
                    { value: 'center', label: 'Centro' },
                    { value: 'right', label: 'Dir' }
                  ].map(a => (
                    <button
                      key={a.value}
                      onClick={() => onUpdateStyle(shape.id, { textAlign: a.value })}
                      className={cn(
                        "px-3 py-1 text-xs rounded",
                        (textAlign || 'left') === a.value ? "bg-primary text-white" : "bg-gray-800 text-gray-400 hover:text-white"
                      )}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color */}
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

// Note editor modal overlay
function NoteEditorModal({ note, onClose }) {
  const [title, setTitle] = useState(note?.title || 'Sem título');
  const [content, setContent] = useState(note?.content || '');
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  const handleSave = async () => {
    setSaving(true);
    try {
      if (note?.id) {
        await base44.entities.PlannerNote.update(note.id, { title, content });
      } else {
        await base44.entities.PlannerNote.create({ title, content });
      }
      queryClient.invalidateQueries(['planner-notes']);
      toast.success('Nota salva!');
      onClose();
    } catch (e) {
      toast.error('Erro ao salvar');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 bg-gray-800/50 flex-shrink-0">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 bg-transparent text-xl font-semibold text-white focus:outline-none"
            placeholder="Título da nota..."
          />
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar
          </button>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          <ReactQuill
            theme="snow"
            value={content}
            onChange={setContent}
            modules={quillModules}
            className="h-full note-editor-modal"
            placeholder="Comece a escrever..."
          />
        </div>

        <style>{`
          .note-editor-modal { display: flex; flex-direction: column; height: 100%; }
          .note-editor-modal .ql-toolbar { background: #1f2937; border: none; border-bottom: 1px solid #374151; padding: 12px; flex-shrink: 0; }
          .note-editor-modal .ql-toolbar button { color: #9ca3af; }
          .note-editor-modal .ql-toolbar button:hover, .note-editor-modal .ql-toolbar button.ql-active { color: #818cf8; }
          .note-editor-modal .ql-stroke { stroke: currentColor; }
          .note-editor-modal .ql-fill { fill: currentColor; }
          .note-editor-modal .ql-picker { color: #9ca3af; }
          .note-editor-modal .ql-picker:hover { color: #fff; }
          .note-editor-modal .ql-picker-options { background: #1f2937; border-color: #374151; }
          .note-editor-modal .ql-container { flex: 1; overflow-y: auto; font-size: 15px; background: #111827; border: none; }
          .note-editor-modal .ql-editor { color: #e5e7eb; padding: 32px 48px; line-height: 1.8; min-height: 100%; }
          .note-editor-modal .ql-editor::before { color: #6b7280; font-style: normal; }
          .note-editor-modal .ql-editor h1, .note-editor-modal .ql-editor h2, .note-editor-modal .ql-editor h3 { color: #fff; }
          .note-editor-modal .ql-editor a { color: #818cf8; }
          .note-editor-modal .ql-editor blockquote { border-left: 4px solid #818cf8; padding-left: 16px; color: #9ca3af; margin: 16px 0; }
          .note-editor-modal .ql-editor pre { background: #374151; border-radius: 8px; padding: 16px; }
          .note-editor-modal .ql-editor code { background: #374151; padding: 2px 6px; border-radius: 4px; color: #f472b6; }
        `}</style>
      </div>
    </div>
  );
}

// Complete Node editor panel with all fields
function NodeEditor({ node, onUpdate, onDelete, onClose }) {
  const [data, setData] = useState(node.data || {});
  const config = NODE_CONFIG[node.type] || {};
  const Icon = config?.icon || Layers;

  const handleChange = (field, value) => {
    const newData = { ...data, [field]: value };
    setData(newData);
    onUpdate(node.id, { data: newData });
  };

  const inputClass = "bg-gray-800 border-gray-700 text-white placeholder:text-gray-500";
  const labelClass = "text-sm font-medium text-gray-400 mb-1.5 block";

  return (
    <motion.div 
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      className="w-80 bg-gray-900 border-l border-gray-800 h-full flex flex-col overflow-hidden"
    >
      <div className="p-4 border-b border-gray-800 bg-gray-800/50 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/20 border border-primary/30">
              <Icon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <Input value={data.title || config?.label || 'Node'} onChange={(e) => handleChange('title', e.target.value)} className="bg-transparent border-none p-0 h-auto text-lg font-semibold text-white focus:ring-0" />
              <p className="text-xs text-gray-500">{config?.label || 'Node'}</p>
            </div>
          </div>
          <JButton variant="ghost" size="sm" onClick={onClose}><X className="w-4 h-4" /></JButton>
        </div>
        <JButton variant="danger" size="sm" className="w-full" onClick={() => onDelete(node.id)}>Delete Node</JButton>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Image URL - universal */}
        <div>
          <label className={labelClass}>Image URL</label>
          <Input value={data.image_url || ''} onChange={(e) => handleChange('image_url', e.target.value)} placeholder="https://..." className={inputClass} />
          {data.image_url && <img src={data.image_url} alt="" className="mt-2 w-full h-24 object-cover rounded-lg" />}
        </div>

        {/* Note */}
        {node.type === 'note' && (
          <div>
            <label className={labelClass}>Content</label>
            <Textarea value={data.content || ''} onChange={(e) => handleChange('content', e.target.value)} rows={8} placeholder="Write your note..." className={cn(inputClass, "text-sm")} />
          </div>
        )}

        {/* Text Input */}
        {node.type === 'text_input' && (
          <>
            <div><label className={labelClass}>Placeholder</label><Input value={data.placeholder || ''} onChange={(e) => handleChange('placeholder', e.target.value)} placeholder="Enter text..." className={inputClass} /></div>
            <div><label className={labelClass}>Default Value</label><Input value={data.default_value || ''} onChange={(e) => handleChange('default_value', e.target.value)} className={inputClass} /></div>
          </>
        )}

        {/* File Input */}
        {node.type === 'file_input' && (
          <>
            <div><label className={labelClass}>Accepted Types</label>
              <Select value={data.accept || 'image/*'} onValueChange={(v) => handleChange('accept', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="image/*">Images</SelectItem>
                  <SelectItem value="audio/*">Audio</SelectItem>
                  <SelectItem value="video/*">Video</SelectItem>
                  <SelectItem value=".pdf">PDF</SelectItem>
                  <SelectItem value="*">Any</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Max Size (MB)</label><Input type="number" value={data.max_size || 10} onChange={(e) => handleChange('max_size', Number(e.target.value))} className={inputClass} /></div>
          </>
        )}

        {/* LLM / AI */}
        {(node.type === 'llm' || node.type === 'analyzer' || node.type === 'summarizer' || node.type === 'translator') && (
          <>
            <div><label className={labelClass}>Prompt</label><Textarea value={data.prompt || ''} onChange={(e) => handleChange('prompt', e.target.value)} rows={5} placeholder="Generate content about {{input}}..." className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Temperature: {data.temperature || 0.7}</label><Slider value={[data.temperature || 0.7]} onValueChange={([v]) => handleChange('temperature', v)} min={0} max={1} step={0.1} /></div>
            {node.type === 'translator' && (
              <div><label className={labelClass}>Target Language</label>
                <Select value={data.target_language || 'en'} onValueChange={(v) => handleChange('target_language', v)}>
                  <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="pt">Portuguese</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                    <SelectItem value="ja">Japanese</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </>
        )}

        {/* Image Generation */}
        {node.type === 'image_gen' && (
          <>
            <div><label className={labelClass}>Prompt</label><Textarea value={data.prompt || ''} onChange={(e) => handleChange('prompt', e.target.value)} rows={4} placeholder="A beautiful sunset over mountains..." className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Style</label>
              <Select value={data.style || 'realistic'} onValueChange={(v) => handleChange('style', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="realistic">Realistic</SelectItem>
                  <SelectItem value="artistic">Artistic</SelectItem>
                  <SelectItem value="anime">Anime</SelectItem>
                  <SelectItem value="3d">3D Render</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Store Item */}
        {node.type === 'store_item' && (
          <>
            <div><label className={labelClass}>Description</label><Textarea value={data.description || ''} onChange={(e) => handleChange('description', e.target.value)} rows={3} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Price (JC)</label><Input type="number" value={data.price || ''} onChange={(e) => handleChange('price', Number(e.target.value))} className={inputClass} /></div>
            <div><label className={labelClass}>Type</label>
              <Select value={data.item_type || 'digital'} onValueChange={(v) => handleChange('item_type', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="digital">Digital</SelectItem>
                  <SelectItem value="physical">Physical</SelectItem>
                  <SelectItem value="nft">NFT</SelectItem>
                  <SelectItem value="ticket">Ticket</SelectItem>
                  <SelectItem value="merch">Merch</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Stock (-1 = unlimited)</label><Input type="number" value={data.stock ?? -1} onChange={(e) => handleChange('stock', Number(e.target.value))} className={inputClass} /></div>
          </>
        )}

        {/* NFT */}
        {node.type === 'nft' && (
          <>
            <div><label className={labelClass}>Description</label><Textarea value={data.description || ''} onChange={(e) => handleChange('description', e.target.value)} rows={3} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Rarity</label>
              <Select value={data.rarity || 'common'} onValueChange={(v) => handleChange('rarity', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="common">Common</SelectItem>
                  <SelectItem value="uncommon">Uncommon</SelectItem>
                  <SelectItem value="rare">Rare</SelectItem>
                  <SelectItem value="epic">Epic</SelectItem>
                  <SelectItem value="legendary">Legendary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Token Type</label>
              <Select value={data.token_type || 'collectible'} onValueChange={(v) => handleChange('token_type', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="artwork">Artwork</SelectItem>
                  <SelectItem value="music">Music</SelectItem>
                  <SelectItem value="collectible">Collectible</SelectItem>
                  <SelectItem value="access_pass">Access Pass</SelectItem>
                  <SelectItem value="membership">Membership</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Price</label><Input type="number" value={data.price || ''} onChange={(e) => handleChange('price', Number(e.target.value))} className={inputClass} /></div>
            <div><label className={labelClass}>Total Editions</label><Input type="number" value={data.total_editions || 1} onChange={(e) => handleChange('total_editions', Number(e.target.value))} className={inputClass} /></div>
          </>
        )}

        {/* Airdrop */}
        {node.type === 'airdrop' && (
          <>
            <div><label className={labelClass}>Description</label><Textarea value={data.description || ''} onChange={(e) => handleChange('description', e.target.value)} rows={2} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Reward Type</label>
              <Select value={data.reward_type || 'jestcoin'} onValueChange={(v) => handleChange('reward_type', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="jestcoin">JestCoin</SelectItem>
                  <SelectItem value="nft">NFT</SelectItem>
                  <SelectItem value="merch">Merch</SelectItem>
                  <SelectItem value="access">Access Pass</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Reward Amount</label><Input type="number" value={data.reward_amount || ''} onChange={(e) => handleChange('reward_amount', Number(e.target.value))} className={inputClass} /></div>
            <div><label className={labelClass}>Max Claims</label><Input type="number" value={data.max_claims || 100} onChange={(e) => handleChange('max_claims', Number(e.target.value))} className={inputClass} /></div>
          </>
        )}

        {/* Community Post */}
        {node.type === 'community_post' && (
          <>
            <div><label className={labelClass}>Content</label><Textarea value={data.content || ''} onChange={(e) => handleChange('content', e.target.value)} rows={4} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Post Type</label>
              <Select value={data.post_type || 'general'} onValueChange={(v) => handleChange('post_type', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="announcement">Announcement</SelectItem>
                  <SelectItem value="feedback">Feedback</SelectItem>
                  <SelectItem value="question">Question</SelectItem>
                  <SelectItem value="showcase">Showcase</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Booking / Event */}
        {(node.type === 'booking' || node.type === 'event') && (
          <>
            <div><label className={labelClass}>Description</label><Textarea value={data.description || ''} onChange={(e) => handleChange('description', e.target.value)} rows={2} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Date</label><Input type="date" value={data.date || ''} onChange={(e) => handleChange('date', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><Input type="time" value={data.time_slot || ''} onChange={(e) => handleChange('time_slot', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Duration (min)</label><Input type="number" value={data.duration_minutes || 60} onChange={(e) => handleChange('duration_minutes', Number(e.target.value))} className={inputClass} /></div>
            {node.type === 'booking' && (
              <div><label className={labelClass}>Booking Type</label>
                <Select value={data.booking_type || 'consultation'} onValueChange={(v) => handleChange('booking_type', v)}>
                  <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consultation">Consultation</SelectItem>
                    <SelectItem value="performance">Performance</SelectItem>
                    <SelectItem value="collaboration">Collaboration</SelectItem>
                    <SelectItem value="interview">Interview</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </>
        )}

        {/* Email */}
        {node.type === 'email' && (
          <>
            <div><label className={labelClass}>To</label><Input value={data.to || ''} onChange={(e) => handleChange('to', e.target.value)} placeholder="email@example.com or {{user.email}}" className={inputClass} /></div>
            <div><label className={labelClass}>Subject</label><Input value={data.subject || ''} onChange={(e) => handleChange('subject', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Body</label><Textarea value={data.body || ''} onChange={(e) => handleChange('body', e.target.value)} rows={5} className={cn(inputClass, "text-sm")} /></div>
          </>
        )}

        {/* User Notify */}
        {node.type === 'user_notify' && (
          <>
            <div><label className={labelClass}>User (ID or Email)</label><Input value={data.user_target || ''} onChange={(e) => handleChange('user_target', e.target.value)} placeholder="{{user.id}} or email" className={inputClass} /></div>
            <div><label className={labelClass}>Message</label><Textarea value={data.message || ''} onChange={(e) => handleChange('message', e.target.value)} rows={3} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Channel</label>
              <Select value={data.channel || 'push'} onValueChange={(v) => handleChange('channel', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="push">Push Notification</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="in_app">In-App</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* User Reward */}
        {node.type === 'user_reward' && (
          <>
            <div><label className={labelClass}>User (ID or Email)</label><Input value={data.user_target || ''} onChange={(e) => handleChange('user_target', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Reward Type</label>
              <Select value={data.reward_type || 'jestcoin'} onValueChange={(v) => handleChange('reward_type', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="jestcoin">JestCoin</SelectItem>
                  <SelectItem value="badge">Badge</SelectItem>
                  <SelectItem value="nft">NFT</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Amount</label><Input type="number" value={data.reward_amount || ''} onChange={(e) => handleChange('reward_amount', Number(e.target.value))} className={inputClass} /></div>
          </>
        )}

        {/* Google Calendar */}
        {node.type === 'google_calendar' && (
          <>
            <div><label className={labelClass}>Action</label>
              <Select value={data.calendar_action || 'create'} onValueChange={(v) => handleChange('calendar_action', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="create">Create Event</SelectItem>
                  <SelectItem value="list">List Events</SelectItem>
                  <SelectItem value="update">Update Event</SelectItem>
                  <SelectItem value="delete">Delete Event</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Event Title</label><Input value={data.event_title || ''} onChange={(e) => handleChange('event_title', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Date/Time</label><Input type="datetime-local" value={data.event_datetime || ''} onChange={(e) => handleChange('event_datetime', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Duration (min)</label><Input type="number" value={data.duration_minutes || 60} onChange={(e) => handleChange('duration_minutes', Number(e.target.value))} className={inputClass} /></div>
          </>
        )}

        {/* Schedule Trigger */}
        {node.type === 'schedule' && (
          <>
            <div><label className={labelClass}>Interval</label>
              <Select value={data.interval || 'daily'} onValueChange={(v) => handleChange('interval', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Time</label><Input type="time" value={data.time || '09:00'} onChange={(e) => handleChange('time', e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Cron (optional)</label><Input value={data.cron || ''} onChange={(e) => handleChange('cron', e.target.value)} placeholder="0 9 * * *" className={cn(inputClass, "font-mono text-sm")} /></div>
          </>
        )}

        {/* Webhook */}
        {(node.type === 'webhook' || node.type === 'webhook_trigger') && (
          <>
            <div><label className={labelClass}>URL</label><Input value={data.url || ''} onChange={(e) => handleChange('url', e.target.value)} placeholder="https://api.example.com/webhook" className={cn(inputClass, "font-mono text-sm")} /></div>
            <div><label className={labelClass}>Method</label>
              <Select value={data.method || 'POST'} onValueChange={(v) => handleChange('method', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><label className={labelClass}>Headers (JSON)</label><Textarea value={data.headers || ''} onChange={(e) => handleChange('headers', e.target.value)} rows={2} placeholder='{"Authorization": "Bearer ..."}' className={cn(inputClass, "font-mono text-xs")} /></div>
          </>
        )}

        {/* Condition */}
        {node.type === 'condition' && (
          <>
            <div><label className={labelClass}>Condition</label><Input value={data.condition || ''} onChange={(e) => handleChange('condition', e.target.value)} placeholder="{{value}} > 100" className={cn(inputClass, "font-mono")} /></div>
            <p className="text-xs text-gray-500">True → Green output | False → Red output</p>
          </>
        )}

        {/* Loop */}
        {node.type === 'loop' && (
          <>
            <div><label className={labelClass}>Items Variable</label><Input value={data.items_var || ''} onChange={(e) => handleChange('items_var', e.target.value)} placeholder="{{items}}" className={cn(inputClass, "font-mono")} /></div>
            <div><label className={labelClass}>Item Variable Name</label><Input value={data.item_var || 'item'} onChange={(e) => handleChange('item_var', e.target.value)} className={inputClass} /></div>
          </>
        )}

        {/* Delay */}
        {node.type === 'delay' && (
          <>
            <div><label className={labelClass}>Duration</label><Input type="number" value={data.delay_seconds || 5} onChange={(e) => handleChange('delay_seconds', Number(e.target.value))} className={inputClass} /></div>
            <div><label className={labelClass}>Unit</label>
              <Select value={data.delay_unit || 'seconds'} onValueChange={(v) => handleChange('delay_unit', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="seconds">Seconds</SelectItem>
                  <SelectItem value="minutes">Minutes</SelectItem>
                  <SelectItem value="hours">Hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Code */}
        {node.type === 'code' && (
          <div>
            <label className={labelClass}>JavaScript</label>
            <Textarea value={data.code || ''} onChange={(e) => handleChange('code', e.target.value)} rows={10} placeholder="// Access input with 'input' variable\nreturn input.toUpperCase();" className={cn(inputClass, "font-mono text-xs")} />
          </div>
        )}

        {/* Transform */}
        {node.type === 'transform' && (
          <>
            <div><label className={labelClass}>Transform Expression</label><Textarea value={data.transform || ''} onChange={(e) => handleChange('transform', e.target.value)} rows={3} placeholder="{ name: input.title, value: input.price * 2 }" className={cn(inputClass, "font-mono text-xs")} /></div>
          </>
        )}

        {/* Admin Config */}
        {node.type === 'admin_config' && (
          <>
            <div><label className={labelClass}>Config Key</label><Input value={data.config_key || ''} onChange={(e) => handleChange('config_key', e.target.value)} placeholder="platform_name" className={inputClass} /></div>
            <div><label className={labelClass}>Value</label><Textarea value={data.config_value || ''} onChange={(e) => handleChange('config_value', e.target.value)} rows={3} className={cn(inputClass, "text-sm")} /></div>
          </>
        )}

        {/* Admin Theme */}
        {node.type === 'admin_theme' && (
          <>
            <div><label className={labelClass}>Accent Color</label><Input type="color" value={data.accent_color || '#4F46E5'} onChange={(e) => handleChange('accent_color', e.target.value)} className="h-10 w-full" /></div>
            <div><label className={labelClass}>Theme Mode</label>
              <Select value={data.theme_mode || 'dark'} onValueChange={(v) => handleChange('theme_mode', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Admin Broadcast */}
        {node.type === 'admin_broadcast' && (
          <>
            <div><label className={labelClass}>Message</label><Textarea value={data.message || ''} onChange={(e) => handleChange('message', e.target.value)} rows={3} className={cn(inputClass, "text-sm")} /></div>
            <div><label className={labelClass}>Target Audience</label>
              <Select value={data.audience || 'all'} onValueChange={(v) => handleChange('audience', v)}>
                <SelectTrigger className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="fans">Fans Only</SelectItem>
                  <SelectItem value="artists">Artists Only</SelectItem>
                  <SelectItem value="staff">Staff Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Log */}
        {node.type === 'log' && (
          <div>
            <label className={labelClass}>Message</label>
            <Input value={data.message || ''} onChange={(e) => handleChange('message', e.target.value)} placeholder="{{input}}" className={inputClass} />
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Main canvas component
export default function PlannerCanvas({ flow, onSave }) {
  const queryClient = useQueryClient();
  const canvasRef = useRef(null);
  
  // State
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
  const [editingNote, setEditingNote] = useState(null); // Note being edited in fullscreen
  const [isLocked, setIsLocked] = useState(false); // Lock canvas for view-only mode
  const [showAI, setShowAI] = useState(false); // AI assistant panel
  const [showExporter, setShowExporter] = useState(false); // Export panel
  const [executionPath, setExecutionPath] = useState([]); // Track execution path
  const [currentExecutingNode, setCurrentExecutingNode] = useState(null); // Currently executing
  const [collaborators] = useState([]); // Simulated collaborators
  const [activities, setActivities] = useState([]); // Activity notifications
  const [showTemplates, setShowTemplates] = useState(false); // Templates panel
  const [showHistory, setShowHistory] = useState(false); // Execution history panel
  const [showShortcuts, setShowShortcuts] = useState(false); // Keyboard shortcuts
  const [executionHistory, setExecutionHistory] = useState([]); // Past executions
  
  // Tutorial
  const { showTutorial, setShowTutorial, resetTutorial } = useTutorial();
  
  // Flow execution with real engine
  const flowExecution = useFlowExecution(flow ? { ...flow, nodes, edges } : null);
  const [showResultsPage, setShowResultsPage] = useState(false);
  const [lastExecutionId, setLastExecutionId] = useState(null);
  
  // Auto-save
  const autoSave = useAutoSave({
    data: { nodes, edges, shapes },
    onSave: async (data) => {
      if (flow?.id) {
        await base44.entities.PlannerFlow.update(flow.id, {
          nodes: data.nodes,
          edges: data.edges,
          shapes: data.shapes
        });
        queryClient.invalidateQueries(['planner-flows']);
      }
    },
    enabled: !!flow?.id,
    interval: 30000,
    debounceMs: 3000
  });
  
  // Keyboard shortcuts - handlers defined later, use refs
  const keyboardHandlers = useRef({});
  
  useKeyboardShortcuts({
    onUndo: () => keyboardHandlers.current.undo?.(),
    onRedo: () => keyboardHandlers.current.redo?.(),
    onSave: () => keyboardHandlers.current.handleSave?.(),
    onExecute: () => keyboardHandlers.current.executeFlow?.(),
    onDelete: () => {
      if (selectedNode) keyboardHandlers.current.deleteNode?.(selectedNode);
      if (selectedShape) keyboardHandlers.current.deleteShape?.(selectedShape);
    },
    onSelectTool: () => setTool('select'),
    onPanTool: () => setTool('pan'),
    onShowShortcuts: () => setShowShortcuts(true),
    onEscape: () => {
      setSelectedNode(null);
      setSelectedShape(null);
      setShowAI(false);
      setShowExporter(false);
      setShowTemplates(false);
    },
    onZoomReset: () => setScale(1),
    onDuplicate: () => {
      if (selectedNode) {
        const node = nodes.find(n => n.id === selectedNode);
        if (node) {
          const newNode = { ...node, id: `node-${Date.now()}`, x: node.x + 50, y: node.y + 50 };
          setNodes([...nodes, newNode]);
          setSelectedNode(newNode.id);
          saveHistory([...nodes, newNode], edges, shapes);
        }
      }
    }
  });

  // Notes query
  const { data: allNotes = [] } = useQuery({
    queryKey: ['planner-notes'],
    queryFn: () => base44.entities.PlannerNote.list('-updated_date', 100),
  });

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

  const undo = useCallback(() => { 
    if (historyIndex > 0) { 
      const s = history[historyIndex - 1]; 
      setNodes(s.nodes); 
      setEdges(s.edges); 
      setShapes(s.shapes || []); 
      setHistoryIndex(historyIndex - 1); 
    } 
  }, [history, historyIndex]);
  
  const redo = useCallback(() => { 
    if (historyIndex < history.length - 1) { 
      const s = history[historyIndex + 1]; 
      setNodes(s.nodes); 
      setEdges(s.edges); 
      setShapes(s.shapes || []); 
      setHistoryIndex(historyIndex + 1); 
    } 
  }, [history, historyIndex]);
  
  // Update keyboard handlers ref - will be completed after all functions are defined
  useEffect(() => {
    keyboardHandlers.current.undo = undo;
    keyboardHandlers.current.redo = redo;
  }, [undo, redo]);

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
    // Resize shape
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
      // Check nodes - expanded hit area for input handle (left side)
      const targetNode = nodes.find(n => {
        const nodeWidth = 240;
        const nodeHeight = 100;
        // Check if mouse is near the input handle (left side of node)
        const nearInputHandle = mouseX >= n.x - 20 && mouseX <= n.x + 40 && mouseY >= n.y && mouseY <= n.y + nodeHeight;
        // Also check if mouse is anywhere on the node
        const onNode = mouseX >= n.x && mouseX <= n.x + nodeWidth && mouseY >= n.y && mouseY <= n.y + nodeHeight;
        return nearInputHandle || onNode;
      });
      // Check shapes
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
      // Delete
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isLocked) {
        if (selectedNode) deleteNode(selectedNode);
        if (selectedShape) deleteShape(selectedShape);
      }
      // Undo/Redo
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      // Save
      if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); handleSave(); }
      // Tool shortcuts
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
  const handleZoom = (dir) => setScale(prev => Math.max(0.25, Math.min(2, prev + dir * 0.1)));
  const handleWheel = useCallback((e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setScale(prev => Math.max(0.25, Math.min(2, prev + (e.deltaY > 0 ? -0.1 : 0.1)))); } }, []);
  useEffect(() => { const c = canvasRef.current; if (c) { c.addEventListener('wheel', handleWheel, { passive: false }); return () => c.removeEventListener('wheel', handleWheel); } }, [handleWheel]);

  // Save
  const saveMutation = useMutation({
    mutationFn: (data) => flow?.id ? base44.entities.PlannerFlow.update(flow.id, data) : base44.entities.PlannerFlow.create(data),
    onSuccess: () => { queryClient.invalidateQueries(['planner-flows']); toast.success("Saved!"); }
  });
  const handleSave = useCallback(() => { 
    saveMutation.mutate({ title: flow?.title || "Untitled", nodes, edges, shapes, status: "draft" }); 
  }, [flow?.title, nodes, edges, shapes, saveMutation]);
  
  // Update keyboard handlers with save and other functions
  useEffect(() => {
    keyboardHandlers.current.handleSave = handleSave;
    keyboardHandlers.current.deleteNode = deleteNode;
    keyboardHandlers.current.deleteShape = deleteShape;
  }, [handleSave]);

  // Execute with real engine (creates entities, persists notes, etc.)
  const executeFlow = useCallback(async (options = {}) => {
    if (nodes.length === 0) return;
    
    // Use the real execution engine
    setIsExecuting(true);
    const result = await flowExecution.execute(null, options);
    setIsExecuting(false);
    
    if (result?.executionId) {
      setLastExecutionId(result.executionId);
    }
    
    if (result?.notesCreated?.length > 0) {
      queryClient.invalidateQueries(['planner-notes']);
    }
    
    return result;
  }, [nodes.length, flowExecution, queryClient]);
  
  // Execute dry run (simulation)
  const executeDryRun = useCallback(async () => {
    return executeFlow({ dryRun: true });
  }, [executeFlow]);
  
  // Update keyboard handler for execute
  useEffect(() => {
    keyboardHandlers.current.executeFlow = executeFlow;
  }, [executeFlow]);
  
  const resetExecution = () => {
    flowExecution.reset();
    setExecutionResults({});
    setExecutionPath([]);
    setCurrentExecutingNode(null);
  };

  // Apply template
  const applyTemplate = (templateNodes, templateEdges) => {
    setNodes(templateNodes);
    setEdges(templateEdges);
    saveHistory(templateNodes, templateEdges, shapes);
    setShowTemplates(false);
  };

  // Add to execution history
  const addToExecutionHistory = (execution) => {
    setExecutionHistory(prev => [execution, ...prev].slice(0, 50));
  };

  // Get edge positions
  const getItemCenter = (id) => {
    const node = nodes.find(n => n.id === id);
    if (node) return { x: node.x + 248, y: node.y + 50 };
    const shape = shapes.find(s => s.id === id);
    if (shape) return { x: shape.x + shape.width, y: shape.y + shape.height / 2 };
    return { x: 0, y: 0 };
  };

  const getItemInput = (id) => {
    const node = nodes.find(n => n.id === id);
    if (node) return { x: node.x - 8, y: node.y + 50 };
    const shape = shapes.find(s => s.id === id);
    if (shape) return { x: shape.x, y: shape.y + shape.height / 2 };
    return { x: 0, y: 0 };
  };

  const selectedNodeData = nodes.find(n => n.id === selectedNode);



  return (
    <div className="flex h-full w-full bg-gray-950 overflow-hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
      {/* Canvas area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Toolbar - Bottom */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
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
            onExecuteDryRun={executeDryRun}
            onPause={flowExecution.pause}
            onResume={flowExecution.resume}
            isSaving={saveMutation.isPending}
            isExecuting={flowExecution.isExecuting || isExecuting}
            isPaused={flowExecution.isPaused}
            hasNodes={nodes.length > 0}
            isLocked={isLocked}
            setIsLocked={setIsLocked}
            onToggleAI={() => { setShowAI(!showAI); setShowExporter(false); }}
            aiOpen={showAI}
            onToggleExport={() => { setShowExporter(!showExporter); setShowAI(false); setShowTemplates(false); }}
            exportOpen={showExporter}
            collaborators={collaborators}
            onToggleTemplates={() => { setShowTemplates(!showTemplates); setShowAI(false); setShowExporter(false); }}
            templatesOpen={showTemplates}
            onToggleHistory={() => setShowHistory(!showHistory)}
            onToggleShortcuts={() => setShowShortcuts(true)}
            onViewResults={lastExecutionId ? () => window.open(createPageUrl(`FlowResult?id=${lastExecutionId}&flowId=${flow?.id}`), '_blank') : null}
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
                executionStatus={flowExecution.executionResults[node.id] || executionResults[node.id]}
                onDelete={deleteNode}
              />
            ))}
          </div>

          {/* Empty state */}
          {nodes.length === 0 && shapes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center"><Layers className="w-16 h-16 text-gray-700 mx-auto mb-4" /><p className="text-gray-500">Drag nodes from sidebar or add shapes</p></div>
            </div>
          )}
        </div>

        {/* AI Assistant */}
        {showAI && (
          <PlannerAI
            nodes={nodes}
            edges={edges}
            onGenerateFlow={(newNodes, newEdges) => {
              setNodes(newNodes);
              setEdges(newEdges);
              saveHistory(newNodes, newEdges, shapes);
            }}
            onAddSuggestedNodes={(newNodes, newEdges) => {
              const updatedNodes = [...nodes, ...newNodes];
              const updatedEdges = [...edges, ...newEdges];
              setNodes(updatedNodes);
              setEdges(updatedEdges);
              saveHistory(updatedNodes, updatedEdges, shapes);
            }}
            onClose={() => setShowAI(false)}
          />
        )}
        
        {/* Exporter */}
        {showExporter && (
          <FlowExporter
            canvasRef={canvasRef}
            nodes={nodes}
            edges={edges}
            flowTitle={flow?.title}
            onClose={() => setShowExporter(false)}
          />
        )}
        
        {/* Execution Mode Panel */}
        {(flowExecution.isExecuting || flowExecution.executionPath.length > 0) && (
          <ExecutionMode
            isExecuting={flowExecution.isExecuting}
            executionPath={flowExecution.executionPath}
            executionResults={flowExecution.executionResults}
            currentNodeId={flowExecution.currentNode}
            onReset={resetExecution}
            totalNodes={nodes.length}
          />
        )}
        
        {/* Collaboration Chat */}
        <CollaborationChat flowId={flow?.id} />
        
        {/* Templates Panel */}
        {showTemplates && (
          <FlowTemplates
            onApplyTemplate={applyTemplate}
            onClose={() => setShowTemplates(false)}
          />
        )}
        
        {/* Execution History */}
        <ExecutionHistory
          flowId={flow?.id}
          executions={executionHistory}
          isOpen={showHistory}
          onClose={() => setShowHistory(false)}
          onReplay={(exec) => {
            // Replay the execution with same settings
            executeFlow();
          }}
          onDelete={async (id) => {
            try {
              await base44.entities.FlowExecution.delete(id);
              setExecutionHistory(prev => prev.filter(e => e.id !== id));
              toast.success('Execução removida');
            } catch (e) {
              toast.error('Erro ao remover');
            }
          }}
        />
        
        {/* Keyboard Shortcuts Modal */}
        <KeyboardShortcuts 
          isOpen={showShortcuts} 
          onClose={() => setShowShortcuts(false)} 
        />
        
        {/* Onboarding Tutorial */}
        <OnboardingTutorial
          isOpen={showTutorial}
          onClose={() => setShowTutorial(false)}
          onComplete={() => setShowTutorial(false)}
        />
        
        {/* Auto-save indicator */}
        <div className="absolute top-3 right-4 z-20">
          <AutoSaveIndicator status={autoSave.status} lastSaved={autoSave.lastSaved} />
        </div>

        {/* Status - Top Left */}
        <div className="absolute top-3 left-4 z-10 flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-gray-500 bg-gray-900/90 backdrop-blur-sm px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-gray-800">
          <span>{nodes.length} nodes</span>
          <span className="w-px h-3 bg-gray-700" />
          <span>{shapes.length} shapes</span>
          <span className="w-px h-3 bg-gray-700 hidden sm:block" />
          <span className="hidden sm:inline">{edges.length} edges</span>
        </div>

        {/* Minimap - Top Right below auto-save */}
        <div className="absolute top-14 right-4 z-10">
          <MiniMap nodes={nodes} edges={edges} scale={scale} offset={offset} viewportBounds={canvasSize} onNavigate={setOffset} />
        </div>
      </div>

      {/* Node editor - Friendly version */}
      <AnimatePresence>
        {selectedNodeData && (
          <FriendlyNodeEditor node={selectedNodeData} onUpdate={updateNode} onDelete={deleteNode} onClose={() => setSelectedNode(null)} />
        )}
      </AnimatePresence>

      {/* Note Editor Modal */}
      {editingNote && (
        <NoteEditorModal note={editingNote} onClose={() => setEditingNote(null)} />
      )}
    </div>
  );
}