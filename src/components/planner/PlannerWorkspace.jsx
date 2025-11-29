import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { 
  Save, Play, Plus, Trash2, Settings, Layers, Zap, Bot, 
  Calendar, MessageSquare, ShoppingBag, Gift, Music, 
  ArrowRight, GripVertical, X, Check, Maximize2, Minimize2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Node type configurations
const NODE_TYPES = {
  trigger: {
    label: 'Trigger',
    icon: Zap,
    color: 'emerald',
    bgClass: 'bg-emerald-500/10 border-emerald-500/30',
    iconClass: 'text-emerald-400',
    description: 'Inicia o flow',
  },
  action: {
    label: 'Ação',
    icon: Play,
    color: 'blue',
    bgClass: 'bg-blue-500/10 border-blue-500/30',
    iconClass: 'text-blue-400',
    description: 'Executa uma ação',
  },
  llm: {
    label: 'IA / LLM',
    icon: Bot,
    color: 'violet',
    bgClass: 'bg-violet-500/10 border-violet-500/30',
    iconClass: 'text-violet-400',
    description: 'Processa com IA',
  },
  condition: {
    label: 'Condição',
    icon: ArrowRight,
    color: 'amber',
    bgClass: 'bg-amber-500/10 border-amber-500/30',
    iconClass: 'text-amber-400',
    description: 'Branch condicional',
  },
  schedule: {
    label: 'Agendar',
    icon: Calendar,
    color: 'cyan',
    bgClass: 'bg-cyan-500/10 border-cyan-500/30',
    iconClass: 'text-cyan-400',
    description: 'Agenda para data/hora',
  },
  notification: {
    label: 'Notificar',
    icon: MessageSquare,
    color: 'pink',
    bgClass: 'bg-pink-500/10 border-pink-500/30',
    iconClass: 'text-pink-400',
    description: 'Envia notificação',
  },
  store: {
    label: 'Loja',
    icon: ShoppingBag,
    color: 'orange',
    bgClass: 'bg-orange-500/10 border-orange-500/30',
    iconClass: 'text-orange-400',
    description: 'Cria/atualiza item',
  },
  airdrop: {
    label: 'Airdrop',
    icon: Gift,
    color: 'purple',
    bgClass: 'bg-purple-500/10 border-purple-500/30',
    iconClass: 'text-purple-400',
    description: 'Distribui rewards',
  },
  nft: {
    label: 'NFT',
    icon: Music,
    color: 'rose',
    bgClass: 'bg-rose-500/10 border-rose-500/30',
    iconClass: 'text-rose-400',
    description: 'Mint/transfer NFT',
  },
};

export default function PlannerWorkspace({ flow, onBack }) {
  const [nodes, setNodes] = useState(flow?.nodes || []);
  const [selectedNode, setSelectedNode] = useState(null);
  const [showNodePicker, setShowNodePicker] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const queryClient = useQueryClient();

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.PlannerFlow.update(flow.id, {
        nodes,
        updated_date: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      setHasChanges(false);
      queryClient.invalidateQueries(['planner-flows']);
      toast.success('Flow salvo!');
    },
    onError: (err) => toast.error(err.message),
  });

  // Run flow mutation
  const runMutation = useMutation({
    mutationFn: async () => {
      // Simulated execution
      await base44.entities.FlowExecution.create({
        flow_id: flow.id,
        flow_name: flow.title,
        status: 'running',
        started_at: new Date().toISOString(),
        nodes_executed: 0,
        total_nodes: nodes.length,
      });
    },
    onSuccess: () => {
      toast.success('Flow iniciado!');
    },
  });

  // Track changes
  useEffect(() => {
    const originalNodes = JSON.stringify(flow?.nodes || []);
    const currentNodes = JSON.stringify(nodes);
    setHasChanges(originalNodes !== currentNodes);
  }, [nodes, flow?.nodes]);

  // Add node
  const addNode = (type) => {
    const typeConfig = NODE_TYPES[type];
    const newNode = {
      id: `node_${Date.now()}`,
      type,
      label: typeConfig.label,
      description: '',
      config: {},
      position: nodes.length,
    };
    setNodes([...nodes, newNode]);
    setShowNodePicker(false);
    setSelectedNode(newNode.id);
    setHasChanges(true);
  };

  // Update node
  const updateNode = (nodeId, updates) => {
    setNodes(nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n));
    setHasChanges(true);
  };

  // Delete node
  const deleteNode = (nodeId) => {
    setNodes(nodes.filter(n => n.id !== nodeId));
    if (selectedNode === nodeId) setSelectedNode(null);
    setHasChanges(true);
  };

  // Drag and drop
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(nodes);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setNodes(items);
    setHasChanges(true);
  };

  return (
    <div className={cn(
      "flex h-full bg-[#030306]",
      isFullscreen && "fixed inset-0 z-50"
    )}>
      {/* Main Canvas */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <JButton 
              variant="secondary" 
              size="sm" 
              onClick={() => setShowNodePicker(true)}
            >
              <Plus className="w-4 h-4 mr-1" />
              Adicionar Nó
            </JButton>
          </div>

          <div className="flex items-center gap-2">
            <JButton
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </JButton>
            <JButton
              variant="secondary"
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={!hasChanges || saveMutation.isPending}
            >
              <Save className="w-4 h-4 mr-1" />
              {saveMutation.isPending ? 'Salvando...' : 'Salvar'}
            </JButton>
            <JButton
              size="sm"
              glow
              onClick={() => runMutation.mutate()}
              disabled={nodes.length === 0 || runMutation.isPending}
            >
              <Play className="w-4 h-4 mr-1" />
              Executar
            </JButton>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-auto p-6">
          {nodes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <Layers className="w-16 h-16 text-gray-600 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Canvas Vazio</h3>
              <p className="text-gray-500 mb-4 max-w-sm">
                Adicione nós para criar seu workflow visual
              </p>
              <JButton onClick={() => setShowNodePicker(true)}>
                <Plus className="w-4 h-4 mr-1" />
                Adicionar Primeiro Nó
              </JButton>
            </div>
          ) : (
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="flow-nodes">
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="max-w-2xl mx-auto space-y-2"
                  >
                    {nodes.map((node, index) => {
                      const config = NODE_TYPES[node.type] || NODE_TYPES.action;
                      const IconComponent = config.icon;

                      return (
                        <Draggable key={node.id} draggableId={node.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className="relative"
                            >
                              {/* Connection line */}
                              {index < nodes.length - 1 && (
                                <div className="absolute left-1/2 top-full w-px h-6 bg-gradient-to-b from-white/20 to-transparent -translate-x-1/2 z-0" />
                              )}

                              <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                onClick={() => setSelectedNode(node.id)}
                                className={cn(
                                  "relative flex items-start gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer",
                                  config.bgClass,
                                  selectedNode === node.id && "ring-2 ring-primary shadow-lg",
                                  snapshot.isDragging && "shadow-2xl scale-105"
                                )}
                              >
                                {/* Drag handle */}
                                <div {...provided.dragHandleProps} className="mt-1 cursor-grab active:cursor-grabbing">
                                  <GripVertical className="w-4 h-4 text-gray-500" />
                                </div>

                                {/* Icon */}
                                <div className={cn("p-2 rounded-lg", config.bgClass)}>
                                  <IconComponent className={cn("w-5 h-5", config.iconClass)} />
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <JBadge variant="secondary" size="sm">{config.label}</JBadge>
                                    {node.config?.target && (
                                      <JBadge variant="outline" size="sm">→ {node.config.target}</JBadge>
                                    )}
                                  </div>
                                  <p className="font-medium text-white">{node.label}</p>
                                  {node.description && (
                                    <p className="text-sm text-gray-400 mt-0.5 line-clamp-1">
                                      {node.description}
                                    </p>
                                  )}
                                </div>

                                {/* Delete */}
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
                              </motion.div>

                              {/* Arrow */}
                              {index < nodes.length - 1 && (
                                <div className="flex justify-center py-1">
                                  <ArrowRight className="w-4 h-4 text-gray-600 rotate-90" />
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          )}
        </div>
      </div>

      {/* Properties Panel */}
      <div className="w-80 border-l border-white/5 bg-white/[0.01] flex flex-col">
        <div className="p-4 border-b border-white/5">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Propriedades
          </h3>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {selectedNode ? (
            <NodeEditor
              node={nodes.find(n => n.id === selectedNode)}
              onUpdate={(updates) => updateNode(selectedNode, updates)}
              onClose={() => setSelectedNode(null)}
            />
          ) : (
            <div className="text-center text-gray-500 py-8">
              <Settings className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Selecione um nó para editar</p>
            </div>
          )}
        </div>
      </div>

      {/* Node Picker Modal */}
      <AnimatePresence>
        {showNodePicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowNodePicker(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0a0a12] border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Adicionar Nó</h3>
                <JButton variant="ghost" size="icon" onClick={() => setShowNodePicker(false)}>
                  <X className="w-5 h-5" />
                </JButton>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(NODE_TYPES).map(([type, config]) => {
                  const Icon = config.icon;
                  return (
                    <GlassCard
                      key={type}
                      hover
                      className="cursor-pointer text-center p-4"
                      onClick={() => addNode(type)}
                    >
                      <div className={cn("w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center", config.bgClass)}>
                        <Icon className={cn("w-6 h-6", config.iconClass)} />
                      </div>
                      <h4 className="font-medium text-white mb-1">{config.label}</h4>
                      <p className="text-xs text-gray-500">{config.description}</p>
                    </GlassCard>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NodeEditor({ node, onUpdate, onClose }) {
  if (!node) return null;

  const config = NODE_TYPES[node.type] || NODE_TYPES.action;
  const Icon = config.icon;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className={cn("p-2 rounded-lg", config.bgClass)}>
          <Icon className={cn("w-5 h-5", config.iconClass)} />
        </div>
        <div>
          <JBadge variant="secondary" size="sm">{config.label}</JBadge>
        </div>
      </div>

      {/* Label */}
      <div>
        <Label className="text-gray-400">Nome</Label>
        <Input
          value={node.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
          className="mt-1"
        />
      </div>

      {/* Description */}
      <div>
        <Label className="text-gray-400">Descrição</Label>
        <Textarea
          value={node.description || ''}
          onChange={(e) => onUpdate({ description: e.target.value })}
          className="mt-1"
          rows={2}
        />
      </div>

      {/* Type-specific fields */}
      {node.type === 'llm' && (
        <>
          <div>
            <Label className="text-gray-400">Prompt Template</Label>
            <Textarea
              value={node.config?.prompt || ''}
              onChange={(e) => onUpdate({ config: { ...node.config, prompt: e.target.value } })}
              placeholder="Use {{variavel}} para variáveis"
              className="mt-1"
              rows={4}
            />
          </div>
          <div>
            <Label className="text-gray-400">Destino</Label>
            <Input
              value={node.config?.target || ''}
              onChange={(e) => onUpdate({ config: { ...node.config, target: e.target.value } })}
              placeholder="Ex: Twitter, Instagram"
              className="mt-1"
            />
          </div>
        </>
      )}

      {node.type === 'notification' && (
        <>
          <div>
            <Label className="text-gray-400">Título</Label>
            <Input
              value={node.config?.title || ''}
              onChange={(e) => onUpdate({ config: { ...node.config, title: e.target.value } })}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-gray-400">Mensagem</Label>
            <Textarea
              value={node.config?.message || ''}
              onChange={(e) => onUpdate({ config: { ...node.config, message: e.target.value } })}
              className="mt-1"
              rows={3}
            />
          </div>
          <div>
            <Label className="text-gray-400">Destinatários</Label>
            <Select
              value={node.config?.recipients || 'all'}
              onValueChange={(v) => onUpdate({ config: { ...node.config, recipients: v } })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os fãs</SelectItem>
                <SelectItem value="followers">Seguidores</SelectItem>
                <SelectItem value="holders">NFT Holders</SelectItem>
                <SelectItem value="specific">Específicos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      {node.type === 'schedule' && (
        <>
          <div>
            <Label className="text-gray-400">Data/Hora</Label>
            <Input
              type="datetime-local"
              value={node.config?.datetime || ''}
              onChange={(e) => onUpdate({ config: { ...node.config, datetime: e.target.value } })}
              className="mt-1"
            />
          </div>
        </>
      )}

      {node.type === 'airdrop' && (
        <>
          <div>
            <Label className="text-gray-400">Tipo de Reward</Label>
            <Select
              value={node.config?.rewardType || 'jestcoin'}
              onValueChange={(v) => onUpdate({ config: { ...node.config, rewardType: v } })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="jestcoin">JestCoin</SelectItem>
                <SelectItem value="nft">NFT</SelectItem>
                <SelectItem value="xp">XP</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-gray-400">Quantidade</Label>
            <Input
              type="number"
              value={node.config?.amount || ''}
              onChange={(e) => onUpdate({ config: { ...node.config, amount: parseInt(e.target.value) || 0 } })}
              className="mt-1"
            />
          </div>
        </>
      )}

      {/* Close button */}
      <JButton variant="ghost" size="sm" className="w-full" onClick={onClose}>
        <Check className="w-4 h-4 mr-1" />
        Feito
      </JButton>
    </div>
  );
}