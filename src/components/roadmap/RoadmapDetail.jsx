import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, ChevronDown, ChevronRight, GripVertical, MoreHorizontal,
  CheckCircle2, Clock, AlertTriangle, Pause, Trash2, Edit2, Save,
  Calendar, Target, Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import RoadmapService from './RoadmapService';
import TaskCard from './TaskCard';

const statusConfig = {
  planned: { label: 'Planejado', color: 'bg-blue-500', icon: Clock },
  in_progress: { label: 'Em Progresso', color: 'bg-amber-500', icon: Target },
  completed: { label: 'Concluído', color: 'bg-emerald-500', icon: CheckCircle2 },
  blocked: { label: 'Bloqueado', color: 'bg-red-500', icon: AlertTriangle }
};

function StageCard({ stage, onUpdate, onDelete, onAddTask }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ title: stage.title, description: stage.description || '' });
  const queryClient = useQueryClient();

  const { data: tasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ['stage-tasks', stage.id],
    queryFn: () => RoadmapService.listTasks(stage.id)
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => RoadmapService.updateTask(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['stage-tasks', stage.id]);
      queryClient.invalidateQueries(['roadmap-stages']);
    }
  });

  const handleSaveEdit = () => {
    onUpdate(stage.id, editData);
    setIsEditing(false);
  };

  const config = statusConfig[stage.status] || statusConfig.planned;
  const Icon = config.icon;

  const onDragEnd = (result) => {
    if (!result.destination) return;
    // Reorder tasks
    const taskIds = tasks.map(t => t.id);
    const [removed] = taskIds.splice(result.source.index, 1);
    taskIds.splice(result.destination.index, 0, removed);
    RoadmapService.reorderTasks(stage.id, taskIds);
    queryClient.invalidateQueries(['stage-tasks', stage.id]);
  };

  return (
    <GlassCard padding="none" className="overflow-hidden">
      {/* Stage Header */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-gray-800 rounded"
          >
            {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
          </button>

          <div className={cn("w-3 h-3 rounded-full", config.color)} />

          {isEditing ? (
            <div className="flex-1 flex items-center gap-2">
              <Input 
                value={editData.title}
                onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                className="h-8 bg-gray-800 border-gray-700"
              />
              <JButton variant="ghost" size="sm" onClick={handleSaveEdit}>
                <Save className="w-4 h-4" />
              </JButton>
            </div>
          ) : (
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-white truncate">{stage.title}</h3>
              {stage.description && (
                <p className="text-xs text-gray-500 truncate">{stage.description}</p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <span>{tasks.filter(t => t.status === 'done').length}/{tasks.length}</span>
            </div>
            <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${stage.progress_percent || 0}%` }}
              />
            </div>
            <span className="text-xs text-gray-500">{stage.progress_percent || 0}%</span>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-1 hover:bg-gray-800 rounded">
                <MoreHorizontal className="w-4 h-4 text-gray-500" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700">
              <DropdownMenuItem onClick={() => setIsEditing(true)}>
                <Edit2 className="w-4 h-4 mr-2" /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAddTask(stage.id)}>
                <Plus className="w-4 h-4 mr-2" /> Nova Task
              </DropdownMenuItem>
              <DropdownMenuItem className="text-red-400" onClick={() => onDelete(stage.id)}>
                <Trash2 className="w-4 h-4 mr-2" /> Arquivar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Tasks */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3 space-y-2 bg-gray-950/50">
              {loadingTasks ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                </div>
              ) : (
                <DragDropContext onDragEnd={onDragEnd}>
                  <Droppable droppableId={stage.id}>
                    {(provided) => (
                      <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                        {tasks.map((task, index) => (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                              >
                                <TaskCard 
                                  task={task} 
                                  onUpdate={(data) => updateTaskMutation.mutate({ id: task.id, data })}
                                  isDragging={snapshot.isDragging}
                                />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
              )}

              {tasks.length === 0 && !loadingTasks && (
                <button 
                  onClick={() => onAddTask(stage.id)}
                  className="w-full py-3 border border-dashed border-gray-700 rounded-lg text-gray-500 text-sm hover:border-primary hover:text-primary transition-colors"
                >
                  <Plus className="w-4 h-4 inline mr-1" />
                  Adicionar primeira task
                </button>
              )}

              {tasks.length > 0 && (
                <button 
                  onClick={() => onAddTask(stage.id)}
                  className="w-full py-2 text-xs text-gray-600 hover:text-primary transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Nova task
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}

export default function RoadmapDetail({ roadmap, onUpdate }) {
  const [showCreateStage, setShowCreateStage] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(null);
  const [newStageData, setNewStageData] = useState({ title: '', description: '' });
  const [newTaskData, setNewTaskData] = useState({ title: '', priority: 'medium' });
  const queryClient = useQueryClient();

  const { data: stages = [], isLoading } = useQuery({
    queryKey: ['roadmap-stages', roadmap?.id],
    queryFn: () => RoadmapService.listStages(roadmap?.id),
    enabled: !!roadmap?.id
  });

  const createStageMutation = useMutation({
    mutationFn: (data) => RoadmapService.createStage({ ...data, roadmap_id: roadmap.id }),
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-stages', roadmap.id]);
      setShowCreateStage(false);
      setNewStageData({ title: '', description: '' });
      toast.success('Stage criado!');
    }
  });

  const updateStageMutation = useMutation({
    mutationFn: ({ id, data }) => RoadmapService.updateStage(id, data),
    onSuccess: () => queryClient.invalidateQueries(['roadmap-stages', roadmap.id])
  });

  const archiveStageMutation = useMutation({
    mutationFn: (id) => RoadmapService.archiveStage(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['roadmap-stages', roadmap.id]);
      toast.success('Stage arquivado');
    }
  });

  const createTaskMutation = useMutation({
    mutationFn: (data) => RoadmapService.createTask(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries(['stage-tasks', variables.stage_id]);
      setShowCreateTask(null);
      setNewTaskData({ title: '', priority: 'medium' });
      toast.success('Task criada!');
    }
  });

  const handleCreateTask = (stageId) => {
    if (!newTaskData.title.trim()) return;
    createTaskMutation.mutate({ ...newTaskData, stage_id: stageId });
  };

  if (!roadmap) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500">Selecione um roadmap</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div 
            className="w-4 h-4 rounded" 
            style={{ backgroundColor: roadmap.color_hex || '#8B5CF6' }} 
          />
          <h1 className="text-2xl font-bold text-white">{roadmap.name}</h1>
          <JBadge variant={roadmap.status === 'active' ? 'success' : 'secondary'}>
            {roadmap.status}
          </JBadge>
        </div>
        {roadmap.description && (
          <p className="text-gray-400 mb-4">{roadmap.description}</p>
        )}
        
        {/* Progress */}
        <div className="flex items-center gap-4">
          <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-primary to-purple-400 rounded-full transition-all"
              style={{ width: `${roadmap.progress_percent || 0}%` }}
            />
          </div>
          <span className="text-lg font-bold text-white">{roadmap.progress_percent || 0}%</span>
        </div>
      </div>

      {/* Stages */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          stages.map(stage => (
            <StageCard
              key={stage.id}
              stage={stage}
              onUpdate={(id, data) => updateStageMutation.mutate({ id, data })}
              onDelete={(id) => archiveStageMutation.mutate(id)}
              onAddTask={(stageId) => setShowCreateTask(stageId)}
            />
          ))
        )}

        {/* Create Stage Form */}
        {showCreateStage ? (
          <GlassCard padding="default">
            <div className="space-y-3">
              <Input
                placeholder="Nome do stage..."
                value={newStageData.title}
                onChange={(e) => setNewStageData({ ...newStageData, title: e.target.value })}
                className="bg-gray-800 border-gray-700"
              />
              <Textarea
                placeholder="Descrição (opcional)..."
                value={newStageData.description}
                onChange={(e) => setNewStageData({ ...newStageData, description: e.target.value })}
                className="bg-gray-800 border-gray-700"
                rows={2}
              />
              <div className="flex gap-2">
                <JButton onClick={() => createStageMutation.mutate(newStageData)} disabled={!newStageData.title.trim()}>
                  Criar Stage
                </JButton>
                <JButton variant="ghost" onClick={() => setShowCreateStage(false)}>
                  Cancelar
                </JButton>
              </div>
            </div>
          </GlassCard>
        ) : (
          <button
            onClick={() => setShowCreateStage(true)}
            className="w-full py-4 border-2 border-dashed border-gray-700 rounded-xl text-gray-500 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Adicionar Stage
          </button>
        )}
      </div>

      {/* Create Task Modal */}
      <AnimatePresence>
        {showCreateTask && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={() => setShowCreateTask(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-900 rounded-xl border border-gray-700 p-6 w-full max-w-md"
            >
              <h3 className="text-lg font-semibold text-white mb-4">Nova Task</h3>
              <div className="space-y-4">
                <Input
                  placeholder="Título da task..."
                  value={newTaskData.title}
                  onChange={(e) => setNewTaskData({ ...newTaskData, title: e.target.value })}
                  className="bg-gray-800 border-gray-700"
                  autoFocus
                />
                <Select 
                  value={newTaskData.priority} 
                  onValueChange={(v) => setNewTaskData({ ...newTaskData, priority: v })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Baixa</SelectItem>
                    <SelectItem value="medium">Média</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex gap-2 pt-2">
                  <JButton 
                    className="flex-1"
                    onClick={() => handleCreateTask(showCreateTask)}
                    disabled={!newTaskData.title.trim()}
                  >
                    Criar Task
                  </JButton>
                  <JButton variant="ghost" onClick={() => setShowCreateTask(null)}>
                    Cancelar
                  </JButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}