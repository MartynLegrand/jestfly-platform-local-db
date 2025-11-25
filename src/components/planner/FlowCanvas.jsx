import React, { useState, useRef } from 'react';
import { toast } from "sonner";
import { 
  Play, Save, Plus, Zap, Calendar, Bot, 
  Trash2, GripVertical, ArrowRight
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JCard from "@/components/ui/JCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

const nodeTypeConfig = {
  action: { 
    icon: Zap, 
    label: "Action",
    color: "emerald",
    bgClass: "bg-emerald-500/10 border-emerald-500/30",
    iconClass: "text-emerald-400"
  },
  llm: { 
    icon: Bot, 
    label: "LLM",
    color: "violet",
    bgClass: "bg-violet-500/10 border-violet-500/30",
    iconClass: "text-violet-400"
  },
  event: { 
    icon: Calendar, 
    label: "Event",
    color: "amber",
    bgClass: "bg-amber-500/10 border-amber-500/30",
    iconClass: "text-amber-400"
  }
};

const initialNodes = [
  { id: '1', type: 'event', label: 'Campaign Start', description: 'Jan 15, 2025' },
  { id: '2', type: 'llm', label: 'Generate Promo Copy', llmPromptTemplate: 'Create promotional text for {{campaign_name}}', llmTargetChannel: 'Twitter' },
  { id: '3', type: 'action', label: 'Schedule Posts', description: 'Queue social media posts' },
  { id: '4', type: 'action', label: 'NFT Drop', description: 'Launch JestToken collection' },
];

export default function FlowCanvas({ flow, onSave, readOnly = false }) {
  const [nodes, setNodes] = useState(flow?.nodes?.length ? flow.nodes : initialNodes);
  const [selectedNode, setSelectedNode] = useState(null);
  const [editingNode, setEditingNode] = useState(null);

  const addNode = (type) => {
    const newNode = {
      id: `node-${Date.now()}`,
      type,
      label: type === 'action' ? 'New Action' : type === 'llm' ? 'AI Task' : 'Milestone',
      description: '',
      ...(type === 'llm' && { llmPromptTemplate: '', llmTargetChannel: '' })
    };
    setNodes([...nodes, newNode]);
  };

  const updateNode = (id, updates) => {
    setNodes(nodes.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const deleteNode = (id) => {
    setNodes(nodes.filter(n => n.id !== id));
    if (selectedNode === id) setSelectedNode(null);
    if (editingNode === id) setEditingNode(null);
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(nodes);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setNodes(items);
  };

  const handleRunFlow = () => {
    const flowData = {
      nodes: nodes.map(n => ({
        id: n.id,
        type: n.type,
        label: n.label,
        ...(n.llmPromptTemplate && { llmPromptTemplate: n.llmPromptTemplate }),
        ...(n.llmTargetChannel && { llmTargetChannel: n.llmTargetChannel })
      })),
      connections: nodes.slice(0, -1).map((n, i) => ({
        from: n.id,
        to: nodes[i + 1].id
      }))
    };
    
    console.log("=== FLOW EXECUTION (STUB) ===");
    console.log(JSON.stringify(flowData, null, 2));
    
    toast.success(
      <div>
        <p className="font-semibold">Flow Ready for Execution</p>
        <p className="text-sm text-gray-400">
          {nodes.length} nodes in sequence
        </p>
        <p className="text-xs text-gray-500 mt-1">
          JSON logged to console - LLM integration pending
        </p>
      </div>,
      { duration: 5000 }
    );
  };

  const handleSave = () => {
    if (onSave) {
      onSave({ nodes });
    } else {
      toast.success("Flow saved (stub)");
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2">
            <JButton variant="secondary" size="sm" onClick={() => addNode('action')}>
              <Zap className="w-4 h-4 mr-1 text-emerald-400" />
              Action
            </JButton>
            <JButton variant="secondary" size="sm" onClick={() => addNode('llm')}>
              <Bot className="w-4 h-4 mr-1 text-violet-400" />
              LLM
            </JButton>
            <JButton variant="secondary" size="sm" onClick={() => addNode('event')}>
              <Calendar className="w-4 h-4 mr-1 text-amber-400" />
              Event
            </JButton>
          </div>
          <div className="flex gap-2">
            <JButton variant="outline" size="sm" onClick={handleSave}>
              <Save className="w-4 h-4 mr-1" />
              Save
            </JButton>
            <JButton size="sm" onClick={handleRunFlow} glow>
              <Play className="w-4 h-4 mr-1" />
              Run Flow
            </JButton>
          </div>
        </div>
      )}

      {/* Flow Nodes */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <JCard variant="glass" className="min-h-[500px] p-4">
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="flow-nodes">
                {(provided) => (
                  <div 
                    {...provided.droppableProps} 
                    ref={provided.innerRef}
                    className="space-y-3"
                  >
                    {nodes.map((node, index) => {
                      const config = nodeTypeConfig[node.type];
                      const IconComponent = config.icon;
                      
                      return (
                        <Draggable 
                          key={node.id} 
                          draggableId={node.id} 
                          index={index}
                          isDragDisabled={readOnly}
                        >
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className="relative"
                            >
                              {/* Connection Line */}
                              {index < nodes.length - 1 && (
                                <div className="absolute left-6 top-full w-0.5 h-3 bg-borderSubtle z-0" />
                              )}
                              
                              <div
                                className={cn(
                                  "flex items-start gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer",
                                  config.bgClass,
                                  selectedNode === node.id && "ring-2 ring-primary",
                                  snapshot.isDragging && "shadow-lg"
                                )}
                                onClick={() => setSelectedNode(node.id)}
                              >
                                <div {...provided.dragHandleProps} className="mt-1 cursor-grab">
                                  <GripVertical className="w-4 h-4 text-textSecondary" />
                                </div>
                                
                                <div className={cn("p-2 rounded-lg", config.bgClass)}>
                                  <IconComponent className={cn("w-5 h-5", config.iconClass)} />
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <JBadge variant="secondary" size="sm">{config.label}</JBadge>
                                    {node.llmTargetChannel && (
                                      <JBadge variant="outline" size="sm">→ {node.llmTargetChannel}</JBadge>
                                    )}
                                  </div>
                                  <p className="font-medium text-textPrimary">{node.label}</p>
                                  {node.description && (
                                    <p className="text-sm text-textSecondary mt-0.5">{node.description}</p>
                                  )}
                                  {node.llmPromptTemplate && (
                                    <p className="text-xs text-textSecondary mt-1 line-clamp-1 italic">
                                      "{node.llmPromptTemplate}"
                                    </p>
                                  )}
                                </div>

                                {!readOnly && (
                                  <JButton 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteNode(node.id);
                                    }}
                                  >
                                    <Trash2 className="w-4 h-4 text-red-400" />
                                  </JButton>
                                )}
                              </div>
                              
                              {/* Arrow indicator */}
                              {index < nodes.length - 1 && (
                                <div className="flex justify-center py-1">
                                  <ArrowRight className="w-4 h-4 text-textSecondary rotate-90" />
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                    
                    {nodes.length === 0 && (
                      <div className="text-center py-16 text-textSecondary">
                        <Plus className="w-12 h-12 mx-auto mb-4 opacity-30" />
                        <p>Add nodes using the toolbar above</p>
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </JCard>
        </div>

        {/* Node Editor Panel */}
        <div>
          <JCard variant="elevated" className="sticky top-4">
            <h3 className="font-semibold text-textPrimary mb-4">Node Editor</h3>
            
            {selectedNode ? (
              <div className="space-y-4">
                {(() => {
                  const node = nodes.find(n => n.id === selectedNode);
                  if (!node) return null;
                  const config = nodeTypeConfig[node.type];
                  
                  return (
                    <>
                      <div className="flex items-center gap-2 mb-4">
                        <div className={cn("p-2 rounded-lg", config.bgClass)}>
                          <config.icon className={cn("w-4 h-4", config.iconClass)} />
                        </div>
                        <JBadge variant="secondary">{config.label} Node</JBadge>
                      </div>

                      <div>
                        <label className="text-sm text-textSecondary">Label</label>
                        <Input
                          value={node.label}
                          onChange={(e) => updateNode(node.id, { label: e.target.value })}
                          className="mt-1"
                          disabled={readOnly}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-textSecondary">Description</label>
                        <Input
                          value={node.description || ''}
                          onChange={(e) => updateNode(node.id, { description: e.target.value })}
                          className="mt-1"
                          disabled={readOnly}
                        />
                      </div>

                      {node.type === 'llm' && (
                        <>
                          <div>
                            <label className="text-sm text-textSecondary">Prompt Template</label>
                            <Textarea
                              value={node.llmPromptTemplate || ''}
                              onChange={(e) => updateNode(node.id, { llmPromptTemplate: e.target.value })}
                              className="mt-1"
                              rows={3}
                              placeholder="Create promotional text for {{campaign_name}}"
                              disabled={readOnly}
                            />
                          </div>
                          <div>
                            <label className="text-sm text-textSecondary">Target Channel</label>
                            <Input
                              value={node.llmTargetChannel || ''}
                              onChange={(e) => updateNode(node.id, { llmTargetChannel: e.target.value })}
                              className="mt-1"
                              placeholder="Twitter, Instagram, etc."
                              disabled={readOnly}
                            />
                          </div>
                        </>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <p className="text-textSecondary text-center py-8">
                Select a node to edit its properties
              </p>
            )}
          </JCard>
        </div>
      </div>
    </div>
  );
}