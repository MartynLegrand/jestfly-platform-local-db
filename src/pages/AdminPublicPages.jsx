import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Layout, Search, Plus, Save, Eye, EyeOff, Trash2, 
  Copy, ExternalLink, ChevronRight, Settings, Palette,
  Image, Type, Grid, BarChart3, Gift, Megaphone,
  Home, Store, Users, Radio, Video, FileText, Calendar,
  Layers, Sparkles, RotateCcw, Check, X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import PublicPageSectionEditor from '@/components/admin/PublicPageSectionEditor';

const PAGE_INFO = {
  Landing: { icon: Home, label: 'Landing Page', color: 'purple' },
  PublicStore: { icon: Store, label: 'Loja Pública', color: 'emerald' },
  PublicCommunity: { icon: Users, label: 'Comunidade', color: 'blue' },
  PublicAirdrop: { icon: Gift, label: 'Airdrops', color: 'amber' },
  PublicLive: { icon: Video, label: 'Lives', color: 'red' },
  PublicRadio: { icon: Radio, label: 'Rádio', color: 'pink' },
  PublicPressKit: { icon: FileText, label: 'Press Kit', color: 'cyan' },
  PublicBookings: { icon: Calendar, label: 'Bookings', color: 'orange' },
  PublicLabs: { icon: Sparkles, label: 'Labs / NFT Gallery', color: 'violet' }
};

const SECTION_TYPES = [
  { type: 'hero', icon: Image, label: 'Hero Banner', description: 'Banner principal com CTA' },
  { type: 'card_grid', icon: Grid, label: 'Grid de Cards', description: 'Grade de cards com NFTs ou itens' },
  { type: 'text_block', icon: Type, label: 'Bloco de Texto', description: 'Título, subtítulo e texto markdown' },
  { type: 'banner', icon: Image, label: 'Banner Visual', description: 'Banner com imagem, NFT ou vídeo' },
  { type: 'cta', icon: Megaphone, label: 'Call to Action', description: 'Seção de conversão' },
  { type: 'stats', icon: BarChart3, label: 'Estatísticas', description: 'Contadores animados' },
];

