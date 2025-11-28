import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Palette, Layers, Search, Filter, RotateCcw, Download, Upload,
  Box, Sparkles, Users, Coins, MessageCircle, AlertCircle, 
  LayoutGrid, List, Eye, EyeOff, Check
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { 
  DesignSystemProvider, 
  useDesignSystem, 
  DEFAULT_COMPONENT_CONFIGS,
  DEFAULT_TOKENS 
} from '@/components/design/DesignSystemProvider';
import ComponentPreview, { ComponentPreview as Preview } from '@/components/design/ComponentPreview';
import ComponentConfigEditor from '@/components/design/ComponentConfigEditor';

const CATEGORY_INFO = {
  primitives: { 
    label: 'Primitivos', 
    icon: Box, 
    description: 'Componentes base: botões, badges, inputs',
    color: 'text-purple-400',
    bg: 'bg-purple-500/20'
  },
  layout: { 
    label: 'Layout', 
    icon: LayoutGrid, 
    description: 'Containers, cards, banners',
    color: 'text-blue-400',
    bg: 'bg-blue-500/20'
  },
  nft: { 
    label: 'NFT', 
    icon: Sparkles, 
    description: 'Cards e templates de NFT',
    color: 'text-amber-400',
    bg: 'bg-amber-500/20'
  },
  gamification: { 
    label: 'Gamificação', 
    icon: Users, 
    description: 'Badges, desafios, leaderboards',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/20'
  },
  economy: { 
    label: 'Economia', 
    icon: Coins, 
    description: 'Saldo, transações, wallet',
    color: 'text-green-400',
    bg: 'bg-green-500/20'
  },
  community: { 
    label: 'Comunidade', 
    icon: MessageCircle, 
    description: 'Posts, atividades, feed',
    color: 'text-pink-400',
    bg: 'bg-pink-500/20'
  },
  forms: { 
    label: 'Formulários', 
    icon: Box, 
    description: 'Inputs, selects, toggles',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/20'
  },
  feedback: { 
    label: 'Feedback', 
    icon: AlertCircle, 
    description: 'Loading, empty, error states',
    color: 'text-orange-400',
    bg: 'bg-orange-500/20'
  },
};

