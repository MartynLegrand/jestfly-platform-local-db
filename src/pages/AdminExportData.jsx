import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  Download, Map, Shield, Database, FileJson, Loader2, CheckCircle2, 
  Calendar, Archive, FileText
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Spotlight, SpotlightCard, SpotlightBorder } from "@/components/ui/Spotlight";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import moment from 'moment';

const AdminExportData = () => {
  const [exporting, setExporting] = useState({});
  const [exported, setExported] = useState({});

  // Fetch all data for export
  const { data: roadmaps = [] } = useQuery({
    queryKey: ['export-roadmaps'],
    queryFn: () => base44.entities.JestRoadmap.list('-created_date', 500),
  });

  const { data: stages = [] } = useQuery({
    queryKey: ['export-stages'],
    queryFn: () => base44.entities.JestStage.list('-created_date', 500),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['export-tasks'],
    queryFn: () => base44.entities.JestTask.list('-created_date', 500),
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['export-audit-logs'],
    queryFn: () => base44.entities.AuditLog.list('-created_date', 1000),
  });

  const { data: archNodes = [] } = useQuery({
    queryKey: ['export-arch-nodes'],
    queryFn: () => base44.entities.ArchitectureNode.list('-created_date', 500),
  });

  const { data: archEdges = [] } = useQuery({
    queryKey: ['export-arch-edges'],
    queryFn: () => base44.entities.ArchitectureEdge.list('-created_date', 500),
  });

  const { data: archChangelogs = [] } = useQuery({
    queryKey: ['export-arch-changelogs'],
    queryFn: () => base44.entities.ArchitectureChangeLog.list('-created_date', 500),
  });

  const downloadJSON = (data, filename) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${moment().format('YYYY-MM-DD_HH-mm')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExport = async (type) => {
    setExporting(prev => ({ ...prev, [type]: true }));
    
    try {
      let data = {};
      let filename = '';

      switch (type) {
        case 'roadmap':
          data = {
            exportDate: new Date().toISOString(),
            roadmaps: roadmaps,
            stages: stages,
            tasks: tasks,
            summary: {
              totalRoadmaps: roadmaps.length,
              totalStages: stages.length,
              totalTasks: tasks.length,
            }
          };
          filename = 'jestfly_roadmap_export';
          break;

        case 'audit':
          data = {
            exportDate: new Date().toISOString(),
            auditLogs: auditLogs,
            summary: {
              totalLogs: auditLogs.length,
              dateRange: {
                from: auditLogs[auditLogs.length - 1]?.created_date,
                to: auditLogs[0]?.created_date,
              }
            }
          };
          filename = 'jestfly_audit_logs_export';
          break;

        case 'architecture':
          data = {
            exportDate: new Date().toISOString(),
            nodes: archNodes,
            edges: archEdges,
            changelogs: archChangelogs,
            summary: {
              totalNodes: archNodes.length,
              totalEdges: archEdges.length,
              totalChangelogs: archChangelogs.length,
              nodesByType: archNodes.reduce((acc, n) => {
                acc[n.type] = (acc[n.type] || 0) + 1;
                return acc;
              }, {}),
            }
          };
          filename = 'jestfly_architecture_export';
          break;

        case 'all':
          data = {
            exportDate: new Date().toISOString(),
            version: '1.0',
            platform: 'Jestfly',
            roadmap: {
              roadmaps: roadmaps,
              stages: stages,
              tasks: tasks,
            },
            audit: {
              logs: auditLogs,
            },
            architecture: {
              nodes: archNodes,
              edges: archEdges,
              changelogs: archChangelogs,
            },
            summary: {
              totalRoadmaps: roadmaps.length,
              totalStages: stages.length,
              totalTasks: tasks.length,
              totalAuditLogs: auditLogs.length,
              totalArchNodes: archNodes.length,
              totalArchEdges: archEdges.length,
            }
          };
          filename = 'jestfly_full_export';
          break;
      }

      downloadJSON(data, filename);
      setExported(prev => ({ ...prev, [type]: true }));
      setTimeout(() => setExported(prev => ({ ...prev, [type]: false })), 3000);
    } catch (error) {
      console.error('Export error:', error);
    }
    
    setExporting(prev => ({ ...prev, [type]: false }));
  };

  const exportOptions = [
    {
      id: 'roadmap',
      title: 'Roadmap Completo',
      description: 'Exporta todos os roadmaps, stages e tasks',
      icon: Map,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/20',
      borderColor: 'border-blue-500/30',
      stats: [
        { label: 'Roadmaps', value: roadmaps.length },
        { label: 'Stages', value: stages.length },
        { label: 'Tasks', value: tasks.length },
      ]
    },
    {
      id: 'audit',
      title: 'Audit Logs',
      description: 'Histórico completo de ações e eventos',
      icon: Shield,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/20',
      borderColor: 'border-amber-500/30',
      stats: [
        { label: 'Logs', value: auditLogs.length },
        { label: 'Período', value: auditLogs.length > 0 ? `${moment(auditLogs[auditLogs.length-1]?.created_date).format('DD/MM')} - ${moment(auditLogs[0]?.created_date).format('DD/MM')}` : '-' },
      ]
    },
    {
      id: 'architecture',
      title: 'Arquitetura',
      description: 'Nodes, edges e changelogs da arquitetura',
      icon: Database,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/20',
      borderColor: 'border-emerald-500/30',
      stats: [
        { label: 'Nodes', value: archNodes.length },
        { label: 'Edges', value: archEdges.length },
        { label: 'Changelogs', value: archChangelogs.length },
      ]
    },
    {
      id: 'all',
      title: 'Exportação Completa',
      description: 'Todos os dados em um único arquivo JSON',
      icon: Archive,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/20',
      borderColor: 'border-purple-500/30',
      stats: [
        { label: 'Total Items', value: roadmaps.length + stages.length + tasks.length + auditLogs.length + archNodes.length + archEdges.length },
      ]
    },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Spotlight Effect */}
      <Spotlight
        className="-top-40 left-0 md:left-60 md:-top-20"
        fill="rgba(79, 70, 229, 0.5)"
      />
      
      {/* Ambient Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px]" />
      </div>

      <PageShell
        title="Exportar Dados"
        subtitle="Baixe backups em JSON do Roadmap, Audit Logs e Arquitetura"
      >
        {/* Hero Stats Bar */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-4 rounded-2xl bg-gradient-to-r from-primary/10 via-purple-500/5 to-transparent border border-primary/20"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/20 rounded-xl">
                <Database className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-textSecondary">Total de Registros</p>
                <p className="text-2xl font-bold text-textPrimary">
                  {roadmaps.length + stages.length + tasks.length + auditLogs.length + archNodes.length + archEdges.length}
                </p>
              </div>
            </div>
            <div className="flex gap-6">
              <div className="text-center">
                <p className="text-xs text-textSecondary">Roadmaps</p>
                <p className="text-lg font-bold text-blue-400">{roadmaps.length}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-textSecondary">Audit Logs</p>
                <p className="text-lg font-bold text-amber-400">{auditLogs.length}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-textSecondary">Arch Nodes</p>
                <p className="text-lg font-bold text-emerald-400">{archNodes.length}</p>
              </div>
            </div>
          </div>
        </motion.div>

        <SectionBlock>
          <div className="grid md:grid-cols-2 gap-6">
            {exportOptions.map((option, index) => {
              const Icon = option.icon;
              const isExporting = exporting[option.id];
              const isExported = exported[option.id];

              return (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <SpotlightCard
                    spotlightColor={option.id === 'roadmap' ? 'rgba(59, 130, 246, 0.25)' : 
                                   option.id === 'audit' ? 'rgba(245, 158, 11, 0.25)' :
                                   option.id === 'architecture' ? 'rgba(16, 185, 129, 0.25)' :
                                   'rgba(139, 92, 246, 0.25)'}
                    className={cn(
                      "h-full transition-all duration-300",
                      "hover:shadow-[0_0_40px_-10px_rgba(79,70,229,0.3)]"
                    )}
                  >
                    <div className="p-6">
                      {/* Header */}
                      <div className="flex items-start gap-4 mb-6">
                        <motion.div 
                          className={cn(
                            "p-3 rounded-xl",
                            option.bgColor,
                            "ring-1 ring-inset",
                            option.borderColor
                          )}
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          transition={{ type: "spring", stiffness: 400 }}
                        >
                          <Icon className={cn("h-6 w-6", option.color)} />
                        </motion.div>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-textPrimary mb-1">
                            {option.title}
                          </h3>
                          <p className="text-sm text-textSecondary">
                            {option.description}
                          </p>
                        </div>
                      </div>

                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 gap-3 mb-6">
                        {option.stats.map((stat, i) => (
                          <motion.div 
                            key={i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.1 + i * 0.05 }}
                            className={cn(
                              "px-4 py-3 rounded-xl",
                              "bg-gradient-to-br from-white/[0.03] to-transparent",
                              "border border-white/[0.05]",
                              "group hover:border-white/[0.1] transition-all"
                            )}
                          >
                            <p className="text-xs text-textSecondary mb-1">{stat.label}</p>
                            <p className={cn(
                              "text-xl font-bold transition-all",
                              option.color,
                              "group-hover:scale-105"
                            )}>
                              {stat.value}
                            </p>
                          </motion.div>
                        ))}
                      </div>

                      {/* Export Button */}
                      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                        <JButton
                          onClick={() => handleExport(option.id)}
                          disabled={isExporting}
                          className={cn(
                            "w-full h-12 text-base font-medium",
                            "bg-gradient-to-r from-primary to-purple-600",
                            "hover:from-primary/90 hover:to-purple-500",
                            "shadow-lg shadow-primary/20",
                            isExported && "from-emerald-600 to-emerald-500 shadow-emerald-500/20"
                          )}
                        >
                          {isExporting ? (
                            <>
                              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                              Exportando...
                            </>
                          ) : isExported ? (
                            <>
                              <CheckCircle2 className="h-5 w-5 mr-2" />
                              Exportado com Sucesso!
                            </>
                          ) : (
                            <>
                              <Download className="h-5 w-5 mr-2" />
                              Baixar JSON
                            </>
                          )}
                        </JButton>
                      </motion.div>
                    </div>
                  </SpotlightCard>
                </motion.div>
              );
            })}
          </div>
        </SectionBlock>

        {/* Info Card with Spotlight Border */}
        <SectionBlock>
          <SpotlightBorder borderColor="rgba(79, 70, 229, 0.4)">
            <div className="p-6 flex items-start gap-4">
              <motion.div 
                className="p-3 bg-gradient-to-br from-primary/20 to-purple-500/10 rounded-xl"
                animate={{ 
                  boxShadow: [
                    "0 0 0 0 rgba(79, 70, 229, 0)",
                    "0 0 20px 5px rgba(79, 70, 229, 0.2)",
                    "0 0 0 0 rgba(79, 70, 229, 0)"
                  ]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <FileText className="h-6 w-6 text-primary" />
              </motion.div>
              <div>
                <h3 className="font-semibold text-textPrimary mb-2">Sobre os Exports</h3>
                <p className="text-sm text-textSecondary leading-relaxed">
                  Os arquivos são exportados em formato JSON com timestamp no nome. 
                  Inclui metadados como data de exportação e resumo estatístico dos dados.
                  Use esses backups para análise externa, migração ou documentação do projeto.
                </p>
              </div>
            </div>
          </SpotlightBorder>
        </SectionBlock>
      </PageShell>
    </div>
  );
};

export default AdminExportData;