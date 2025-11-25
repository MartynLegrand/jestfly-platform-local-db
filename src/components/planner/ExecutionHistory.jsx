import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  History, Clock, CheckCircle2, AlertCircle, ChevronDown, ChevronUp,
  Play, Trash2, Eye, X, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

// Execution record structure
// { id, flowId, startTime, endTime, status, path, results, errors }

export default function ExecutionHistory({ 
  executions = [], 
  onReplay,
  onDelete,
  onViewDetails,
  isOpen,
  onClose 
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('all'); // all, success, error

  const filteredExecutions = executions.filter(exec => {
    if (filter === 'all') return true;
    if (filter === 'success') return exec.status === 'success';
    if (filter === 'error') return exec.status === 'error';
    return true;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'error': return <AlertCircle className="w-4 h-4 text-red-400" />;
      case 'running': return <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'running': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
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
        <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-lg">
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 px-4 py-3 border-b border-gray-800 flex-shrink-0">
        {[
          { id: 'all', label: 'Todos' },
          { id: 'success', label: 'Sucesso' },
          { id: 'error', label: 'Erros' }
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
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
                      {format(new Date(exec.startTime), 'dd/MM HH:mm:ss')}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(exec.startTime), { addSuffix: true, locale: ptBR })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("text-xs px-2 py-0.5 rounded-full border", getStatusColor(exec.status))}>
                    {getDuration(exec.startTime, exec.endTime)}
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
                      {/* Path */}
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Caminho ({exec.path?.length || 0} nós)</p>
                        <div className="flex flex-wrap gap-1">
                          {exec.path?.slice(0, 8).map((nodeId, i) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-gray-700 text-gray-300">
                              {nodeId.split('-')[0]}
                            </span>
                          ))}
                          {exec.path?.length > 8 && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-gray-700 text-gray-500">
                              +{exec.path.length - 8}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Errors */}
                      {exec.errors?.length > 0 && (
                        <div>
                          <p className="text-xs text-red-400 mb-1">Erros ({exec.errors.length})</p>
                          {exec.errors.map((err, i) => (
                            <p key={i} className="text-[10px] text-red-300 bg-red-500/10 rounded px-2 py-1">
                              {err.message || err}
                            </p>
                          ))}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs"
                          onClick={() => onViewDetails?.(exec)}
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Detalhes
                        </Button>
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
              {executions.filter(e => e.status === 'success').length}
            </p>
            <p className="text-[10px] text-gray-500">Sucesso</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-red-400">
              {executions.filter(e => e.status === 'error').length}
            </p>
            <p className="text-[10px] text-gray-500">Erros</p>
          </div>
        </div>
      )}
    </motion.div>
  );
}