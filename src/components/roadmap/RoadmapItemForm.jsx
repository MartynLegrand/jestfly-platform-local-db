import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { 
  X, Save, Loader2, Target, Calendar, User, Tag,
  FileText, Code, Layers, AlertTriangle, Link2
} from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { STATUS_CONFIG, PRIORITY_CONFIG, CATEGORY_COLORS } from './RoadmapItemCard';

const MODULES = [
  'core', 'auth', 'wallet', 'nft', 'gamification', 'community', 
  'store', 'planner', 'admin', 'radio', 'airdrop', 'booking', 
  'marketplace', 'live', 'referral'
];

const CATEGORIES = [
  'frontend', 'backend', 'database', 'ux', 'infrastructure', 
  'feature', 'security', 'api', 'integration', 'devops'
];

const ITEM_TYPES = [
  'feature', 'page', 'component', 'entity', 'service', 
  'integration', 'milestone', 'epic'
];

export default function RoadmapItemForm({
  item,
  parentId,
  itemType = 'task',
  onSave,
  onCancel,
  isLoading = false
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    item_type: itemType,
    status: 'backlog',
    priority: 'medium',
    category: 'feature',
    module: '',
    type: 'feature',
    tags: [],
    milestone: '',
    version: '',
    start_date: '',
    due_date: '',
    assigned_to: '',
    estimated_hours: '',
    parent_id: parentId || '',
    is_visible: true,
    details: {
      pages: [],
      components: [],
      entities: [],
      services: [],
      technical_notes: '',
      ux_notes: ''
    }
  });

  const [tagInput, setTagInput] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (item) {
      setFormData({
        ...formData,
        ...item,
        tags: item.tags || [],
        details: item.details || formData.details
      });
    }
  }, [item]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDetailChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      details: { ...prev.details, [field]: value }
    }));
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      handleChange('tags', [...formData.tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tag) => {
    handleChange('tags', formData.tags.filter(t => t !== tag));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const typeLabels = {
    roadmap: 'Roadmap',
    stage: 'Stage',
    task: 'Task'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden max-w-2xl w-full max-h-[90vh] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-800/50 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/20 border border-primary/30">
            <Target className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-white">
              {item ? 'Editar' : 'Criar'} {typeLabels[itemType]}
            </h2>
            <p className="text-xs text-gray-500">
              {itemType === 'roadmap' ? 'Plano de alto nível' : 
               itemType === 'stage' ? 'Fase do roadmap' : 'Tarefa detalhada'}
            </p>
          </div>
        </div>
        <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Basic Fields */}
        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">Título *</label>
          <Input
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder={`Nome do ${typeLabels[itemType].toLowerCase()}...`}
            className="bg-gray-800 border-gray-700"
            required
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">Descrição</label>
          <Textarea
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Descreva em detalhes..."
            className="bg-gray-800 border-gray-700"
            rows={3}
          />
        </div>

        {/* Status & Priority */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Status</label>
            <Select value={formData.status} onValueChange={(v) => handleChange('status', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <cfg.icon className={cn("w-4 h-4", cfg.color)} />
                      {cfg.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Prioridade</label>
            <Select value={formData.priority} onValueChange={(v) => handleChange('priority', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <span>{cfg.icon}</span>
                      {cfg.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Category & Module */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Categoria</label>
            <Select value={formData.category} onValueChange={(v) => handleChange('category', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Módulo</label>
            <Select value={formData.module} onValueChange={(v) => handleChange('module', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {MODULES.map(mod => (
                  <SelectItem key={mod} value={mod}>{mod}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Data Início</label>
            <Input
              type="date"
              value={formData.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
              className="bg-gray-800 border-gray-700"
            />
          </div>
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Data Limite</label>
            <Input
              type="date"
              value={formData.due_date}
              onChange={(e) => handleChange('due_date', e.target.value)}
              className="bg-gray-800 border-gray-700"
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">Tags</label>
          <div className="flex gap-2 mb-2 flex-wrap">
            {formData.tags.map(tag => (
              <span 
                key={tag} 
                className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full flex items-center gap-1"
              >
                {tag}
                <button type="button" onClick={() => removeTag(tag)} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); }}}
              placeholder="Adicionar tag..."
              className="bg-gray-800 border-gray-700 flex-1"
            />
            <JButton type="button" variant="secondary" size="sm" onClick={addTag}>
              <Tag className="w-4 h-4" />
            </JButton>
          </div>
        </div>

        {/* Advanced Toggle */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full py-2 text-sm text-gray-400 hover:text-white border border-gray-800 rounded-lg hover:border-gray-700 transition-colors"
        >
          {showAdvanced ? 'Ocultar' : 'Mostrar'} campos avançados
        </button>

        {/* Advanced Fields */}
        {showAdvanced && (
          <div className="space-y-4 pt-4 border-t border-gray-800">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Assignee</label>
                <Input
                  value={formData.assigned_to}
                  onChange={(e) => handleChange('assigned_to', e.target.value)}
                  placeholder="Email ou nome..."
                  className="bg-gray-800 border-gray-700"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Horas Estimadas</label>
                <Input
                  type="number"
                  value={formData.estimated_hours}
                  onChange={(e) => handleChange('estimated_hours', Number(e.target.value))}
                  placeholder="0"
                  className="bg-gray-800 border-gray-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Milestone</label>
                <Input
                  value={formData.milestone}
                  onChange={(e) => handleChange('milestone', e.target.value)}
                  placeholder="MVP, v1.0..."
                  className="bg-gray-800 border-gray-700"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1.5 block">Versão</label>
                <Input
                  value={formData.version}
                  onChange={(e) => handleChange('version', e.target.value)}
                  placeholder="1.0.0"
                  className="bg-gray-800 border-gray-700"
                />
              </div>
            </div>

            {/* Technical Details */}
            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">Notas Técnicas</label>
              <Textarea
                value={formData.details?.technical_notes || ''}
                onChange={(e) => handleDetailChange('technical_notes', e.target.value)}
                placeholder="Detalhes de implementação, considerações técnicas..."
                className="bg-gray-800 border-gray-700"
                rows={3}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Visível no roadmap público</span>
              <Switch
                checked={formData.is_visible}
                onCheckedChange={(v) => handleChange('is_visible', v)}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
          <JButton type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </JButton>
          <JButton type="submit" disabled={isLoading || !formData.title}>
            {isLoading ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Salvando...</>
            ) : (
              <><Save className="w-4 h-4 mr-2" /> Salvar</>
            )}
          </JButton>
        </div>
      </form>
    </motion.div>
  );
}