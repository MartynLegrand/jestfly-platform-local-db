import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import ReactQuill from 'react-quill';
import {
  Plus, Trash2, Save, ZoomIn, ZoomOut, Maximize2, Undo2, Redo2,
  Play, Loader2, X, MousePointer, Hand, Layers,
  Square, Circle, Triangle, Star, Hexagon, Type, StickyNote, Smile,
  ArrowRight, Minus, FileText, ChevronLeft
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import NodeSidebar, { NODE_CATEGORIES } from './NodeSidebar';
import FlowNode, { NODE_CONFIG } from './FlowNode';
import MiniMap from './MiniMap';
import FriendlyNodeEditor from './FriendlyNodeEditor';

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

// Colors and emojis
const COLORS = ['#4F46E5', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6', '#FFFFFF', '#000000'];
const EMOJIS = ['😀', '😎', '🔥', '⭐', '❤️', '👍', '🎉', '🚀', '💡', '✅', '❌', '⚠️', '📌', '🎯', '💎', '🏆', '🎨', '🎵', '💰', '🌟'];

// Shape types with defaults
const SHAPE_TYPES = {
  rectangle: { icon: Square, size: { w: 120, h: 80 } },
  circle: { icon: Circle, size: { w: 100, h: 100 } },
  triangle: { icon: Triangle, size: { w: 100, h: 100 } },
  star: { icon: Star, size: { w: 100, h: 100 } },
  hexagon: { icon: Hexagon, size: { w: 100, h: 100 } },
  line: { icon: Minus, size: { w: 150, h: 4 } },
  arrow: { icon: ArrowRight, size: { w: 150, h: 4 } },
  text: { icon: Type, size: { w: 200, h: 40 } },
  sticky: { icon: StickyNote, size: { w: 200, h: 150 } },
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

// Connection handle component - reusable for all elements
function ConnectionHandle({ position, onMouseDown, color = "#818cf8" }) {
  const positions = {
    left: { left: -6, top: '50%', transform: 'translateY(-50%)' },
    right: { right: -6, top: '50%', transform: 'translateY(-50%)' },
    top: { top: -6, left: '50%', transform: 'translateX(-50%)' },
    bottom: { bottom: -6, left: '50%', transform: 'translateX(-50%)' },
  };

  return (
    <div
      className="absolute z-30 w-4 h-4 rounded-full cursor-crosshair transition-transform hover:scale-125 shadow-lg"
      style={{ ...positions[position], background: color, border: `2px solid ${color}` }}
      onMouseDown={onMouseDown}
    />
  );
}

// Canvas Shape component with connection handles and resize
function CanvasShape({ shape, isSelected, onSelect, onDragStart, onDelete, onConnectionStart, onTextChange, onResizeStart }) {
  const [editingText, setEditingText] = useState(false);
  const { shapeType, x, y, width, height, color, text, emoji } = shape;
  const fill = color || '#4F46E5';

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
        return editingText ? (
          <input
            autoFocus
            value={text || ''}
            onChange={(e) => onTextChange(shape.id, e.target.value)}
            onBlur={() => setEditingText(false)}
            onKeyDown={(e) => e.key === 'Enter' && setEditingText(false)}
            className="w-full h-full bg-transparent text-white text-lg font-medium outline-none"
            style={{ color: fill }}
          />
        ) : (
          <div className="w-full h-full flex items-center text-lg font-medium cursor-text" style={{ color: fill }} onDoubleClick={() => setEditingText(true)}>
            {text || 'Double-click to edit'}
          </div>
        );
      case 'sticky':
        return (
          <div className="w-full h-full rounded-lg p-3 shadow-lg" style={{ backgroundColor: fill, color: ['#FFFFFF', '#F59E0B', '#10B981'].includes(fill) ? '#000' : '#fff' }}>
            {editingText ? (
              <textarea
                autoFocus
                value={text || ''}
                onChange={(e) => onTextChange(shape.id, e.target.value)}
                onBlur={() => setEditingText(false)}
                className="w-full h-full bg-transparent outline-none resize-none text-sm"
              />
            ) : (
              <p className="text-sm cursor-text" onDoubleClick={() => setEditingText(true)}>{text || 'Click to edit...'}</p>
            )}
          </div>
        );
      case 'emoji':
        return <div className="flex items-center justify-center" style={{ fontSize: Math.min(width, height) * 0.8 }}>{emoji}</div>;
      default:
        return null;
    }
  };

  return (
    <div
      className={cn("absolute cursor-move select-none", isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-transparent rounded-lg")}
      style={{ left: x, top: y, width, height, zIndex: isSelected ? 50 : 5 }}
      onMouseDown={(e) => { e.stopPropagation(); onSelect(shape.id); onDragStart(e, shape.id); }}
    >
      {renderShape()}
      
      {/* Connection handles - visible on all shapes */}
      <ConnectionHandle position="left" color={fill} onMouseDown={(e) => { e.stopPropagation(); }} />
      <ConnectionHandle position="right" color={fill} onMouseDown={(e) => { e.stopPropagation(); onConnectionStart?.(e, shape.id, 'output'); }} />
      
      {isSelected && (
        <>
          <button
            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 z-40"
            onClick={(e) => { e.stopPropagation(); onDelete(shape.id); }}
          >
            <X className="w-3 h-3 text-white" />
          </button>
          {/* Resize handle */}
          <div 
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-40"
            onMouseDown={(e) => onResizeStart?.(e, shape.id)}
          >
            <div className="absolute bottom-1 right-1 w-2 h-2 border-r-2 border-b-2 border-primary" />
          </div>
        </>
      )}
    </div>
  );
}

// Note editor that replaces canvas
function NoteEditorFullscreen({ note, onSave, onClose }) {
  const [title, setTitle] = useState(note?.title || 'Untitled');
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
      toast.success('Note saved');
      onClose();
    } catch (e) {
      toast.error('Failed to save');
    }
    setSaving(false);
  };

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 bg-gray-900">
        <JButton variant="ghost" size="sm" onClick={onClose}>
          <ChevronLeft className="w-4 h-4 mr-1" /> Back
        </JButton>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 bg-transparent border-none text-xl font-semibold text-white focus:ring-0"
          placeholder="Note title..."
        />
        <JButton size="sm" onClick={handleSave} disabled={saving} glow>
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Save className="w-4 h-4 mr-1" />}
          Save
        </JButton>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-hidden">
        <ReactQuill
          theme="snow"
          value={content}
          onChange={setContent}
          modules={quillModules}
          className="h-full note-editor-full"
          placeholder="Start writing..."
        />
      </div>

      <style>{`
        .note-editor-full { display: flex; flex-direction: column; height: 100%; }
        .note-editor-full .ql-toolbar { background: #111827; border: none; border-bottom: 1px solid #1f2937; padding: 12px; flex-shrink: 0; }
        .note-editor-full .ql-toolbar button { color: #6b7280; }
        .note-editor-full .ql-toolbar button:hover, .note-editor-full .ql-toolbar button.ql-active { color: #818cf8; }
        .note-editor-full .ql-stroke { stroke: currentColor; }
        .note-editor-full .ql-fill { fill: currentColor; }
        .note-editor-full .ql-picker { color: #6b7280; }
        .note-editor-full .ql-picker:hover { color: #fff; }
        .note-editor-full .ql-picker-options { background: #1f2937; border-color: #374151; }
        .note-editor-full .ql-container { flex: 1; overflow-y: auto; font-size: 15px; background: #030712; border: none; }
        .note-editor-full .ql-editor { color: #e5e7eb; padding: 32px 48px; line-height: 1.8; min-height: 100%; }
        .note-editor-full .ql-editor::before { color: #4b5563; font-style: normal; }
        .note-editor-full .ql-editor h1, .note-editor-full .ql-editor h2, .note-editor-full .ql-editor h3 { color: #fff; }
        .note-editor-full .ql-editor a { color: #818cf8; }
        .note-editor-full .ql-editor blockquote { border-left: 4px solid #818cf8; padding-left: 16px; color: #9ca3af; margin: 16px 0; }
        .note-editor-full .ql-editor pre { background: #1f2937; border-radius: 8px; padding: 16px; }
        .note-editor-full .ql-editor code { background: #374151; padding: 2px 6px; border-radius: 4px; color: #f472b6; }
      `}</style>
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

  const undo = () => { if (historyIndex > 0) { const s = history[historyIndex - 1]; setNodes(s.nodes); setEdges(s.edges); setShapes(s.shapes || []); setHistoryIndex(historyIndex - 1); } };
  const redo = () => { if (historyIndex < history.length - 1) { const s = history[historyIndex + 1]; setNodes(s.nodes); setEdges(s.edges); setShapes(s.shapes || []); setHistoryIndex(historyIndex + 1); } };

  // Handle drop
  const handleDrop = useCallback((e) => {
    e.preventDefault();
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
  }, [nodes, edges, shapes, offset, scale, saveHistory]);

  // Add shape
  const addShape = (shapeType) => {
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
    const rect = canvasRef.current.getBoundingClientRect();
    const newShape = { id: `shape-${Date.now()}`, shapeType: 'emoji', x: (rect.width / 2 - offset.x) / scale, y: (rect.height / 2 - offset.y) / scale, width: 60, height: 60, emoji };
    setShapes([...shapes, newShape]);
    saveHistory(nodes, edges, [...shapes, newShape]);
  };

  const updateShapeText = (id, text) => {
    setShapes(prev => prev.map(s => s.id === id ? { ...s, text } : s));
  };

  // Drag handlers
  const handleDragStart = (e, id, isShape = false) => {
    if (tool === 'pan') return;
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
      // Check nodes
      const targetNode = nodes.find(n => mouseX >= n.x - 20 && mouseX <= n.x + 30 && Math.abs(mouseY - (n.y + 50)) <= 40);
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
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNode) deleteNode(selectedNode);
        if (selectedShape) deleteShape(selectedShape);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedNode, selectedShape]);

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

  // If editing a note, show fullscreen editor
  if (editingNote) {
    return <NoteEditorFullscreen note={editingNote} onClose={() => setEditingNote(null)} />;
  }

  return (
    <div className="flex h-[calc(100vh-64px)] bg-gray-950 overflow-hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
      {/* Sidebar */}
      <NodeSidebar 
        collapsed={sidebarCollapsed} 
        onDragStart={() => {}}
        onAddNote={(note) => {
          const newNode = { id: `node-${Date.now()}`, type: 'note', x: 200, y: 200, data: { title: note.title, content: note.content, source_note_id: note.id } };
          setNodes([...nodes, newNode]);
          setSelectedNode(newNode.id);
          saveHistory([...nodes, newNode], edges, shapes);
        }}
        onEditNote={(note) => setEditingNote(note)}
      />

      {/* Canvas area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Toolbar */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20">
          <div className="flex items-center gap-1 bg-gray-900/95 backdrop-blur-xl rounded-xl border border-gray-700 p-1.5 shadow-2xl">
            {/* Tools */}
            <JButton variant={tool === 'select' ? "default" : "ghost"} size="sm" onClick={() => setTool('select')}><MousePointer className="w-4 h-4" /></JButton>
            <JButton variant={tool === 'pan' ? "default" : "ghost"} size="sm" onClick={() => setTool('pan')}><Hand className="w-4 h-4" /></JButton>
            <div className="w-px h-5 bg-gray-700 mx-1" />
            <JButton variant="ghost" size="sm" onClick={undo} disabled={historyIndex <= 0}><Undo2 className="w-4 h-4" /></JButton>
            <JButton variant="ghost" size="sm" onClick={redo} disabled={historyIndex >= history.length - 1}><Redo2 className="w-4 h-4" /></JButton>
            <div className="w-px h-5 bg-gray-700 mx-1" />

            {/* Shapes */}
            <Popover>
              <PopoverTrigger asChild><JButton variant="ghost" size="sm"><Square className="w-4 h-4" /></JButton></PopoverTrigger>
              <PopoverContent className="w-48 p-2 bg-gray-900 border-gray-700">
                <div className="grid grid-cols-3 gap-1">
                  {Object.entries(SHAPE_TYPES).map(([key, shape]) => {
                    const Icon = shape.icon;
                    return <button key={key} onClick={() => addShape(key)} className="p-2 rounded-lg hover:bg-gray-800 flex flex-col items-center gap-1"><Icon className="w-5 h-5 text-white" /><span className="text-[9px] text-gray-500">{key}</span></button>;
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {/* Emojis */}
            <Popover>
              <PopoverTrigger asChild><JButton variant="ghost" size="sm"><Smile className="w-4 h-4" /></JButton></PopoverTrigger>
              <PopoverContent className="w-64 p-2 bg-gray-900 border-gray-700">
                <div className="grid grid-cols-8 gap-1">
                  {EMOJIS.map(e => <button key={e} onClick={() => addEmoji(e)} className="p-1.5 rounded hover:bg-gray-800 text-lg">{e}</button>)}
                </div>
              </PopoverContent>
            </Popover>

            {/* Colors */}
            <Popover>
              <PopoverTrigger asChild>
                <button className="w-7 h-7 rounded-lg border border-gray-700 hover:border-gray-500" style={{ backgroundColor: activeColor }} />
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2 bg-gray-900 border-gray-700">
                <div className="grid grid-cols-5 gap-1.5">
                  {COLORS.map(c => <button key={c} onClick={() => setActiveColor(c)} className={cn("w-7 h-7 rounded-lg border transition-transform hover:scale-110", c === activeColor ? "ring-2 ring-primary" : "border-gray-700")} style={{ backgroundColor: c }} />)}
                </div>
              </PopoverContent>
            </Popover>

            <div className="w-px h-5 bg-gray-700 mx-1" />

            {/* Zoom */}
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(-1)}><ZoomOut className="w-4 h-4" /></JButton>
            <span className="text-xs text-gray-400 w-10 text-center font-medium">{Math.round(scale * 100)}%</span>
            <JButton variant="ghost" size="sm" onClick={() => handleZoom(1)}><ZoomIn className="w-4 h-4" /></JButton>
            <JButton variant="ghost" size="sm" onClick={() => { setScale(1); setOffset({ x: 100, y: 100 }); }}><Maximize2 className="w-4 h-4" /></JButton>

            <div className="w-px h-5 bg-gray-700 mx-1" />

            {/* Actions */}
            <JButton variant="ghost" size="sm" onClick={handleSave} disabled={saveMutation.isPending}><Save className="w-4 h-4" /></JButton>
            <JButton size="sm" onClick={executeFlow} disabled={isExecuting || nodes.length === 0} glow={!isExecuting && nodes.length > 0}>
              {isExecuting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            </JButton>
          </div>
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
                onConnectionStart={(e, id) => { e.stopPropagation(); setConnecting({ id }); setTempConnection(getItemCenter(id)); }}
                onTextChange={updateShapeText}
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
              <div className="text-center"><Layers className="w-16 h-16 text-gray-700 mx-auto mb-4" /><p className="text-gray-500">Drag nodes from sidebar or add shapes</p></div>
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
      </div>

      {/* Node editor - Friendly version */}
      <AnimatePresence>
        {selectedNodeData && (
          <FriendlyNodeEditor node={selectedNodeData} onUpdate={updateNode} onDelete={deleteNode} onClose={() => setSelectedNode(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}