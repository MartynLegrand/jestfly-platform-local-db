import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Box, X, Pencil, Check, MessageCircle, Target, Code, FileCode,
  Link2, GitBranch, History, File, ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import { architectureService, NODE_TYPE_CONFIG, STATUS_CONFIG, RISK_CONFIG, RELATION_CONFIG } from './ArchitectureService';
import { STATUS_CONFIG as ROADMAP_STATUS } from "@/components/roadmap/RoadmapItemCard";

/**
 * ArchitectureNodeDetail - Painel lateral com detalhes completos do node
 */
export default function ArchitectureNodeDetail({ 
  node, 
  onClose, 
  onUpdate,
  onNavigateToNode
}) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});

  const typeConfig = NODE_TYPE_CONFIG[node?.node_type] || NODE_TYPE_CONFIG.OTHER;
  const statusConfig = STATUS_CONFIG[node?.status] || STATUS_CONFIG.PLANEJADO;

  // Fetch related data
  const { data: files = [] } = useQuery({
    queryKey: ['node-files', node?.id],
    queryFn: () => architectureService.getNodeFiles(node.id),
    enabled: !!node?.id
  });

  const { data: roadmapItems = [] } = useQuery({
    queryKey: ['node-roadmap-items', node?.id],
    queryFn: () => architectureService.getNodeRoadmapItems(node.id),
    enabled: !!node?.id
  });

  const { data: edges } = useQuery({
    queryKey: ['node-edges', node?.id],
    queryFn: () => architectureService.getNodeEdges(node.id),
    enabled: !!node?.id
  });

  const { data: children = [] } = useQuery({
    queryKey: ['node-children', node?.id],
    queryFn: () => architectureService.getNodeChildren(node.id),
    enabled: !!node?.id
  });

  const { data: changeLog = [] } = useQuery({
    queryKey: ['node-changelog', node?.id],
    queryFn: () => architectureService.getChangeLog(node.id, 10),
    enabled: !!node?.id
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return architectureService.updateNode(node.id, data, user?.email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['architecture-nodes']);
      queryClient.invalidateQueries(['node-edges', node?.id]);
      setIsEditing(false);
      toast.success('Node atualizado');
      onUpdate?.();
    }
  });

  useEffect(() => {
    if (node) {
      setEditData({
        name: node.name || '',
        short_label: node.short_label || '',
        description_simple: node.description_simple || '',
        description_technical: node.description_technical || '',
        business_purpose: node.business_purpose || '',
        status: node.status || 'PLANEJADO',
        risk_level: node.risk_level || 'BAIXO',
        icon_key: node.icon_key || typeConfig.icon
      });
    }
  }, [node]);

  if (!node) return null;

  const completedItems = roadmapItems.filter(i => i.status === 'done').length;
  const totalItems = roadmapItems.length;

  // Group files by type
  const filesByType = files.reduce((acc, file) => {
    const type = file.file_type || 'OTHER';
    if (!acc[type]) acc[type] = [];
    acc[type].push(file);
    return acc;
  }, {});

  const FILE_TYPE_LABELS = {
    FRONTEND: 'Frontend',
    BACKEND: 'Backend',
    DB: 'Banco de Dados',
    INFRA: 'Infraestrutura',
    SCRIPT: 'Scripts',
    CONFIG: 'Configuracao',
    DOC: 'Documentacao',
    TEST: 'Testes',
    OTHER: 'Outros'
  };

  const handleSave = () => {
    updateMutation.mutate(editData);
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="w-96 h-full bg-gray-900 border-l border-gray-800 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-800/50 flex-shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div 
              className={cn("p-2 rounded-xl flex-shrink-0", typeConfig.bgColor)}
            >
              <Box className="w-5 h-5" style={{ color: typeConfig.color }} />
            </div>
            <div className="min-w-0">
              {isEditing ? (
                <Input
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-lg font-semibold"
                />
              ) : (
                <h2 className="text-lg font-semibold text-white truncate">{node.name}</h2>
              )}
              <p className="text-xs text-gray-500">{typeConfig.label}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {isEditing ? (
              <>
                <JButton size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
                  <X className="w-4 h-4" />
                </JButton>
                <JButton size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                  <Check className="w-4 h-4" />
                </JButton>
              </>
            ) : (
              <JButton size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
                <Pencil className="w-4 h-4" />
              </JButton>
            )}
            <JButton size="sm" variant="ghost" onClick={onClose}>
              <X className="w-4 h-4" />
            </JButton>
          </div>
        </div>

        {/* Status & Progress */}
        <div className="mt-3 flex items-center gap-2">
          {isEditing ? (
            <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
              <SelectTrigger className="w-40 h-8 text-xs bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span 
              className={cn("text-xs px-2 py-1 rounded", statusConfig.bgColor)}
              style={{ color: statusConfig.color }}
            >
              {statusConfig.label}
            </span>
          )}
          
          <div className="flex-1">
            <div className="flex items-center justify-between text-[10px] text-gray-500 mb-0.5">
              <span>Progresso</span>
              <span className="text-primary font-medium">{node.completion_score || 0}%</span>
            </div>
            <Progress value={node.completion_score || 0} className="h-1.5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-4 mt-3 bg-gray-800/50 flex-shrink-0">
          <TabsTrigger value="overview" className="text-xs">Visao Geral</TabsTrigger>
          <TabsTrigger value="technical" className="text-xs">Tecnico</TabsTrigger>
          <TabsTrigger value="roadmap" className="text-xs">Roadmap</TabsTrigger>
          <TabsTrigger value="history" className="text-xs">Historico</TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto p-4">
          {/* Overview Tab */}
          <TabsContent value="overview" className="mt-0 space-y-4">
            {/* Simple Description */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                <MessageCircle className="w-3 h-3" />
                Explicacao Simples
              </label>
              {isEditing ? (
                <Textarea
                  value={editData.description_simple}
                  onChange={(e) => setEditData({ ...editData, description_simple: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-sm"
                  rows={3}
                  placeholder="O que e isso? Quem usa? O que acontece aqui?"
                />
              ) : (
                <p className="text-sm text-gray-300 bg-gray-800/50 p-3 rounded-lg">
                  {node.description_simple || 'Sem descricao. Clique em editar para adicionar.'}
                </p>
              )}
            </div>

            {/* Business Purpose */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                <Target className="w-3 h-3" />
                Para que serve no negocio?
              </label>
              {isEditing ? (
                <Textarea
                  value={editData.business_purpose}
                  onChange={(e) => setEditData({ ...editData, business_purpose: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-sm"
                  rows={2}
                  placeholder="Qual o beneficio para o negocio?"
                />
              ) : (
                <p className="text-sm text-gray-300 bg-gray-800/50 p-3 rounded-lg">
                  {node.business_purpose || 'Nao definido.'}
                </p>
              )}
            </div>

            {/* Risk Level */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Nivel de Risco</label>
              {isEditing ? (
                <Select value={editData.risk_level} onValueChange={(v) => setEditData({ ...editData, risk_level: v })}>
                  <SelectTrigger className="bg-gray-800 border-gray-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(RISK_CONFIG).map(([key, cfg]) => (
                      <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span 
                  className="text-sm px-2 py-1 rounded bg-gray-800"
                  style={{ color: RISK_CONFIG[node.risk_level]?.color }}
                >
                  {RISK_CONFIG[node.risk_level]?.label || 'Baixo'}
                </span>
              )}
            </div>

            {/* Children */}
            {children.length > 0 && (
              <div>
                <label className="text-xs text-gray-500 mb-2 block flex items-center gap-1">
                  <GitBranch className="w-3 h-3" />
                  Subnodes ({children.length})
                </label>
                <div className="space-y-1">
                  {children.slice(0, 5).map(child => {
                    const childConfig = NODE_TYPE_CONFIG[child.node_type] || NODE_TYPE_CONFIG.OTHER;
                    return (
                      <button
                        key={child.id}
                        onClick={() => onNavigateToNode?.(child)}
                        className="w-full flex items-center gap-2 p-2 rounded-lg bg-gray-800/50 hover:bg-gray-800 text-left transition-colors"
                      >
                        <div className={cn("p-1 rounded", childConfig.bgColor)}>
                          <Box className="w-3 h-3" style={{ color: childConfig.color }} />
                        </div>
                        <span className="text-sm text-gray-300 truncate flex-1">{child.name}</span>
                        <span className="text-[10px] text-gray-500">{child.completion_score}%</span>
                      </button>
                    );
                  })}
                  {children.length > 5 && (
                    <p className="text-xs text-gray-500 text-center">+{children.length - 5} mais</p>
                  )}
                </div>
              </div>
            )}

            {/* Connections */}
            {(edges?.outgoing?.length > 0 || edges?.incoming?.length > 0) && (
              <div>
                <label className="text-xs text-gray-500 mb-2 block flex items-center gap-1">
                  <Link2 className="w-3 h-3" />
                  Conexoes
                </label>
                <div className="space-y-2">
                  {edges?.outgoing?.slice(0, 3).map(edge => (
                    <div key={edge.id} className="flex items-center gap-2 text-xs text-gray-400">
                      <ArrowRight className="w-3 h-3" />
                      <span>{RELATION_CONFIG[edge.relation_type]?.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Technical Tab */}
          <TabsContent value="technical" className="mt-0 space-y-4">
            {/* Technical Description */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                <Code className="w-3 h-3" />
                Descricao Tecnica
              </label>
              {isEditing ? (
                <Textarea
                  value={editData.description_technical}
                  onChange={(e) => setEditData({ ...editData, description_technical: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-sm font-mono"
                  rows={4}
                  placeholder="Patterns, contratos, limitacoes..."
                />
              ) : (
                <p className="text-sm text-gray-300 bg-gray-800/50 p-3 rounded-lg font-mono">
                  {node.description_technical || 'Sem descricao tecnica.'}
                </p>
              )}
            </div>

            {/* Metadata */}
            {node.metadata && Object.keys(node.metadata).length > 0 && (
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Metadados</label>
                <div className="bg-gray-800/50 p-3 rounded-lg space-y-1">
                  {Object.entries(node.metadata).filter(([_, v]) => v).map(([key, value]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-gray-500">{key}:</span>
                      <span className="text-gray-300 font-mono">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Files */}
            <div>
              <label className="text-xs text-gray-500 mb-2 block flex items-center gap-1">
                <FileCode className="w-3 h-3" />
                Arquivos ({files.length})
              </label>
              {Object.entries(filesByType).map(([type, typeFiles]) => (
                <div key={type} className="mb-3">
                  <p className="text-[10px] text-gray-500 uppercase mb-1">{FILE_TYPE_LABELS[type]}</p>
                  <div className="space-y-1">
                    {typeFiles.map(file => (
                      <div 
                        key={file.id} 
                        className="flex items-center gap-2 p-2 rounded bg-gray-800/50 text-xs"
                      >
                        <File className="w-3 h-3 text-gray-500 flex-shrink-0" />
                        <span className="text-gray-300 truncate flex-1 font-mono">{file.file_path}</span>
                        {file.language && (
                          <span className="text-[10px] text-gray-500">{file.language}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {files.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-4">Nenhum arquivo associado</p>
              )}
            </div>

            {/* Tags */}
            {node.tags?.length > 0 && (
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Tags</label>
                <div className="flex flex-wrap gap-1">
                  {node.tags.map(tag => (
                    <JBadge key={tag} variant="secondary" size="sm">{tag}</JBadge>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Roadmap Tab */}
          <TabsContent value="roadmap" className="mt-0 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {completedItems} de {totalItems} itens concluidos
              </span>
              {totalItems > 0 && (
                <span className="text-xs text-primary font-medium">
                  {Math.round((completedItems / totalItems) * 100)}%
                </span>
              )}
            </div>

            {roadmapItems.length > 0 ? (
              <div className="space-y-2">
                {roadmapItems.map(item => {
                  const itemStatus = ROADMAP_STATUS[item.status] || ROADMAP_STATUS.backlog;
                  const ItemIcon = itemStatus.icon;
                  return (
                    <div 
                      key={item.id} 
                      className={cn(
                        "p-3 rounded-lg border",
                        itemStatus.bg, itemStatus.border
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <ItemIcon className={cn("w-4 h-4 mt-0.5 flex-shrink-0", itemStatus.color)} />
                        <div className="flex-1 min-w-0">
                          <h4 className={cn(
                            "text-sm font-medium text-white truncate",
                            item.status === 'done' && "line-through text-gray-400"
                          )}>
                            {item.title}
                          </h4>
                          {item.description && (
                            <p className="text-xs text-gray-400 line-clamp-2 mt-1">{item.description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <JBadge variant={itemStatus.badgeVariant} size="sm">
                              {itemStatus.label}
                            </JBadge>
                            {item.relation_role && (
                              <span className="text-[10px] text-gray-500">{item.relation_role}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <Target className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Nenhum item do roadmap vinculado</p>
              </div>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="mt-0 space-y-2">
            {changeLog.length > 0 ? (
              changeLog.map(log => (
                <div key={log.id} className="p-3 rounded-lg bg-gray-800/50 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-gray-400">{log.action}</span>
                    <span className="text-gray-500">
                      {format(new Date(log.created_date), "dd MMM HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                  <p className="text-gray-300">{log.change_summary}</p>
                  {log.changed_by && (
                    <p className="text-gray-500 mt-1">por {log.changed_by}</p>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <History className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Nenhum historico registrado</p>
              </div>
            )}
          </TabsContent>
        </div>
      </Tabs>
    </motion.div>
  );
}