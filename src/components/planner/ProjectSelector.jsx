import React, { useState } from 'react';
import { motion } from "framer-motion";
import { 
  Plus, Layers, Calendar, MoreHorizontal, Trash2, 
  ArrowRight, FolderKanban, Clock, FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import moment from 'moment';

export default function ProjectSelector({ 
  flows, 
  onSelectFlow, 
  onCreateFlow, 
  onDeleteFlow,
  isLoading 
}) {
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newFlowTitle, setNewFlowTitle] = useState('');
  const [newFlowDescription, setNewFlowDescription] = useState('');

  const handleCreate = () => {
    if (!newFlowTitle.trim()) return;
    onCreateFlow(newFlowTitle.trim(), newFlowDescription.trim());
    setShowNewDialog(false);
    setNewFlowTitle('');
    setNewFlowDescription('');
  };

  const getFlowStats = (flow) => {
    const nodes = flow.nodes?.length || 0;
    const edges = flow.edges?.length || 0;
    return { nodes, edges };
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="max-w-6xl mx-auto mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
              <div className="p-2 bg-primary/20 rounded-xl">
                <FolderKanban className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              </div>
              Meus Projetos
            </h1>
            <p className="text-gray-400 mt-2 text-sm sm:text-base">
              Selecione um projeto ou crie um novo para começar
            </p>
          </div>
          <Button 
            onClick={() => setShowNewDialog(true)}
            className="bg-primary hover:bg-primary/90 gap-2"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Novo Projeto</span>
            <span className="sm:hidden">Novo</span>
          </Button>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="max-w-6xl mx-auto">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-gray-800/50 rounded-2xl h-48 animate-pulse" />
            ))}
          </div>
        ) : flows.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 bg-gray-800/50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Layers className="w-10 h-10 text-gray-600" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Nenhum projeto ainda</h2>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">
              Crie seu primeiro projeto para começar a organizar seus flows e notas
            </p>
            <Button onClick={() => setShowNewDialog(true)} size="lg" className="gap-2">
              <Plus className="w-5 h-5" /> Criar Primeiro Projeto
            </Button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* New Project Card */}
            <motion.button
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={() => setShowNewDialog(true)}
              className={cn(
                "group relative overflow-hidden rounded-2xl p-6 text-left",
                "border-2 border-dashed border-gray-700 hover:border-primary/50",
                "bg-gray-900/30 hover:bg-gray-900/50",
                "transition-all duration-300 min-h-[180px]",
                "flex flex-col items-center justify-center gap-3"
              )}
            >
              <div className="p-3 rounded-xl bg-gray-800/50 group-hover:bg-primary/20 transition-colors">
                <Plus className="w-6 h-6 text-gray-500 group-hover:text-primary transition-colors" />
              </div>
              <span className="text-gray-400 group-hover:text-white font-medium transition-colors">
                Novo Projeto
              </span>
            </motion.button>

            {/* Project Cards */}
            {flows.map((flow, index) => {
              const stats = getFlowStats(flow);
              return (
                <motion.div
                  key={flow.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl",
                    "bg-gradient-to-br from-gray-800/80 to-gray-900/80",
                    "border border-gray-700/50 hover:border-primary/30",
                    "transition-all duration-300 hover:shadow-xl hover:shadow-primary/5"
                  )}
                >
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  {/* Content */}
                  <div className="relative p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-primary/20">
                          <Layers className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-white truncate">{flow.title}</h3>
                          <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {moment(flow.updated_date || flow.created_date).fromNow()}
                          </p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-white/10 transition-all">
                            <MoreHorizontal className="w-4 h-4 text-gray-400" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-gray-900 border-gray-700">
                          <DropdownMenuItem 
                            onClick={(e) => { e.stopPropagation(); onDeleteFlow(flow.id); }}
                            className="text-red-400 focus:text-red-400"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Description */}
                    {flow.description && (
                      <p className="text-sm text-gray-400 line-clamp-2 mb-4">
                        {flow.description}
                      </p>
                    )}

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
                      <span className="flex items-center gap-1">
                        <Layers className="w-3 h-3" /> {stats.nodes} nodes
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {stats.edges} conexões
                      </span>
                    </div>

                    {/* Open Button */}
                    <Button
                      onClick={() => onSelectFlow(flow)}
                      className="w-full bg-white/5 hover:bg-primary text-white border border-white/10 hover:border-primary gap-2 group/btn"
                    >
                      Abrir Projeto
                      <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Project Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-primary" />
              Novo Projeto
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">Nome do projeto</label>
              <Input
                autoFocus
                value={newFlowTitle}
                onChange={(e) => setNewFlowTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && newFlowTitle.trim()) handleCreate(); }}
                placeholder="Ex: Lançamento do Álbum"
                className="bg-gray-800 border-gray-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">Descrição (opcional)</label>
              <Input
                value={newFlowDescription}
                onChange={(e) => setNewFlowDescription(e.target.value)}
                placeholder="Breve descrição do projeto..."
                className="bg-gray-800 border-gray-700 text-white"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setShowNewDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={!newFlowTitle.trim()}>
              <Plus className="w-4 h-4 mr-2" /> Criar Projeto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}