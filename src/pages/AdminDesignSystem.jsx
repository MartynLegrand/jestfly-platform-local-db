import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Palette, Type, Box, Sparkles, MousePointer, Layers, Circle, Square, Zap, Save,
  Check, RefreshCw, Eye, EyeOff, Copy, Download, Upload, Settings, Layout,
  Minus, Plus, RotateCcw, Wand2, Grid3X3, AlignLeft, ArrowRight, Bell,
  User, Heart, Star, Calendar, Mail, Search, Filter, MoreHorizontal, Menu,
  ChevronDown, ChevronRight, X, AlertCircle, Info, CheckCircle, XCircle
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { defaultTokens, useDesignTokens } from "@/components/design/DesignTokensProvider";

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
  const [activeTab, setActiveTab] = useState("overview");
  const [previewMode, setPreviewMode] = useState(true);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  
  // Local state for editing
  const [localTokens, setLocalTokens] = useState(defaultTokens);
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch saved tokens
  const { data: savedTokensData = [], isLoading } = useQuery({
    queryKey: ['design-tokens-admin'],
    queryFn: () => base44.entities.DesignTokens.filter({ config_key: 'main' }),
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

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (tokens) => {
      if (savedTokens?.id) {
        return base44.entities.DesignTokens.update(savedTokens.id, {
          ...tokens,
          config_key: 'main',
          is_active: true
        });
      }
      return base44.entities.DesignTokens.create({
        ...tokens,
        config_key: 'main',
        is_active: true
      });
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

  const handleSave = () => {
    setShowConfirmDialog(true);
  };

  const confirmSave = () => {
    saveMutation.mutate(localTokens);
    setShowConfirmDialog(false);
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <PageShell
        title="Design System"
        subtitle="Sistema de design unificado - Todas as alterações são aplicadas em tempo real"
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
              onClick={handleSave}
              disabled={!hasChanges || saveMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              {saveMutation.isPending ? 'Salvando...' : 'Implementar'}
            </JButton>
          </div>
        }
      >
        {/* Status Banner */}
        {hasChanges && (
          <GlassBanner
            icon={AlertCircle}
            title="Alterações não salvas"
            subtitle="Clique em 'Implementar' para aplicar as mudanças em toda a plataforma"
            gradient="from-amber-500/20 via-orange-500/10 to-transparent"
            iconColor="text-amber-400"
            iconBg="bg-amber-500/20"
            compact
            className="mb-6"
          />
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-surface border border-borderSubtle mb-6">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="colors">Cores</TabsTrigger>
            <TabsTrigger value="typography">Tipografia</TabsTrigger>
            <TabsTrigger value="spacing">Espaçamento</TabsTrigger>
            <TabsTrigger value="components">Componentes</TabsTrigger>
            <TabsTrigger value="effects">Efeitos</TabsTrigger>
          </TabsList>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview">
            {/* All Components Showcase */}
            <div className="space-y-8">
              
              {/* Buttons Section */}
              <SectionBlock title="Botões" description="Variantes e tamanhos de botões">
                <JCard className="p-6">
                  <h4 className="text-sm font-medium text-textSecondary mb-4">Variantes</h4>
                  <div className="flex flex-wrap gap-3 mb-6">
                    <JButton>Default</JButton>
                    <JButton glow>Com Glow</JButton>
                    <JButton variant="secondary">Secondary</JButton>
                    <JButton variant="outline">Outline</JButton>
                    <JButton variant="ghost">Ghost</JButton>
                    <JButton variant="success">Success</JButton>
                    <JButton variant="danger">Danger</JButton>
                  </div>
                  <h4 className="text-sm font-medium text-textSecondary mb-4">Tamanhos</h4>
                  <div className="flex flex-wrap items-center gap-3 mb-6">
                    <JButton size="sm">Pequeno</JButton>
                    <JButton size="default">Padrão</JButton>
                    <JButton size="lg">Grande</JButton>
                    <JButton size="icon"><Star className="h-4 w-4" /></JButton>
                  </div>
                  <h4 className="text-sm font-medium text-textSecondary mb-4">Com Ícones</h4>
                  <div className="flex flex-wrap gap-3">
                    <JButton><Plus className="h-4 w-4 mr-2" />Adicionar</JButton>
                    <JButton variant="secondary"><Download className="h-4 w-4 mr-2" />Download</JButton>
                    <JButton variant="outline">Próximo<ArrowRight className="h-4 w-4 ml-2" /></JButton>
                  </div>
                </JCard>
              </SectionBlock>

              {/* Badges Section */}
              <SectionBlock title="Badges" description="Tags e labels de status">
                <JCard className="p-6">
                  <h4 className="text-sm font-medium text-textSecondary mb-4">Variantes</h4>
                  <div className="flex flex-wrap gap-3 mb-6">
                    <JBadge>Default</JBadge>
                    <JBadge variant="secondary">Secondary</JBadge>
                    <JBadge variant="success"><CheckCircle className="h-3 w-3 mr-1" />Success</JBadge>
                    <JBadge variant="warning"><AlertCircle className="h-3 w-3 mr-1" />Warning</JBadge>
                    <JBadge variant="danger"><XCircle className="h-3 w-3 mr-1" />Danger</JBadge>
                    <JBadge variant="info"><Info className="h-3 w-3 mr-1" />Info</JBadge>
                    <JBadge variant="outline">Outline</JBadge>
                  </div>
                  <h4 className="text-sm font-medium text-textSecondary mb-4">Tamanhos</h4>
                  <div className="flex flex-wrap items-center gap-3">
                    <JBadge size="sm">Pequeno</JBadge>
                    <JBadge size="default">Padrão</JBadge>
                    <JBadge size="lg">Grande</JBadge>
                  </div>
                </JCard>
              </SectionBlock>

              {/* Inputs Section */}
              <SectionBlock title="Inputs" description="Campos de formulário">
                <JCard className="p-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <JInput placeholder="Input padrão" />
                    <JInput label="Com Label" placeholder="Digite aqui..." />
                    <JInput icon={Search} placeholder="Com ícone" />
                    <JInput icon={Mail} label="Email" placeholder="seu@email.com" />
                    <JInput error="Este campo tem erro" placeholder="Com erro" />
                    <JInput label="Desabilitado" placeholder="Não editável" disabled />
                  </div>
                </JCard>
              </SectionBlock>

              {/* Cards Section */}
              <SectionBlock title="Cards" description="Containers e painéis">
                <div className="grid md:grid-cols-3 gap-4">
                  <JCard>
                    <JCardHeader>
                      <JCardTitle>Card Padrão</JCardTitle>
                      <JCardDescription>Descrição do card</JCardDescription>
                    </JCardHeader>
                    <JCardContent>
                      <p className="text-sm text-textSecondary">Conteúdo do card aqui.</p>
                    </JCardContent>
                    <JCardFooter>
                      <JButton size="sm" variant="ghost">Ação</JButton>
                    </JCardFooter>
                  </JCard>

                  <JCard variant="elevated">
                    <JCardHeader>
                      <JCardTitle>Card Elevado</JCardTitle>
                      <JCardDescription>Com sombra</JCardDescription>
                    </JCardHeader>
                    <JCardContent>
                      <p className="text-sm text-textSecondary">Card com elevação.</p>
                    </JCardContent>
                  </JCard>

                  <JCard variant="glass">
                    <JCardHeader>
                      <JCardTitle>Card Glass</JCardTitle>
                      <JCardDescription>Efeito fosco</JCardDescription>
                    </JCardHeader>
                    <JCardContent>
                      <p className="text-sm text-textSecondary">Glassmorphism.</p>
                    </JCardContent>
                  </JCard>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <GlassCard>
                    <h3 className="font-semibold text-textPrimary mb-2">Glass Card Premium</h3>
                    <p className="text-sm text-textSecondary">Card com efeito de vidro fosco e textura de pontos.</p>
                  </GlassCard>
                  
                  <GlassCard glow glowColor="purple">
                    <h3 className="font-semibold text-textPrimary mb-2">Com Glow</h3>
                    <p className="text-sm text-textSecondary">Card com efeito de brilho no hover.</p>
                  </GlassCard>
                </div>
              </SectionBlock>

              {/* Stat Cards */}
              <SectionBlock title="Stat Cards" description="Cards de métricas">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard title="Usuários" value="15,234" icon={User} change="+12%" changeType="positive" />
                  <StatCard title="Receita" value="$125K" icon={Zap} change="-5%" changeType="negative" />
                  <StatCard title="Ativos" value="2,847" icon={Circle} />
                  <StatCard title="Crescimento" value="18%" icon={Layers} change="+3%" changeType="positive" />
                </div>
              </SectionBlock>

              {/* Banners */}
              <SectionBlock title="Banners" description="Banners informativos">
                <div className="space-y-4">
                  <GlassBanner
                    icon={Sparkles}
                    title="Banner de Destaque"
                    subtitle="Use para destacar informações importantes ou CTAs"
                    action={<JButton size="sm">Ação</JButton>}
                  />
                  <GlassBanner
                    icon={CheckCircle}
                    title="Sucesso!"
                    subtitle="Operação realizada com sucesso"
                    gradient="from-emerald-500/20 via-green-500/10 to-transparent"
                    iconColor="text-emerald-400"
                    iconBg="bg-emerald-500/20"
                    compact
                  />
                  <GlassBanner
                    icon={AlertCircle}
                    title="Atenção"
                    subtitle="Algo precisa da sua atenção"
                    gradient="from-amber-500/20 via-orange-500/10 to-transparent"
                    iconColor="text-amber-400"
                    iconBg="bg-amber-500/20"
                    compact
                  />
                </div>
              </SectionBlock>

              {/* Avatars */}
              <SectionBlock title="Avatars" description="Imagens de perfil">
                <JCard className="p-6">
                  <div className="flex flex-wrap items-end gap-4 mb-6">
                    <JAvatar fallback="JD" size="sm" />
                    <JAvatar fallback="JS" size="default" />
                    <JAvatar fallback="AM" size="lg" />
                    <JAvatar fallback="LS" size="xl" status="online" />
                    <JAvatar 
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80" 
                      fallback="User"
                      size="lg"
                      status="online"
                    />
                    <JAvatar 
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80" 
                      fallback="User"
                      size="lg"
                      status="busy"
                    />
                  </div>
                  <h4 className="text-sm font-medium text-textSecondary mb-3">Status</h4>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span className="text-sm text-textSecondary">Online</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-sm text-textSecondary">Ocupado</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span className="text-sm text-textSecondary">Ausente</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-gray-400" />
                      <span className="text-sm text-textSecondary">Offline</span>
                    </div>
                  </div>
                </JCard>
              </SectionBlock>

              {/* Progress & Loading */}
              <SectionBlock title="Progress & Loading" description="Indicadores de progresso">
                <JCard className="p-6 space-y-6">
                  <div>
                    <p className="text-sm text-textSecondary mb-2">Progress Bar</p>
                    <Progress value={65} className="h-2" />
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary mb-2">Progress Steps</p>
                    <div className="flex gap-2">
                      {[1,2,3,4,5].map(i => (
                        <div 
                          key={i}
                          className={cn(
                            "h-2 flex-1 rounded-full",
                            i <= 3 ? "bg-primary" : "bg-surface"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-textSecondary">Spinner</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {[0,1,2].map(i => (
                          <div 
                            key={i}
                            className="w-2 h-2 rounded-full bg-primary animate-bounce"
                            style={{ animationDelay: `${i * 0.1}s` }}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-textSecondary">Loading dots</span>
                    </div>
                  </div>
                </JCard>
              </SectionBlock>

              {/* Empty States */}
              <SectionBlock title="Empty States" description="Estados vazios">
                <div className="grid md:grid-cols-2 gap-4">
                  <EmptyState
                    icon="inbox"
                    title="Nenhum item encontrado"
                    message="Adicione seu primeiro item para começar"
                  />
                  <EmptyState
                    icon="search"
                    title="Sem resultados"
                    message="Tente uma busca diferente"
                  />
                </div>
              </SectionBlock>

              {/* Backgrounds */}
              <SectionBlock title="Backgrounds" description="Efeitos de fundo">
                <div className="grid md:grid-cols-2 gap-4">
                  <DottedGlowBackground className="rounded-xl border border-borderSubtle p-8 min-h-[200px]">
                    <h3 className="text-lg font-semibold text-textPrimary mb-2">Dotted Glow</h3>
                    <p className="text-sm text-textSecondary">Padrão de pontos com efeito de brilho.</p>
                  </DottedGlowBackground>
                  <div className="relative rounded-xl border border-borderSubtle p-8 min-h-[200px] overflow-hidden bg-surface">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-purple-500/10 to-pink-500/10" />
                    <div className="relative z-10">
                      <h3 className="text-lg font-semibold text-textPrimary mb-2">Gradient</h3>
                      <p className="text-sm text-textSecondary">Gradiente suave para profundidade.</p>
                    </div>
                  </div>
                </div>
              </SectionBlock>

              {/* Animations */}
              <SectionBlock title="Animações" description="Efeitos de movimento">
                <JCard className="p-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div className="text-center">
                      <SlideUp>
                        <div className="w-16 h-16 rounded-xl bg-primary/20 mx-auto mb-2 flex items-center justify-center">
                          <ArrowRight className="h-6 w-6 text-primary" />
                        </div>
                      </SlideUp>
                      <p className="text-sm text-textSecondary">Slide Up</p>
                    </div>
                    <div className="text-center">
                      <SlideInLeft>
                        <div className="w-16 h-16 rounded-xl bg-purple-500/20 mx-auto mb-2 flex items-center justify-center">
                          <ArrowRight className="h-6 w-6 text-purple-400" />
                        </div>
                      </SlideInLeft>
                      <p className="text-sm text-textSecondary">Slide Left</p>
                    </div>
                    <div className="text-center">
                      <FloatLoop>
                        <div className="w-16 h-16 rounded-xl bg-emerald-500/20 mx-auto mb-2 flex items-center justify-center">
                          <Star className="h-6 w-6 text-emerald-400" />
                        </div>
                      </FloatLoop>
                      <p className="text-sm text-textSecondary">Float Loop</p>
                    </div>
                    <div className="text-center">
                      <GlowPulse>
                        <div className="w-16 h-16 rounded-xl bg-primary mx-auto mb-2 flex items-center justify-center">
                          <Sparkles className="h-6 w-6 text-white" />
                        </div>
                      </GlowPulse>
                      <p className="text-sm text-textSecondary">Glow Pulse</p>
                    </div>
                  </div>
                </JCard>
              </SectionBlock>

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
                    label="Background Alt" 
                    value={localTokens.colors?.backgroundAlt || defaultTokens.colors.backgroundAlt}
                    onChange={(v) => handleColorChange('colors', 'backgroundAlt', v)}
                  />
                  <ColorPicker 
                    label="Surface" 
                    value={localTokens.colors?.surface || defaultTokens.colors.surface}
                    onChange={(v) => handleColorChange('colors', 'surface', v)}
                  />
                  <ColorPicker 
                    label="Surface Alt" 
                    value={localTokens.colors?.surfaceAlt || defaultTokens.colors.surfaceAlt}
                    onChange={(v) => handleColorChange('colors', 'surfaceAlt', v)}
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
                  <ColorPicker 
                    label="Info" 
                    value={localTokens.colors?.accentInfo || defaultTokens.colors.accentInfo}
                    onChange={(v) => handleColorChange('colors', 'accentInfo', v)}
                  />
                </div>
              </JCard>
            </div>

            {/* Color Palette Preview */}
            <SectionBlock title="Paleta Visual" className="mt-8">
              <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                {Object.entries(localTokens.colors || {}).map(([name, color]) => (
                  <div key={name} className="text-center">
                    <div 
                      className="aspect-square rounded-lg border border-borderSubtle mb-1"
                      style={{ backgroundColor: color }}
                    />
                    <p className="text-[10px] text-textSecondary truncate">{name}</p>
                  </div>
                ))}
              </div>
            </SectionBlock>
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
                  {['fontSizeXs', 'fontSizeSm', 'fontSizeBase', 'fontSizeLg', 'fontSizeXl', 'fontSize2xl', 'fontSize3xl'].map(key => (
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

            {/* Typography Preview */}
            <SectionBlock title="Preview de Tipografia" className="mt-8">
              <JCard className="p-6 space-y-6">
                <div>
                  <p className="text-xs text-textSecondary mb-1">Display (5xl)</p>
                  <p className="text-5xl font-bold text-textPrimary">Jestfly Platform</p>
                </div>
                <div>
                  <p className="text-xs text-textSecondary mb-1">Heading 1 (3xl)</p>
                  <h1 className="text-3xl font-bold text-textPrimary">Título da Página</h1>
                </div>
                <div>
                  <p className="text-xs text-textSecondary mb-1">Heading 2 (2xl)</p>
                  <h2 className="text-2xl font-semibold text-textPrimary">Título de Seção</h2>
                </div>
                <div>
                  <p className="text-xs text-textSecondary mb-1">Heading 3 (lg)</p>
                  <h3 className="text-lg font-semibold text-textPrimary">Título de Card</h3>
                </div>
                <div>
                  <p className="text-xs text-textSecondary mb-1">Body (base)</p>
                  <p className="text-textPrimary">Texto regular para conteúdo e descrições.</p>
                </div>
                <div>
                  <p className="text-xs text-textSecondary mb-1">Small (sm)</p>
                  <p className="text-sm text-textSecondary">Texto secundário, labels e metadados.</p>
                </div>
                <div>
                  <p className="text-xs text-textSecondary mb-1">Extra Small (xs)</p>
                  <p className="text-xs text-textSecondary">Micro texto para legendas.</p>
                </div>
              </JCard>
            </SectionBlock>
          </TabsContent>

          {/* SPACING TAB */}
          <TabsContent value="spacing">
            <div className="grid md:grid-cols-2 gap-6">
              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Border Radius</h3>
                <div className="space-y-3">
                  {['borderRadiusSm', 'borderRadius', 'borderRadiusLg', 'borderRadiusFull'].map(key => (
                    <TokenInput
                      key={key}
                      label={key.replace('borderRadius', '').replace(/([A-Z])/g, ' $1').trim() || 'Default'}
                      value={localTokens.spacing?.[key]}
                      onChange={(v) => handleColorChange('spacing', key, v)}
                    />
                  ))}
                </div>
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Spacing</h3>
                <div className="space-y-3">
                  {['spacingXs', 'spacingSm', 'spacingMd', 'spacingLg', 'spacingXl'].map(key => (
                    <TokenInput
                      key={key}
                      label={key.replace('spacing', '').toUpperCase()}
                      value={localTokens.spacing?.[key]}
                      onChange={(v) => handleColorChange('spacing', key, v)}
                    />
                  ))}
                </div>
              </JCard>
            </div>

            {/* Spacing Preview */}
            <SectionBlock title="Preview de Border Radius" className="mt-8">
              <JCard className="p-6">
                <div className="flex flex-wrap gap-6">
                  {[
                    { label: 'SM', value: localTokens.spacing?.borderRadiusSm || '8px' },
                    { label: 'Default', value: localTokens.spacing?.borderRadius || '12px' },
                    { label: 'LG', value: localTokens.spacing?.borderRadiusLg || '16px' },
                    { label: 'Full', value: localTokens.spacing?.borderRadiusFull || '9999px' },
                  ].map(item => (
                    <div key={item.label} className="text-center">
                      <div 
                        className="w-20 h-20 bg-primary/20 border-2 border-primary mb-2"
                        style={{ borderRadius: item.value }}
                      />
                      <p className="text-sm text-textSecondary">{item.label}</p>
                      <p className="text-xs text-textSecondary">{item.value}</p>
                    </div>
                  ))}
                </div>
              </JCard>
            </SectionBlock>
          </TabsContent>

          {/* COMPONENTS TAB */}
          <TabsContent value="components">
            <div className="grid md:grid-cols-2 gap-6">
              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Border Radius por Componente</h3>
                <div className="space-y-3">
                  <TokenInput
                    label="Buttons"
                    value={localTokens.components?.buttonBorderRadius}
                    onChange={(v) => handleColorChange('components', 'buttonBorderRadius', v)}
                  />
                  <TokenInput
                    label="Cards"
                    value={localTokens.components?.cardBorderRadius}
                    onChange={(v) => handleColorChange('components', 'cardBorderRadius', v)}
                  />
                  <TokenInput
                    label="Inputs"
                    value={localTokens.components?.inputBorderRadius}
                    onChange={(v) => handleColorChange('components', 'inputBorderRadius', v)}
                  />
                  <TokenInput
                    label="Badges"
                    value={localTokens.components?.badgeBorderRadius}
                    onChange={(v) => handleColorChange('components', 'badgeBorderRadius', v)}
                  />
                  <TokenInput
                    label="Avatars"
                    value={localTokens.components?.avatarBorderRadius}
                    onChange={(v) => handleColorChange('components', 'avatarBorderRadius', v)}
                  />
                </div>
              </JCard>

              <JCard className="p-6">
                <h3 className="font-semibold text-textPrimary mb-4">Preview</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-textSecondary mb-2">Button</p>
                    <button 
                      className="px-4 py-2 bg-primary text-white"
                      style={{ borderRadius: localTokens.components?.buttonBorderRadius }}
                    >
                      Botão
                    </button>
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary mb-2">Card</p>
                    <div 
                      className="p-4 bg-surface border border-borderSubtle"
                      style={{ borderRadius: localTokens.components?.cardBorderRadius }}
                    >
                      Card Content
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary mb-2">Input</p>
                    <input 
                      className="px-3 py-2 bg-surface border border-borderSubtle text-textPrimary w-full"
                      style={{ borderRadius: localTokens.components?.inputBorderRadius }}
                      placeholder="Input"
                    />
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary mb-2">Badge</p>
                    <span 
                      className="px-2 py-1 bg-primary/20 text-primary text-sm"
                      style={{ borderRadius: localTokens.components?.badgeBorderRadius }}
                    >
                      Badge
                    </span>
                  </div>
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
                      Glass Opacity: {(localTokens.effects?.glassOpacity || 0.05) * 100}%
                    </label>
                    <Slider
                      value={[(localTokens.effects?.glassOpacity || 0.05) * 100]}
                      onValueChange={([v]) => handleColorChange('effects', 'glassOpacity', v / 100)}
                      max={30}
                      step={1}
                    />
                  </div>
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
                  <TokenInput
                    label="Slow"
                    value={localTokens.effects?.transitionSlow}
                    onChange={(v) => handleColorChange('effects', 'transitionSlow', v)}
                  />
                </div>
              </JCard>
            </div>

            {/* Effects Preview */}
            <SectionBlock title="Preview de Efeitos" className="mt-8">
              <div className="grid md:grid-cols-3 gap-4">
                <div 
                  className="p-6 rounded-xl border border-white/10"
                  style={{
                    backdropFilter: `blur(${localTokens.effects?.glassBlur || '12px'})`,
                    backgroundColor: `rgba(255,255,255,${localTokens.effects?.glassOpacity || 0.05})`
                  }}
                >
                  <h4 className="font-medium text-textPrimary mb-2">Glass Effect</h4>
                  <p className="text-sm text-textSecondary">Blur + opacity aplicados</p>
                </div>
                <div 
                  className="p-6 rounded-xl bg-surface border border-borderSubtle"
                  style={{
                    boxShadow: `0 0 30px rgba(79, 70, 229, ${localTokens.effects?.glowIntensity || 0.3})`
                  }}
                >
                  <h4 className="font-medium text-textPrimary mb-2">Glow Effect</h4>
                  <p className="text-sm text-textSecondary">Intensidade do brilho</p>
                </div>
                <div className="p-6 rounded-xl bg-surface border border-borderSubtle group">
                  <h4 
                    className="font-medium text-textPrimary mb-2 group-hover:text-primary"
                    style={{ transition: `color ${localTokens.effects?.transitionNormal || '300ms'}` }}
                  >
                    Hover Transition
                  </h4>
                  <p className="text-sm text-textSecondary">Passe o mouse para ver</p>
                </div>
              </div>
            </SectionBlock>
          </TabsContent>
        </Tabs>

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
              <JButton glow onClick={confirmSave} disabled={saveMutation.isPending}>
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