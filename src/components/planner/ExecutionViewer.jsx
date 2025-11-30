import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, RotateCcw, Eye, CheckCircle, XCircle, 
  Clock, Loader2, ChevronRight, Download, FileText, Maximize2
} from 'lucide-react';
import { cn } from "@/lib/utils";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import OutputRenderer from './OutputRenderer';
import { NODE_CONFIG } from './FlowNode';
import { createPageUrl } from "@/utils";

/**
 * ExecutionViewer - Visualizador de resultados em tempo real
 * Mostra o progresso e resultados durante a execução do fluxo
 */
export default function ExecutionViewer({
  isExecuting,
  executionPath,
  executionResults,
  currentNodeId,
  nodes,
  onReset,
  onPause,
  onResume,
  isPaused,
  executionId,
  flowId
}) {
  const [expandedNode, setExpandedNode] = useState(null);
  const [viewMode, setViewMode] = useState('compact'); // compact, expanded

  const completedCount = Object.values(executionResults).filter(r => r.status === 'success').length;
  const errorCount = Object.values(executionResults).filter(r => r.status === 'error').length;
  const progress = nodes.length > 0 ? (executionPath.length / nodes.length) * 100 : 0;

  const openFullResults = () => {
    if (executionId && flowId) {
      window.open(createPageUrl(`FlowResult?id=${executionId}&flowId=${flowId}`), '_blank');
    }
  };

  if (!isExecuting && executionPath.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className={cn(
        "absolute bottom-20 left-4 right-4 z-30 bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden",
        viewMode === 'expanded' && "bottom-4 top-20"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-800/50">
        <div className="flex items-center gap-3">
          {isExecuting ? (
            <div className="p-2 rounded-lg bg-primary/20 animate-pulse">
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
            </div>
          ) : errorCount > 0 ? (
            <div className="p-2 rounded-lg bg-red-500/20">
              <XCircle className="w-4 h-4 text-red-400" />
            </div>
          ) : (
            <div className="p-2 rounded-lg bg-emerald-500/20">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            </div>
          )}
          
          <div>
            <p className="text-sm font-medium text-white">
              {isExecuting ? 'Executando...' : errorCount > 0 ? 'Concluído com erros' : 'Execução concluída'}
            </p>
            <p className="text-xs text-gray-500">
              {completedCount} de {nodes.length} nodes • {errorCount} erros
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <button
            onClick={() => setViewMode(v => v === 'compact' ? 'expanded' : 'compact')}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          {/* Controls */}
          {isExecuting && (
            <JButton 
              variant="ghost" 
              size="sm" 
              onClick={isPaused ? onResume : onPause}
            >
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </JButton>
          )}
          
          {!isExecuting && (
            <>
              <JButton variant="ghost" size="sm" onClick={onReset}>
                <RotateCcw className="w-4 h-4 mr-1" /> Limpar
              </JButton>
              {executionId && (
                <JButton variant="secondary" size="sm" onClick={openFullResults}>
                  <Eye className="w-4 h-4 mr-1" /> Ver Resultados
                </JButton>
              )}
            </>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-gray-800">
        <motion.div 
          className={cn(
            "h-full",
            errorCount > 0 ? "bg-red-500" : "bg-primary"
          )}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Node list */}
      <div className={cn(
        "overflow-auto",
        viewMode === 'compact' ? "max-h-48" : "flex-1"
      )}>
        <div className="p-3 space-y-2">
          {executionPath.map((nodeId, index) => {
            const node = nodes.find(n => n.id === nodeId);
            const result = executionResults[nodeId];
            const config = NODE_CONFIG[node?.type] || {};
            const Icon = config.icon || FileText;
            const isExpanded = expandedNode === nodeId;
            const isCurrent = currentNodeId === nodeId && isExecuting;

            return (
              <motion.div
                key={nodeId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <button
                  onClick={() => setExpandedNode(isExpanded ? null : nodeId)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all",
                    isCurrent && "bg-primary/20 border border-primary/30",
                    !isCurrent && result?.status === 'success' && "bg-emerald-500/10 hover:bg-emerald-500/20",
                    !isCurrent && result?.status === 'error' && "bg-red-500/10 hover:bg-red-500/20",
                    !isCurrent && result?.status === 'running' && "bg-amber-500/10",
                    !result && "bg-gray-800/50 hover:bg-gray-800"
                  )}
                >
                  {/* Status icon */}
                  <div className={cn(
                    "p-1.5 rounded-lg",
                    isCurrent && "bg-primary/30",
                    result?.status === 'success' && "bg-emerald-500/30",
                    result?.status === 'error' && "bg-red-500/30",
                    result?.status === 'running' && "bg-amber-500/30"
                  )}>
                    {isCurrent || result?.status === 'running' ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : result?.status === 'success' ? (
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    ) : result?.status === 'error' ? (
                      <XCircle className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                    )}
                  </div>

                  {/* Node info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-sm font-medium text-white truncate">
                        {node?.data?.title || config.label || node?.type}
                      </span>
                    </div>
                  </div>

                  {/* Expand indicator */}
                  {result && (
                    <ChevronRight className={cn(
                      "w-4 h-4 text-gray-500 transition-transform",
                      isExpanded && "rotate-90"
                    )} />
                  )}
                </button>

                {/* Expanded content */}
                <AnimatePresence>
                  {isExpanded && result && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3 py-3 ml-8 mt-2 bg-gray-800/50 rounded-lg">
                        {result.error ? (
                          <div className="text-sm text-red-400">
                            {result.error}
                          </div>
                        ) : (
                          <OutputRenderer
                            nodeType={node?.type}
                            output={result.result}
                            nodeData={node?.data}
                            showActions={false}
                            compact
                          />
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}

          {/* Pending nodes */}
          {isExecuting && nodes
            .filter(n => !executionPath.includes(n.id))
            .slice(0, 3)
            .map((node, index) => {
              const config = NODE_CONFIG[node.type] || {};
              const Icon = config.icon || FileText;

              return (
                <div
                  key={node.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-800/30 opacity-50"
                >
                  <div className="p-1.5 rounded-lg bg-gray-700/50">
                    <Clock className="w-3.5 h-3.5 text-gray-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-gray-500" />
                    <span className="text-sm text-gray-500">
                      {node.data?.title || config.label || node.type}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </motion.div>
  );
}