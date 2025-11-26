import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle, Clock, Calendar, Target, ChevronDown, ChevronRight,
  Sparkles, Zap, Database, Layout, Palette, Shield, Server, Code,
  FileText, Layers, Box, Link as LinkIcon, Settings, Users, Store,
  Gift, Music, Wallet, Award, ShoppingBag, Radio, BookOpen, Home,
  BarChart3, Image, Navigation, LayoutGrid, Trophy, Activity
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import JButton from "@/components/ui/JButton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// Status config
const statusConfig = {
  done: { label: "Concluído", icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30" },
  in_progress: { label: "Em Andamento", icon: Clock, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/30" },
  planned: { label: "Planejado", icon: Calendar, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30" },
  backlog: { label: "Backlog", icon: Target, color: "text-textSecondary", bg: "bg-surface", border: "border-borderSubtle" },
};

// Category icons
const categoryIcons = {
  frontend: Layout,
  backend: Server,
  database: Database,
  ux: Palette,
  infrastructure: Zap,
  feature: Sparkles,
  security: Shield,
  api: Code,
};

// Module icons and labels
const moduleConfig = {
  core: { icon: Box, label: "Core", color: "text-purple-400" },
  auth: { icon: Shield, label: "Autenticação", color: "text-blue-400" },
  wallet: { icon: Wallet, label: "Carteira", color: "text-amber-400" },
  nft: { icon: Sparkles, label: "NFT", color: "text-pink-400" },
  gamification: { icon: Award, label: "Gamificação", color: "text-orange-400" },
  community: { icon: Users, label: "Comunidade", color: "text-green-400" },
  store: { icon: Store, label: "Loja", color: "text-cyan-400" },
  planner: { icon: Layers, label: "Planner", color: "text-indigo-400" },
  admin: { icon: Settings, label: "Admin", color: "text-red-400" },
  radio: { icon: Radio, label: "Rádio", color: "text-emerald-400" },
  airdrop: { icon: Gift, label: "Airdrop", color: "text-violet-400" },
  booking: { icon: BookOpen, label: "Booking", color: "text-rose-400" },
};

// Priority colors
const priorityConfig = {
  critical: { bg: "bg-red-500", label: "Crítica" },
  high: { bg: "bg-orange-500", label: "Alta" },
  medium: { bg: "bg-amber-500", label: "Média" },
  low: { bg: "bg-blue-500", label: "Baixa" },
};

// Type config
const typeConfig = {
  page: { icon: FileText, label: "Página" },
  component: { icon: Box, label: "Componente" },
  entity: { icon: Database, label: "Entidade" },
  service: { icon: Zap, label: "Serviço" },
  integration: { icon: LinkIcon, label: "Integração" },
  feature: { icon: Sparkles, label: "Feature" },
};

// Detailed Card Component
const DetailedCard = ({ item, isExpanded, onToggle }) => {
  const status = statusConfig[item.status] || statusConfig.backlog;
  const CategoryIcon = categoryIcons[item.category] || Sparkles;
  const module = moduleConfig[item.module] || moduleConfig.core;
  const ModuleIcon = module.icon;
  const priority = priorityConfig[item.priority] || priorityConfig.medium;
  const typeInfo = typeConfig[item.type] || typeConfig.feature;
  const TypeIcon = typeInfo.icon;

  const hasDetails = item.details && (
    item.details.pages?.length > 0 ||
    item.details.components?.length > 0 ||
    item.details.entities?.length > 0 ||
    item.details.services?.length > 0
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-xl border transition-all overflow-hidden",
        status.bg, status.border
      )}
    >
      {/* Header */}
      <div 
        className={cn(
          "p-4 cursor-pointer",
          hasDetails && "hover:bg-white/5"
        )}
        onClick={() => hasDetails && onToggle()}
      >
        {/* Priority bar */}
        <div className={cn("w-full h-1 rounded-full mb-3", priority.bg)} />

        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className={cn("flex items-center gap-1.5 px-2 py-1 rounded-lg", status.bg)}>
                <ModuleIcon className={cn("h-3.5 w-3.5", module.color)} />
                <span className="text-xs font-medium text-textPrimary">{module.label}</span>
              </div>
              <JBadge variant="outline" size="sm" className="gap-1">
                <CategoryIcon className="h-3 w-3" />
                {item.category}
              </JBadge>
              <JBadge variant="outline" size="sm" className="gap-1">
                <TypeIcon className="h-3 w-3" />
                {typeInfo.label}
              </JBadge>
              {item.version && (
                <JBadge variant="secondary" size="sm">v{item.version}</JBadge>
              )}
            </div>

            {/* Title */}
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-textPrimary">{item.title}</h4>
              {hasDetails && (
                isExpanded 
                  ? <ChevronDown className="h-4 w-4 text-textSecondary" />
                  : <ChevronRight className="h-4 w-4 text-textSecondary" />
              )}
            </div>
            <p className="text-sm text-textSecondary mt-1 line-clamp-2">{item.description}</p>

            {/* Tags */}
            {item.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {item.tags.map((tag, i) => (
                  <span key={i} className="px-2 py-0.5 text-xs rounded bg-backgroundAlt text-textSecondary">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Status & Progress */}
          <div className="flex flex-col items-end gap-2">
            <status.icon className={cn("h-5 w-5", status.color)} />
            {item.status === 'in_progress' && (
              <div className="w-20">
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-textSecondary">Progresso</span>
                  <span className="text-primary font-medium">{item.progress || 0}%</span>
                </div>
                <Progress value={item.progress || 0} className="h-1" />
              </div>
            )}
            {item.milestone && (
              <JBadge variant="default" size="sm" className="mt-1">{item.milestone}</JBadge>
            )}
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      <AnimatePresence>
        {isExpanded && hasDetails && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-borderSubtle overflow-hidden"
          >
            <div className="p-4 bg-backgroundAlt/50 space-y-4">
              {/* Technical Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {item.details.pages?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-textSecondary mb-2 flex items-center gap-1">
                      <FileText className="h-3 w-3" /> Páginas ({item.details.pages.length})
                    </p>
                    <div className="space-y-1">
                      {item.details.pages.map((page, i) => (
                        <div key={i} className="text-xs text-primary bg-primary/10 px-2 py-1 rounded">
                          {page}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {item.details.components?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-textSecondary mb-2 flex items-center gap-1">
                      <Box className="h-3 w-3" /> Componentes ({item.details.components.length})
                    </p>
                    <div className="space-y-1">
                      {item.details.components.map((comp, i) => (
                        <div key={i} className="text-xs text-blue-400 bg-blue-500/10 px-2 py-1 rounded">
                          {comp}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {item.details.entities?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-textSecondary mb-2 flex items-center gap-1">
                      <Database className="h-3 w-3" /> Entidades ({item.details.entities.length})
                    </p>
                    <div className="space-y-1">
                      {item.details.entities.map((entity, i) => (
                        <div key={i} className="text-xs text-amber-400 bg-amber-500/10 px-2 py-1 rounded">
                          {entity}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {item.details.services?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-textSecondary mb-2 flex items-center gap-1">
                      <Zap className="h-3 w-3" /> Serviços ({item.details.services.length})
                    </p>
                    <div className="space-y-1">
                      {item.details.services.map((service, i) => (
                        <div key={i} className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                          {service}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Routes */}
              {item.details.routes?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-textSecondary mb-2 flex items-center gap-1">
                    <LinkIcon className="h-3 w-3" /> Rotas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.details.routes.map((route, i) => (
                      <code key={i} className="text-xs text-pink-400 bg-pink-500/10 px-2 py-1 rounded font-mono">
                        {route}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {(item.details.technical_notes || item.details.ux_notes) && (
                <div className="grid md:grid-cols-2 gap-4">
                  {item.details.technical_notes && (
                    <div className="p-3 rounded-lg bg-surface border border-borderSubtle">
                      <p className="text-xs font-medium text-textSecondary mb-1 flex items-center gap-1">
                        <Code className="h-3 w-3" /> Notas Técnicas
                      </p>
                      <p className="text-sm text-textPrimary">{item.details.technical_notes}</p>
                    </div>
                  )}
                  {item.details.ux_notes && (
                    <div className="p-3 rounded-lg bg-surface border border-borderSubtle">
                      <p className="text-xs font-medium text-textSecondary mb-1 flex items-center gap-1">
                        <Palette className="h-3 w-3" /> Notas de UX
                      </p>
                      <p className="text-sm text-textPrimary">{item.details.ux_notes}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Module Section
const ModuleSection = ({ moduleKey, items, expandedItems, toggleExpand }) => {
  const [isOpen, setIsOpen] = useState(true);
  const module = moduleConfig[moduleKey] || moduleConfig.core;
  const ModuleIcon = module.icon;

  const doneCount = items.filter(i => i.status === 'done').length;
  const totalCount = items.length;
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 rounded-xl bg-surface border border-borderSubtle hover:border-primary/20 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg bg-backgroundAlt")}>
            <ModuleIcon className={cn("h-5 w-5", module.color)} />
          </div>
          <div className="text-left">
            <h3 className="font-semibold text-textPrimary">{module.label}</h3>
            <p className="text-xs text-textSecondary">{doneCount}/{totalCount} itens concluídos</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-24">
            <Progress value={progress} className="h-2" />
          </div>
          <span className="text-sm font-medium text-primary">{progress}%</span>
          {isOpen ? <ChevronDown className="h-5 w-5 text-textSecondary" /> : <ChevronRight className="h-5 w-5 text-textSecondary" />}
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="pl-4 space-y-3 overflow-hidden"
          >
            {items.map(item => (
              <DetailedCard
                key={item.id}
                item={item}
                isExpanded={expandedItems.includes(item.id)}
                onToggle={() => toggleExpand(item.id)}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Main Component
export default function RoadmapDetailedView({ items = [] }) {
  const [viewMode, setViewMode] = useState('modules'); // modules, status, category
  const [filterModule, setFilterModule] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedItems, setExpandedItems] = useState([]);

  const toggleExpand = (id) => {
    setExpandedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Group items by module
  const itemsByModule = items.reduce((acc, item) => {
    const module = item.module || 'core';
    if (!acc[module]) acc[module] = [];
    acc[module].push(item);
    return acc;
  }, {});

  // Group by status
  const itemsByStatus = {
    done: items.filter(i => i.status === 'done'),
    in_progress: items.filter(i => i.status === 'in_progress'),
    planned: items.filter(i => i.status === 'planned'),
    backlog: items.filter(i => i.status === 'backlog'),
  };

  // Stats
  const stats = {
    total: items.length,
    done: items.filter(i => i.status === 'done').length,
    inProgress: items.filter(i => i.status === 'in_progress').length,
    planned: items.filter(i => i.status === 'planned').length,
    backlog: items.filter(i => i.status === 'backlog').length,
  };

  const overallProgress = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <JCard className="p-6 bg-gradient-to-r from-primary/10 via-surface to-surface border-primary/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-textPrimary mb-1">Roadmap Completo da Plataforma</h2>
            <p className="text-sm text-textSecondary">
              Visão detalhada de todas as páginas, componentes, entidades e features
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{overallProgress}%</p>
              <p className="text-xs text-textSecondary">Progresso Geral</p>
            </div>
            <div className="w-32">
              <Progress value={overallProgress} className="h-3" />
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          {[
            { label: "Concluídos", value: stats.done, color: "text-emerald-400", icon: CheckCircle },
            { label: "Em Andamento", value: stats.inProgress, color: "text-blue-400", icon: Clock },
            { label: "Planejados", value: stats.planned, color: "text-amber-400", icon: Calendar },
            { label: "Backlog", value: stats.backlog, color: "text-textSecondary", icon: Target },
          ].map(stat => (
            <div key={stat.label} className="flex items-center gap-3 p-3 rounded-lg bg-backgroundAlt">
              <stat.icon className={cn("h-5 w-5", stat.color)} />
              <div>
                <p className={cn("text-xl font-bold", stat.color)}>{stat.value}</p>
                <p className="text-xs text-textSecondary">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </JCard>

      {/* View Mode Tabs */}
      <Tabs value={viewMode} onValueChange={setViewMode} className="space-y-4">
        <TabsList className="bg-surface border border-borderSubtle">
          <TabsTrigger value="modules" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Box className="h-4 w-4 mr-2" />
            Por Módulo
          </TabsTrigger>
          <TabsTrigger value="status" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Activity className="h-4 w-4 mr-2" />
            Por Status
          </TabsTrigger>
          <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <LayoutGrid className="h-4 w-4 mr-2" />
            Todos
          </TabsTrigger>
        </TabsList>

        {/* By Module */}
        <TabsContent value="modules" className="space-y-4">
          {Object.entries(itemsByModule)
            .sort((a, b) => b[1].length - a[1].length)
            .map(([moduleKey, moduleItems]) => (
              <ModuleSection
                key={moduleKey}
                moduleKey={moduleKey}
                items={moduleItems.sort((a, b) => (a.order || 0) - (b.order || 0))}
                expandedItems={expandedItems}
                toggleExpand={toggleExpand}
              />
            ))}
        </TabsContent>

        {/* By Status */}
        <TabsContent value="status" className="space-y-6">
          {Object.entries(statusConfig).map(([statusKey, config]) => {
            const statusItems = itemsByStatus[statusKey] || [];
            if (statusItems.length === 0) return null;

            return (
              <div key={statusKey} className="space-y-3">
                <div className={cn("flex items-center gap-2 p-3 rounded-xl", config.bg)}>
                  <config.icon className={cn("h-5 w-5", config.color)} />
                  <h3 className="font-semibold text-textPrimary">{config.label}</h3>
                  <JBadge variant="secondary" size="sm">{statusItems.length}</JBadge>
                </div>
                <div className="pl-4 space-y-3">
                  {statusItems.map(item => (
                    <DetailedCard
                      key={item.id}
                      item={item}
                      isExpanded={expandedItems.includes(item.id)}
                      onToggle={() => toggleExpand(item.id)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </TabsContent>

        {/* All Items */}
        <TabsContent value="all" className="space-y-3">
          {items
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map(item => (
              <DetailedCard
                key={item.id}
                item={item}
                isExpanded={expandedItems.includes(item.id)}
                onToggle={() => toggleExpand(item.id)}
              />
            ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}