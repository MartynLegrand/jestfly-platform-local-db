import React, { useState } from 'react';
import { motion } from "framer-motion";
import { 
  CheckCircle2, Clock, Calendar, AlertCircle, 
  ArrowRight, Filter, LayoutGrid, List, 
  ChevronRight, Tag, HelpCircle, Zap, Target
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { cn } from "@/lib/utils";
import moment from 'moment';

const statusConfig = {
  done: { 
    label: 'Concluído', 
    icon: CheckCircle2, 
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20'
  },
  in_progress: { 
    label: 'Em Progresso', 
    icon: Clock, 
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20'
  },
  planned: { 
    label: 'Planejado', 
    icon: Calendar, 
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20'
  },
  backlog: { 
    label: 'Backlog', 
    icon: AlertCircle, 
    color: 'text-gray-400',
    bg: 'bg-gray-500/10',
    border: 'border-gray-500/20'
  },
};

const categoryColors = {
  frontend: 'bg-blue-500/20 text-blue-400',
  backend: 'bg-emerald-500/20 text-emerald-400',
  database: 'bg-amber-500/20 text-amber-400',
  ux: 'bg-pink-500/20 text-pink-400',
  infrastructure: 'bg-purple-500/20 text-purple-400',
  feature: 'bg-indigo-500/20 text-indigo-400',
  security: 'bg-red-500/20 text-red-400',
  api: 'bg-cyan-500/20 text-cyan-400',
};

const RoadmapItem = ({ item, assistantOn }) => {
  const [expanded, setExpanded] = useState(false);
  const config = statusConfig[item.status] || statusConfig.backlog;
  const StatusIcon = config.icon;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className={cn(
        "rounded-xl border p-4 cursor-pointer transition-all",
        config.bg, config.border,
        "hover:shadow-lg"
      )}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <StatusIcon className={cn("h-5 w-5 mt-0.5 flex-shrink-0", config.color)} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {item.priority === 'critical' && (
              <JBadge variant="danger" size="sm">🔥 Crítico</JBadge>
            )}
            {item.priority === 'high' && (
              <JBadge variant="warning" size="sm">⚡ Alta</JBadge>
            )}
            {item.module && (
              <JBadge variant="outline" size="sm">{item.module}</JBadge>
            )}
          </div>
          <h4 className="font-medium text-textPrimary">{item.title}</h4>
          {item.description && (
            <p className="text-sm text-textSecondary mt-1 line-clamp-2">{item.description}</p>
          )}
          
          {/* Tags */}
          <div className="flex items-center gap-2 flex-wrap mt-2">
            {item.category && (
              <span className={cn("text-xs px-2 py-0.5 rounded-full", categoryColors[item.category])}>
                {item.category}
              </span>
            )}
            {item.type && (
              <span className="text-xs text-textSecondary">{item.type}</span>
            )}
            {item.version && (
              <JBadge variant="success" size="sm">v{item.version}</JBadge>
            )}
          </div>

          {/* Progress Bar */}
          {item.progress > 0 && item.progress < 100 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-textSecondary mb-1">
                <span>Progresso</span>
                <span>{item.progress}%</span>
              </div>
              <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.progress}%` }}
                  className="h-full bg-primary rounded-full"
                />
              </div>
            </div>
          )}
        </div>
        
        {assistantOn && (
          <HelpCircle className="h-4 w-4 text-primary flex-shrink-0" />
        )}
      </div>

      {/* Expanded Details */}
      {expanded && item.details && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="mt-4 pt-4 border-t border-borderSubtle"
        >
          <div className="grid grid-cols-2 gap-4 text-sm">
            {item.details.pages?.length > 0 && (
              <div>
                <span className="text-textSecondary">Páginas:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {item.details.pages.map(p => (
                    <JBadge key={p} variant="outline" size="sm">{p}</JBadge>
                  ))}
                </div>
              </div>
            )}
            {item.details.components?.length > 0 && (
              <div>
                <span className="text-textSecondary">Componentes:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {item.details.components.map(c => (
                    <JBadge key={c} variant="outline" size="sm">{c}</JBadge>
                  ))}
                </div>
              </div>
            )}
            {item.details.entities?.length > 0 && (
              <div>
                <span className="text-textSecondary">Entidades:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {item.details.entities.map(e => (
                    <JBadge key={e} variant="outline" size="sm">{e}</JBadge>
                  ))}
                </div>
              </div>
            )}
          </div>
          {item.details.technical_notes && (
            <p className="mt-3 text-sm text-textSecondary bg-surface p-3 rounded-lg">
              📝 {item.details.technical_notes}
            </p>
          )}
        </motion.div>
      )}
    </motion.div>
  );
};

const KanbanColumn = ({ status, items, config, assistantOn }) => {
  const StatusIcon = config.icon;
  
  return (
    <div className="flex-1 min-w-[280px]">
      {/* Column Header */}
      <div className={cn(
        "flex items-center gap-2 p-3 rounded-t-xl border-b",
        config.bg, config.border
      )}>
        <StatusIcon className={cn("h-5 w-5", config.color)} />
        <span className="font-medium text-textPrimary">{config.label}</span>
        <JBadge variant="secondary" size="sm">{items.length}</JBadge>
      </div>
      
      {/* Column Items */}
      <div className={cn(
        "p-3 rounded-b-xl border-x border-b min-h-[300px] space-y-3",
        config.border, "bg-background/50"
      )}>
        {items.map((item, idx) => (
          <SlideUp key={item.id} delay={idx * 0.02}>
            <RoadmapItem item={item} assistantOn={assistantOn} />
          </SlideUp>
        ))}
        {items.length === 0 && (
          <p className="text-center text-textSecondary text-sm py-8">
            Nenhum item
          </p>
        )}
      </div>
    </div>
  );
};

const RoadmapView = ({ items, changelogEntries, assistantOn }) => {
  const [viewMode, setViewMode] = useState('kanban');
  const [filterModule, setFilterModule] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  // Get unique modules and categories
  const modules = [...new Set(items.map(i => i.module).filter(Boolean))];
  const categories = [...new Set(items.map(i => i.category).filter(Boolean))];

  // Filter items
  const filteredItems = items.filter(item => {
    if (filterModule !== 'all' && item.module !== filterModule) return false;
    if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    return true;
  });

  // Group by status
  const grouped = {
    done: filteredItems.filter(i => i.status === 'done'),
    in_progress: filteredItems.filter(i => i.status === 'in_progress'),
    planned: filteredItems.filter(i => i.status === 'planned'),
    backlog: filteredItems.filter(i => i.status === 'backlog'),
  };

  // Stats
  const stats = {
    total: items.length,
    done: grouped.done.length,
    inProgress: grouped.in_progress.length,
    planned: grouped.planned.length + grouped.backlog.length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl p-6 border border-purple-500/20">
        <div className="flex items-center gap-3 mb-2">
          <Target className="h-6 w-6 text-purple-400" />
          <h2 className="text-xl font-bold text-textPrimary">Roadmap do Sistema</h2>
          <JBadge variant="success" size="sm">LIVE</JBadge>
          {assistantOn && (
            <div className="relative group">
              <HelpCircle className="h-5 w-5 text-purple-400 cursor-help" />
              <div className="absolute left-0 top-full mt-2 w-72 p-3 bg-surface border border-borderSubtle rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                <p className="text-xs text-textSecondary">
                  <strong>Como ler o Roadmap:</strong><br/><br/>
                  🟢 <strong>Concluído:</strong> Funcionalidades já finalizadas<br/>
                  🟡 <strong>Em Progresso:</strong> O que estamos construindo agora<br/>
                  🔵 <strong>Planejado:</strong> Próximos passos definidos<br/>
                  ⚪ <strong>Backlog:</strong> Ideias para o futuro
                </p>
              </div>
            </div>
          )}
        </div>
        <p className="text-textSecondary">
          Visão completa do desenvolvimento: passado, presente e futuro. Atualizado em tempo real.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <JCard hover={false} className="p-4 text-center">
          <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
          <p className="text-sm text-textSecondary">Total de Items</p>
        </JCard>
        <JCard hover={false} className="p-4 text-center bg-emerald-500/5 border-emerald-500/20">
          <p className="text-2xl font-bold text-emerald-400">{stats.done}</p>
          <p className="text-sm text-textSecondary">Concluídos</p>
        </JCard>
        <JCard hover={false} className="p-4 text-center bg-amber-500/5 border-amber-500/20">
          <p className="text-2xl font-bold text-amber-400">{stats.inProgress}</p>
          <p className="text-sm text-textSecondary">Em Progresso</p>
        </JCard>
        <JCard hover={false} className="p-4 text-center bg-blue-500/5 border-blue-500/20">
          <p className="text-2xl font-bold text-blue-400">{stats.planned}</p>
          <p className="text-sm text-textSecondary">Planejados</p>
        </JCard>
      </div>

      {/* How to Read (for users) */}
      <JCard hover={false} className="p-4 bg-surface/50">
        <h3 className="font-medium text-textPrimary mb-3">📖 Como ler este Roadmap:</h3>
        <div className="grid md:grid-cols-4 gap-4 text-sm">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5" />
            <div>
              <p className="font-medium text-emerald-400">Concluído (Done)</p>
              <p className="text-textSecondary">O que já terminamos e está funcionando</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="h-5 w-5 text-amber-400 mt-0.5" />
            <div>
              <p className="font-medium text-amber-400">Em Progresso (Now)</p>
              <p className="text-textSecondary">O que estamos construindo agora</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="h-5 w-5 text-blue-400 mt-0.5" />
            <div>
              <p className="font-medium text-blue-400">Planejado (Next)</p>
              <p className="text-textSecondary">O que vamos fazer em breve</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="font-medium text-gray-400">Backlog (Ideas)</p>
              <p className="text-textSecondary">Ideias que ainda vamos avaliar</p>
            </div>
          </div>
        </div>
      </JCard>

      {/* Filters & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-textSecondary" />
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              className="bg-surface border border-borderSubtle rounded-lg px-3 py-2 text-sm text-textPrimary"
            >
              <option value="all">Todos Módulos</option>
              {modules.map(mod => (
                <option key={mod} value={mod}>{mod}</option>
              ))}
            </select>
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-surface border border-borderSubtle rounded-lg px-3 py-2 text-sm text-textPrimary"
          >
            <option value="all">Todas Categorias</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 bg-surface rounded-lg p-1">
          <button
            onClick={() => setViewMode('kanban')}
            className={cn(
              "p-2 rounded-md transition-colors",
              viewMode === 'kanban' ? "bg-primary text-white" : "text-textSecondary hover:text-textPrimary"
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              "p-2 rounded-md transition-colors",
              viewMode === 'list' ? "bg-primary text-white" : "text-textSecondary hover:text-textPrimary"
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Object.entries(statusConfig).map(([status, config]) => (
            <KanbanColumn
              key={status}
              status={status}
              items={grouped[status]}
              config={config}
              assistantOn={assistantOn}
            />
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="space-y-3">
          {filteredItems.map((item, idx) => (
            <SlideUp key={item.id} delay={idx * 0.02}>
              <RoadmapItem item={item} assistantOn={assistantOn} />
            </SlideUp>
          ))}
          {filteredItems.length === 0 && (
            <JCard hover={false} className="p-12 text-center">
              <Target className="h-12 w-12 text-textSecondary mx-auto mb-4" />
              <p className="text-textSecondary">Nenhum item encontrado com os filtros selecionados</p>
            </JCard>
          )}
        </div>
      )}
    </div>
  );
};

export default RoadmapView;