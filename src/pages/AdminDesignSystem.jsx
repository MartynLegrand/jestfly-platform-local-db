import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Palette, Type, Box, Sparkles, MousePointer, Layers, Circle, Square, Zap, Save,
  Check, RefreshCw, Eye, EyeOff, Copy, Download, Upload, Settings, Layout,
  Minus, Plus, RotateCcw, Wand2, Grid3X3, AlignLeft, ArrowRight, Bell,
  User, Heart, Star, Calendar, Mail, Search, Filter, MoreHorizontal, Menu,
  ChevronDown, ChevronRight, X, AlertCircle, Info, CheckCircle, XCircle,
  FileText, Image, Trash2, Edit3, ExternalLink, Link2
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription, JCardContent, JCardFooter } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import StatCard from "@/components/ui/StatCard";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import DottedGlowBackground from "@/components/ui/DottedGlowBackground";
import EmptyState from "@/components/ui/EmptyState";
import { SlideUp, SlideInLeft, FloatLoop, GlowPulse } from "@/components/ui/FadeIn";
import RoleGuard from "@/components/auth/RoleGuard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { defaultTokens, useDesignTokens } from "@/components/design/DesignTokensProvider";
import { AuditService } from "@/components/services/AuditService";
import NFTMediaRenderer from "@/components/media/NFTMediaRenderer";

// Lista de páginas disponíveis para configuração
const AVAILABLE_PAGES = [
  { id: 'Landing', label: 'Landing Page', sections: ['hero', 'features', 'artists', 'nfts', 'cta'] },
  { id: 'FanStore', label: 'Loja (Fan)', sections: ['header', 'featured', 'grid', 'cta'] },
  { id: 'FanDashboard', label: 'Dashboard (Fan)', sections: ['welcome', 'stats', 'featured', 'activity'] },
  { id: 'ArtistDashboard', label: 'Dashboard (Artist)', sections: ['stats', 'quick_actions', 'recent'] },
  { id: 'NFTMarketplace', label: 'Marketplace NFT', sections: ['hero', 'featured', 'grid'] },
  { id: 'FanCommunity', label: 'Comunidade', sections: ['header', 'featured_post', 'sidebar'] },
  { id: 'PublicStore', label: 'Loja Pública', sections: ['hero', 'featured', 'cta'] },
];

const COMPONENT_TYPES = [
  { id: 'banner', label: 'Banner', icon: Layout },
  { id: 'hero', label: 'Hero Section', icon: Image },
  { id: 'card', label: 'Card', icon: Square },
  { id: 'nft_display', label: 'NFT Display', icon: Sparkles },
  { id: 'stat_card', label: 'Stat Card', icon: Zap },
  { id: 'cta', label: 'Call to Action', icon: ArrowRight },
  { id: 'button', label: 'Botão', icon: MousePointer },
  { id: 'badge', label: 'Badge', icon: Star },
];

// Color picker component
const ColorPicker = ({ label, value, onChange, description }) => {
  const [inputValue, setInputValue] = useState(value);
  
  useEffect(() => setInputValue(value), [value]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-textPrimary">{label}</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
          />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                onChange(e.target.value);
              }
            }}
            className="w-24 px-2 py-1 text-xs rounded bg-surface border border-borderSubtle text-textPrimary font-mono"
          />
        </div>
      </div>
      {description && <p className="text-xs text-textSecondary">{description}</p>}
    </div>
  );
};

// Token input component
const TokenInput = ({ label, value, onChange, suffix, type = "text" }) => (
  <div className="space-y-1">
    <label className="text-sm font-medium text-textPrimary">{label}</label>
    <div className="flex items-center gap-2">
      <input
        type={type}
        value={value?.replace(suffix || '', '') || ''}
        onChange={(e) => onChange(suffix ? `${e.target.value}${suffix}` : e.target.value)}
        className="flex-1 px-3 py-2 text-sm rounded-lg bg-surface border border-borderSubtle text-textPrimary"
      />
      {suffix && <span className="text-xs text-textSecondary">{suffix}</span>}
    </div>
  </div>
);

