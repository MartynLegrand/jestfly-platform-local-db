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
    <PageShell
      title="Exportar Dados"
      subtitle="Baixe backups em JSON do Roadmap, Audit Logs e Arquitetura"
    >
      <SectionBlock>
        <div className="grid md:grid-cols-2 gap-4">
          {exportOptions.map((option) => {
            const Icon = option.icon;
            const isExporting = exporting[option.id];
            const isExported = exported[option.id];

            return (
              <JCard key={option.id} className={cn("border", option.borderColor)}>
                <JCardHeader>
                  <JCardTitle className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-lg", option.bgColor)}>
                      <Icon className={cn("h-5 w-5", option.color)} />
                    </div>
                    <div>
                      <span className="text-textPrimary">{option.title}</span>
                      <p className="text-xs text-textSecondary font-normal mt-0.5">
                        {option.description}
                      </p>
                    </div>
                  </JCardTitle>
                </JCardHeader>
                <JCardContent>
                  {/* Stats */}
                  <div className="flex flex-wrap gap-3 mb-4">
                    {option.stats.map((stat, i) => (
                      <div key={i} className="bg-surface px-3 py-2 rounded-lg">
                        <p className="text-xs text-textSecondary">{stat.label}</p>
                        <p className={cn("text-lg font-bold", option.color)}>{stat.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Export Button */}
                  <JButton
                    onClick={() => handleExport(option.id)}
                    disabled={isExporting}
                    className={cn(
                      "w-full",
                      isExported && "bg-emerald-600 hover:bg-emerald-700"
                    )}
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Exportando...
                      </>
                    ) : isExported ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Exportado!
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Baixar JSON
                      </>
                    )}
                  </JButton>
                </JCardContent>
              </JCard>
            );
          })}
        </div>
      </SectionBlock>

      {/* Info */}
      <SectionBlock>
        <JCard className="border-borderSubtle">
          <JCardContent className="flex items-start gap-4">
            <div className="p-2 bg-primary/20 rounded-lg">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-medium text-textPrimary mb-1">Sobre os Exports</h3>
              <p className="text-sm text-textSecondary">
                Os arquivos são exportados em formato JSON com timestamp no nome. 
                Inclui metadados como data de exportação e resumo estatístico dos dados.
                Use esses backups para análise externa, migração ou documentação do projeto.
              </p>
            </div>
          </JCardContent>
        </JCard>
      </SectionBlock>
    </PageShell>
  );
};

export default AdminExportData;