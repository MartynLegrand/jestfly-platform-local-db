import React, { useState, useMemo } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  Database, Server, Layout, AlertTriangle, CheckCircle2, XCircle,
  Layers, Link2, Unlink, GitBranch, FileCode, Box, Loader2, RefreshCw, Eye
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

// Architecture element types mapping
const ELEMENT_TYPES = {
  UI: ['ui_screen', 'ui_component'],
  BACK_END: ['service', 'api_endpoint', 'job'],
  DB: ['entity', 'db_table', 'db_view', 'db_index'],
  CONFIG: ['config', 'integration'],
  MODULE: ['module', 'submodule', 'domain', 'product']
};

const getElementCategory = (type) => {
  if (ELEMENT_TYPES.UI.includes(type)) return 'UI';
  if (ELEMENT_TYPES.BACK_END.includes(type)) return 'BACK_END';
  if (ELEMENT_TYPES.DB.includes(type)) return 'DB';
  if (ELEMENT_TYPES.CONFIG.includes(type)) return 'CONFIG';
  if (ELEMENT_TYPES.MODULE.includes(type)) return 'MODULE';
  return 'OTHER';
};

const categoryColors = {
  UI: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  BACK_END: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30' },
  DB: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  CONFIG: { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30' },
  MODULE: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30' },
  OTHER: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30' },
};

const AdminArchitectureAudit = () => {
  const [selectedNode, setSelectedNode] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');

  // Fetch architecture data
  const { data: nodes = [], isLoading: loadingNodes, refetch: refetchNodes } = useQuery({
    queryKey: ['arch-nodes-audit'],
    queryFn: () => base44.entities.ArchitectureNode.list('-created_date', 500),
  });

  const { data: edges = [], isLoading: loadingEdges, refetch: refetchEdges } = useQuery({
    queryKey: ['arch-edges-audit'],
    queryFn: () => base44.entities.ArchitectureEdge.list('-created_date', 500),
  });

  const isLoading = loadingNodes || loadingEdges;

  // Perform line-by-line analysis
  const analysis = useMemo(() => {
    if (nodes.length === 0) return null;

    // Step 1: Analyze each node individually
    const lineByLine = nodes.map((node, index) => {
      const category = getElementCategory(node.type);
      const incomingEdges = edges.filter(e => e.to_node_id === node.id);
      const outgoingEdges = edges.filter(e => e.from_node_id === node.id);
      
      return {
        linha_indice: index + 1,
        id: node.id,
        conteudo_original: node.name,
        tipo_original: node.type,
        tipo_detectado: category,
        file_path: node.config_payload?.file_path || null,
        relacionamentos_encontrados: {
          incoming: incomingEdges.map(e => e.from_node_id),
          outgoing: outgoingEdges.map(e => e.to_node_id),
        },
        status: node.status,
        health: node.health_status,
        observacoes: node.description_simple || '',
      };
    });

    // Step 2: Build global relationship map
    const uis = lineByLine.filter(n => n.tipo_detectado === 'UI');
    const backends = lineByLine.filter(n => n.tipo_detectado === 'BACK_END');
    const dbs = lineByLine.filter(n => n.tipo_detectado === 'DB');
    const configs = lineByLine.filter(n => n.tipo_detectado === 'CONFIG');
    const modules = lineByLine.filter(n => n.tipo_detectado === 'MODULE');

    // Step 3: Find orphans (elements without proper relationships)
    const findRelatedCategories = (nodeId, allNodes) => {
      const relatedIds = new Set();
      edges.forEach(e => {
        if (e.from_node_id === nodeId) relatedIds.add(e.to_node_id);
        if (e.to_node_id === nodeId) relatedIds.add(e.from_node_id);
      });
      
      const categories = { UI: false, BACK_END: false, DB: false };
      relatedIds.forEach(id => {
        const node = allNodes.find(n => n.id === id);
        if (node) {
          const cat = getElementCategory(node.type);
          if (categories.hasOwnProperty(cat)) {
            categories[cat] = true;
          }
        }
      });
      return categories;
    };

    const orphanUIs = uis.filter(ui => {
      const related = findRelatedCategories(ui.id, nodes);
      return !related.BACK_END || !related.DB;
    });

    const orphanBackends = backends.filter(be => {
      const related = findRelatedCategories(be.id, nodes);
      return !related.UI || !related.DB;
    });

    const orphanDBs = dbs.filter(db => {
      const related = findRelatedCategories(db.id, nodes);
      return !related.UI || !related.BACK_END;
    });

    // Step 4: Consolidate duplicates
    const findDuplicates = (items) => {
      const nameMap = {};
      items.forEach(item => {
        const normalizedName = item.conteudo_original.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!nameMap[normalizedName]) nameMap[normalizedName] = [];
        nameMap[normalizedName].push(item);
      });
      return Object.values(nameMap).filter(group => group.length > 1);
    };

    const duplicateUIs = findDuplicates(uis);
    const duplicateBackends = findDuplicates(backends);
    const duplicateDBs = findDuplicates(dbs);

    // Step 5: Group into tools/modules
    const tools = modules.map(mod => {
      const childIds = edges
        .filter(e => e.from_node_id === mod.id)
        .map(e => e.to_node_id);
      
      const children = lineByLine.filter(n => childIds.includes(n.id));
      
      return {
        id: mod.id,
        nome: mod.conteudo_original,
        uis: children.filter(c => c.tipo_detectado === 'UI'),
        back_ends: children.filter(c => c.tipo_detectado === 'BACK_END'),
        dbs: children.filter(c => c.tipo_detectado === 'DB'),
        configs: children.filter(c => c.tipo_detectado === 'CONFIG'),
        total_children: children.length,
      };
    });

    return {
      analise_linha_a_linha: lineByLine,
      elementos_consolidados: {
        uis: uis.map(u => ({
          ...u,
          back_ends_relacionados: edges.filter(e => e.from_node_id === u.id || e.to_node_id === u.id)
            .map(e => e.from_node_id === u.id ? e.to_node_id : e.from_node_id)
            .filter(id => backends.some(b => b.id === id)),
          dbs_relacionados: edges.filter(e => e.from_node_id === u.id || e.to_node_id === u.id)
            .map(e => e.from_node_id === u.id ? e.to_node_id : e.from_node_id)
            .filter(id => dbs.some(d => d.id === id)),
        })),
        back_ends: backends,
        dbs: dbs,
        configs: configs,
      },
      ferramentas_ou_modulos: tools,
      duplicados: {
        uis: duplicateUIs,
        back_ends: duplicateBackends,
        dbs: duplicateDBs,
      },
      validacao_final: {
        uis_sem_backend_ou_db: orphanUIs,
        back_ends_sem_ui_ou_db: orphanBackends,
        dbs_sem_ui_ou_backend: orphanDBs,
        total_orphans: orphanUIs.length + orphanBackends.length + orphanDBs.length,
        status: (orphanUIs.length + orphanBackends.length + orphanDBs.length) === 0 
          ? 'ok' 
          : 'pendencias',
      },
      stats: {
        total_nodes: nodes.length,
        total_edges: edges.length,
        total_uis: uis.length,
        total_backends: backends.length,
        total_dbs: dbs.length,
        total_configs: configs.length,
        total_modules: modules.length,
      }
    };
  }, [nodes, edges]);

  if (isLoading) {
    return (
      <PageShell title="Auditoria de Arquitetura" subtitle="Análise linha-a-linha UI/Backend/DB">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  const refreshData = () => {
    refetchNodes();
    refetchEdges();
  };

  const filteredNodes = filterCategory === 'all' 
    ? analysis?.analise_linha_a_linha || []
    : (analysis?.analise_linha_a_linha || []).filter(n => n.tipo_detectado === filterCategory);

  return (
    <PageShell
      title="Auditoria de Arquitetura"
      subtitle="Análise linha-a-linha: UI ↔ Backend ↔ DB"
      actions={
        <JButton onClick={refreshData} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar
        </JButton>
      }
    >
      {/* Stats Overview */}
      <SectionBlock>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: 'Total Nodes', value: analysis?.stats.total_nodes, icon: Layers, color: 'text-white' },
            { label: 'UIs', value: analysis?.stats.total_uis, icon: Layout, color: 'text-blue-400' },
            { label: 'Back-ends', value: analysis?.stats.total_backends, icon: Server, color: 'text-purple-400' },
            { label: 'DBs', value: analysis?.stats.total_dbs, icon: Database, color: 'text-emerald-400' },
            { label: 'Configs', value: analysis?.stats.total_configs, icon: FileCode, color: 'text-amber-400' },
            { label: 'Módulos', value: analysis?.stats.total_modules, icon: Box, color: 'text-gray-400' },
            { label: 'Edges', value: analysis?.stats.total_edges, icon: GitBranch, color: 'text-cyan-400' },
          ].map((stat, i) => (
            <div key={i} className="bg-surface border border-borderSubtle rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <stat.icon className={cn("h-4 w-4", stat.color)} />
                <span className="text-xs text-textSecondary">{stat.label}</span>
              </div>
              <p className={cn("text-2xl font-bold", stat.color)}>{stat.value || 0}</p>
            </div>
          ))}
        </div>
      </SectionBlock>

      {/* Validation Status */}
      <SectionBlock title="Validação Final" description="Status de consistência UI ↔ Backend ↔ DB">
        <div className="grid md:grid-cols-3 gap-4">
          <JCard className={analysis?.validacao_final.uis_sem_backend_ou_db.length > 0 ? 'border-red-500/30' : 'border-emerald-500/30'}>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2 text-sm">
                {analysis?.validacao_final.uis_sem_backend_ou_db.length > 0 ? (
                  <XCircle className="h-4 w-4 text-red-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
                UIs Órfãs
              </JCardTitle>
            </JCardHeader>
            <JCardContent>
              <p className="text-2xl font-bold mb-2">
                {analysis?.validacao_final.uis_sem_backend_ou_db.length || 0}
              </p>
              {analysis?.validacao_final.uis_sem_backend_ou_db.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {analysis.validacao_final.uis_sem_backend_ou_db.slice(0, 5).map((ui, i) => (
                    <div key={i} className="text-xs text-textSecondary truncate">
                      • {ui.conteudo_original}
                    </div>
                  ))}
                </div>
              )}
            </JCardContent>
          </JCard>

          <JCard className={analysis?.validacao_final.back_ends_sem_ui_ou_db.length > 0 ? 'border-red-500/30' : 'border-emerald-500/30'}>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2 text-sm">
                {analysis?.validacao_final.back_ends_sem_ui_ou_db.length > 0 ? (
                  <XCircle className="h-4 w-4 text-red-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
                Back-ends Órfãos
              </JCardTitle>
            </JCardHeader>
            <JCardContent>
              <p className="text-2xl font-bold mb-2">
                {analysis?.validacao_final.back_ends_sem_ui_ou_db.length || 0}
              </p>
              {analysis?.validacao_final.back_ends_sem_ui_ou_db.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {analysis.validacao_final.back_ends_sem_ui_ou_db.slice(0, 5).map((be, i) => (
                    <div key={i} className="text-xs text-textSecondary truncate">
                      • {be.conteudo_original}
                    </div>
                  ))}
                </div>
              )}
            </JCardContent>
          </JCard>

          <JCard className={analysis?.validacao_final.dbs_sem_ui_ou_backend.length > 0 ? 'border-red-500/30' : 'border-emerald-500/30'}>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2 text-sm">
                {analysis?.validacao_final.dbs_sem_ui_ou_backend.length > 0 ? (
                  <XCircle className="h-4 w-4 text-red-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
                DBs Órfãos
              </JCardTitle>
            </JCardHeader>
            <JCardContent>
              <p className="text-2xl font-bold mb-2">
                {analysis?.validacao_final.dbs_sem_ui_ou_backend.length || 0}
              </p>
              {analysis?.validacao_final.dbs_sem_ui_ou_backend.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {analysis.validacao_final.dbs_sem_ui_ou_backend.slice(0, 5).map((db, i) => (
                    <div key={i} className="text-xs text-textSecondary truncate">
                      • {db.conteudo_original}
                    </div>
                  ))}
                </div>
              )}
            </JCardContent>
          </JCard>
        </div>
      </SectionBlock>

      {/* Tabs for detailed view */}
      <Tabs defaultValue="nodes" className="mt-6">
        <TabsList className="bg-surface border border-borderSubtle">
          <TabsTrigger value="nodes">Análise Linha-a-Linha</TabsTrigger>
          <TabsTrigger value="modules">Módulos/Ferramentas</TabsTrigger>
          <TabsTrigger value="duplicates">Duplicados</TabsTrigger>
        </TabsList>

        <TabsContent value="nodes" className="mt-4">
          {/* Category Filter */}
          <div className="flex gap-2 mb-4 flex-wrap">
            {['all', 'UI', 'BACK_END', 'DB', 'CONFIG', 'MODULE'].map(cat => (
              <JButton
                key={cat}
                variant={filterCategory === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterCategory(cat)}
              >
                {cat === 'all' ? 'Todos' : cat.replace('_', ' ')}
              </JButton>
            ))}
          </div>

          <JCard>
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface">
                  <tr className="border-b border-borderSubtle">
                    <th className="text-left p-3 text-textSecondary">#</th>
                    <th className="text-left p-3 text-textSecondary">Nome</th>
                    <th className="text-left p-3 text-textSecondary">Tipo</th>
                    <th className="text-left p-3 text-textSecondary">Categoria</th>
                    <th className="text-left p-3 text-textSecondary">Arquivo</th>
                    <th className="text-left p-3 text-textSecondary">Conexões</th>
                    <th className="text-left p-3 text-textSecondary">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNodes.map((node, idx) => {
                    const colors = categoryColors[node.tipo_detectado] || categoryColors.OTHER;
                    const totalConnections = node.relacionamentos_encontrados.incoming.length + 
                                            node.relacionamentos_encontrados.outgoing.length;
                    return (
                      <tr 
                        key={node.id} 
                        className="border-b border-borderSubtle hover:bg-surface/50 cursor-pointer"
                        onClick={() => setSelectedNode(node)}
                      >
                        <td className="p-3 text-textSecondary">{node.linha_indice}</td>
                        <td className="p-3 text-textPrimary font-medium">{node.conteudo_original}</td>
                        <td className="p-3">
                          <span className="text-xs text-textSecondary">{node.tipo_original}</span>
                        </td>
                        <td className="p-3">
                          <JBadge className={cn(colors.bg, colors.text, colors.border)}>
                            {node.tipo_detectado}
                          </JBadge>
                        </td>
                        <td className="p-3">
                          <span className="text-xs text-textSecondary font-mono truncate max-w-[200px] block">
                            {node.file_path || '-'}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1">
                            {totalConnections > 0 ? (
                              <span className="flex items-center gap-1 text-emerald-400">
                                <Link2 className="h-3 w-3" />
                                {totalConnections}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-red-400">
                                <Unlink className="h-3 w-3" />
                                0
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <JBadge variant={node.status === 'active' ? 'success' : 'secondary'}>
                            {node.status}
                          </JBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </JCard>
        </TabsContent>

        <TabsContent value="modules" className="mt-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analysis?.ferramentas_ou_modulos.map((tool, i) => (
              <JCard key={i}>
                <JCardHeader>
                  <JCardTitle className="flex items-center gap-2">
                    <Box className="h-4 w-4 text-primary" />
                    {tool.nome}
                  </JCardTitle>
                </JCardHeader>
                <JCardContent>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Layout className="h-3 w-3 text-blue-400" />
                      <span className="text-textSecondary">UIs:</span>
                      <span className="text-textPrimary font-medium">{tool.uis.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Server className="h-3 w-3 text-purple-400" />
                      <span className="text-textSecondary">Back-ends:</span>
                      <span className="text-textPrimary font-medium">{tool.back_ends.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Database className="h-3 w-3 text-emerald-400" />
                      <span className="text-textSecondary">DBs:</span>
                      <span className="text-textPrimary font-medium">{tool.dbs.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileCode className="h-3 w-3 text-amber-400" />
                      <span className="text-textSecondary">Configs:</span>
                      <span className="text-textPrimary font-medium">{tool.configs.length}</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-borderSubtle">
                    <span className="text-xs text-textSecondary">
                      Total de filhos: {tool.total_children}
                    </span>
                  </div>
                </JCardContent>
              </JCard>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="duplicates" className="mt-4">
          <div className="space-y-4">
            {[
              { title: 'UIs Duplicadas', items: analysis?.duplicados.uis, color: 'blue' },
              { title: 'Back-ends Duplicados', items: analysis?.duplicados.back_ends, color: 'purple' },
              { title: 'DBs Duplicados', items: analysis?.duplicados.dbs, color: 'emerald' },
            ].map((section, i) => (
              <JCard key={i}>
                <JCardHeader>
                  <JCardTitle className="flex items-center gap-2">
                    <AlertTriangle className={`h-4 w-4 text-${section.color}-400`} />
                    {section.title}
                    <JBadge variant="secondary">{section.items?.length || 0} grupos</JBadge>
                  </JCardTitle>
                </JCardHeader>
                <JCardContent>
                  {section.items?.length > 0 ? (
                    <div className="space-y-3">
                      {section.items.map((group, gi) => (
                        <div key={gi} className="p-3 bg-surface rounded-lg border border-borderSubtle">
                          <p className="text-sm text-textSecondary mb-2">
                            Grupo com {group.length} itens similares:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {group.map((item, ii) => (
                              <JBadge key={ii} variant="outline">
                                {item.conteudo_original}
                              </JBadge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-textSecondary text-sm">Nenhum duplicado encontrado</p>
                  )}
                </JCardContent>
              </JCard>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Selected Node Detail Modal */}
      {selectedNode && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedNode(null)}>
          <JCard className="max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <JCardHeader>
              <JCardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  Detalhes do Node
                </span>
                <JButton variant="ghost" size="sm" onClick={() => setSelectedNode(null)}>×</JButton>
              </JCardTitle>
            </JCardHeader>
            <JCardContent className="space-y-4">
              <div>
                <p className="text-xs text-textSecondary uppercase">Nome</p>
                <p className="text-lg font-bold text-textPrimary">{selectedNode.conteudo_original}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-textSecondary uppercase">Tipo Original</p>
                  <p className="text-sm text-textPrimary">{selectedNode.tipo_original}</p>
                </div>
                <div>
                  <p className="text-xs text-textSecondary uppercase">Categoria</p>
                  <JBadge className={cn(
                    categoryColors[selectedNode.tipo_detectado]?.bg,
                    categoryColors[selectedNode.tipo_detectado]?.text
                  )}>
                    {selectedNode.tipo_detectado}
                  </JBadge>
                </div>
              </div>
              <div>
                <p className="text-xs text-textSecondary uppercase">Arquivo</p>
                <p className="text-sm font-mono text-textPrimary">{selectedNode.file_path || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-textSecondary uppercase">Conexões</p>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="p-2 bg-surface rounded">
                    <p className="text-xs text-textSecondary">Entrantes</p>
                    <p className="font-bold">{selectedNode.relacionamentos_encontrados.incoming.length}</p>
                  </div>
                  <div className="p-2 bg-surface rounded">
                    <p className="text-xs text-textSecondary">Saintes</p>
                    <p className="font-bold">{selectedNode.relacionamentos_encontrados.outgoing.length}</p>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs text-textSecondary uppercase">Descrição</p>
                <p className="text-sm text-textPrimary">{selectedNode.observacoes || 'Sem descrição'}</p>
              </div>
            </JCardContent>
          </JCard>
        </div>
      )}
    </PageShell>
  );
};

export default AdminArchitectureAudit;