const AdminDesignSystem = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("pages");
  const [previewMode, setPreviewMode] = useState(true);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [showComponentEditor, setShowComponentEditor] = useState(false);
  const [editingComponent, setEditingComponent] = useState(null);
  
  // Local state for editing tokens
  const [localTokens, setLocalTokens] = useState(defaultTokens);
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch saved tokens
  const { data: savedTokensData = [], isLoading: loadingTokens } = useQuery({
    queryKey: ['design-tokens-admin'],
    queryFn: () => base44.entities.DesignTokens.filter({ config_key: 'main' }),
  });

  // Fetch UI configs
  const { data: uiConfigs = [], isLoading: loadingConfigs } = useQuery({
    queryKey: ['ui-configs-admin'],
    queryFn: () => base44.entities.UIComponentConfig.list('-updated_date', 200),
  });

  // Fetch media files for selection
  const { data: mediaFiles = [] } = useQuery({
    queryKey: ['media-files-select'],
    queryFn: () => base44.entities.MediaFile.list('-created_date', 100),
  });

  // Fetch NFTs for selection
  const { data: nftTokens = [] } = useQuery({
    queryKey: ['nft-tokens-select'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 50),
  });

  const savedTokens = savedTokensData[0];

  useEffect(() => {
    if (savedTokens) {
      const merged = {
        colors: { ...defaultTokens.colors, ...savedTokens.colors },
        typography: { ...defaultTokens.typography, ...savedTokens.typography },
        spacing: { ...defaultTokens.spacing, ...savedTokens.spacing },
        effects: { ...defaultTokens.effects, ...savedTokens.effects },
        components: { ...defaultTokens.components, ...savedTokens.components }
      };
      setLocalTokens(merged);
    }
  }, [savedTokens]);

  // Apply preview
  useEffect(() => {
    if (previewMode) {
      applyPreview(localTokens);
    }
  }, [localTokens, previewMode]);

  const applyPreview = (tokens) => {
    const root = document.documentElement;
    Object.entries(tokens.colors || {}).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
  };

  // Save tokens mutation
  const saveTokensMutation = useMutation({
    mutationFn: async (tokens) => {
      let result;
      if (savedTokens?.id) {
        result = await base44.entities.DesignTokens.update(savedTokens.id, {
          ...tokens,
          config_key: 'main',
          is_active: true
        });
        await AuditService.logEntityUpdate('DesignTokens', savedTokens.id, tokens);
      } else {
        result = await base44.entities.DesignTokens.create({
          ...tokens,
          config_key: 'main',
          is_active: true
        });
        await AuditService.logEntityCreate('DesignTokens', result.id, tokens);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['design-tokens']);
      queryClient.invalidateQueries(['design-tokens-admin']);
      setHasChanges(false);
      toast.success('Design system atualizado em toda a plataforma!');
    },
    onError: () => {
      toast.error('Erro ao salvar');
    }
  });

  // Save component config mutation
  const saveComponentMutation = useMutation({
    mutationFn: async (componentData) => {
      let result;
      if (componentData.id) {
        result = await base44.entities.UIComponentConfig.update(componentData.id, componentData);
        await AuditService.logEntityUpdate('UIComponentConfig', componentData.id, componentData);
      } else {
        result = await base44.entities.UIComponentConfig.create(componentData);
        await AuditService.logEntityCreate('UIComponentConfig', result.id, componentData);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['ui-configs-admin']);
      setShowComponentEditor(false);
      setEditingComponent(null);
      toast.success('Componente salvo!');
    },
  });

  // Delete component mutation
  const deleteComponentMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.UIComponentConfig.delete(id);
      await AuditService.logEntityDelete('UIComponentConfig', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['ui-configs-admin']);
      toast.success('Componente removido');
    },
  });

  const handleColorChange = (category, key, value) => {
    setLocalTokens(prev => ({
      ...prev,
      [category]: { ...prev[category], [key]: value }
    }));
    setHasChanges(true);
  };

  const handleReset = () => {
    setLocalTokens(defaultTokens);
    applyPreview(defaultTokens);
    setHasChanges(true);
    toast.info('Tokens resetados para o padrão');
  };

  const handleSaveTokens = () => {
    setShowConfirmDialog(true);
  };

  const confirmSaveTokens = () => {
    saveTokensMutation.mutate(localTokens);
    setShowConfirmDialog(false);
  };

  // Get configs for selected page/section
  const getPageConfigs = (pageName) => uiConfigs.filter(c => c.page_name === pageName);
  const getSectionConfigs = (pageName, sectionName) => uiConfigs.filter(c => c.page_name === pageName && c.section_name === sectionName);

  // Component Editor
  const openComponentEditor = (config = null, pageName = null, sectionName = null) => {
    if (config) {
      setEditingComponent(config);
    } else {
      setEditingComponent({
        page_name: pageName || selectedPage?.id || '',
        section_name: sectionName || selectedSection || '',
        component_type: 'banner',
        title: '',
        subtitle: '',
        media_source: 'url',
        media_url: '',
        style_config: { glow: false },
        action_config: { action_type: 'none' },
        visibility: { is_active: true, show_on_mobile: true, show_on_desktop: true },
        order: 0,
      });
    }
    setShowComponentEditor(true);
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <PageShell
        title="Design System"
        subtitle="Configure componentes por página e seção - Alterações aplicadas em tempo real"
        maxWidth="full"
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-surface rounded-lg px-3 py-1.5 border border-borderSubtle">
              <Eye className={cn("h-4 w-4", previewMode ? "text-primary" : "text-textSecondary")} />
              <span className="text-sm text-textSecondary">Preview</span>
              <Switch checked={previewMode} onCheckedChange={setPreviewMode} />
            </div>
            <JButton variant="ghost" onClick={handleReset}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </JButton>
            <JButton 
              glow 
              onClick={handleSaveTokens}
              disabled={!hasChanges || saveTokensMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              {saveTokensMutation.isPending ? 'Salvando...' : 'Salvar Tokens'}
            </JButton>
          </div>
        }
      >
        {/* Status Banner */}
        {hasChanges && (
          <GlassBanner
            icon={AlertCircle}
            title="Alterações não salvas nos tokens"
            subtitle="Clique em 'Salvar Tokens' para aplicar as mudanças em toda a plataforma"
            gradient="from-amber-500/20 via-orange-500/10 to-transparent"
            iconColor="text-amber-400"
            iconBg="bg-amber-500/20"
            compact
            className="mb-6"
          />
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-surface border border-borderSubtle mb-6">
            <TabsTrigger value="pages">
              <Layout className="h-4 w-4 mr-2" />
              Páginas & Seções
            </TabsTrigger>
            <TabsTrigger value="components">
              <Layers className="h-4 w-4 mr-2" />
              Todos Componentes
            </TabsTrigger>
            <TabsTrigger value="colors">
              <Palette className="h-4 w-4 mr-2" />
              Cores
            </TabsTrigger>
            <TabsTrigger value="typography">
              <Type className="h-4 w-4 mr-2" />
              Tipografia
            </TabsTrigger>
            <TabsTrigger value="effects">
              <Sparkles className="h-4 w-4 mr-2" />
              Efeitos
            </TabsTrigger>
            <TabsTrigger value="preview">
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </TabsTrigger>
          </TabsList>

          {/* PAGES & SECTIONS TAB */}
          <TabsContent value="pages">
            <div className="grid lg:grid-cols-4 gap-6">
              {/* Page List */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-textSecondary mb-4">Páginas</h3>
                {AVAILABLE_PAGES.map((page) => {
                  const pageConfigs = getPageConfigs(page.id);
                  return (
                    <GlassCard
                      key={page.id}
                      padding="sm"
                      hover
                      className={cn(
                        "cursor-pointer",
                        selectedPage?.id === page.id && "ring-2 ring-primary"
                      )}
                      onClick={() => { setSelectedPage(page); setSelectedSection(null); }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-textPrimary">{page.label}</p>
                          <p className="text-xs text-textSecondary">{page.sections.length} seções</p>
                        </div>
                        <JBadge variant={pageConfigs.length > 0 ? 'success' : 'secondary'} size="sm">
                          {pageConfigs.length}
                        </JBadge>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>

              {/* Section List */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-textSecondary mb-4">
                  {selectedPage ? `Seções - ${selectedPage.label}` : 'Selecione uma página'}
                </h3>
                {selectedPage?.sections.map((section) => {
                  const sectionConfigs = getSectionConfigs(selectedPage.id, section);
                  return (
                    <GlassCard
                      key={section}
                      padding="sm"
                      hover
                      className={cn(
                        "cursor-pointer",
                        selectedSection === section && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedSection(section)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            sectionConfigs.length > 0 ? "bg-emerald-400" : "bg-gray-500"
                          )} />
                          <p className="font-medium text-textPrimary capitalize">{section.replace('_', ' ')}</p>
                        </div>
                        <JBadge variant="outline" size="sm">{sectionConfigs.length}</JBadge>
                      </div>
                    </GlassCard>
                  );
                })}
                {!selectedPage && (
                  <div className="text-center py-8 text-textSecondary">
                    <Layout className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Selecione uma página</p>
                  </div>
                )}
              </div>

              {/* Section Components */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-textSecondary">
                    {selectedSection ? `Componentes - ${selectedSection}` : 'Componentes da Seção'}
                  </h3>
                  {selectedPage && selectedSection && (
                    <JButton size="sm" onClick={() => openComponentEditor(null, selectedPage.id, selectedSection)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Novo
                    </JButton>
                  )}
                </div>

                {selectedPage && selectedSection ? (
                  <div className="space-y-3">
                    {getSectionConfigs(selectedPage.id, selectedSection).length === 0 ? (
                      <GlassCard padding="lg" className="text-center">
                        <Layers className="h-10 w-10 text-textSecondary mx-auto mb-3 opacity-50" />
                        <p className="text-textSecondary mb-4">Nenhum componente configurado</p>
                        <JButton size="sm" onClick={() => openComponentEditor(null, selectedPage.id, selectedSection)}>
                          <Plus className="h-4 w-4 mr-1" />
                          Criar Primeiro Componente
                        </JButton>
                      </GlassCard>
                    ) : (
                      getSectionConfigs(selectedPage.id, selectedSection)
                        .sort((a, b) => (a.order || 0) - (b.order || 0))
                        .map((config) => {
                          const TypeIcon = COMPONENT_TYPES.find(t => t.id === config.component_type)?.icon || Square;
                          return (
                            <GlassCard key={config.id} padding="default" hover>
                              <div className="flex items-start gap-4">
                                {/* Preview */}
                                <div className="w-20 h-20 rounded-lg bg-white/5 overflow-hidden flex items-center justify-center shrink-0">
                                  {config.component_type === 'nft_display' && config.nft_token_id ? (
                                    <NFTMediaRenderer
                                      nftId={config.nft_token_id}
                                      size="sm"
                                      interactive={false}
                                      showEffects={false}
                                      showBadge={false}
                                    />
                                  ) : config.media_url ? (
                                    <img src={config.media_url} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <TypeIcon className="h-8 w-8 text-textSecondary" />
                                  )}
                                </div>
                                
                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <p className="font-medium text-textPrimary truncate">{config.title || 'Sem título'}</p>
                                    <JBadge variant="outline" size="sm">{config.component_type}</JBadge>
                                    {!config.visibility?.is_active && (
                                      <JBadge variant="secondary" size="sm">Inativo</JBadge>
                                    )}
                                  </div>
                                  <p className="text-sm text-textSecondary line-clamp-1">{config.subtitle || 'Sem descrição'}</p>
                                  <div className="flex items-center gap-3 mt-2 text-xs text-textSecondary">
                                    <span>Ordem: {config.order || 0}</span>
                                    {config.media_source !== 'url' && (
                                      <span className="flex items-center gap-1">
                                        <Link2 className="h-3 w-3" />
                                        {config.media_source}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-1">
                                  <JButton 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => openComponentEditor(config)}
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </JButton>
                                  <JButton 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => {
                                      if (confirm('Remover este componente?')) {
                                        deleteComponentMutation.mutate(config.id);
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4 text-red-400" />
                                  </JButton>
                                </div>
                              </div>
                            </GlassCard>
                          );
                        })
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-textSecondary">
                    <Layers className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>Selecione uma página e seção para ver os componentes</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ALL COMPONENTS TAB */}
          <TabsContent value="components">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-textSecondary">{uiConfigs.length} componentes configurados</p>
                <JButton onClick={() => openComponentEditor()}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Componente
                </JButton>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {uiConfigs.map((config) => {
                  const TypeIcon = COMPONENT_TYPES.find(t => t.id === config.component_type)?.icon || Square;
                  return (
                    <GlassCard key={config.id} padding="default" hover>
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <TypeIcon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-textPrimary truncate">{config.title || 'Sem título'}</p>
                          <p className="text-xs text-textSecondary">
                            {config.page_name} → {config.section_name}
                          </p>
                          <div className="flex gap-1 mt-2">
                            <JBadge variant="outline" size="sm">{config.component_type}</JBadge>
                            {!config.visibility?.is_active && (
                              <JBadge variant="secondary" size="sm">Off</JBadge>
                            )}
                          </div>
                        </div>
                        <JButton variant="ghost" size="sm" onClick={() => openComponentEditor(config)}>
                          <Edit3 className="h-4 w-4" />
                        </JButton>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {/* COLORS TAB */}
          <TabsContent value="colors">
            <div className="grid md:grid-cols-2 gap-6">
              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Cores Principais</h3>
                <div className="space-y-4">
                  <ColorPicker 
                    label="Primary" 
                    value={localTokens.colors?.primary || defaultTokens.colors.primary}
                    onChange={(v) => handleColorChange('colors', 'primary', v)}
                    description="Cor principal da marca"
                  />
                  <ColorPicker 
                    label="Primary Hover" 
                    value={localTokens.colors?.primaryHover || defaultTokens.colors.primaryHover}
                    onChange={(v) => handleColorChange('colors', 'primaryHover', v)}
                  />
                </div>
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Background</h3>
                <div className="space-y-4">
                  <ColorPicker 
                    label="Background" 
                    value={localTokens.colors?.background || defaultTokens.colors.background}
                    onChange={(v) => handleColorChange('colors', 'background', v)}
                  />
                  <ColorPicker 
                    label="Surface" 
                    value={localTokens.colors?.surface || defaultTokens.colors.surface}
                    onChange={(v) => handleColorChange('colors', 'surface', v)}
                  />
                </div>
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Texto</h3>
                <div className="space-y-4">
                  <ColorPicker 
                    label="Text Primary" 
                    value={localTokens.colors?.textPrimary || defaultTokens.colors.textPrimary}
                    onChange={(v) => handleColorChange('colors', 'textPrimary', v)}
                  />
                  <ColorPicker 
                    label="Text Secondary" 
                    value={localTokens.colors?.textSecondary || defaultTokens.colors.textSecondary}
                    onChange={(v) => handleColorChange('colors', 'textSecondary', v)}
                  />
                </div>
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Status</h3>
                <div className="space-y-4">
                  <ColorPicker 
                    label="Success" 
                    value={localTokens.colors?.accentSuccess || defaultTokens.colors.accentSuccess}
                    onChange={(v) => handleColorChange('colors', 'accentSuccess', v)}
                  />
                  <ColorPicker 
                    label="Warning" 
                    value={localTokens.colors?.accentWarning || defaultTokens.colors.accentWarning}
                    onChange={(v) => handleColorChange('colors', 'accentWarning', v)}
                  />
                  <ColorPicker 
                    label="Danger" 
                    value={localTokens.colors?.accentDanger || defaultTokens.colors.accentDanger}
                    onChange={(v) => handleColorChange('colors', 'accentDanger', v)}
                  />
                </div>
              </JCard>
            </div>
          </TabsContent>

          {/* TYPOGRAPHY TAB */}
          <TabsContent value="typography">
            <div className="grid md:grid-cols-2 gap-6">
              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Font Family</h3>
                <TokenInput
                  label="Fonte Principal"
                  value={localTokens.typography?.fontFamily}
                  onChange={(v) => handleColorChange('typography', 'fontFamily', v)}
                />
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Tamanhos de Fonte</h3>
                <div className="space-y-3">
                  {['fontSizeXs', 'fontSizeSm', 'fontSizeBase', 'fontSizeLg', 'fontSizeXl', 'fontSize2xl'].map(key => (
                    <TokenInput
                      key={key}
                      label={key.replace('fontSize', '').replace(/([A-Z])/g, ' $1').trim()}
                      value={localTokens.typography?.[key]}
                      onChange={(v) => handleColorChange('typography', key, v)}
                    />
                  ))}
                </div>
              </JCard>
            </div>
          </TabsContent>

          {/* EFFECTS TAB */}
          <TabsContent value="effects">
            <div className="grid md:grid-cols-2 gap-6">
              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Glass Effects</h3>
                <div className="space-y-4">
                  <TokenInput
                    label="Glass Blur"
                    value={localTokens.effects?.glassBlur}
                    onChange={(v) => handleColorChange('effects', 'glassBlur', v)}
                  />
                  <div>
                    <label className="text-sm font-medium text-textPrimary mb-2 block">
                      Glow Intensity: {(localTokens.effects?.glowIntensity || 0.3) * 100}%
                    </label>
                    <Slider
                      value={[(localTokens.effects?.glowIntensity || 0.3) * 100]}
                      onValueChange={([v]) => handleColorChange('effects', 'glowIntensity', v / 100)}
                      max={100}
                      step={5}
                    />
                  </div>
                </div>
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Transitions</h3>
                <div className="space-y-3">
                  <TokenInput
                    label="Fast"
                    value={localTokens.effects?.transitionFast}
                    onChange={(v) => handleColorChange('effects', 'transitionFast', v)}
                  />
                  <TokenInput
                    label="Normal"
                    value={localTokens.effects?.transitionNormal}
                    onChange={(v) => handleColorChange('effects', 'transitionNormal', v)}
                  />
                </div>
              </JCard>
            </div>
          </TabsContent>

          {/* PREVIEW TAB */}
          <TabsContent value="preview">
            <div className="space-y-8">
              <SectionBlock title="Botões">
                <JCard className="p-6">
                  <div className="flex flex-wrap gap-3">
                    <JButton>Default</JButton>
                    <JButton glow>Com Glow</JButton>
                    <JButton variant="secondary">Secondary</JButton>
                    <JButton variant="outline">Outline</JButton>
                    <JButton variant="ghost">Ghost</JButton>
                    <JButton variant="success">Success</JButton>
                    <JButton variant="danger">Danger</JButton>
                  </div>
                </JCard>
              </SectionBlock>

              <SectionBlock title="Badges">
                <JCard className="p-6">
                  <div className="flex flex-wrap gap-3">
                    <JBadge>Default</JBadge>
                    <JBadge variant="success">Success</JBadge>
                    <JBadge variant="warning">Warning</JBadge>
                    <JBadge variant="danger">Danger</JBadge>
                    <JBadge variant="info">Info</JBadge>
                  </div>
                </JCard>
              </SectionBlock>

              <SectionBlock title="Cards">
                <div className="grid md:grid-cols-3 gap-4">
                  <JCard>
                    <JCardHeader>
                      <JCardTitle>Card Padrão</JCardTitle>
                    </JCardHeader>
                    <JCardContent>
                      <p className="text-sm text-textSecondary">Conteúdo do card.</p>
                    </JCardContent>
                  </JCard>
                  <GlassCard>
                    <h3 className="font-semibold text-textPrimary">Glass Card</h3>
                    <p className="text-sm text-textSecondary mt-1">Com efeito de vidro.</p>
                  </GlassCard>
                  <GlassCard glow glowColor="purple">
                    <h3 className="font-semibold text-textPrimary">Com Glow</h3>
                    <p className="text-sm text-textSecondary mt-1">Efeito de brilho.</p>
                  </GlassCard>
                </div>
              </SectionBlock>

              <SectionBlock title="Banners">
                <GlassBanner
                  icon={Sparkles}
                  title="Banner de Exemplo"
                  subtitle="Configure banners como este em qualquer página"
                  action={<JButton size="sm">Ação</JButton>}
                />
              </SectionBlock>
            </div>
          </TabsContent>
        </Tabs>

        {/* Component Editor Dialog */}
        <Dialog open={showComponentEditor} onOpenChange={setShowComponentEditor}>
          <DialogContent className="max-w-2xl bg-surface border-borderSubtle max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editingComponent?.id ? 'Editar Componente' : 'Novo Componente'}
              </DialogTitle>
            </DialogHeader>
            
            {editingComponent && (
              <div className="space-y-6 mt-4">
                {/* Basic Info */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Página</Label>
                    <Select
                      value={editingComponent.page_name}
                      onValueChange={(v) => setEditingComponent({...editingComponent, page_name: v})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {AVAILABLE_PAGES.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Seção</Label>
                    <Input
                      value={editingComponent.section_name}
                      onChange={(e) => setEditingComponent({...editingComponent, section_name: e.target.value})}
                      placeholder="hero, features, cta..."
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Tipo de Componente</Label>
                    <Select
                      value={editingComponent.component_type}
                      onValueChange={(v) => setEditingComponent({...editingComponent, component_type: v})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPONENT_TYPES.map(t => (
                          <SelectItem key={t.id} value={t.id}>
                            <div className="flex items-center gap-2">
                              <t.icon className="h-4 w-4" />
                              {t.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Ordem</Label>
                    <Input
                      type="number"
                      value={editingComponent.order || 0}
                      onChange={(e) => setEditingComponent({...editingComponent, order: parseInt(e.target.value) || 0})}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label>Título</Label>
                  <Input
                    value={editingComponent.title || ''}
                    onChange={(e) => setEditingComponent({...editingComponent, title: e.target.value})}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Subtítulo/Descrição</Label>
                  <Textarea
                    value={editingComponent.subtitle || ''}
                    onChange={(e) => setEditingComponent({...editingComponent, subtitle: e.target.value})}
                    className="mt-1"
                    rows={2}
                  />
                </div>

                {/* Media Source */}
                <div className="space-y-4 p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                  <h4 className="font-medium text-textPrimary">Mídia</h4>
                  
                  <div>
                    <Label>Fonte da Mídia</Label>
                    <Select
                      value={editingComponent.media_source || 'url'}
                      onValueChange={(v) => setEditingComponent({...editingComponent, media_source: v})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="url">URL Direta</SelectItem>
                        <SelectItem value="media_library">Biblioteca de Mídia</SelectItem>
                        <SelectItem value="nft_card">NFT Card</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {editingComponent.media_source === 'url' && (
                    <div>
                      <Label>URL da Mídia</Label>
                      <Input
                        value={editingComponent.media_url || ''}
                        onChange={(e) => setEditingComponent({...editingComponent, media_url: e.target.value})}
                        placeholder="https://..."
                        className="mt-1"
                      />
                    </div>
                  )}

                  {editingComponent.media_source === 'media_library' && (
                    <div>
                      <Label>Arquivo da Biblioteca</Label>
                      <Select
                        value={editingComponent.media_file_id || ''}
                        onValueChange={(v) => setEditingComponent({...editingComponent, media_file_id: v})}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Selecione um arquivo" />
                        </SelectTrigger>
                        <SelectContent>
                          {mediaFiles.map(f => (
                            <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {editingComponent.media_source === 'nft_card' && (
                    <>
                      <div>
                        <Label>NFT Token</Label>
                        <Select
                          value={editingComponent.nft_token_id || ''}
                          onValueChange={(v) => setEditingComponent({...editingComponent, nft_token_id: v})}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Selecione um NFT" />
                          </SelectTrigger>
                          <SelectContent>
                            {nftTokens.map(t => (
                              <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-center justify-between">
                          <Label>Efeitos</Label>
                          <Switch
                            checked={editingComponent.nft_display_config?.show_effects !== false}
                            onCheckedChange={(v) => setEditingComponent({
                              ...editingComponent,
                              nft_display_config: {...editingComponent.nft_display_config, show_effects: v}
                            })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label>Interativo</Label>
                          <Switch
                            checked={editingComponent.nft_display_config?.interactive !== false}
                            onCheckedChange={(v) => setEditingComponent({
                              ...editingComponent,
                              nft_display_config: {...editingComponent.nft_display_config, interactive: v}
                            })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label>Preço</Label>
                          <Switch
                            checked={editingComponent.nft_display_config?.show_price === true}
                            onCheckedChange={(v) => setEditingComponent({
                              ...editingComponent,
                              nft_display_config: {...editingComponent.nft_display_config, show_price: v}
                            })}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label>Certificado</Label>
                          <Switch
                            checked={editingComponent.nft_display_config?.show_certificate === true}
                            onCheckedChange={(v) => setEditingComponent({
                              ...editingComponent,
                              nft_display_config: {...editingComponent.nft_display_config, show_certificate: v}
                            })}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Style */}
                <div className="space-y-4 p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                  <h4 className="font-medium text-textPrimary">Estilo</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <Label>Glow</Label>
                      <Switch
                        checked={editingComponent.style_config?.glow === true}
                        onCheckedChange={(v) => setEditingComponent({
                          ...editingComponent,
                          style_config: {...editingComponent.style_config, glow: v}
                        })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Classe CSS Customizada</Label>
                    <Input
                      value={editingComponent.style_config?.custom_class || ''}
                      onChange={(e) => setEditingComponent({
                        ...editingComponent,
                        style_config: {...editingComponent.style_config, custom_class: e.target.value}
                      })}
                      placeholder="my-custom-class"
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Visibility */}
                <div className="space-y-4 p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                  <h4 className="font-medium text-textPrimary">Visibilidade</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="flex items-center justify-between">
                      <Label>Ativo</Label>
                      <Switch
                        checked={editingComponent.visibility?.is_active !== false}
                        onCheckedChange={(v) => setEditingComponent({
                          ...editingComponent,
                          visibility: {...editingComponent.visibility, is_active: v}
                        })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Mobile</Label>
                      <Switch
                        checked={editingComponent.visibility?.show_on_mobile !== false}
                        onCheckedChange={(v) => setEditingComponent({
                          ...editingComponent,
                          visibility: {...editingComponent.visibility, show_on_mobile: v}
                        })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Desktop</Label>
                      <Switch
                        checked={editingComponent.visibility?.show_on_desktop !== false}
                        onCheckedChange={(v) => setEditingComponent({
                          ...editingComponent,
                          visibility: {...editingComponent.visibility, show_on_desktop: v}
                        })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="mt-6">
              <JButton variant="ghost" onClick={() => setShowComponentEditor(false)}>
                Cancelar
              </JButton>
              <JButton 
                glow 
                onClick={() => saveComponentMutation.mutate(editingComponent)}
                disabled={saveComponentMutation.isPending}
              >
                {saveComponentMutation.isPending ? 'Salvando...' : 'Salvar Componente'}
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirmation Dialog */}
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent className="bg-surface border-borderSubtle">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Implementar Design System</DialogTitle>
            </DialogHeader>
            <p className="text-textSecondary">
              Isso irá aplicar todas as alterações de design em <strong>toda a plataforma</strong> imediatamente. 
              Todos os usuários verão as mudanças.
            </p>
            <DialogFooter className="mt-4">
              <JButton variant="ghost" onClick={() => setShowConfirmDialog(false)}>
                Cancelar
              </JButton>
              <JButton glow onClick={confirmSaveTokens} disabled={saveTokensMutation.isPending}>
                <Check className="h-4 w-4 mr-2" />
                Confirmar Implementação
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageShell>
    </RoleGuard>
  );
};

export default AdminDesignSystem;