export default function AdminPublicPages() {
  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [showPreview, setShowPreview] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const queryClient = useQueryClient();

  // Fetch all page configs
  const { data: pageConfigs = [], isLoading } = useQuery({
    queryKey: ['public-page-configs'],
    queryFn: () => base44.entities.PublicPageConfig.list(),
  });

  // Create config mutation
  const createConfigMutation = useMutation({
    mutationFn: (data) => base44.entities.PublicPageConfig.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['public-page-configs'] });
      toast.success('Configuração criada!');
    }
  });

  // Update config mutation
  const updateConfigMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.PublicPageConfig.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['public-page-configs'] });
      toast.success('Configuração salva!');
    }
  });

  // Delete config mutation
  const deleteConfigMutation = useMutation({
    mutationFn: (id) => base44.entities.PublicPageConfig.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['public-page-configs'] });
      setSelectedPage(null);
      toast.success('Configuração excluída!');
    }
  });

  // Get config for selected page
  const selectedConfig = useMemo(() => {
    if (!selectedPage) return null;
    return pageConfigs.find(c => c.page_name === selectedPage);
  }, [selectedPage, pageConfigs]);

  // Create default config for a page
  const handleCreateConfig = (pageName) => {
    const defaultConfig = {
      page_name: pageName,
      page_title: PAGE_INFO[pageName]?.label || pageName,
      is_active: true,
      sections: [
        {
          id: `hero-${Date.now()}`,
          type: 'hero',
          order: 0,
          is_visible: true,
          config: {
            headline: 'Bem-vindo ao Jestfly',
            subtitle: 'A plataforma de conexão entre artistas e fãs',
            cta_text: 'Começar Agora',
            background_type: 'gradient'
          }
        }
      ],
      global_styles: {
        background_color: '#030306',
        accent_color: '#8B5CF6'
      }
    };
    createConfigMutation.mutate(defaultConfig);
    setSelectedPage(pageName);
  };

  // Add section to page
  const handleAddSection = (sectionType) => {
    if (!selectedConfig) return;

    const newSection = {
      id: `${sectionType}-${Date.now()}`,
      type: sectionType,
      order: (selectedConfig.sections?.length || 0),
      is_visible: true,
      config: getDefaultSectionConfig(sectionType)
    };

    const updatedSections = [...(selectedConfig.sections || []), newSection];
    updateConfigMutation.mutate({
      id: selectedConfig.id,
      data: { sections: updatedSections }
    });
  };

  // Update section
  const handleUpdateSection = (sectionId, sectionData) => {
    if (!selectedConfig) return;

    const updatedSections = selectedConfig.sections.map(s => 
      s.id === sectionId ? { ...s, ...sectionData } : s
    );

    updateConfigMutation.mutate({
      id: selectedConfig.id,
      data: { sections: updatedSections }
    });
  };

  // Delete section
  const handleDeleteSection = (sectionId) => {
    if (!selectedConfig) return;

    const updatedSections = selectedConfig.sections.filter(s => s.id !== sectionId);
    updateConfigMutation.mutate({
      id: selectedConfig.id,
      data: { sections: updatedSections }
    });
    setSelectedSection(null);
  };

  // Reorder sections
  const handleReorderSections = (fromIndex, toIndex) => {
    if (!selectedConfig) return;

    const sections = [...selectedConfig.sections];
    const [moved] = sections.splice(fromIndex, 1);
    sections.splice(toIndex, 0, moved);

    // Update order values
    const reorderedSections = sections.map((s, idx) => ({ ...s, order: idx }));

    updateConfigMutation.mutate({
      id: selectedConfig.id,
      data: { sections: reorderedSections }
    });
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Layout}
          title="Editor de Páginas Públicas"
          subtitle="Customize o conteúdo e aparência das páginas públicas da plataforma"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
          action={
            <div className="flex items-center gap-2">
              <JButton
                variant={showPreview ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
                Preview
              </JButton>
            </div>
          }
        />

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Sidebar - Page List */}
          <div className="lg:col-span-3 space-y-4">
            <GlassCard className="p-4">
              <h3 className="text-sm font-semibold text-white mb-3">Páginas Públicas</h3>
              <div className="space-y-1">
                {Object.entries(PAGE_INFO).map(([pageName, info]) => {
                  const Icon = info.icon;
                  const hasConfig = pageConfigs.some(c => c.page_name === pageName);
                  const isSelected = selectedPage === pageName;

                  return (
                    <button
                      key={pageName}
                      onClick={() => {
                        if (hasConfig) {
                          setSelectedPage(pageName);
                        } else {
                          handleCreateConfig(pageName);
                        }
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left",
                        isSelected
                          ? "bg-purple-500/20 border border-purple-500/30"
                          : "hover:bg-white/5"
                      )}
                    >
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center",
                        `bg-${info.color}-500/20`
                      )}>
                        <Icon className={cn("h-4 w-4", `text-${info.color}-400`)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{info.label}</p>
                        {hasConfig && (
                          <p className="text-xs text-gray-500">Configurado</p>
                        )}
                      </div>
                      {!hasConfig && (
                        <Plus className="h-4 w-4 text-gray-500" />
                      )}
                      {isSelected && (
                        <ChevronRight className="h-4 w-4 text-purple-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </GlassCard>

            {/* Add Section */}
            {selectedConfig && (
              <GlassCard className="p-4">
                <h3 className="text-sm font-semibold text-white mb-3">Adicionar Seção</h3>
                <div className="grid grid-cols-2 gap-2">
                  {SECTION_TYPES.map((section) => {
                    const Icon = section.icon;
                    return (
                      <button
                        key={section.type}
                        onClick={() => handleAddSection(section.type)}
                        className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <Icon className="h-5 w-5 text-gray-400" />
                        <span className="text-xs text-gray-300">{section.label}</span>
                      </button>
                    );
                  })}
                </div>
              </GlassCard>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-9">
            {selectedConfig ? (
              <div className="space-y-4">
                {/* Page Header */}
                <GlassCard className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {PAGE_INFO[selectedPage] && (
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          `bg-${PAGE_INFO[selectedPage].color}-500/20`
                        )}>
                          {React.createElement(PAGE_INFO[selectedPage].icon, {
                            className: cn("h-5 w-5", `text-${PAGE_INFO[selectedPage].color}-400`)
                          })}
                        </div>
                      )}
                      <div>
                        <h2 className="text-lg font-bold text-white">{PAGE_INFO[selectedPage]?.label}</h2>
                        <p className="text-sm text-gray-500">{selectedConfig.sections?.length || 0} seções</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link to={createPageUrl(selectedPage)} target="_blank">
                        <JButton variant="ghost" size="sm">
                          <ExternalLink className="h-4 w-4 mr-1" />
                          Ver Página
                        </JButton>
                      </Link>
                      <JButton
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          if (confirm('Excluir configuração desta página?')) {
                            deleteConfigMutation.mutate(selectedConfig.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </JButton>
                    </div>
                  </div>
                </GlassCard>

                {/* Sections List */}
                <div className="space-y-3">
                  {(selectedConfig.sections || [])
                    .sort((a, b) => (a.order || 0) - (b.order || 0))
                    .map((section, idx) => (
                      <PublicPageSectionEditor
                        key={section.id}
                        section={section}
                        index={idx}
                        totalSections={selectedConfig.sections.length}
                        isSelected={selectedSection === section.id}
                        onSelect={() => setSelectedSection(section.id === selectedSection ? null : section.id)}
                        onUpdate={(data) => handleUpdateSection(section.id, data)}
                        onDelete={() => handleDeleteSection(section.id)}
                        onMoveUp={() => idx > 0 && handleReorderSections(idx, idx - 1)}
                        onMoveDown={() => idx < selectedConfig.sections.length - 1 && handleReorderSections(idx, idx + 1)}
                      />
                    ))}
                </div>

                {/* Empty State */}
                {(!selectedConfig.sections || selectedConfig.sections.length === 0) && (
                  <GlassCard className="p-12 text-center">
                    <Layers className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">Nenhuma seção</h3>
                    <p className="text-gray-500 mb-4">Adicione seções usando o painel lateral</p>
                  </GlassCard>
                )}
              </div>
            ) : (
              <GlassCard className="p-12 text-center">
                <Layout className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Selecione uma página</h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Escolha uma página pública no painel lateral para começar a editar seu conteúdo e aparência
                </p>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getDefaultSectionConfig(type) {
  switch (type) {
    case 'hero':
      return {
        headline: 'Título Principal',
        subtitle: 'Subtítulo descritivo',
        cta_text: 'Ação Principal',
        background_type: 'gradient'
      };
    case 'card_grid':
      return {
        title: 'Nossos Destaques',
        columns: 3,
        card_style: 'glass',
        source_type: 'static',
        static_cards: []
      };
    case 'text_block':
      return {
        title: 'Título da Seção',
        content: 'Conteúdo em markdown...',
        alignment: 'center'
      };
    case 'banner':
      return {
        type: 'gradient',
        height: '300px'
      };
    case 'cta':
      return {
        title: 'Pronto para começar?',
        subtitle: 'Junte-se a milhares de usuários',
        primary_text: 'Começar Agora',
        variant: 'gradient'
      };
    case 'stats':
      return {
        title: 'Nossos Números',
        layout: 'grid',
        animate_numbers: true,
        stats: [
          { icon: 'Users', label: 'Usuários', value: 10000, suffix: '+', color: 'purple' },
          { icon: 'Sparkles', label: 'NFTs', value: 5000, suffix: '+', color: 'blue' }
        ]
      };
    default:
      return {};
  }
}