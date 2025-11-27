import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { 
  Check, X, Eye, Plus, Edit2, Trash2, Shield, 
  ChevronDown, ChevronRight, Info
} from "lucide-react";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Definição completa de todas as roles
const ROLES = [
  { id: "fan", label: "Fan", color: "bg-blue-500", description: "Usuário padrão que consome conteúdo" },
  { id: "artist_unofficial", label: "Artista (não oficial)", color: "bg-purple-500", description: "Artista aguardando verificação" },
  { id: "artist_official", label: "Artista Oficial", color: "bg-emerald-500", description: "Artista verificado com acesso completo" },
  { id: "staff", label: "Staff", color: "bg-amber-500", description: "Membro da equipe com acesso moderado" },
  { id: "operator", label: "Operator", color: "bg-orange-500", description: "Operador com acesso avançado" },
  { id: "sysadmin", label: "Sysadmin", color: "bg-red-500", description: "Administrador com acesso total" },
];

// Categorias e módulos com descrições
const MODULE_CATEGORIES = [
  {
    category: "Dashboard & Overview",
    icon: "Home",
    modules: [
      { id: "fan_dashboard", name: "Fan Dashboard", description: "Painel principal para fãs" },
      { id: "artist_dashboard", name: "Artist Dashboard", description: "Painel principal para artistas" },
      { id: "staff_dashboard", name: "Staff Dashboard", description: "Painel para equipe" },
      { id: "admin_dashboard", name: "Admin Dashboard", description: "Painel administrativo completo" },
    ]
  },
  {
    category: "Community & Social",
    icon: "Users",
    modules: [
      { id: "community_view", name: "Ver Comunidade", description: "Visualizar posts e interações" },
      { id: "community_post", name: "Criar Posts", description: "Publicar na comunidade" },
      { id: "community_moderate", name: "Moderar Comunidade", description: "Editar/remover posts de outros" },
    ]
  },
  {
    category: "Store & Economy",
    icon: "Store",
    modules: [
      { id: "store_browse", name: "Ver Loja", description: "Navegar produtos" },
      { id: "store_purchase", name: "Comprar", description: "Efetuar compras" },
      { id: "store_sell", name: "Vender Itens", description: "Listar produtos para venda" },
      { id: "store_manage", name: "Gerenciar Loja", description: "Configurar loja completa" },
    ]
  },
  {
    category: "NFTs & JestTokens",
    icon: "Sparkles",
    modules: [
      { id: "nft_view", name: "Ver NFTs", description: "Visualizar coleção" },
      { id: "nft_collect", name: "Colecionar NFTs", description: "Comprar/receber NFTs" },
      { id: "nft_create", name: "Criar NFTs", description: "Mintar novos tokens" },
      { id: "nft_lab", name: "NFT Lab", description: "Ferramentas avançadas de criação" },
      { id: "nft_manage", name: "Gerenciar NFTs", description: "Editar/queimar tokens" },
      { id: "nft_staking", name: "Staking", description: "Fazer stake de NFTs" },
    ]
  },
  {
    category: "Airdrops & Rewards",
    icon: "Gift",
    modules: [
      { id: "airdrop_claim", name: "Resgatar Airdrops", description: "Participar de campanhas" },
      { id: "airdrop_create", name: "Criar Airdrops", description: "Lançar campanhas" },
      { id: "airdrop_manage", name: "Gerenciar Airdrops", description: "Editar todas campanhas" },
    ]
  },
  {
    category: "Wallet & Transactions",
    icon: "Wallet",
    modules: [
      { id: "wallet_view", name: "Ver Carteira", description: "Visualizar saldo" },
      { id: "wallet_transfer", name: "Transferir", description: "Enviar JestCoins" },
      { id: "wallet_admin", name: "Admin Carteiras", description: "Gerenciar todas carteiras" },
    ]
  },
  {
    category: "Bookings",
    icon: "Calendar",
    modules: [
      { id: "booking_request", name: "Solicitar Booking", description: "Agendar com artistas" },
      { id: "booking_receive", name: "Receber Bookings", description: "Aceitar agendamentos" },
      { id: "booking_manage", name: "Gerenciar Bookings", description: "Editar todos agendamentos" },
    ]
  },
  {
    category: "Planner & Tools",
    icon: "Layers",
    modules: [
      { id: "planner_personal", name: "Planner Pessoal", description: "Notas e fluxos pessoais" },
      { id: "planner_collaborate", name: "Planner Colaborativo", description: "Compartilhar fluxos" },
      { id: "planner_templates", name: "Templates", description: "Criar templates de fluxo" },
      { id: "planner_execute", name: "Executar Fluxos", description: "Rodar automações" },
    ]
  },
  {
    category: "Gamification",
    icon: "Trophy",
    modules: [
      { id: "gamification_participate", name: "Participar", description: "Completar missões/desafios" },
      { id: "gamification_leaderboard", name: "Ver Ranking", description: "Acessar leaderboard" },
      { id: "gamification_create", name: "Criar Desafios", description: "Criar missões e challenges" },
      { id: "gamification_manage", name: "Gerenciar", description: "Editar sistema de gamificação" },
    ]
  },
  {
    category: "Media & Content",
    icon: "Image",
    modules: [
      { id: "media_upload", name: "Upload Mídia", description: "Enviar arquivos" },
      { id: "media_library", name: "Biblioteca Pessoal", description: "Gerenciar próprios arquivos" },
      { id: "media_manage", name: "Gerenciar Mídia", description: "Acessar toda biblioteca" },
      { id: "radio_listen", name: "Ouvir Rádio", description: "Acessar Jestfly Radio" },
      { id: "radio_manage", name: "Gerenciar Rádio", description: "Configurar playlists" },
    ]
  },
  {
    category: "Profile & Settings",
    icon: "User",
    modules: [
      { id: "profile_view", name: "Ver Perfil", description: "Visualizar próprio perfil" },
      { id: "profile_edit", name: "Editar Perfil", description: "Modificar próprio perfil" },
      { id: "profile_public", name: "Perfil Público", description: "Página pública do perfil" },
      { id: "presskit_create", name: "Criar Press Kit", description: "Montar kit de imprensa" },
    ]
  },
  {
    category: "User Management",
    icon: "Shield",
    modules: [
      { id: "users_view", name: "Ver Usuários", description: "Listar usuários" },
      { id: "users_edit", name: "Editar Usuários", description: "Modificar dados de usuários" },
      { id: "users_roles", name: "Gerenciar Roles", description: "Alterar permissões" },
      { id: "users_ban", name: "Banir Usuários", description: "Suspender contas" },
      { id: "artist_verify", name: "Verificar Artistas", description: "Aprovar artistas oficiais" },
    ]
  },
  {
    category: "Platform Config",
    icon: "Settings",
    modules: [
      { id: "config_modules", name: "Módulos", description: "Ativar/desativar funcionalidades" },
      { id: "config_navigation", name: "Navegação", description: "Configurar menus" },
      { id: "config_theme", name: "Tema & Brand", description: "Personalizar aparência" },
      { id: "config_integrations", name: "Integrações", description: "APIs externas" },
    ]
  },
  {
    category: "Analytics & Audit",
    icon: "BarChart3",
    modules: [
      { id: "analytics_personal", name: "Analytics Pessoal", description: "Próprias métricas" },
      { id: "analytics_platform", name: "Analytics Plataforma", description: "Métricas globais" },
      { id: "audit_view", name: "Ver Audit Log", description: "Histórico de ações" },
      { id: "audit_export", name: "Exportar Dados", description: "Download de relatórios" },
    ]
  },
  {
    category: "Dev Tools",
    icon: "Terminal",
    modules: [
      { id: "dev_changelog", name: "Changelog", description: "Ver atualizações do sistema" },
      { id: "dev_roadmap", name: "Roadmap", description: "Plano de desenvolvimento" },
      { id: "dev_brain", name: "JestBrain AI", description: "Configurar IA da plataforma" },
      { id: "dev_design_system", name: "Design System", description: "Componentes e tokens" },
    ]
  },
];

