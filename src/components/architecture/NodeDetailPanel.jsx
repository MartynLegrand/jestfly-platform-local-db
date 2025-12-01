import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import {
  X, Save, Edit2, Trash2, Power, PowerOff, ChevronRight, ChevronDown,
  FileCode, FolderTree, Link2, Unlink2, ArrowRight, ExternalLink,
  CheckCircle2, AlertTriangle, XCircle, Clock, GitBranch, Map,
  Code2, Database, Monitor, Zap, Settings, Box, Plus, Eye, Sparkles, Loader2
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { TYPE_CONFIG } from './CategoryLegend';

// Health config
const HEALTH_CONFIG = {
  operational: { color: '#22C55E', label: 'Operacional', icon: CheckCircle2, badge: 'success' },
  degraded: { color: '#F59E0B', label: 'Degradado', icon: AlertTriangle, badge: 'warning' },
  down: { color: '#EF4444', label: 'Offline', icon: XCircle, badge: 'danger' },
  maintenance: { color: '#6B7280', label: 'Manutenção', icon: Settings, badge: 'secondary' }
};

// Status config
const STATUS_CONFIG = {
  idea: { label: 'Ideia', color: '#9CA3AF' },
  planned: { label: 'Planejado', color: '#3B82F6' },
  in_development: { label: 'Em Desenvolvimento', color: '#F59E0B' },
  testing: { label: 'Em Teste', color: '#A855F7' },
  active: { label: 'Ativo', color: '#22C55E' },
  deprecated: { label: 'Depreciado', color: '#EF4444' }
};

// Icon map
const iconMap = {
  Code2, Database, Monitor, Zap, Settings, Box, FileCode, FolderTree, GitBranch
};

const getIcon = (key) => iconMap[key] || TYPE_CONFIG[key]?.icon || Box;

// === CONFIG PAYLOAD EDITOR - Edita cada linha individualmente ===
function ConfigPayloadEditor({ config, isEditing, onUpdate, onOpenCodeEditor }) {
  const [localConfig, setLocalConfig] = useState(config);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleFieldChange = (key, value) => {
    const newConfig = { ...localConfig, [key]: value };
    setLocalConfig(newConfig);
    onUpdate(newConfig);
  };

  const handleArrayItemChange = (key, index, value) => {
    const arr = [...(localConfig[key] || [])];
    arr[index] = value;
    handleFieldChange(key, arr);
  };

  const handleAddArrayItem = (key) => {
    const arr = [...(localConfig[key] || []), ''];
    handleFieldChange(key, arr);
  };

  const handleRemoveArrayItem = (key, index) => {
    const arr = [...(localConfig[key] || [])];
    arr.splice(index, 1);
    handleFieldChange(key, arr);
  };

  const configFields = [
    { key: 'file_path', label: 'Arquivo Principal', type: 'file', icon: FileCode },
    { key: 'component_name', label: 'Nome do Componente', type: 'text' },
    { key: 'entity_name', label: 'Entidade DB', type: 'text' },
    { key: 'api_endpoints', label: 'Endpoints API', type: 'array' },
    { key: 'dependencies', label: 'Dependências', type: 'array' },
    { key: 'services', label: 'Serviços', type: 'array' },
    { key: 'db_tables', label: 'Tabelas DB', type: 'array' },
    { key: 'env_vars', label: 'Variáveis de Ambiente', type: 'array' },
    { key: 'custom_code', label: 'Código Customizado', type: 'code' },
  ];

  const definedFields = configFields.filter(f => localConfig[f.key] !== undefined && localConfig[f.key] !== null && localConfig[f.key] !== '');
  const emptyFields = configFields.filter(f => localConfig[f.key] === undefined || localConfig[f.key] === null || localConfig[f.key] === '');

  return (
    <div className="space-y-3">
      {/* Campos preenchidos */}
      {definedFields.map((field) => (
        <div key={field.key} className="bg-gray-800/50 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-gray-400">{field.label}</label>
            {field.type === 'file' && localConfig[field.key] && onOpenCodeEditor && (
              <button
                onClick={() => onOpenCodeEditor({ file_path: localConfig[field.key], can_edit_in_ui: true })}
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <Eye className="w-3 h-3" /> Ver código
              </button>
            )}
          </div>

          {field.type === 'text' || field.type === 'file' ? (
            isEditing ? (
              <Input
                value={localConfig[field.key] || ''}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className="bg-gray-900 border-gray-700 text-sm font-mono"
                placeholder={field.label}
              />
            ) : (
              <code className="text-sm text-blue-300 bg-blue-500/10 px-2 py-1 rounded block break-all">
                {localConfig[field.key]}
              </code>
            )
          ) : field.type === 'array' ? (
            <div className="space-y-1">
              {(localConfig[field.key] || []).map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <Input
                        value={item}
                        onChange={(e) => handleArrayItemChange(field.key, idx, e.target.value)}
                        className="bg-gray-900 border-gray-700 text-sm font-mono flex-1"
                      />
                      <button
                        onClick={() => handleRemoveArrayItem(field.key, idx)}
                        className="p-1 hover:bg-red-500/20 rounded text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <code className="text-xs text-gray-300 bg-gray-800 px-2 py-1 rounded">{item}</code>
                  )}
                </div>
              ))}
              {isEditing && (
                <button
                  onClick={() => handleAddArrayItem(field.key)}
                  className="text-xs text-primary hover:underline flex items-center gap-1 mt-1"
                >
                  <Plus className="w-3 h-3" /> Adicionar
                </button>
              )}
            </div>
          ) : field.type === 'code' ? (
            isEditing ? (
              <Textarea
                value={localConfig[field.key] || ''}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className="bg-gray-900 border-gray-700 text-xs font-mono"
                rows={4}
              />
            ) : (
              <pre className="text-xs text-gray-300 bg-gray-900 rounded p-2 overflow-auto max-h-32 font-mono">
                {localConfig[field.key]}
              </pre>
            )
          ) : null}
        </div>
      ))}

      {/* Adicionar novos campos (modo edição) */}
      {isEditing && emptyFields.length > 0 && (
        <div className="pt-3 border-t border-gray-800">
          <p className="text-xs text-gray-500 mb-2">Adicionar campos:</p>
          <div className="flex flex-wrap gap-1">
            {emptyFields.map((field) => (
              <button
                key={field.key}
                onClick={() => handleFieldChange(field.key, field.type === 'array' ? [] : '')}
                className="text-xs px-2 py-1 rounded bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white"
              >
                + {field.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Estado vazio */}
      {definedFields.length === 0 && !isEditing && (
        <div className="text-center py-6 text-gray-500">
          <Settings className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Nenhuma configuração definida</p>
          <p className="text-xs mt-1">Clique em Editar para adicionar</p>
        </div>
      )}
    </div>
  );
}

export default function NodeDetailPanel({
  node,
  edges,
  allNodes,
  files,
  roadmapLinks,
  onClose,
  onUpdate,
  onDelete,
  onToggleEdge,
  onDeleteEdge,
  onHighlightNode,
  onOpenCodeEditor,
  onCreateEdge,
  onGenerateCode,
  isGeneratingCode
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [configJson, setConfigJson] = useState('');
  const queryClient = useQueryClient();

  const typeConfig = TYPE_CONFIG[node?.type] || TYPE_CONFIG.other;
  const healthConfig = HEALTH_CONFIG[node?.health_status] || HEALTH_CONFIG.operational;
  const statusConfig = STATUS_CONFIG[node?.status] || STATUS_CONFIG.active;
  const Icon = getIcon(node?.icon_key) || typeConfig.icon;

  // Fetch linked roadmap data
  const { data: linkedRoadmaps = [] } = useQuery({
    queryKey: ['node-roadmaps', node?.id],
    queryFn: async () => {
      if (!roadmapLinks?.length) return [];
      const roadmapIds = [...new Set(roadmapLinks.map(l => l.roadmap_id).filter(Boolean))];
      if (!roadmapIds.length) return [];
      const roadmaps = await base44.entities.JestRoadmap.filter({});
      return roadmaps.filter(r => roadmapIds.includes(r.id));
    },
    enabled: !!node?.id && roadmapLinks?.length > 0
  });

  // Fetch linked stages
  const { data: linkedStages = [] } = useQuery({
    queryKey: ['node-stages', node?.id],
    queryFn: async () => {
      if (!roadmapLinks?.length) return [];
      const stageIds = [...new Set(roadmapLinks.map(l => l.stage_id).filter(Boolean))];
      if (!stageIds.length) return [];
      const stages = await base44.entities.JestStage.filter({});
      return stages.filter(s => stageIds.includes(s.id));
    },
    enabled: !!node?.id && roadmapLinks?.length > 0
  });

  // Fetch linked tasks
  const { data: linkedTasks = [] } = useQuery({
    queryKey: ['node-tasks', node?.id],
    queryFn: async () => {
      if (!roadmapLinks?.length) return [];
      const taskIds = [...new Set(roadmapLinks.map(l => l.task_id).filter(Boolean))];
      if (!taskIds.length) return [];
      const tasks = await base44.entities.JestTask.filter({});
      return tasks.filter(t => taskIds.includes(t.id));
    },
    enabled: !!node?.id && roadmapLinks?.length > 0
  });

  useEffect(() => {
    if (node) {
      setEditData({
        name: node.name || '',
        short_label: node.short_label || '',
        type: node.type || 'module',
        level: node.level || 0,
        description_simple: node.description_simple || '',
        description_technical: node.description_technical || '',
        business_purpose: node.business_purpose || '',
        health_status: node.health_status || 'operational',
        status: node.status || 'active',
        is_critical: node.is_critical || false,
        risk_level: node.risk_level || 'low',
        completion_score: node.completion_score || 0,
      });
      setConfigJson(JSON.stringify(node.config_payload || {}, null, 2));
      setIsEditing(false);
    }
  }, [node?.id]);

  if (!node) return null;

  const nodeEdges = {
    incoming: edges?.filter(e => e.to_node_id === node.id) || [],
    outgoing: edges?.filter(e => e.from_node_id === node.id) || []
  };

  const getNodeName = (id) => allNodes?.find(n => n.id === id)?.name || 'Unknown';

  const handleSave = async () => {
    let configPayload = node.config_payload;
    try {
      configPayload = JSON.parse(configJson);
    } catch (e) {
      toast.error('JSON inválido no config_payload');
      return;
    }
    await onUpdate(node.id, { ...editData, config_payload: configPayload });
    setIsEditing(false);
    toast.success('Node salvo!');
  };

  // Group files by type
  const filesByType = (files || []).reduce((acc, f) => {
    const type = f.file_type || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(f);
    return acc;
  }, {});

  const fileTypeLabels = {
    frontend: 'Frontend',
    backend: 'Backend',
    db: 'Banco de Dados',
    infra: 'Infraestrutura',
    script: 'Scripts',
    config: 'Configuração',
    doc: 'Documentação',
    test: 'Testes',
    other: 'Outros'
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="w-[420px] bg-gray-900 border-l border-gray-800 h-full flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-800/30 shrink-0">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div 
              className="p-2.5 rounded-xl relative"
              style={{ backgroundColor: `${typeConfig.color}15` }}
            >
              <Icon className="w-5 h-5" style={{ color: typeConfig.color }} />
              <div 
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-gray-900"
                style={{ backgroundColor: healthConfig.color }}
              />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm">{node.name}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-gray-500">{typeConfig.label}</span>
                <span className="text-gray-600">•</span>
                <span className="text-xs text-gray-500">Nível {node.level}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-800 rounded-lg">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Quick stats */}
        <div className="flex items-center gap-2 mb-3">
          <JBadge variant={healthConfig.badge} size="sm">
            {healthConfig.label}
          </JBadge>
          <JBadge variant="outline" size="sm" style={{ borderColor: statusConfig.color, color: statusConfig.color }}>
            {statusConfig.label}
          </JBadge>
          {node.is_critical && (
            <JBadge variant="warning" size="sm">Crítico</JBadge>
          )}
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-2">
          <Progress value={node.completion_score || 0} className="flex-1 h-2" />
          <span className="text-xs text-gray-400 font-medium">{node.completion_score || 0}%</span>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          <JButton 
            variant={isEditing ? "default" : "secondary"}
            size="sm" 
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          >
            {isEditing ? <Save className="w-3 h-3 mr-1" /> : <Edit2 className="w-3 h-3 mr-1" />}
            {isEditing ? 'Salvar' : 'Editar'}
          </JButton>
          {!isEditing && (
            <JButton 
              variant={node.health_status === 'operational' ? 'danger' : 'success'}
              size="sm"
              onClick={() => onUpdate(node.id, { 
                health_status: node.health_status === 'operational' ? 'down' : 'operational' 
              })}
            >
              {node.health_status === 'operational' ? <PowerOff className="w-3 h-3" /> : <Power className="w-3 h-3" />}
            </JButton>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-4 mt-3 bg-gray-800/50 shrink-0">
          <TabsTrigger value="overview" className="text-xs">Resumo</TabsTrigger>
          <TabsTrigger value="files" className="text-xs">Arquivos</TabsTrigger>
          <TabsTrigger value="roadmap" className="text-xs">Roadmap</TabsTrigger>
          <TabsTrigger value="connections" className="text-xs">Conexões</TabsTrigger>
          <TabsTrigger value="config" className="text-xs">Config</TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          {/* Overview Tab */}
          <TabsContent value="overview" className="p-4 space-y-4 m-0">
            {isEditing ? (
              <>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Nome</label>
                  <Input
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Tipo</label>
                    <Select value={editData.type} onValueChange={(v) => setEditData({ ...editData, type: v })}>
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                          <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Status</label>
                    <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                          <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Componente Crítico?</span>
                  <Switch
                    checked={editData.is_critical}
                    onCheckedChange={(v) => setEditData({ ...editData, is_critical: v })}
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Explicação Simples</label>
                  <Textarea
                    value={editData.description_simple}
                    onChange={(e) => setEditData({ ...editData, description_simple: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-sm"
                    rows={2}
                    placeholder="O que é isso? Quem usa? O que acontece aqui?"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Para que serve no negócio?</label>
                  <Textarea
                    value={editData.business_purpose}
                    onChange={(e) => setEditData({ ...editData, business_purpose: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-sm"
                    rows={2}
                    placeholder="Benefício para o negócio..."
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Descrição Técnica</label>
                  <Textarea
                    value={editData.description_technical}
                    onChange={(e) => setEditData({ ...editData, description_technical: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-sm"
                    rows={3}
                    placeholder="Patterns, contratos, limitações..."
                  />
                </div>
              </>
            ) : (
              <>
                {/* Simple description for non-tech users */}
                {node.description_simple && (
                  <div className="bg-gray-800/50 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">O que é isso?</h4>
                    <p className="text-sm text-gray-200 leading-relaxed">{node.description_simple}</p>
                  </div>
                )}

                {/* Business purpose */}
                {node.business_purpose && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-emerald-400 mb-2 uppercase tracking-wide">Para que serve?</h4>
                    <p className="text-sm text-gray-200 leading-relaxed">{node.business_purpose}</p>
                  </div>
                )}

                {/* Technical description */}
                {node.description_technical && (
                  <div className="bg-gray-800/30 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">Detalhes Técnicos</h4>
                    <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono">{node.description_technical}</pre>
                  </div>
                )}

                {/* Type-specific fields */}
                {node.type === 'db_table' && node.config_payload?.entity_name && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-amber-400 mb-2">Entidade</h4>
                    <code className="text-sm text-amber-300">{node.config_payload.entity_name}</code>
                  </div>
                )}

                {node.type === 'api_endpoint' && node.config_payload?.api_endpoints?.length > 0 && (
                  <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-teal-400 mb-2">Endpoints</h4>
                    <div className="space-y-1">
                      {node.config_payload.api_endpoints.map((ep, i) => (
                        <code key={i} className="text-xs text-teal-300 block">{ep}</code>
                      ))}
                    </div>
                  </div>
                )}

                {node.type === 'ui_screen' && node.config_payload?.file_path && (
                  <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-purple-400 mb-2">Rota / Arquivo</h4>
                    <code className="text-sm text-purple-300">{node.config_payload.file_path}</code>
                  </div>
                )}

                {/* No content placeholder */}
                {!node.description_simple && !node.description_technical && !node.business_purpose && (
                  <div className="text-center py-8 text-gray-500">
                    <Box className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Sem descrição ainda</p>
                    <p className="text-xs mt-1">Clique em Editar para adicionar</p>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* Files Tab */}
          <TabsContent value="files" className="p-4 space-y-4 m-0">
            {Object.keys(filesByType).length === 0 ? (
              <div className="text-center py-8">
                <FileCode className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Nenhum arquivo vinculado</p>
                <p className="text-xs text-gray-600 mt-1">Vincule arquivos pelo config_payload</p>
              </div>
            ) : (
              Object.entries(filesByType).map(([type, typeFiles]) => (
                <div key={type}>
                  <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                    {fileTypeLabels[type] || type}
                  </h4>
                  <div className="space-y-1">
                    {typeFiles.map((file) => (
                      <div 
                        key={file.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-gray-800/50 hover:bg-gray-800 transition-colors group"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileCode className="w-4 h-4 text-gray-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm text-white truncate">{file.file_path?.split('/').pop()}</p>
                            <p className="text-xs text-gray-500 truncate">{file.file_path}</p>
                          </div>
                        </div>
                        {file.can_edit_in_ui && onOpenCodeEditor && (
                          <button
                            onClick={() => onOpenCodeEditor(file)}
                            className="p-1.5 hover:bg-gray-700 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-primary" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}

            {/* Show config_payload file if exists */}
            {node.config_payload?.file_path && (
              <div className="mt-4 pt-4 border-t border-gray-800">
                <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">Arquivo Principal</h4>
                <div className="flex items-center justify-between p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-blue-400" />
                    <code className="text-sm text-blue-300">{node.config_payload.file_path}</code>
                  </div>
                  {onOpenCodeEditor && (
                    <button
                      onClick={() => onOpenCodeEditor({ file_path: node.config_payload.file_path, can_edit_in_ui: true })}
                      className="p-1.5 hover:bg-blue-500/20 rounded"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Roadmap Tab */}
          <TabsContent value="roadmap" className="p-4 space-y-4 m-0">
            {/* Stats */}
            {(linkedRoadmaps.length > 0 || linkedStages.length > 0 || linkedTasks.length > 0) && (
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-gray-800/50 rounded-lg p-2 text-center">
                  <p className="text-lg font-bold text-white">{linkedRoadmaps.length}</p>
                  <p className="text-xs text-gray-500">Roadmaps</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-2 text-center">
                  <p className="text-lg font-bold text-white">{linkedStages.length}</p>
                  <p className="text-xs text-gray-500">Stages</p>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-2 text-center">
                  <p className="text-lg font-bold text-white">{linkedTasks.length}</p>
                  <p className="text-xs text-gray-500">Tasks</p>
                </div>
              </div>
            )}

            {/* Linked Roadmaps */}
            {linkedRoadmaps.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide flex items-center gap-1">
                  <Map className="w-3 h-3" /> Roadmaps Vinculados
                </h4>
                <div className="space-y-1">
                  {linkedRoadmaps.map((rm) => (
                    <div key={rm.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/50">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: rm.color_hex || '#6366F1' }} />
                        <span className="text-sm text-white">{rm.name}</span>
                      </div>
                      <JBadge variant="outline" size="sm">{rm.status}</JBadge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Linked Tasks */}
            {linkedTasks.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                  Tasks Vinculadas
                </h4>
                <div className="space-y-1">
                  {linkedTasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/50">
                      <span className="text-sm text-white truncate">{task.title}</span>
                      <JBadge 
                        variant={task.status === 'done' ? 'success' : task.status === 'doing' ? 'warning' : 'secondary'} 
                        size="sm"
                      >
                        {task.status}
                      </JBadge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state */}
            {linkedRoadmaps.length === 0 && linkedStages.length === 0 && linkedTasks.length === 0 && (
              <div className="text-center py-8">
                <GitBranch className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Sem itens de roadmap vinculados</p>
                <p className="text-xs text-gray-600 mt-1">Vincule épicos, features ou tasks a este node</p>
              </div>
            )}
          </TabsContent>

          {/* Connections Tab */}
          <TabsContent value="connections" className="p-4 space-y-4 m-0">
            {/* Add connection button */}
            {onCreateEdge && (
              <button
                onClick={onCreateEdge}
                className="w-full p-3 rounded-lg border-2 border-dashed border-gray-700 hover:border-primary/50 hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-gray-400 hover:text-primary"
              >
                <Link2 className="w-4 h-4" />
                <span className="text-sm">Criar Nova Conexão</span>
              </button>
            )}

            <div>
              <h4 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1">
                <ArrowRight className="w-3 h-3" /> Saindo ({nodeEdges.outgoing.length})
              </h4>
              {nodeEdges.outgoing.length === 0 ? (
                <p className="text-xs text-gray-600">Nenhuma conexão saindo</p>
              ) : (
                <div className="space-y-1">
                  {nodeEdges.outgoing.map(edge => (
                    <div key={edge.id} className={cn(
                      "p-2 rounded-lg border text-sm",
                      edge.is_active ? "bg-gray-800/30 border-gray-700" : 
                      edge.status === 'planned' ? "bg-blue-500/10 border-blue-500/30" :
                      "bg-red-500/10 border-red-500/30"
                    )}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={cn(
                            "w-1.5 h-1.5 rounded-full shrink-0", 
                            edge.is_active ? "bg-emerald-500" : 
                            edge.status === 'planned' ? "bg-blue-500" : "bg-red-500"
                          )} />
                          <span className="truncate text-white">{getNodeName(edge.to_node_id)}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <JBadge 
                            variant={edge.status === 'planned' ? 'info' : 'outline'} 
                            size="sm"
                          >
                            {edge.relation_type?.replace(/_/g, ' ')}
                          </JBadge>
                          {onHighlightNode && (
                            <button onClick={() => onHighlightNode(edge.to_node_id)} className="p-1 hover:bg-gray-700 rounded">
                              <Eye className="w-3 h-3 text-gray-400" />
                            </button>
                          )}
                          <button onClick={() => onToggleEdge(edge.id, !edge.is_active)} className="p-1 hover:bg-gray-700 rounded">
                            {edge.is_active ? <Unlink2 className="w-3 h-3 text-gray-400" /> : <Link2 className="w-3 h-3 text-emerald-400" />}
                          </button>
                          <button onClick={() => onDeleteEdge(edge.id)} className="p-1 hover:bg-red-500/20 rounded">
                            <Trash2 className="w-3 h-3 text-gray-400 hover:text-red-400" />
                          </button>
                        </div>
                      </div>
                      {/* Edge label and notes */}
                      {(edge.label || edge.notes) && (
                        <div className="mt-1.5 pl-3.5 border-l border-gray-700 ml-0.5">
                          {edge.label && (
                            <p className="text-[10px] text-gray-400 italic">"{edge.label}"</p>
                          )}
                          {edge.notes && (
                            <p className="text-[10px] text-amber-400/70 mt-0.5">📝 {edge.notes}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1">
                <ChevronRight className="w-3 h-3 rotate-180" /> Entrando ({nodeEdges.incoming.length})
              </h4>
              {nodeEdges.incoming.length === 0 ? (
                <p className="text-xs text-gray-600">Nenhuma conexão entrando</p>
              ) : (
                <div className="space-y-1">
                  {nodeEdges.incoming.map(edge => (
                    <div key={edge.id} className={cn(
                      "p-2 rounded-lg border text-sm",
                      edge.is_active ? "bg-gray-800/30 border-gray-700" :
                      edge.status === 'planned' ? "bg-blue-500/10 border-blue-500/30" :
                      "bg-gray-800/20 border-gray-700/50"
                    )}>
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full shrink-0", 
                          edge.is_active ? "bg-emerald-500" : 
                          edge.status === 'planned' ? "bg-blue-500" : "bg-gray-500"
                        )} />
                        <span className="truncate text-white flex-1">{getNodeName(edge.from_node_id)}</span>
                        <JBadge variant={edge.criticality === 'critical' ? 'danger' : 'outline'} size="sm">
                          {edge.criticality}
                        </JBadge>
                        {edge.status === 'planned' && (
                          <JBadge variant="info" size="sm">Planejado</JBadge>
                        )}
                        {onHighlightNode && (
                          <button onClick={() => onHighlightNode(edge.from_node_id)} className="p-1 hover:bg-gray-700 rounded">
                            <Eye className="w-3 h-3 text-gray-400" />
                          </button>
                        )}
                      </div>
                      {(edge.label || edge.notes) && (
                        <div className="mt-1.5 pl-3.5 border-l border-gray-700 ml-0.5">
                          {edge.label && (
                            <p className="text-[10px] text-gray-400 italic">"{edge.label}"</p>
                          )}
                          {edge.notes && (
                            <p className="text-[10px] text-amber-400/70 mt-0.5">📝 {edge.notes}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Config Tab */}
          <TabsContent value="config" className="p-4 m-0 space-y-4">
            {/* Editable fields from config_payload */}
            <ConfigPayloadEditor
              config={node.config_payload || {}}
              isEditing={isEditing}
              onUpdate={(newConfig) => setConfigJson(JSON.stringify(newConfig, null, 2))}
              onOpenCodeEditor={onOpenCodeEditor}
            />
            
            {/* Raw JSON editor */}
            <div className="pt-4 border-t border-gray-800">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-medium text-gray-400">JSON Completo</h4>
                {!isEditing && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(node.config_payload || {}, null, 2));
                      toast.success('JSON copiado!');
                    }}
                    className="text-xs text-primary hover:underline"
                  >
                    Copiar
                  </button>
                )}
              </div>
              {isEditing ? (
                <Textarea
                  value={configJson}
                  onChange={(e) => setConfigJson(e.target.value)}
                  className="bg-gray-800 border-gray-700 font-mono text-xs"
                  rows={12}
                />
              ) : (
                <pre className="text-xs text-gray-400 bg-gray-800/50 rounded-lg p-3 overflow-auto max-h-[300px] font-mono">
                  {JSON.stringify(node.config_payload || {}, null, 2)}
                </pre>
              )}
            </div>
          </TabsContent>
        </div>
      </Tabs>

      {/* Footer */}
      <div className="p-3 border-t border-gray-800 shrink-0 space-y-2">
        {/* AI Code Generation */}
        {onGenerateCode && ['api_endpoint', 'ui_component', 'ui_screen', 'entity', 'service', 'db_table'].includes(node.type) && (
          <JButton 
            variant="default" 
            size="sm" 
            className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500"
            onClick={() => onGenerateCode(node)}
            disabled={isGeneratingCode}
          >
            {isGeneratingCode ? (
              <>
                <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Gerando com IA...
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3 mr-1" /> Gerar Código com IA
              </>
            )}
          </JButton>
        )}

        {/* Quick file access */}
        {node.config_payload?.file_path && onOpenCodeEditor && (
          <JButton 
            variant="secondary" 
            size="sm" 
            className="w-full"
            onClick={() => onOpenCodeEditor({ file_path: node.config_payload.file_path, can_edit_in_ui: true })}
          >
            <Code2 className="w-3 h-3 mr-1" /> Editar Código
          </JButton>
        )}

        <JButton variant="danger" size="sm" className="w-full" onClick={() => onDelete(node.id)}>
          <Trash2 className="w-3 h-3 mr-1" /> Arquivar Node
        </JButton>
      </div>
      </motion.div>
      );
      }