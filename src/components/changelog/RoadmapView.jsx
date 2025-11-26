import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { 
  CheckCircle, Clock, Calendar, AlertCircle, Target,
  ChevronRight, Sparkles, Zap, Database, Layout, Palette,
  ArrowRight, Filter
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import JButton from "@/components/ui/JButton";
import { Progress } from "@/components/ui/progress";

const statusConfig = {
  done: { 
    label: "Concluído", 
    icon: CheckCircle, 
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30"
  },
  in_progress: { 
    label: "Em Andamento", 
    icon: Clock, 
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30"
  },
  planned: { 
    label: "Planejado", 
    icon: Calendar, 
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30"
  },
  backlog: { 
    label: "Backlog", 
    icon: Target, 
    color: "text-textSecondary",
    bg: "bg-surface",
    border: "border-borderSubtle"
  },
};

const categoryIcons = {
  frontend: Layout,
  backend: Zap,
  database: Database,
  ux: Palette,
  infrastructure: Target,
  feature: Sparkles,
};

const priorityColors = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-amber-500",
  low: "bg-blue-500",
};

const RoadmapCard = ({ item, showCopilotHelp }) => {
  const status = statusConfig[item.status] || statusConfig.backlog;
  const CategoryIcon = categoryIcons[item.category] || Sparkles;
  const StatusIcon = status.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className={cn(
        "p-4 rounded-xl border transition-all cursor-pointer",
        status.bg, status.border
      )}
    >
      {/* Priority indicator */}
      <div className={cn(
        "w-full h-1 rounded-full mb-3",
        priorityColors[item.priority] || priorityColors.medium
      )} />

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={cn("p-1.5 rounded-lg", status.bg)}>
            <CategoryIcon className={cn("h-4 w-4", status.color)} />
          </div>
          <JBadge variant="outline" size="sm">{item.category}</JBadge>
        </div>
        <StatusIcon className={cn("h-5 w-5", status.color)} />
      </div>

      {/* Title */}
      <h4 className="font-semibold text-textPrimary mb-2">{item.title}</h4>
      <p className="text-sm text-textSecondary mb-3 line-clamp-2">{item.description}</p>

      {/* Tags */}
      {item.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {item.tags.map((tag, i) => (
            <span key={i} className="px-2 py-0.5 text-xs rounded bg-backgroundAlt text-textSecondary">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Progress */}
      {item.status === 'in_progress' && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-textSecondary">Progresso</span>
            <span className="text-primary">{item.progress || 0}%</span>
          </div>
          <Progress value={item.progress || 0} className="h-1.5" />
        </div>
      )}

      {/* Dates */}
      {(item.estimated_date || item.completed_date) && (
        <div className="flex items-center gap-2 mt-3 text-xs text-textSecondary">
          <Calendar className="h-3 w-3" />
          {item.completed_date || item.estimated_date}
        </div>
      )}

      {/* Milestone */}
      {item.milestone && (
        <div className="mt-3 pt-3 border-t border-borderSubtle">
          <span className="text-xs text-primary font-medium">{item.milestone}</span>
        </div>
      )}
    </motion.div>
  );
};

const KanbanColumn = ({ title, items, status, showCopilotHelp }) => {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className="flex-1 min-w-[300px]">
      <div className={cn(
        "flex items-center gap-2 p-3 rounded-t-xl",
        config.bg
      )}>
        <Icon className={cn("h-5 w-5", config.color)} />
        <h3 className="font-semibold text-textPrimary">{title}</h3>
        <JBadge variant="secondary" size="sm">{items.length}</JBadge>
      </div>
      <div className={cn(
        "p-3 rounded-b-xl space-y-3 min-h-[200px]",
        "bg-backgroundAlt border border-t-0 border-borderSubtle"
      )}>
        {items.length === 0 ? (
          <div className="text-center py-8 text-textSecondary text-sm">
            Nenhum item
          </div>
        ) : (
          items.map(item => (
            <RoadmapCard key={item.id} item={item} showCopilotHelp={showCopilotHelp} />
          ))
        )}
      </div>
    </div>
  );
};

export default function RoadmapView({ items = [], showCopilotHelp }) {
  const [filterCategory, setFilterCategory] = useState('all');

  const filteredItems = filterCategory === 'all' 
    ? items 
    : items.filter(i => i.category === filterCategory);

  const done = filteredItems.filter(i => i.status === 'done');
  const inProgress = filteredItems.filter(i => i.status === 'in_progress');
  const planned = filteredItems.filter(i => i.status === 'planned');
  const backlog = filteredItems.filter(i => i.status === 'backlog');

  const categories = ['all', 'frontend', 'backend', 'database', 'ux', 'feature'];

  return (
    <div className="space-y-6">
      {/* Intro */}
      <JCard className="p-4 bg-primary/5 border-primary/20">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Target className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary mb-1">Como ler o Roadmap</h4>
            <p className="text-sm text-textSecondary">
              <strong className="text-emerald-400">Done</strong> mostra o que já terminamos. 
              <strong className="text-blue-400 ml-1">In Progress</strong> é o que estamos construindo agora. 
              <strong className="text-amber-400 ml-1">Planned</strong> são as próximas features. 
              <strong className="text-textSecondary ml-1">Backlog</strong> guarda as ideias futuras.
            </p>
          </div>
        </div>
      </JCard>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="h-4 w-4 text-textSecondary" />
        {categories.map(cat => (
          <JButton
            key={cat}
            variant={filterCategory === cat ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterCategory(cat)}
          >
            {cat === 'all' ? 'Todos' : cat}
          </JButton>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Concluídos", count: done.length, color: "text-emerald-400" },
          { label: "Em Andamento", count: inProgress.length, color: "text-blue-400" },
          { label: "Planejados", count: planned.length, color: "text-amber-400" },
          { label: "Backlog", count: backlog.length, color: "text-textSecondary" },
        ].map(stat => (
          <JCard key={stat.label} className="p-4 text-center">
            <p className={cn("text-2xl font-bold", stat.color)}>{stat.count}</p>
            <p className="text-sm text-textSecondary">{stat.label}</p>
          </JCard>
        ))}
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        <KanbanColumn title="Concluído" items={done} status="done" showCopilotHelp={showCopilotHelp} />
        <KanbanColumn title="Em Andamento" items={inProgress} status="in_progress" showCopilotHelp={showCopilotHelp} />
        <KanbanColumn title="Planejado" items={planned} status="planned" showCopilotHelp={showCopilotHelp} />
        <KanbanColumn title="Backlog" items={backlog} status="backlog" showCopilotHelp={showCopilotHelp} />
      </div>
    </div>
  );
}