// Permissões padrão por role
const DEFAULT_PERMISSIONS = {
  fan: {
    fan_dashboard: { view: true },
    community_view: { view: true },
    community_post: { view: true, create: true },
    store_browse: { view: true },
    store_purchase: { view: true, create: true },
    nft_view: { view: true },
    nft_collect: { view: true, create: true },
    nft_staking: { view: true, create: true },
    airdrop_claim: { view: true, create: true },
    wallet_view: { view: true },
    wallet_transfer: { view: true, create: true },
    booking_request: { view: true, create: true },
    gamification_participate: { view: true, create: true },
    gamification_leaderboard: { view: true },
    media_upload: { view: true, create: true },
    media_library: { view: true, edit: true, delete: true },
    radio_listen: { view: true },
    profile_view: { view: true },
    profile_edit: { view: true, edit: true },
    profile_public: { view: true },
    analytics_personal: { view: true },
  },
  artist_unofficial: {
    // Herda tudo de fan + extras limitados
    fan_dashboard: { view: true },
    community_view: { view: true },
    community_post: { view: true, create: true },
    store_browse: { view: true },
    store_purchase: { view: true, create: true },
    nft_view: { view: true },
    nft_collect: { view: true, create: true },
    nft_staking: { view: true, create: true },
    airdrop_claim: { view: true, create: true },
    wallet_view: { view: true },
    wallet_transfer: { view: true, create: true },
    booking_request: { view: true, create: true },
    gamification_participate: { view: true, create: true },
    gamification_leaderboard: { view: true },
    media_upload: { view: true, create: true },
    media_library: { view: true, edit: true, delete: true },
    radio_listen: { view: true },
    profile_view: { view: true },
    profile_edit: { view: true, edit: true },
    profile_public: { view: true },
    analytics_personal: { view: true },
    // Pode ver mas não criar NFTs
    nft_create: { view: true },
  },
  artist_official: {
    // Acesso completo a funcionalidades de artista
    artist_dashboard: { view: true },
    community_view: { view: true },
    community_post: { view: true, create: true, edit: true, delete: true },
    store_browse: { view: true },
    store_purchase: { view: true, create: true },
    store_sell: { view: true, create: true, edit: true, delete: true },
    nft_view: { view: true },
    nft_collect: { view: true, create: true },
    nft_create: { view: true, create: true, edit: true },
    nft_lab: { view: true, create: true, edit: true },
    nft_manage: { view: true, edit: true, delete: true },
    nft_staking: { view: true, create: true },
    airdrop_claim: { view: true, create: true },
    airdrop_create: { view: true, create: true, edit: true, delete: true },
    wallet_view: { view: true },
    wallet_transfer: { view: true, create: true },
    booking_request: { view: true, create: true },
    booking_receive: { view: true, create: true, edit: true },
    planner_personal: { view: true, create: true, edit: true, delete: true },
    planner_collaborate: { view: true, create: true, edit: true },
    planner_templates: { view: true, create: true },
    planner_execute: { view: true, create: true },
    gamification_participate: { view: true, create: true },
    gamification_leaderboard: { view: true },
    media_upload: { view: true, create: true },
    media_library: { view: true, edit: true, delete: true },
    radio_listen: { view: true },
    profile_view: { view: true },
    profile_edit: { view: true, edit: true },
    profile_public: { view: true },
    presskit_create: { view: true, create: true, edit: true },
    analytics_personal: { view: true },
  },
  staff: {
    // Acesso de moderação + dashboard staff
    staff_dashboard: { view: true },
    community_view: { view: true },
    community_post: { view: true, create: true },
    community_moderate: { view: true, edit: true, delete: true },
    store_browse: { view: true },
    store_purchase: { view: true, create: true },
    store_manage: { view: true, edit: true },
    nft_view: { view: true },
    nft_collect: { view: true, create: true },
    nft_manage: { view: true, edit: true },
    nft_staking: { view: true, create: true },
    airdrop_claim: { view: true, create: true },
    airdrop_manage: { view: true, edit: true },
    wallet_view: { view: true },
    wallet_transfer: { view: true, create: true },
    booking_request: { view: true, create: true },
    booking_manage: { view: true, edit: true },
    gamification_participate: { view: true, create: true },
    gamification_leaderboard: { view: true },
    media_upload: { view: true, create: true },
    media_library: { view: true, edit: true, delete: true },
    media_manage: { view: true, edit: true },
    radio_listen: { view: true },
    profile_view: { view: true },
    profile_edit: { view: true, edit: true },
    profile_public: { view: true },
    users_view: { view: true },
    users_edit: { view: true, edit: true },
    artist_verify: { view: true, create: true },
    analytics_personal: { view: true },
    audit_view: { view: true },
    dev_changelog: { view: true },
  },
  operator: {
    // Quase tudo exceto config crítico
    admin_dashboard: { view: true },
    staff_dashboard: { view: true },
    community_view: { view: true },
    community_post: { view: true, create: true, edit: true, delete: true },
    community_moderate: { view: true, edit: true, delete: true, manage: true },
    store_browse: { view: true },
    store_purchase: { view: true, create: true },
    store_sell: { view: true, create: true, edit: true, delete: true },
    store_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_view: { view: true },
    nft_collect: { view: true, create: true },
    nft_create: { view: true, create: true, edit: true },
    nft_lab: { view: true, create: true, edit: true },
    nft_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_staking: { view: true, create: true },
    airdrop_claim: { view: true, create: true },
    airdrop_create: { view: true, create: true, edit: true, delete: true },
    airdrop_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    wallet_view: { view: true },
    wallet_transfer: { view: true, create: true },
    wallet_admin: { view: true, edit: true },
    booking_request: { view: true, create: true },
    booking_receive: { view: true, create: true, edit: true },
    booking_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    planner_personal: { view: true, create: true, edit: true, delete: true },
    planner_collaborate: { view: true, create: true, edit: true },
    planner_templates: { view: true, create: true, edit: true, delete: true },
    planner_execute: { view: true, create: true },
    gamification_participate: { view: true, create: true },
    gamification_leaderboard: { view: true },
    gamification_create: { view: true, create: true, edit: true, delete: true },
    gamification_manage: { view: true, edit: true, manage: true },
    media_upload: { view: true, create: true },
    media_library: { view: true, edit: true, delete: true },
    media_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    radio_listen: { view: true },
    radio_manage: { view: true, create: true, edit: true },
    profile_view: { view: true },
    profile_edit: { view: true, edit: true },
    profile_public: { view: true },
    presskit_create: { view: true, create: true, edit: true },
    users_view: { view: true },
    users_edit: { view: true, edit: true },
    users_roles: { view: true, edit: true },
    users_ban: { view: true, create: true },
    artist_verify: { view: true, create: true, edit: true },
    config_modules: { view: true },
    config_navigation: { view: true, edit: true },
    config_theme: { view: true, edit: true },
    analytics_personal: { view: true },
    analytics_platform: { view: true },
    audit_view: { view: true },
    audit_export: { view: true, create: true },
    dev_changelog: { view: true },
    dev_roadmap: { view: true },
  },
  sysadmin: {
    // ACESSO TOTAL A TUDO
    fan_dashboard: { view: true, create: true, edit: true, delete: true, manage: true },
    artist_dashboard: { view: true, create: true, edit: true, delete: true, manage: true },
    staff_dashboard: { view: true, create: true, edit: true, delete: true, manage: true },
    admin_dashboard: { view: true, create: true, edit: true, delete: true, manage: true },
    community_view: { view: true, create: true, edit: true, delete: true, manage: true },
    community_post: { view: true, create: true, edit: true, delete: true, manage: true },
    community_moderate: { view: true, create: true, edit: true, delete: true, manage: true },
    store_browse: { view: true, create: true, edit: true, delete: true, manage: true },
    store_purchase: { view: true, create: true, edit: true, delete: true, manage: true },
    store_sell: { view: true, create: true, edit: true, delete: true, manage: true },
    store_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_view: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_collect: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_create: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_lab: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    nft_staking: { view: true, create: true, edit: true, delete: true, manage: true },
    airdrop_claim: { view: true, create: true, edit: true, delete: true, manage: true },
    airdrop_create: { view: true, create: true, edit: true, delete: true, manage: true },
    airdrop_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    wallet_view: { view: true, create: true, edit: true, delete: true, manage: true },
    wallet_transfer: { view: true, create: true, edit: true, delete: true, manage: true },
    wallet_admin: { view: true, create: true, edit: true, delete: true, manage: true },
    booking_request: { view: true, create: true, edit: true, delete: true, manage: true },
    booking_receive: { view: true, create: true, edit: true, delete: true, manage: true },
    booking_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    planner_personal: { view: true, create: true, edit: true, delete: true, manage: true },
    planner_collaborate: { view: true, create: true, edit: true, delete: true, manage: true },
    planner_templates: { view: true, create: true, edit: true, delete: true, manage: true },
    planner_execute: { view: true, create: true, edit: true, delete: true, manage: true },
    gamification_participate: { view: true, create: true, edit: true, delete: true, manage: true },
    gamification_leaderboard: { view: true, create: true, edit: true, delete: true, manage: true },
    gamification_create: { view: true, create: true, edit: true, delete: true, manage: true },
    gamification_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    media_upload: { view: true, create: true, edit: true, delete: true, manage: true },
    media_library: { view: true, create: true, edit: true, delete: true, manage: true },
    media_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    radio_listen: { view: true, create: true, edit: true, delete: true, manage: true },
    radio_manage: { view: true, create: true, edit: true, delete: true, manage: true },
    profile_view: { view: true, create: true, edit: true, delete: true, manage: true },
    profile_edit: { view: true, create: true, edit: true, delete: true, manage: true },
    profile_public: { view: true, create: true, edit: true, delete: true, manage: true },
    presskit_create: { view: true, create: true, edit: true, delete: true, manage: true },
    users_view: { view: true, create: true, edit: true, delete: true, manage: true },
    users_edit: { view: true, create: true, edit: true, delete: true, manage: true },
    users_roles: { view: true, create: true, edit: true, delete: true, manage: true },
    users_ban: { view: true, create: true, edit: true, delete: true, manage: true },
    artist_verify: { view: true, create: true, edit: true, delete: true, manage: true },
    config_modules: { view: true, create: true, edit: true, delete: true, manage: true },
    config_navigation: { view: true, create: true, edit: true, delete: true, manage: true },
    config_theme: { view: true, create: true, edit: true, delete: true, manage: true },
    config_integrations: { view: true, create: true, edit: true, delete: true, manage: true },
    analytics_personal: { view: true, create: true, edit: true, delete: true, manage: true },
    analytics_platform: { view: true, create: true, edit: true, delete: true, manage: true },
    audit_view: { view: true, create: true, edit: true, delete: true, manage: true },
    audit_export: { view: true, create: true, edit: true, delete: true, manage: true },
    dev_changelog: { view: true, create: true, edit: true, delete: true, manage: true },
    dev_roadmap: { view: true, create: true, edit: true, delete: true, manage: true },
    dev_brain: { view: true, create: true, edit: true, delete: true, manage: true },
    dev_design_system: { view: true, create: true, edit: true, delete: true, manage: true },
  },
};

