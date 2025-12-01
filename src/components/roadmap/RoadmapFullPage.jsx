/**
 * RoadmapFullPage - Página completa e responsiva de Roadmap
 * Inclui: lista de roadmaps, stages, tasks, links com arquitetura
 */

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Map, Plus, Loader2, ChevronRight, ChevronDown, CheckCircle2, 
  Clock, AlertTriangle, Calendar, Target, Edit2, Trash2, X,
  MoreVertical, Search, Filter, Layers, Link2, Eye, ArrowRight
} from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import moment from 'moment';
import { base44 } from "@/api/base44Client";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

// Status configs
const STATUS_CONFIG = {
  roadmap: {
    draft: { label: 'Rascunho', color: '#6B7280', icon: Edit2 },
    active: { label: 'Ativo', color: '#3B82F6', icon: Target },
    completed: { label: 'Concluído', color: '#22C55E', icon: CheckCircle2 },
    archived: { label: 'Arquivado', color: '#374151', icon: Clock }
  },
  stage: {
    planned: { label: 'Planejado', color: '#6B7280', icon: Clock },
    in_progress: { label: 'Em Progresso', color: '#F59E0B', icon: Loader2 },
    completed: { label: 'Concluído', color: '#22C55E', icon: CheckCircle2 },
    blocked: { label: 'Bloqueado', color: '#EF4444', icon: AlertTriangle }
  },
  task: {
    todo: { label: 'A Fazer', color: '#6B7280' },
    doing: { label: 'Fazendo', color: '#F59E0B' },
    done: { label: 'Feito', color: '#22C55E' },
    blocked: { label: 'Bloqueado', color: '#EF4444' }
  }
};

// Task Card
function TaskCard({ task, onUpdate, onDelete, onLinkArchitecture }) {
  const statusCfg = STATUS_CONFIG.task[task.status] || STATUS_CONFIG.task.todo;
  
  return (
    <div className={cn(
      "p-3 rounded-lg border bg-gray-800/50 hover:bg-gray-800 transition-all group",
      task.status === 'done' && "opacity-60"
    )}>
      <div className="flex items-start gap-3">
        <button
          onClick={() => {
            const next = task.status === 'todo' ? 'doing' : task.status === 'doing' ? 'done' : 'todo';
            onUpdate(task.id, { status: next });
          }}
          className={cn(
            "w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 transition-all",
            task.status === 'done' 
              ? "bg-emerald-500 border-emerald-500" 
              : "border-gray-600 hover:border-primary"
          )}
        >
          {task.status === 'done' && <CheckCircle2 className="w-4 h-4 text-white" />}
        </button>
        
        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm font-medium text-white",
            task.status === 'done' && "line-through text-gray-500"
          )}>
            {task.title}
          </p>
          {task.description && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</p>
          )}
          
          {/* Files to modify */}
          {task.files_to_modify?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {task.files_to_modify.slice(0, 2).map((f, i) => (
                <code key={i} className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded">
                  {f.file_path?.split('/').pop()}
                </code>
              ))}
              {task.files_to_modify.length > 2 && (
                <span className="text-[10px] text-gray-500">+{task.files_to_modify.length - 2}</span>
              )}
            </div>
          )}

          {/* Meta */}
          <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
            {task.priority && (
              <JBadge 
                variant={task.priority === 'critical' ? 'danger' : task.priority === 'high' ? 'warning' : 'secondary'} 
                size="sm"
              >
                {task.priority}
              </JBadge>
            )}
            {task.due_date && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {moment(task.due_date).format('DD/MM')}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1 hover:bg-gray-700 rounded opacity-0 group-hover:opacity-100">
              <MoreVertical className="w-4 h-4 text-gray-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onLinkArchitecture?.(task)}>
              <Link2 className="w-4 h-4 mr-2" /> Linkar Arquitetura
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(task.id)} className="text-red-400">
              <Trash2 className="w-4 h-4 mr-2" /> Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

