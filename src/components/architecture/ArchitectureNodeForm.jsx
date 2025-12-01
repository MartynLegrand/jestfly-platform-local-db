import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { 
  X, Save, Loader2, Box, Layers, Package
} from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NODE_TYPE_CONFIG, STATUS_CONFIG, RISK_CONFIG } from './ArchitectureService';

export default function ArchitectureNodeForm({
  node,
  parentId,
  onSave,
  onCancel,
  isLoading = false
}) {
  const [formData, setFormData] = useState({
    name: '',
    short_label: '',
    node_type: 'MODULE',
    level: 2,
    status: 'PLANEJADO',
    risk_level: 'BAIXO',
    description_simple: '',
    description_technical: '',
    business_purpose: '',
    parent_id: parentId || '',
    icon_key: '',
    tags: []
  });

  useEffect(() => {
    if (node) {
      setFormData({
        ...formData,
        ...node,
        tags: node.tags || []
      });
    }
  }, [node]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden max-w-lg w-full max-h-[85vh] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-800/50 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-500/30">
            <Layers className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="font-semibold text-white">
              {node ? 'Editar Node' : 'Novo Node'}
            </h2>
            <p className="text-xs text-gray-500">
              Elemento da arquitetura do sistema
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
          <label className="text-sm text-gray-400 mb-1.5 block">Nome</label>
          <Input
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="Nome do node..."
            className="bg-gray-800 border-gray-700"
            required
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">Label Curto (para exibir no card)</label>
          <Input
            value={formData.short_label}
            onChange={(e) => handleChange('short_label', e.target.value)}
            placeholder="Ex: Auth, DB, API..."
            className="bg-gray-800 border-gray-700"
          />
        </div>

        {/* Type & Level */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Tipo</label>
            <Select value={formData.node_type} onValueChange={(v) => handleChange('node_type', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(NODE_TYPE_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <div className={cn("p-0.5 rounded", cfg.bgColor)}>
                        <Box className="w-3 h-3" style={{ color: cfg.color }} />
                      </div>
                      {cfg.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Nivel Hierarquico</label>
            <Select value={String(formData.level)} onValueChange={(v) => handleChange('level', parseInt(v))}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0 - Produto</SelectItem>
                <SelectItem value="1">1 - Dominio</SelectItem>
                <SelectItem value="2">2 - Modulo</SelectItem>
                <SelectItem value="3">3 - Submodulo</SelectItem>
                <SelectItem value="4">4 - Recurso</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Status & Risk */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Status</label>
            <Select value={formData.status} onValueChange={(v) => handleChange('status', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Nivel de Risco</label>
            <Select value={formData.risk_level} onValueChange={(v) => handleChange('risk_level', v)}>
              <SelectTrigger className="bg-gray-800 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(RISK_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Descriptions */}
        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">
            Explicacao Simples (para leigos)
          </label>
          <Textarea
            value={formData.description_simple}
            onChange={(e) => handleChange('description_simple', e.target.value)}
            placeholder="O que e isso? Quem usa? O que acontece aqui?"
            className="bg-gray-800 border-gray-700"
            rows={3}
          />
          <p className="text-[10px] text-gray-600 mt-1">
            Escreva como se estivesse explicando para alguem que nao conhece o sistema
          </p>
        </div>

        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">
            Para que serve no negocio?
          </label>
          <Textarea
            value={formData.business_purpose}
            onChange={(e) => handleChange('business_purpose', e.target.value)}
            placeholder="Qual o beneficio para o negocio?"
            className="bg-gray-800 border-gray-700"
            rows={2}
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">
            Descricao Tecnica (para desenvolvedores)
          </label>
          <Textarea
            value={formData.description_technical}
            onChange={(e) => handleChange('description_technical', e.target.value)}
            placeholder="Patterns, contratos, limitacoes, dependencias..."
            className="bg-gray-800 border-gray-700 font-mono text-sm"
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
          <JButton type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </JButton>
          <JButton type="submit" disabled={isLoading || !formData.name}>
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