import React from 'react';
import { motion } from "framer-motion";
import {
  Layers, Database, Monitor, Server, Plug, Shield, Settings, Box,
  FolderKanban, Component, LayoutGrid, Zap, Clock, Table2, Code2,
  ChevronDown, ChevronRight, Eye, EyeOff
} from "lucide-react";
import { cn } from "@/lib/utils";

// Categorias principais para organização visual
export const CATEGORY_CONFIG = {
  platform: {
    label: 'Plataforma',
    color: '#8B5CF6',
    icon: Layers,
    types: ['product'],
    description: 'Núcleo da plataforma'
  },
  domains: {
    label: 'Domínios',
    color: '#6366F1',
    icon: FolderKanban,
    types: ['domain'],
    description: 'Domínios de negócio'
  },
  modules: {
    label: 'Módulos',
    color: '#3B82F6',
    icon: Component,
    types: ['module', 'submodule'],
    description: 'Módulos funcionais'
  },
  data: {
    label: 'Dados',
    color: '#F59E0B',
    icon: Database,
    types: ['entity', 'db_table'],
    description: 'Entidades e tabelas'
  },
  backend: {
    label: 'Backend',
    color: '#10B981',
    icon: Server,
    types: ['service', 'api_endpoint', 'job'],
    description: 'Serviços e APIs'
  },
  frontend: {
    label: 'Frontend',
    color: '#06B6D4',
    icon: Monitor,
    types: ['ui_screen', 'ui_component'],
    description: 'Páginas e componentes'
  },
  integrations: {
    label: 'Integrações',
    color: '#A855F7',
    icon: Plug,
    types: ['integration'],
    description: 'Serviços externos'
  },
  infra: {
    label: 'Infraestrutura',
    color: '#EF4444',
    icon: Shield,
    types: ['config', 'security_policy'],
    description: 'Config e segurança'
  }
};

export const TYPE_CONFIG = {
  product: { color: '#8B5CF6', icon: Layers, label: 'Produto', level: 0 },
  domain: { color: '#6366F1', icon: FolderKanban, label: 'Domínio', level: 1 },
  module: { color: '#3B82F6', icon: Component, label: 'Módulo', level: 2 },
  submodule: { color: '#0EA5E9', icon: Box, label: 'Submódulo', level: 3 },
  entity: { color: '#F59E0B', icon: Database, label: 'Entidade', level: 3 },
  db_table: { color: '#F97316', icon: Table2, label: 'Tabela DB', level: 3 },
  db_view: { color: '#FB923C', icon: Table2, label: 'View DB', level: 3 },
  db_index: { color: '#FBBF24', icon: Table2, label: 'Index DB', level: 4 },
  api_endpoint: { color: '#14B8A6', icon: Code2, label: 'API Endpoint', level: 3 },
  service: { color: '#10B981', icon: Zap, label: 'Serviço', level: 3 },
  job: { color: '#84CC16', icon: Clock, label: 'Job', level: 3 },
  ui_screen: { color: '#A855F7', icon: Monitor, label: 'Tela UI', level: 3 },
  ui_component: { color: '#D946EF', icon: LayoutGrid, label: 'Componente UI', level: 4 },
  integration: { color: '#EC4899', icon: Plug, label: 'Integração', level: 3 },
  config: { color: '#6B7280', icon: Settings, label: 'Config', level: 4 },
  log_stream: { color: '#64748B', icon: Settings, label: 'Log Stream', level: 4 },
  security_policy: { color: '#EF4444', icon: Shield, label: 'Política de Segurança', level: 3 },
  other: { color: '#9CA3AF', icon: Box, label: 'Outro', level: 4 }
};

export function getCategoryForType(type) {
  for (const [catKey, cat] of Object.entries(CATEGORY_CONFIG)) {
    if (cat.types.includes(type)) return catKey;
  }
  return 'modules';
}

export default function CategoryLegend({ 
  nodes, 
  visibleCategories, 
  toggleCategory,
  expandedCategories,
  toggleExpanded,
  onSelectCategory
}) {
  // Conta nodes por categoria
  const countByCategory = {};
  nodes?.forEach(node => {
    const cat = getCategoryForType(node.type);
    countByCategory[cat] = (countByCategory[cat] || 0) + 1;
  });

  return (
    <div className="absolute right-4 top-20 z-20 w-56 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-800 overflow-hidden">
      <div className="p-3 border-b border-gray-800">
        <h3 className="text-sm font-semibold text-white">Categorias</h3>
        <p className="text-xs text-gray-500 mt-0.5">Clique para filtrar</p>
      </div>

      <div className="max-h-[400px] overflow-y-auto p-2 space-y-1">
        {Object.entries(CATEGORY_CONFIG).map(([key, cat]) => {
          const Icon = cat.icon;
          const count = countByCategory[key] || 0;
          const isVisible = visibleCategories[key] !== false;
          const isExpanded = expandedCategories?.[key];

          return (
            <div key={key}>
              <button
                onClick={() => toggleCategory(key)}
                className={cn(
                  "w-full flex items-center gap-2 px-2.5 py-2 rounded-lg transition-all",
                  isVisible 
                    ? "bg-gray-800/50 text-white" 
                    : "text-gray-500 hover:bg-gray-800/30"
                )}
              >
                <div 
                  className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}20` }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: cat.color }} />
                </div>
                <div className="flex-1 text-left">
                  <span className="text-sm font-medium">{cat.label}</span>
                </div>
                <span className="text-xs text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded">
                  {count}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); toggleCategory(key); }}
                  className="p-1 hover:bg-gray-700 rounded transition-colors"
                >
                  {isVisible ? (
                    <Eye className="w-3.5 h-3.5 text-gray-400" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                  )}
                </button>
              </button>
            </div>
          );
        })}
      </div>

      {/* Type Legend */}
      <div className="p-3 border-t border-gray-800">
        <h4 className="text-xs font-medium text-gray-400 mb-2">Tipos de Node</h4>
        <div className="grid grid-cols-2 gap-1">
          {Object.entries(TYPE_CONFIG).slice(0, 8).map(([key, cfg]) => {
            const Icon = cfg.icon;
            return (
              <div key={key} className="flex items-center gap-1.5 text-xs text-gray-500">
                <Icon className="w-3 h-3" style={{ color: cfg.color }} />
                <span className="truncate">{cfg.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}