const PermissionIcon = ({ granted }) => (
  granted ? (
    <Check className="h-4 w-4 text-emerald-400" />
  ) : (
    <X className="h-4 w-4 text-red-400/50" />
  )
);

const PermissionCell = ({ permission, onToggle, editable = false }) => {
  const permissions = ['view', 'create', 'edit', 'delete', 'manage'];
  const icons = {
    view: Eye,
    create: Plus,
    edit: Edit2,
    delete: Trash2,
    manage: Shield
  };
  const labels = {
    view: 'Ver',
    create: 'Criar',
    edit: 'Editar',
    delete: 'Deletar',
    manage: 'Gerenciar'
  };

  return (
    <div className="flex items-center justify-center gap-1">
      <TooltipProvider>
        {permissions.map(perm => {
          const Icon = icons[perm];
          const granted = permission?.[perm] || false;
          return (
            <Tooltip key={perm}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => editable && onToggle?.(perm)}
                  disabled={!editable}
                  className={cn(
                    "w-6 h-6 rounded flex items-center justify-center transition-all",
                    granted 
                      ? "bg-emerald-500/20 text-emerald-400" 
                      : "bg-surface text-textSecondary/30",
                    editable && "hover:bg-surface cursor-pointer"
                  )}
                >
                  <Icon className="h-3 w-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>{labels[perm]}: {granted ? 'Sim' : 'Não'}</p>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </TooltipProvider>
    </div>
  );
};

const PermissionsMatrix = ({ permissions = DEFAULT_PERMISSIONS, onUpdate, editable = false }) => {
  const [expandedCategories, setExpandedCategories] = useState(
    MODULE_CATEGORIES.map(c => c.category)
  );

  const toggleCategory = (category) => {
    setExpandedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-borderSubtle">
            <th className="text-left py-3 px-4 text-sm font-medium text-textSecondary w-64">
              Módulo
            </th>
            {ROLES.map(role => (
              <th key={role.id} className="py-3 px-2 text-center min-w-[140px]">
                <div className="flex flex-col items-center gap-1">
                  <div className={cn("w-3 h-3 rounded-full", role.color)} />
                  <span className="text-xs font-medium text-textPrimary">{role.label}</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MODULE_CATEGORIES.map((category) => (
            <React.Fragment key={category.category}>
              {/* Category Header */}
              <tr 
                className="bg-surface/50 cursor-pointer hover:bg-surface transition-colors"
                onClick={() => toggleCategory(category.category)}
              >
                <td colSpan={ROLES.length + 1} className="py-2 px-4">
                  <div className="flex items-center gap-2">
                    {expandedCategories.includes(category.category) 
                      ? <ChevronDown className="h-4 w-4 text-textSecondary" />
                      : <ChevronRight className="h-4 w-4 text-textSecondary" />
                    }
                    <span className="text-sm font-semibold text-textPrimary">
                      {category.category}
                    </span>
                    <JBadge size="sm" variant="secondary">
                      {category.modules.length} módulos
                    </JBadge>
                  </div>
                </td>
              </tr>
              
              {/* Module Rows */}
              {expandedCategories.includes(category.category) && category.modules.map((module) => (
                <tr 
                  key={module.id} 
                  className="border-b border-borderSubtle/50 hover:bg-surface/30 transition-colors"
                >
                  <td className="py-3 px-4 pl-10">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-textPrimary">{module.name}</span>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="h-3 w-3 text-textSecondary" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">{module.description}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </td>
                  {ROLES.map(role => (
                    <td key={role.id} className="py-3 px-2 text-center">
                      <PermissionCell 
                        permission={permissions[role.id]?.[module.id]}
                        editable={editable}
                        onToggle={(perm) => onUpdate?.(role.id, module.id, perm)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export { ROLES, MODULE_CATEGORIES, DEFAULT_PERMISSIONS };
export default PermissionsMatrix;