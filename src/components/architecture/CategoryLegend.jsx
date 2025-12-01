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
  const [isCollapsed, setIsCollapsed] = React.useState(true); // Default collapsed
  const [showTypes, setShowTypes] = React.useState(false);

  // Conta nodes por categoria
  const countByCategory = {};
  nodes?.forEach(node => {
    const cat = getCategoryForType(node.type);
    countByCategory[cat] = (countByCategory[cat] || 0) + 1;
  });

  const totalNodes = nodes?.length || 0;
  const hiddenCount = Object.entries(visibleCategories).filter(([k, v]) => v === false).length;

  return (
    <div className={cn(
      "absolute right-4 top-20 z-20 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-800 overflow-hidden transition-all duration-300",
      isCollapsed ? "w-12" : "w-56"
    )}>
      {/* Collapsed State */}
      {isCollapsed ? (
        <button
          onClick={() => setIsCollapsed(false)}
          className="w-full p-3 flex flex-col items-center gap-1 hover:bg-gray-800 transition-colors"
          title="Expandir filtros"
        >
          <Layers className="w-5 h-5 text-primary" />
          <span className="text-[10px] text-gray-400">{totalNodes}</span>
          {hiddenCount > 0 && (
            <span className="text-[8px] text-amber-400">{hiddenCount} off</span>
          )}
        </button>
      ) : (
        <>
          {/* Header */}
          <div className="p-3 border-b border-gray-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Categorias</h3>
              <p className="text-xs text-gray-500 mt-0.5">{totalNodes} nodes</p>
            </div>
            <button
              onClick={() => setIsCollapsed(true)}
              className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors"
              title="Colapsar"
            >
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </div>

          {/* Categories */}
          <div className="max-h-[320px] overflow-y-auto p-2 space-y-1">
            {Object.entries(CATEGORY_CONFIG).map(([key, cat]) => {
              const Icon = cat.icon;
              const count = countByCategory[key] || 0;
              const isVisible = visibleCategories[key] !== false;

              return (
                <button
                  key={key}
                  onClick={() => toggleCategory(key)}
                  className={cn(
                    "w-full flex items-center gap-2 px-2.5 py-2 rounded-lg transition-all",
                    isVisible 
                      ? "bg-gray-800/50 text-white" 
                      : "text-gray-500 hover:bg-gray-800/30 opacity-50"
                  )}
                >
                  <div 
                    className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                    style={{ backgroundColor: isVisible ? `${cat.color}20` : 'transparent' }}
                  >
                    <Icon className="w-3.5 h-3.5" style={{ color: isVisible ? cat.color : '#6B7280' }} />
                  </div>
                  <span className="text-sm font-medium flex-1 text-left">{cat.label}</span>
                  <span className={cn(
                    "text-xs px-1.5 py-0.5 rounded",
                    isVisible ? "text-gray-400 bg-gray-800" : "text-gray-600"
                  )}>
                    {count}
                  </span>
                  {isVisible ? (
                    <Eye className="w-3.5 h-3.5 text-gray-500" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Type Legend - Collapsible */}
          <div className="border-t border-gray-800">
            <button
              onClick={() => setShowTypes(!showTypes)}
              className="w-full p-2.5 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
            >
              <span className="text-xs font-medium text-gray-400">Tipos de Node</span>
              <ChevronDown className={cn(
                "w-3.5 h-3.5 text-gray-500 transition-transform",
                showTypes && "rotate-180"
              )} />
            </button>
            {showTypes && (
              <div className="px-3 pb-3 grid grid-cols-2 gap-1">
                {Object.entries(TYPE_CONFIG).map(([key, cfg]) => {
                  const Icon = cfg.icon;
                  return (
                    <div key={key} className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Icon className="w-3 h-3" style={{ color: cfg.color }} />
                      <span className="truncate">{cfg.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}