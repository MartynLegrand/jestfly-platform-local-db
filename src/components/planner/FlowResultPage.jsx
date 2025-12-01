import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { 
  Download, FileText, Clock, CheckCircle, XCircle, Play,
  ChevronDown, ChevronUp, Bookmark, Share2, Printer, ArrowLeft, Loader2
} from 'lucide-react';
import { cn } from "@/lib/utils";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import PageShell from "@/components/ui/PageShell";
import OutputRenderer from './OutputRenderer';
import { NODE_CONFIG } from './FlowNode';
import { toast } from "sonner";

/**
 * FlowResultPage - Página de resultados de execução do fluxo
 * Exibe todos os outputs de forma visual e permite exportar/salvar
 */
export default function FlowResultPage({ 
  executionId, 
  executionData,
  nodes = [],
  onBack,
  onSaveAsNote 
}) {
  const contentRef = useRef(null);
  const [expandedNodes, setExpandedNodes] = useState(new Set());
  const [viewMode, setViewMode] = useState('visual'); // visual, timeline, raw
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Fetch execution if only ID provided
  const { data: execution } = useQuery({
    queryKey: ['flow-execution', executionId],
    queryFn: () => base44.entities.FlowExecution.filter({ id: executionId }),
    enabled: !!executionId && !executionData,
    select: (data) => data[0]
  });

  const data = executionData || execution;
  if (!data) return null;

  const { execution_log = [], flow_title, status, started_at, completed_at, outputs } = data;

  // Calculate stats
  const successCount = execution_log.filter(l => l.status === 'success').length;
  const errorCount = execution_log.filter(l => l.status === 'error').length;
  const totalDuration = execution_log.reduce((acc, l) => acc + (l.duration_ms || 0), 0);

  // Toggle node expansion
  const toggleNode = (nodeId) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  // Export as PDF via backend
  const exportPDF = async () => {
    try {
      const response = await base44.functions.invoke('generateFlowPdf', {
        executionId: data.id
      });
      
      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fluxo-${data.flow_title?.replace(/\s+/g, '-') || 'resultado'}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      
      toast.success('PDF baixado!');
    } catch (e) {
      toast.error('Erro ao gerar PDF: ' + e.message);
    }
  };

  // Save all text outputs as a note
  const saveAsNote = async () => {
    const textOutputs = execution_log
      .filter(l => l.output?.text || l.output?.translated || l.output?.content)
      .map(l => {
        const nodeConfig = NODE_CONFIG[l.node_type] || {};
        const text = l.output?.text || l.output?.translated || l.output?.content || '';
        return `## ${nodeConfig.label || l.node_type}\n\n${text}`;
      })
      .join('\n\n---\n\n');

    if (!textOutputs) {
      toast.error('Nenhum texto para salvar');
      return;
    }

    try {
      await base44.entities.PlannerNote.create({
        title: `Resultado: ${flow_title || 'Fluxo'} - ${format(new Date(), 'dd/MM/yyyy HH:mm')}`,
        content: `# Resultado da Execução\n\n**Fluxo:** ${flow_title}\n**Data:** ${format(new Date(started_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}\n**Status:** ${status}\n\n---\n\n${textOutputs}`,
        tags: ['resultado-fluxo', 'auto-gerado']
      });
      toast.success('Salvo como nota!');
      onSaveAsNote?.();
    } catch (e) {
      toast.error('Erro ao salvar nota');
    }
  };

  // Copy all results as JSON
  const copyResults = () => {
    navigator.clipboard.writeText(JSON.stringify(outputs || execution_log, null, 2));
    toast.success('Copiado para área de transferência');
  };

  return (
    <div className="min-h-screen bg-background print:bg-white">
      {/* Print styles */}
      <style>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          .print-break { page-break-before: always; }
          .glass-card { background: #f9fafb !important; border: 1px solid #e5e7eb !important; }
        }
      `}</style>

      <PageShell
        title={flow_title || 'Resultado do Fluxo'}
        subtitle={started_at ? `Executado em ${format(new Date(started_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}` : null}
        actions={
          <div className="flex items-center gap-2 no-print">
            {onBack && (
              <JButton variant="ghost" size="sm" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
              </JButton>
            )}
          </div>
        }
      >
        {/* Stats Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-2 rounded-lg",
                status === 'completed' ? "bg-emerald-500/20" : status === 'failed' ? "bg-red-500/20" : "bg-amber-500/20"
              )}>
                {status === 'completed' ? <CheckCircle className="w-5 h-5 text-emerald-400" /> :
                 status === 'failed' ? <XCircle className="w-5 h-5 text-red-400" /> :
                 <Play className="w-5 h-5 text-amber-400" />}
              </div>
              <div>
                <p className="text-xs text-gray-500">Status</p>
                <p className="font-medium text-white capitalize">{status}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Nodes Executados</p>
                <p className="font-medium text-white">{successCount}/{execution_log.length}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/20">
                <XCircle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Erros</p>
                <p className="font-medium text-white">{errorCount}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/20">
                <Clock className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Tempo Total</p>
                <p className="font-medium text-white">{(totalDuration / 1000).toFixed(2)}s</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2 mb-6 no-print">
          <JButton variant="secondary" size="sm" onClick={async () => { setIsExportingPdf(true); await exportPDF(); setIsExportingPdf(false); }} disabled={isExportingPdf}>
            {isExportingPdf ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className="w-4 h-4 mr-1.5" />}
            Baixar PDF
          </JButton>
          <JButton variant="secondary" size="sm" onClick={saveAsNote}>
            <Bookmark className="w-4 h-4 mr-1.5" /> Salvar como Nota
          </JButton>
          <JButton variant="secondary" size="sm" onClick={copyResults}>
            <Share2 className="w-4 h-4 mr-1.5" /> Copiar JSON
          </JButton>
          
          <div className="flex-1" />
          
          {/* View mode toggle */}
          <div className="flex bg-gray-800 rounded-lg p-1">
            {['visual', 'timeline', 'raw'].map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  "px-3 py-1 text-xs rounded-md transition-colors",
                  viewMode === mode ? "bg-primary text-white" : "text-gray-400 hover:text-white"
                )}
              >
                {mode === 'visual' ? 'Visual' : mode === 'timeline' ? 'Timeline' : 'Raw'}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div ref={contentRef} className="space-y-4">
          {viewMode === 'visual' && (
            <div className="grid gap-4 md:grid-cols-2">
              {execution_log.map((log, index) => {
                const nodeConfig = NODE_CONFIG[log.node_type] || {};
                const Icon = nodeConfig.icon || FileText;
                const isExpanded = expandedNodes.has(log.node_id);
                const node = nodes.find(n => n.id === log.node_id);

                return (
                  <motion.div
                    key={log.node_id || index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <GlassCard 
                      padding="none" 
                      className={cn(
                        "overflow-hidden",
                        log.status === 'error' && "border-red-500/30"
                      )}
                    >
                      {/* Header */}
                      <button
                        onClick={() => toggleNode(log.node_id)}
                        className="w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-colors"
                      >
                        <div className={cn(
                          "p-2 rounded-lg",
                          log.status === 'success' ? "bg-emerald-500/20" : "bg-red-500/20"
                        )}>
                          <Icon className={cn(
                            "w-4 h-4",
                            log.status === 'success' ? "text-emerald-400" : "text-red-400"
                          )} />
                        </div>
                        
                        <div className="flex-1 text-left">
                          <p className="font-medium text-white text-sm">
                            {node?.data?.title || nodeConfig.label || log.node_type}
                          </p>
                          <p className="text-xs text-gray-500">{log.duration_ms}ms</p>
                        </div>

                        <JBadge 
                          variant={log.status === 'success' ? 'success' : 'danger'} 
                          size="sm"
                        >
                          {log.status}
                        </JBadge>

                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-400" />
                        )}
                      </button>

                      {/* Content */}
                      {isExpanded && (
                        <div className="px-4 pb-4 border-t border-white/5">
                          <div className="pt-4">
                            {log.error ? (
                              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                                <p className="text-sm text-red-400">{log.error}</p>
                              </div>
                            ) : (
                              <OutputRenderer 
                                nodeType={log.node_type}
                                output={log.output}
                                nodeData={node?.data}
                                showActions={true}
                                compact
                              />
                            )}
                          </div>
                        </div>
                      )}
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          )}

          {viewMode === 'timeline' && (
            <div className="relative pl-8">
              {/* Timeline line */}
              <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gray-800" />

              {execution_log.map((log, index) => {
                const nodeConfig = NODE_CONFIG[log.node_type] || {};
                const Icon = nodeConfig.icon || FileText;

                return (
                  <div key={log.node_id || index} className="relative pb-6">
                    {/* Timeline dot */}
                    <div className={cn(
                      "absolute left-0 w-6 h-6 rounded-full flex items-center justify-center",
                      log.status === 'success' ? "bg-emerald-500" : "bg-red-500"
                    )}>
                      {log.status === 'success' ? (
                        <CheckCircle className="w-3.5 h-3.5 text-white" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-white" />
                      )}
                    </div>

                    <GlassCard padding="default" className="ml-6">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-4 h-4 text-primary" />
                        <span className="font-medium text-white text-sm">
                          {nodeConfig.label || log.node_type}
                        </span>
                        <span className="text-xs text-gray-500 ml-auto">
                          {log.timestamp ? format(new Date(log.timestamp), 'HH:mm:ss') : ''}
                        </span>
                      </div>
                      
                      {log.error ? (
                        <p className="text-sm text-red-400">{log.error}</p>
                      ) : (
                        <OutputRenderer 
                          nodeType={log.node_type}
                          output={log.output}
                          compact
                          showActions={false}
                        />
                      )}
                    </GlassCard>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'raw' && (
            <GlassCard padding="default">
              <pre className="text-xs font-mono text-gray-300 overflow-auto max-h-[600px]">
                {JSON.stringify(execution_log, null, 2)}
              </pre>
            </GlassCard>
          )}
        </div>
      </PageShell>
    </div>
  );
}