function AdminDesignSystemContent() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // grid, list
  const [showPreview, setShowPreview] = useState(true);
  const [savingComponent, setSavingComponent] = useState(null);
  
  const queryClient = useQueryClient();
  const { componentConfigs, updateComponentConfig, resetToDefaults, isLoading } = useDesignSystem();

  // Agrupar componentes por categoria
  const groupedComponents = useMemo(() => {
    const groups = {};
    
    Object.entries(componentConfigs).forEach(([id, comp]) => {
      const category = comp.category || 'primitives';
      if (!groups[category]) groups[category] = [];
      
      // Filtrar por busca
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!id.toLowerCase().includes(query) && 
            !comp.display_name?.toLowerCase().includes(query) &&
            !comp.description?.toLowerCase().includes(query)) {
          return;
        }
      }
      
      groups[category].push({ id, ...comp });
    });
    
    return groups;
  }, [componentConfigs, searchQuery]);

  // Categorias a exibir
  const categoriesToShow = activeCategory === 'all' 
    ? Object.keys(groupedComponents) 
    : [activeCategory];

  const handleSave = async (componentId, config) => {
    setSavingComponent(componentId);
    await updateComponentConfig(componentId, config);
    setSavingComponent(null);
  };

  const handleResetAll = async () => {
    if (confirm('Resetar TODOS os componentes para os valores padrão?')) {
      await resetToDefaults();
      toast.success('Todos os componentes foram resetados');
    }
  };

  const handleExportConfig = () => {
    const exportData = {
      tokens: DEFAULT_TOKENS,
      components: componentConfigs,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jestfly-design-system-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Design System exportado!');
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Palette}
          title="Design System"
          subtitle="Configure a aparência de todos os componentes da plataforma"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            <div className="flex items-center gap-2">
              <JButton variant="ghost" size="sm" onClick={handleExportConfig}>
                <Download className="h-4 w-4 mr-1" />
                Exportar
              </JButton>
              <JButton variant="ghost" size="sm" onClick={handleResetAll}>
                <RotateCcw className="h-4 w-4 mr-1" />
                Resetar Tudo
              </JButton>
            </div>
          }
        />

        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar componentes..."
              className="pl-10 bg-white/5 border-white/10 text-white"
            />
          </div>

          {/* View toggles */}
          <div className="flex items-center gap-2">
            <JButton
              variant={showPreview ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
              Preview
            </JButton>
            <div className="flex rounded-lg bg-white/5 p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  "p-1.5 rounded transition-colors",
                  viewMode === 'grid' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  "p-1.5 rounded transition-colors",
                  viewMode === 'list' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <Tabs value={activeCategory} onValueChange={setActiveCategory}>
          <TabsList className="bg-white/5 border border-white/10 p-1 flex-wrap h-auto gap-1">
            <TabsTrigger 
              value="all" 
              className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg"
            >
              Todos
            </TabsTrigger>
            {Object.entries(CATEGORY_INFO).map(([key, info]) => (
              <TabsTrigger 
                key={key}
                value={key}
                className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg"
              >
                <info.icon className="h-3.5 w-3.5 mr-1" />
                {info.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Components by Category */}
        {categoriesToShow.map(category => {
          const categoryInfo = CATEGORY_INFO[category];
          const components = groupedComponents[category] || [];
          
          if (components.length === 0) return null;
          
          return (
            <motion.section
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Category Header */}
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg", categoryInfo?.bg)}>
                  {categoryInfo?.icon && <categoryInfo.icon className={cn("h-5 w-5", categoryInfo.color)} />}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">{categoryInfo?.label || category}</h2>
                  <p className="text-sm text-gray-500">{categoryInfo?.description}</p>
                </div>
                <JBadge variant="secondary" size="sm" className="ml-auto">
                  {components.length} componentes
                </JBadge>
              </div>

              {/* Components Grid/List */}
              <div className={cn(
                viewMode === 'grid' 
                  ? "grid md:grid-cols-2 gap-6"
                  : "space-y-4"
              )}>
                {components.map(comp => (
                  <div key={comp.id} className={cn(
                    viewMode === 'grid' ? '' : 'flex gap-6'
                  )}>
                    {/* Preview */}
                    {showPreview && (
                      <div className={cn(
                        "mb-4 p-6 rounded-xl bg-[#0a0a12] border border-white/5",
                        viewMode === 'list' && 'w-1/2 mb-0'
                      )}>
                        <p className="text-xs text-gray-600 mb-3">Preview ao vivo</p>
                        <Preview componentId={comp.id} config={comp.config} />
                      </div>
                    )}

                    {/* Editor */}
                    <div className={cn(viewMode === 'list' && showPreview && 'flex-1')}>
                      <ComponentConfigEditor
                        componentId={comp.id}
                        displayName={comp.display_name}
                        description={comp.description}
                        config={comp.config}
                        onSave={(config) => handleSave(comp.id, config)}
                        onReset={() => resetToDefaults(comp.id)}
                        isSaving={savingComponent === comp.id}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          );
        })}

        {/* Empty State */}
        {Object.keys(groupedComponents).length === 0 && (
          <GlassCard padding="lg" className="text-center">
            <Layers className="h-12 w-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhum componente encontrado</h3>
            <p className="text-gray-500">Tente uma busca diferente</p>
          </GlassCard>
        )}

        {/* Design Tokens Section */}
        <GlassCard>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              <Palette className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Design Tokens</h2>
              <p className="text-sm text-gray-500">Variáveis globais do tema</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Colors */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Cores Principais</h3>
              <div className="space-y-2">
                {Object.entries(DEFAULT_TOKENS.colors).slice(0, 8).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-2">
                    <div 
                      className="w-6 h-6 rounded border border-white/20"
                      style={{ background: value }}
                    />
                    <span className="text-xs text-gray-400 flex-1">{key}</span>
                    <span className="text-xs font-mono text-gray-600">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spacing */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Espaçamento</h3>
              <div className="space-y-2">
                {Object.entries(DEFAULT_TOKENS.spacing).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-2">
                    <div 
                      className="h-4 bg-purple-500/30 rounded"
                      style={{ width: value }}
                    />
                    <span className="text-xs text-gray-400">{key}</span>
                    <span className="text-xs font-mono text-gray-600">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Border Radius */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Border Radius</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(DEFAULT_TOKENS.borders).map(([key, value]) => (
                  <div 
                    key={key}
                    className="w-12 h-12 bg-purple-500/20 border border-purple-500/30 flex items-center justify-center"
                    style={{ borderRadius: value }}
                    title={`${key}: ${value}`}
                  >
                    <span className="text-[10px] text-purple-400">{key.replace('radius', '')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

export default function AdminDesignSystem() {
  return (
    <DesignSystemProvider>
      <AdminDesignSystemContent />
    </DesignSystemProvider>
  );
}