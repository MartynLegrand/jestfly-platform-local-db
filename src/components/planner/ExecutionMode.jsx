import React from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Play, Pause, RotateCcw, CheckCircle2, AlertCircle, 
  Loader2, Clock, ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ExecutionMode({ 
  isExecuting,
  executionPath,
  executionResults,
  currentNodeId,
  onPause,
  onResume,
  onReset,
  totalNodes
}) {
  const completedCount = Object.values(executionResults).filter(r => r.status === 'success').length;
  const errorCount = Object.values(executionResults).filter(r => r.status === 'error').length;
  const progress = totalNodes > 0 ? (completedCount / totalNodes) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30"
    >
      <div className="bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden min-w-[400px]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
          <div className="flex items-center gap-3">
            {isExecuting ? (
              <div className="relative">
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
                <span className="absolute inset-0 animate-ping w-5 h-5 rounded-full bg-primary/30" />
              </div>
            ) : completedCount === totalNodes ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : errorCount > 0 ? (
              <AlertCircle className="w-5 h-5 text-red-400" />
            ) : (
              <Clock className="w-5 h-5 text-gray-400" />
            )}
            <span className="font-semibold text-white">
              {isExecuting ? 'Executando...' : completedCount === totalNodes ? 'Concluído!' : 'Execução'}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            {isExecuting && (
              <Button size="sm" variant="ghost" onClick={onPause}>
                <Pause className="w-4 h-4" />
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onReset}>
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Progress */}
        <div className="px-4 py-3">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>{completedCount} de {totalNodes} nós</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <motion.div
              className={cn(
                "h-full rounded-full",
                errorCount > 0 ? "bg-red-500" : "bg-primary"
              )}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Execution Path */}
        {executionPath.length > 0 && (
          <div className="px-4 pb-3">
            <p className="text-xs text-gray-500 mb-2">Caminho de execução:</p>
            <div className="flex items-center gap-1 overflow-x-auto pb-2">
              {executionPath.map((nodeId, idx) => {
                const result = executionResults[nodeId];
                const isCurrent = nodeId === currentNodeId;
                return (
                  <React.Fragment key={nodeId}>
                    <div
                      className={cn(
                        "flex items-center gap-1 px-2 py-1 rounded-lg text-xs whitespace-nowrap transition-all",
                        isCurrent && "bg-primary/20 text-primary ring-2 ring-primary",
                        result?.status === 'success' && !isCurrent && "bg-emerald-500/20 text-emerald-400",
                        result?.status === 'error' && "bg-red-500/20 text-red-400",
                        result?.status === 'running' && "bg-amber-500/20 text-amber-400",
                        !result && !isCurrent && "bg-gray-800 text-gray-500"
                      )}
                    >
                      {result?.status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
                      {result?.status === 'success' && <CheckCircle2 className="w-3 h-3" />}
                      {result?.status === 'error' && <AlertCircle className="w-3 h-3" />}
                      <span className="max-w-[80px] truncate">{nodeId.split('-')[0]}</span>
                    </div>
                    {idx < executionPath.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-gray-600 flex-shrink-0" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 px-4 py-2 bg-gray-800/50 text-xs">
          <div className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span className="text-emerald-400">{completedCount} sucesso</span>
          </div>
          {errorCount > 0 && (
            <div className="flex items-center gap-1">
              <AlertCircle className="w-3 h-3 text-red-400" />
              <span className="text-red-400">{errorCount} erros</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Helper to highlight active edges during execution
export function getExecutionEdgeStyle(edge, currentNodeId, executionResults) {
  const sourceResult = executionResults[edge.source];
  const targetResult = executionResults[edge.target];
  
  // Currently executing this edge
  if (edge.target === currentNodeId && sourceResult?.status === 'success') {
    return {
      stroke: '#4F46E5',
      strokeWidth: 4,
      filter: 'drop-shadow(0 0 8px rgba(79, 70, 229, 0.5))',
      animated: true
    };
  }
  
  // Edge was traversed successfully
  if (sourceResult?.status === 'success' && targetResult?.status === 'success') {
    return {
      stroke: '#10b981',
      strokeWidth: 3,
      opacity: 0.8
    };
  }
  
  // Edge led to error
  if (targetResult?.status === 'error') {
    return {
      stroke: '#ef4444',
      strokeWidth: 3,
      opacity: 0.8
    };
  }
  
  // Default
  return {
    stroke: 'rgba(99, 102, 241, 0.4)',
    strokeWidth: 2
  };
}