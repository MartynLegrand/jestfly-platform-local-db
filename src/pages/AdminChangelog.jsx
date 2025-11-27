import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Calendar, CheckCircle2, Clock, AlertCircle, 
  Loader2, ChevronRight, LayoutGrid, List, Filter,
  Tag, ArrowUpRight, Sparkles, Code, Users
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import moment from 'moment';

const statusConfig = {
  done: { label: 'Concluído', color: 'success', icon: CheckCircle2 },
  in_progress: { label: 'Em Progresso', color: 'warning', icon: Clock },
  planned: { label: 'Planejado', color: 'info', icon: Calendar },
  backlog: { label: 'Backlog', color: 'secondary', icon: AlertCircle },
};

const priorityColors = {
  critical: 'text-red-400',
  high: 'text-orange-400',
  medium: 'text-yellow-400',
  low: 'text-blue-400',
};

const categoryIcons = {
  frontend: Code,
  backend: Code,
  database: Code,
  ux: Users,
  infrastructure: Code,
  feature: Sparkles,
  security: AlertCircle,
  api: Code,
};

const AdminChangelog = () => {
  const [viewMode, setViewMode] = useState('kanban');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterModule, setFilterModule] = useState('all');
  const queryClient = useQueryClient();

  const { data: roadmapItems = [], isLoading } = useQuery({
    queryKey: ['roadmap-items'],
    queryFn: () => base44.entities.RoadmapItem.list('-created_date', 200),
  });

  const { data: changelogEntries = [] } = useQuery({
    queryKey: ['changelog-entries'],
    queryFn: () => base44.entities.ChangelogEntry.list('-created_date', 100),
  });

  // Group items by status for Kanban
  const groupedItems = {
    done: roadmapItems.filter(i => i.status === 'done'),
    in_progress: roadmapItems.filter(i => i.status === 'in_progress'),
    planned: roadmapItems.filter(i => i.status === 'planned'),
    backlog: roadmapItems.filter(i => i.status === 'backlog'),
  };

  // Get unique modules
  const modules = [...new Set(roadmapItems.map(i => i.module).filter(Boolean))];

  // Filter items
  const filteredItems = roadmapItems.filter(item => {
    if (filterStatus !== 'all' && item.status !== filterStatus) return false;
    if (filterModule !== 'all' && item.module !== filterModule) return false;
    return true;
  });

  // Stats
  const stats = {
    total: roadmapItems.length,
    done: groupedItems.done.length,
    inProgress: groupedItems.in_progress.length,
    planned: groupedItems.planned.length,
  };

  if (isLoading) {
    return (
      <PageShell title="Changelog & Roadmap" subtitle="Gerenciamento de features e versões">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Changelog & Roadmap"
      subtitle="Gerenciamento de features e versões"
      actions={
        <JButton>
          <Plus className="h-4 w-4 mr-2" />
          Nova Feature
        </JButton>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <JCard hover={false} className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
            <p className="text-sm text-textSecondary">Total Items</p>
          </JCard>
          <JCard hover={false} className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{stats.done}</p>
            <p className="text-sm text-textSecondary">Concluídos</p>
          </JCard>
          <JCard hover={false} className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{stats.inProgress}</p>
            <p className="text-sm text-textSecondary">Em Progresso</p>
          </JCard>
          <JCard hover={false} className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{stats.planned}</p>
            <p className="text-sm text-textSecondary">Planejados</p>
          </JCard>
        </div>
      </SectionBlock>

      {/* Filters & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-surface border border-borderSubtle rounded-lg px-3 py-2 text-sm text-textPrimary"
          >
            <option value="all">Todos Status</option>
            <option value="done">Concluído</option>
            <option value="in_progress">Em Progresso</option>
            <option value="planned">Planejado</option>
            <option value="backlog">Backlog</option>
          </select>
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
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(groupedItems).map(([status, items]) => {
            const config = statusConfig[status];
            const StatusIcon = config.icon;
            return (
              <div key={status} className="space-y-3">
                <div className="flex items-center gap-2 px-2">
                  <StatusIcon className={cn("h-4 w-4", 
                    status === 'done' ? 'text-emerald-400' :
                    status === 'in_progress' ? 'text-amber-400' :
                    status === 'planned' ? 'text-blue-400' : 'text-gray-400'
                  )} />
                  <span className="font-medium text-textPrimary">{config.label}</span>
                  <JBadge variant="secondary" size="sm">{items.length}</JBadge>
                </div>
                <div className="space-y-2 min-h-[200px]">
                  {items.slice(0, 10).map((item, idx) => (
                    <SlideUp key={item.id} delay={idx * 0.02}>
                      <JCard className="p-3 cursor-pointer">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="text-sm font-medium text-textPrimary line-clamp-2">
                            {item.title}
                          </h4>
                          {item.priority && (
                            <span className={cn("text-xs font-medium", priorityColors[item.priority])}>
                              {item.priority}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.module && (
                            <JBadge variant="outline" size="sm">{item.module}</JBadge>
                          )}
                          {item.category && (
                            <JBadge variant="secondary" size="sm">{item.category}</JBadge>
                          )}
                        </div>
                      </JCard>
                    </SlideUp>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="space-y-2">
          {filteredItems.map((item, idx) => {
            const config = statusConfig[item.status] || statusConfig.backlog;
            const StatusIcon = config.icon;
            return (
              <SlideUp key={item.id} delay={idx * 0.02}>
                <JCard className="p-4">
                  <div className="flex items-center gap-4">
                    <StatusIcon className={cn("h-5 w-5 flex-shrink-0",
                      item.status === 'done' ? 'text-emerald-400' :
                      item.status === 'in_progress' ? 'text-amber-400' :
                      item.status === 'planned' ? 'text-blue-400' : 'text-gray-400'
                    )} />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-textPrimary truncate">{item.title}</h4>
                      {item.description && (
                        <p className="text-sm text-textSecondary line-clamp-1">{item.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {item.module && (
                        <JBadge variant="outline" size="sm">{item.module}</JBadge>
                      )}
                      {item.priority && (
                        <span className={cn("text-xs font-medium", priorityColors[item.priority])}>
                          {item.priority}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 text-textSecondary" />
                    </div>
                  </div>
                </JCard>
              </SlideUp>
            );
          })}
        </div>
      )}

      {/* Recent Changelog */}
      <SectionBlock title="Changelog Recente" className="mt-8">
        <div className="space-y-3">
          {changelogEntries.slice(0, 5).map((entry, idx) => (
            <SlideUp key={entry.id} delay={idx * 0.03}>
              <JCard className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {entry.version && (
                        <JBadge variant="success" size="sm">v{entry.version}</JBadge>
                      )}
                      <JBadge variant="secondary" size="sm">{entry.type}</JBadge>
                    </div>
                    <h4 className="font-medium text-textPrimary">{entry.title}</h4>
                    {entry.description && (
                      <p className="text-sm text-textSecondary mt-1">{entry.description}</p>
                    )}
                  </div>
                  <span className="text-xs text-textSecondary">
                    {entry.release_date ? moment(entry.release_date).format('DD/MM/YY') : '—'}
                  </span>
                </div>
              </JCard>
            </SlideUp>
          ))}
          {changelogEntries.length === 0 && (
            <JCard hover={false} className="p-8 text-center">
              <p className="text-textSecondary">Nenhuma entrada no changelog ainda</p>
            </JCard>
          )}
        </div>
      </SectionBlock>
    </PageShell>
  );
};

export default AdminChangelog;