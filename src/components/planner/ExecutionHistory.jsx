import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { 
  History, Clock, CheckCircle2, AlertCircle, ChevronDown, ChevronUp,
  Play, Trash2, Eye, X, Loader2, FileText, ExternalLink,
  Filter, Download, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { createPageUrl } from "@/utils";
import { Link } from "react-router-dom";
import OutputRenderer from "./OutputRenderer";
import { NODE_CONFIG } from "./FlowNode";

// Execution record structure
// { id, flowId, startTime, endTime, status, path, results, errors }

export default function ExecutionHistory({ 
  flowId,
  executions: propExecutions, 
  onReplay,
  onDelete,
  onViewDetails,
  isOpen,
  onClose 
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('all'); // all, success, error, running
  const [selectedLogIndex, setSelectedLogIndex] = useState(null);

  // Fetch from DB if flowId provided
  const { data: dbExecutions = [], refetch, isLoading } = useQuery({
    queryKey: ['flow-executions', flowId],
    queryFn: () => base44.entities.FlowExecution.filter({ flow_id: flowId }, '-created_date', 50),
    enabled: !!flowId && isOpen,
    refetchInterval: 5000 // Refresh every 5 seconds
  });

  const executions = propExecutions?.length > 0 ? propExecutions : dbExecutions;

  const filteredExecutions = executions.filter(exec => {
    if (filter === 'all') return true;
    if (filter === 'success') return exec.status === 'completed';
    if (filter === 'error') return exec.status === 'failed';
    if (filter === 'running') return exec.status === 'running';
    return true;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'failed':
      case 'error': return <AlertCircle className="w-4 h-4 text-red-400" />;
      case 'running': return <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />;
      case 'cancelled': return <X className="w-4 h-4 text-gray-400" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
      case 'success': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'failed':
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'running': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'cancelled': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };
  
  const getStatusLabel = (status) => {
    switch (status) {
      case 'completed': return 'Sucesso';
      case 'failed': return 'Falhou';
      case 'running': return 'Executando';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const getDuration = (start, end) => {
    if (!end) return 'Em execução...';
    const ms = new Date(end) - new Date(start);
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}min`;
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 320 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 320 }}
      className="fixed right-0 top-0 h-full w-96 bg-gray-900 border-l border-gray-800 z-50 flex flex-col shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          <span className="font-semibold text-white">Histórico de Execuções</span>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => refetch()} 
            className="p-1.5 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white"
            title="Atualizar"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          </button>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-800 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 px-4 py-3 border-b border-gray-800 flex-shrink-0 overflow-x-auto">
        {[
          { id: 'all', label: 'Todos' },
          { id: 'running', label: 'Executando' },
          { id: 'success', label: 'Sucesso' },
          { id: 'error', label: 'Erros' }
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap",
              filter === f.id 
                ? "bg-primary text-white" 
                : "bg-gray-800 text-gray-400 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Executions List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredExecutions.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500">Nenhuma execução encontrada</p>
          </div>
        ) : (
          filteredExecutions.map(exec => (
            <div key={exec.id} className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden">
              {/* Execution Header */}
              <button
                onClick={() => setExpandedId(expandedId === exec.id ? null : exec.id)}
                className="w-full flex items-center justify-between p-3 hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(exec.status)}
                  <div className="text-left">
                    <p className="text-sm font-medium text-white">
                      {exec.flow_title || 'Execução'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {exec.started_at ? formatDistanceToNow(new Date(exec.started_at), { addSuffix: true, locale: ptBR }) : 'Agora'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("text-xs px-2 py-0.5 rounded-full border", getStatusColor(exec.status))}>
                    {getStatusLabel(exec.status)}
                  </span>
                  {expandedId === exec.id ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </button>

              {/* Expanded Details */}
              <AnimatePresence>
                {expandedId === exec.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-gray-700"
                  >
                    <div className="p-3 space-y-3">
                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-gray-800/50 rounded-lg p-2 text-center">
                          <p className="text-lg font-bold text-white">{exec.executed_nodes || 0}</p>
                          <p className="text-[10px] text-gray-500">Executados</p>
                        </div>
                        <div className="bg-gray-800/50 rounded-lg p-2 text-center">
                          <p className="text-lg font-bold text-red-400">{exec.failed_nodes || 0}</p>
                          <p className="text-[10px] text-gray-500">Falharam</p>
                        </div>
                        <div className="bg-gray-800/50 rounded-lg p-2 text-center">
                          <p className="text-lg font-bold text-primary">{exec.notes_created?.length || 0}</p>
                          <p className="text-[10px] text-gray-500">Notas</p>
                        </div>
                      </div>
                      
                      {/* Duration */}
                      {exec.started_at && exec.completed_at && (
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                          <Clock className="w-3 h-3" />
                          <span>Duração: {getDuration(exec.started_at, exec.completed_at)}</span>
                        </div>
                      )}

                      {/* Execution Log */}
                      {exec.execution_log?.length > 0 && (
                        <div>
                          <p className="text-xs text-gray-500 mb-2">
                            Log de Execução ({exec.execution_log.length} etapas)
                          </p>
                          <div className="space-y-1 max-h-48 overflow-y-auto">
                            {exec.execution_log.map((log, i) => {
                              const nodeConfig = NODE_CONFIG[log.node_type] || {};
                              const Icon = nodeConfig.icon || FileText;
                              const isSelected = selectedLogIndex === i;
                              
                              return (
                                <div key={i}>
                                  <button
                                    onClick={() => setSelectedLogIndex(isSelected ? null : i)}
                                    className={cn(
                                      "w-full flex items-center gap-2 p-2 rounded-lg text-left transition-colors",
                                      log.status === 'success' ? "hover:bg-emerald-500/10" : "hover:bg-red-500/10",
                                      isSelected && (log.status === 'success' ? "bg-emerald-500/10" : "bg-red-500/10")
                                    )}
                                  >
                                    {log.status === 'success' ? (
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                                    ) : (
                                      <AlertCircle className="w-3 h-3 text-red-400 flex-shrink-0" />
                                    )}
                                    <Icon className="w-3 h-3 text-gray-500 flex-shrink-0" />
                                    <span className="text-xs text-gray-300 flex-1 truncate">
                                      {nodeConfig.label || log.node_type}
                                    </span>
                                    <span className="text-[10px] text-gray-500">
                                      {log.duration_ms}ms
                                    </span>
                                  </button>
                                  
                                  {/* Output preview */}
                                  {isSelected && log.output && (
                                    <div className="ml-6 mt-1 mb-2 p-2 bg-gray-800/50 rounded-lg">
                                      <OutputRenderer 
                                        nodeType={log.node_type}
                                        output={log.output}
                                        compact
                                        showActions={false}
                                      />
                                    </div>
                                  )}
                                  
                                  {isSelected && log.error && (
                                    <div className="ml-6 mt-1 mb-2 p-2 bg-red-500/10 rounded-lg">
                                      <p className="text-xs text-red-400">{log.error}</p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Error message */}
                      {exec.error_message && (
                        <div className="p-2 bg-red-500/10 rounded-lg border border-red-500/20">
                          <p className="text-xs text-red-400">{exec.error_message}</p>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <Link
                          to={createPageUrl(`FlowResult?id=${exec.id}&flowId=${exec.flow_id}`)}
                          className="flex-1"
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full text-xs"
                          >
                            <ExternalLink className="w-3 h-3 mr-1" />
                            Ver Página
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs"
                          onClick={() => onReplay?.(exec)}
                        >
                          <Play className="w-3 h-3 mr-1" />
                          Repetir
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-400 hover:text-red-300"
                          onClick={() => onDelete?.(exec.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))
        )}
      </div>

      {/* Stats */}
      {executions.length > 0 && (
        <div className="flex items-center justify-around px-4 py-3 border-t border-gray-800 bg-gray-800/30 flex-shrink-0">
          <div className="text-center">
            <p className="text-lg font-bold text-white">{executions.length}</p>
            <p className="text-[10px] text-gray-500">Total</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-emerald-400">
              {executions.filter(e => e.status === 'completed').length}
            </p>
            <p className="text-[10px] text-gray-500">Sucesso</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-amber-400">
              {executions.filter(e => e.status === 'running').length}
            </p>
            <p className="text-[10px] text-gray-500">Rodando</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-red-400">
              {executions.filter(e => e.status === 'failed').length}
            </p>
            <p className="text-[10px] text-gray-500">Erros</p>
          </div>
        </div>
      )}
    </motion.div>
  );
}