// Stage Card
function StageCard({ 
  stage, 
  tasks, 
  isExpanded, 
  onToggle, 
  onUpdate, 
  onDelete,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onLinkArchitecture
}) {
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  
  const statusCfg = STATUS_CONFIG.stage[stage.status] || STATUS_CONFIG.stage.planned;
  const StatusIcon = statusCfg.icon;
  const stageTasks = tasks.filter(t => t.stage_id === stage.id && t.record_status !== 'deleted');
  const completedTasks = stageTasks.filter(t => t.status === 'done').length;
  const progress = stageTasks.length > 0 ? Math.round((completedTasks / stageTasks.length) * 100) : 0;

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    await onAddTask(stage.id, { title: newTaskTitle, status: 'todo' });
    setNewTaskTitle('');
    setShowAddTask(false);
  };

  return (
    <div className="bg-gray-900/50 rounded-xl border border-gray-800 overflow-hidden">
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center gap-3 hover:bg-gray-800/50 transition-colors"
      >
        <div 
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${statusCfg.color}20` }}
        >
          <StatusIcon className="w-4 h-4" style={{ color: statusCfg.color }} />
        </div>
        
        <div className="flex-1 text-left min-w-0">
          <h4 className="font-semibold text-white truncate">{stage.title}</h4>
          <div className="flex items-center gap-2 mt-1">
            <Progress value={progress} className="flex-1 h-1.5 max-w-32" />
            <span className="text-xs text-gray-500">{completedTasks}/{stageTasks.length}</span>
          </div>
        </div>

        <JBadge variant="outline" size="sm" style={{ borderColor: statusCfg.color, color: statusCfg.color }}>
          {statusCfg.label}
        </JBadge>

        <ChevronRight className={cn(
          "w-5 h-5 text-gray-500 transition-transform",
          isExpanded && "rotate-90"
        )} />
      </button>

      {/* Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 pt-0 space-y-3">
              {/* Description */}
              {stage.description && (
                <p className="text-sm text-gray-400">{stage.description}</p>
              )}

              {/* Tasks */}
              <div className="space-y-2">
                {stageTasks.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onUpdate={onUpdateTask}
                    onDelete={onDeleteTask}
                    onLinkArchitecture={onLinkArchitecture}
                  />
                ))}

                {/* Add Task */}
                {showAddTask ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Nova tarefa..."
                      className="flex-1 bg-gray-800 border-gray-700 h-9"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                      autoFocus
                    />
                    <JButton size="sm" onClick={handleAddTask}>Adicionar</JButton>
                    <JButton size="sm" variant="ghost" onClick={() => setShowAddTask(false)}>
                      <X className="w-4 h-4" />
                    </JButton>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddTask(true)}
                    className="w-full p-2 border-2 border-dashed border-gray-700 rounded-lg text-gray-500 hover:border-primary/50 hover:text-primary transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Adicionar Tarefa
                  </button>
                )}
              </div>

              {/* Affected components */}
              {(stage.affected_pages?.length > 0 || stage.affected_components?.length > 0 || stage.affected_entities?.length > 0) && (
                <div className="pt-3 border-t border-gray-800">
                  <p className="text-xs text-gray-500 mb-2">Afeta:</p>
                  <div className="flex flex-wrap gap-1">
                    {stage.affected_pages?.map((p, i) => (
                      <code key={`p-${i}`} className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded">{p}</code>
                    ))}
                    {stage.affected_components?.map((c, i) => (
                      <code key={`c-${i}`} className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded">{c}</code>
                    ))}
                    {stage.affected_entities?.map((e, i) => (
                      <code key={`e-${i}`} className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">{e}</code>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Roadmap Detail Panel
function RoadmapDetailPanel({ roadmap, stages, tasks, onClose, onUpdate }) {
  const [expandedStages, setExpandedStages] = useState(new Set());
  const [showAddStage, setShowAddStage] = useState(false);
  const [newStageTitle, setNewStageTitle] = useState('');
  const queryClient = useQueryClient();

  const toggleStage = (id) => {
    setExpandedStages(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const roadmapStages = stages.filter(s => s.roadmap_id === roadmap?.id && s.record_status !== 'deleted')
    .sort((a, b) => (a.order_index || 0) - (b.order_index || 0));

  const handleAddStage = async () => {
    if (!newStageTitle.trim() || !roadmap) return;
    await base44.entities.JestStage.create({
      roadmap_id: roadmap.id,
      title: newStageTitle,
      status: 'planned',
      order_index: roadmapStages.length
    });
    setNewStageTitle('');
    setShowAddStage(false);
    queryClient.invalidateQueries(['jest-stages']);
    toast.success('Stage criado!');
  };

  const handleAddTask = async (stageId, data) => {
    await base44.entities.JestTask.create({
      stage_id: stageId,
      ...data,
      order_index: tasks.filter(t => t.stage_id === stageId).length
    });
    queryClient.invalidateQueries(['jest-tasks']);
    toast.success('Tarefa criada!');
  };

  const handleUpdateTask = async (taskId, data) => {
    await base44.entities.JestTask.update(taskId, data);
    queryClient.invalidateQueries(['jest-tasks']);
  };

  const handleDeleteTask = async (taskId) => {
    await base44.entities.JestTask.update(taskId, { record_status: 'deleted' });
    queryClient.invalidateQueries(['jest-tasks']);
    toast.success('Tarefa removida');
  };

  if (!roadmap) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <Map className="w-16 h-16 text-gray-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">Selecione um Roadmap</h3>
          <p className="text-gray-500 text-sm">Escolha um roadmap na lista para ver detalhes</p>
        </div>
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG.roadmap[roadmap.status] || STATUS_CONFIG.roadmap.draft;
  const totalTasks = tasks.filter(t => roadmapStages.some(s => s.id === t.stage_id)).length;
  const completedTasks = tasks.filter(t => 
    roadmapStages.some(s => s.id === t.stage_id) && t.status === 'done'
  ).length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-gray-800 shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <div 
                className="w-4 h-4 rounded-full shrink-0"
                style={{ backgroundColor: roadmap.color_hex || '#6366F1' }}
              />
              <h2 className="text-xl font-bold text-white truncate">{roadmap.name}</h2>
              <JBadge variant="outline" style={{ borderColor: statusCfg.color, color: statusCfg.color }}>
                {statusCfg.label}
              </JBadge>
            </div>
            {roadmap.description && (
              <p className="text-sm text-gray-400 mb-3">{roadmap.description}</p>
            )}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 flex-1 max-w-xs">
                <Progress value={progress} className="flex-1 h-2" />
                <span className="text-sm text-gray-400 font-medium">{progress}%</span>
              </div>
              <span className="text-xs text-gray-500">
                {completedTasks}/{totalTasks} tarefas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <JButton variant="outline" size="sm">
              <Edit2 className="w-4 h-4" />
            </JButton>
            <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-lg lg:hidden">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Stages */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {roadmapStages.map(stage => (
          <StageCard
            key={stage.id}
            stage={stage}
            tasks={tasks}
            isExpanded={expandedStages.has(stage.id)}
            onToggle={() => toggleStage(stage.id)}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
          />
        ))}

        {/* Add Stage */}
        {showAddStage ? (
          <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-800">
            <Input
              value={newStageTitle}
              onChange={(e) => setNewStageTitle(e.target.value)}
              placeholder="Nome do stage..."
              className="bg-gray-800 border-gray-700 mb-3"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleAddStage()}
            />
            <div className="flex gap-2">
              <JButton size="sm" onClick={handleAddStage}>
                <Plus className="w-4 h-4 mr-1" /> Criar Stage
              </JButton>
              <JButton size="sm" variant="ghost" onClick={() => setShowAddStage(false)}>
                Cancelar
              </JButton>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowAddStage(true)}
            className="w-full p-4 border-2 border-dashed border-gray-700 rounded-xl text-gray-500 hover:border-primary/50 hover:text-primary transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" /> Adicionar Stage
          </button>
        )}
      </div>
    </div>
  );
}

// Main Component
export default function RoadmapFullPage({ selectedRoadmapId, onSelectRoadmap, onCreateRoadmap }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileDetail, setShowMobileDetail] = useState(false);
  const queryClient = useQueryClient();

  // Fetch all data
  const { data: roadmaps = [], isLoading: loadingRoadmaps } = useQuery({
    queryKey: ['jest-roadmaps'],
    queryFn: () => base44.entities.JestRoadmap.filter({ record_status: 'active' }, '-created_date')
  });

  const { data: stages = [] } = useQuery({
    queryKey: ['jest-stages'],
    queryFn: () => base44.entities.JestStage.list('-created_date', 500)
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['jest-tasks'],
    queryFn: () => base44.entities.JestTask.list('-created_date', 1000)
  });

  const selectedRoadmap = roadmaps.find(r => r.id === selectedRoadmapId);

  // Filter roadmaps
  const filteredRoadmaps = useMemo(() => {
    if (!searchQuery.trim()) return roadmaps;
    const q = searchQuery.toLowerCase();
    return roadmaps.filter(r => 
      r.name?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
    );
  }, [roadmaps, searchQuery]);

  // Stats per roadmap
  const getRoadmapStats = (roadmapId) => {
    const roadmapStages = stages.filter(s => s.roadmap_id === roadmapId);
    const roadmapTasks = tasks.filter(t => roadmapStages.some(s => s.id === t.stage_id));
    const completed = roadmapTasks.filter(t => t.status === 'done').length;
    return {
      stages: roadmapStages.length,
      tasks: roadmapTasks.length,
      completed,
      progress: roadmapTasks.length > 0 ? Math.round((completed / roadmapTasks.length) * 100) : 0
    };
  };

  if (loadingRoadmaps) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Sidebar - Roadmap List */}
      <div className={cn(
        "w-full lg:w-80 bg-gray-900/50 border-r border-gray-800 flex flex-col",
        selectedRoadmapId && "hidden lg:flex"
      )}>
        {/* Header */}
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-white">Roadmaps</h3>
            <JButton size="sm" onClick={onCreateRoadmap}>
              <Plus className="w-4 h-4" />
            </JButton>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="pl-9 bg-gray-800 border-gray-700 h-9"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredRoadmaps.length === 0 ? (
            <div className="text-center py-8">
              <Map className="w-10 h-10 text-gray-700 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Nenhum roadmap encontrado</p>
            </div>
          ) : (
            filteredRoadmaps.map(rm => {
              const stats = getRoadmapStats(rm.id);
              const statusCfg = STATUS_CONFIG.roadmap[rm.status] || STATUS_CONFIG.roadmap.draft;
              const isSelected = rm.id === selectedRoadmapId;

              return (
                <button
                  key={rm.id}
                  onClick={() => {
                    onSelectRoadmap(rm.id);
                    setShowMobileDetail(true);
                  }}
                  className={cn(
                    "w-full p-3 rounded-lg text-left transition-all",
                    isSelected 
                      ? "bg-primary/20 border border-primary/30" 
                      : "hover:bg-gray-800/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: rm.color_hex || '#6366F1' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{rm.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={stats.progress} className="flex-1 h-1" />
                        <span className="text-[10px] text-gray-500">{stats.progress}%</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className={cn(
        "flex-1 flex flex-col",
        !selectedRoadmapId && "hidden lg:flex"
      )}>
        <RoadmapDetailPanel
          roadmap={selectedRoadmap}
          stages={stages}
          tasks={tasks}
          onClose={() => onSelectRoadmap(null)}
        />
      </div>

      {/* Mobile Detail Sheet */}
      <Sheet open={showMobileDetail && !!selectedRoadmapId} onOpenChange={setShowMobileDetail}>
        <SheetContent side="right" className="w-full sm:max-w-lg p-0 bg-gray-900">
          <RoadmapDetailPanel
            roadmap={selectedRoadmap}
            stages={stages}
            tasks={tasks}
            onClose={() => setShowMobileDetail(false)}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}