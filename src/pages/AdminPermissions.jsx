import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Shield, Download, Eye, Plus, Edit2, Trash2, Settings,
  Users, Store, Gift, Layers, Trophy, Image, Calendar,
  Wallet, BarChart3, Terminal, Music, CheckCircle2, XCircle,
  ChevronDown, ChevronRight, Loader2, Crown, Star, Sparkles
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Definição das Roles com cores e ícones
const ROLES = [
  { 
    id: "fan", 
    label: "Fan", 
    icon: Users,
    color: "from-blue-500 to-blue-600",
    bgColor: "bg-blue-500/10",
    textColor: "text-blue-400",
    borderColor: "border-blue-500/30",
    description: "Usuário padrão - consome conteúdo, participa da comunidade",
    level: 1
  },
  { 
    id: "artist_unofficial", 
    label: "Artista Não Oficial", 
    icon: Music,
    color: "from-purple-500 to-purple-600",
    bgColor: "bg-purple-500/10",
    textColor: "text-purple-400",
    borderColor: "border-purple-500/30",
    description: "Artista aguardando verificação - acesso limitado",
    level: 2
  },
  { 
    id: "artist_official", 
    label: "Artista Oficial", 
    icon: Star,
    color: "from-emerald-500 to-emerald-600",
    bgColor: "bg-emerald-500/10",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-500/30",
    description: "Artista verificado - acesso completo a ferramentas de criação",
    level: 3
  },
  { 
    id: "staff", 
    label: "Staff", 
    icon: Shield,
    color: "from-amber-500 to-amber-600",
    bgColor: "bg-amber-500/10",
    textColor: "text-amber-400",
    borderColor: "border-amber-500/30",
    description: "Membro da equipe - moderação e suporte",
    level: 4
  },
  { 
    id: "operator", 
    label: "Operator", 
    icon: Settings,
    color: "from-orange-500 to-orange-600",
    bgColor: "bg-orange-500/10",
    textColor: "text-orange-400",
    borderColor: "border-orange-500/30",
    description: "Operador - gerenciamento avançado da plataforma",
    level: 5
  },
  { 
    id: "sysadmin", 
    label: "Sysadmin", 
    icon: Crown,
    color: "from-red-500 to-red-600",
    bgColor: "bg-red-500/10",
    textColor: "text-red-400",
    borderColor: "border-red-500/30",
    description: "Administrador total - acesso irrestrito",
    level: 6
  },
];

// Funcionalidades organizadas por área
const FEATURES = [
  {
    category: "Dashboards",
    icon: BarChart3,
    items: [
      { name: "Fan Dashboard", description: "Painel do fã com visão geral" },
      { name: "Artist Dashboard", description: "Painel do artista com métricas" },
      { name: "Staff Dashboard", description: "Painel de moderação" },
      { name: "Admin Dashboard", description: "Painel administrativo completo" },
    ],
    access: {
      fan: ["Fan Dashboard"],
      artist_unofficial: ["Fan Dashboard"],
      artist_official: ["Artist Dashboard"],
      staff: ["Staff Dashboard"],
      operator: ["Admin Dashboard", "Staff Dashboard"],
      sysadmin: ["Admin Dashboard", "Staff Dashboard", "Artist Dashboard", "Fan Dashboard"],
    }
  },
  {
    category: "Comunidade",
    icon: Users,
    items: [
      { name: "Ver posts", description: "Visualizar conteúdo da comunidade" },
      { name: "Criar posts", description: "Publicar na comunidade" },
      { name: "Editar próprios posts", description: "Modificar suas publicações" },
      { name: "Moderar posts", description: "Editar/remover posts de outros" },
    ],
    access: {
      fan: ["Ver posts", "Criar posts", "Editar próprios posts"],
      artist_unofficial: ["Ver posts", "Criar posts", "Editar próprios posts"],
      artist_official: ["Ver posts", "Criar posts", "Editar próprios posts"],
      staff: ["Ver posts", "Criar posts", "Editar próprios posts", "Moderar posts"],
      operator: ["Ver posts", "Criar posts", "Editar próprios posts", "Moderar posts"],
      sysadmin: ["Ver posts", "Criar posts", "Editar próprios posts", "Moderar posts"],
    }
  },
  {
    category: "Loja & Economia",
    icon: Store,
    items: [
      { name: "Ver produtos", description: "Navegar na loja" },
      { name: "Comprar", description: "Fazer compras com JestCoin" },
      { name: "Vender produtos", description: "Listar itens para venda" },
      { name: "Gerenciar loja", description: "Configurar toda a loja" },
    ],
    access: {
      fan: ["Ver produtos", "Comprar"],
      artist_unofficial: ["Ver produtos", "Comprar"],
      artist_official: ["Ver produtos", "Comprar", "Vender produtos"],
      staff: ["Ver produtos", "Comprar", "Gerenciar loja"],
      operator: ["Ver produtos", "Comprar", "Vender produtos", "Gerenciar loja"],
      sysadmin: ["Ver produtos", "Comprar", "Vender produtos", "Gerenciar loja"],
    }
  },
  {
    category: "NFTs & JestTokens",
    icon: Sparkles,
    items: [
      { name: "Ver NFTs", description: "Visualizar coleções" },
      { name: "Comprar NFTs", description: "Adquirir tokens" },
      { name: "Criar NFTs", description: "Mintar novos tokens" },
      { name: "NFT Lab", description: "Ferramentas avançadas de design" },
      { name: "Staking", description: "Fazer stake de NFTs" },
    ],
    access: {
      fan: ["Ver NFTs", "Comprar NFTs", "Staking"],
      artist_unofficial: ["Ver NFTs", "Comprar NFTs", "Staking"],
      artist_official: ["Ver NFTs", "Comprar NFTs", "Criar NFTs", "NFT Lab", "Staking"],
      staff: ["Ver NFTs", "Comprar NFTs", "Staking"],
      operator: ["Ver NFTs", "Comprar NFTs", "Criar NFTs", "NFT Lab", "Staking"],
      sysadmin: ["Ver NFTs", "Comprar NFTs", "Criar NFTs", "NFT Lab", "Staking"],
    }
  },
  {
    category: "Airdrops",
    icon: Gift,
    items: [
      { name: "Participar", description: "Resgatar airdrops disponíveis" },
      { name: "Criar airdrops", description: "Lançar campanhas" },
      { name: "Gerenciar todos", description: "Editar qualquer campanha" },
    ],
    access: {
      fan: ["Participar"],
      artist_unofficial: ["Participar"],
      artist_official: ["Participar", "Criar airdrops"],
      staff: ["Participar", "Gerenciar todos"],
      operator: ["Participar", "Criar airdrops", "Gerenciar todos"],
      sysadmin: ["Participar", "Criar airdrops", "Gerenciar todos"],
    }
  },
  {
    category: "Planner & Automação",
    icon: Layers,
    items: [
      { name: "Criar notas", description: "Notas pessoais" },
      { name: "Criar fluxos", description: "Automações visuais" },
      { name: "Executar fluxos", description: "Rodar automações" },
      { name: "Templates", description: "Criar e compartilhar templates" },
    ],
    access: {
      fan: [],
      artist_unofficial: [],
      artist_official: ["Criar notas", "Criar fluxos", "Executar fluxos", "Templates"],
      staff: [],
      operator: ["Criar notas", "Criar fluxos", "Executar fluxos", "Templates"],
      sysadmin: ["Criar notas", "Criar fluxos", "Executar fluxos", "Templates"],
    }
  },
  {
    category: "Bookings",
    icon: Calendar,
    items: [
      { name: "Solicitar booking", description: "Agendar com artistas" },
      { name: "Receber bookings", description: "Aceitar agendamentos" },
      { name: "Gerenciar todos", description: "Administrar bookings" },
    ],
    access: {
      fan: ["Solicitar booking"],
      artist_unofficial: ["Solicitar booking"],
      artist_official: ["Solicitar booking", "Receber bookings"],
      staff: ["Solicitar booking", "Gerenciar todos"],
      operator: ["Solicitar booking", "Receber bookings", "Gerenciar todos"],
      sysadmin: ["Solicitar booking", "Receber bookings", "Gerenciar todos"],
    }
  },
  {
    category: "Gamificação",
    icon: Trophy,
    items: [
      { name: "Completar missões", description: "Participar de desafios" },
      { name: "Ver ranking", description: "Acessar leaderboard" },
      { name: "Criar desafios", description: "Criar missões e challenges" },
    ],
    access: {
      fan: ["Completar missões", "Ver ranking"],
      artist_unofficial: ["Completar missões", "Ver ranking"],
      artist_official: ["Completar missões", "Ver ranking"],
      staff: ["Completar missões", "Ver ranking"],
      operator: ["Completar missões", "Ver ranking", "Criar desafios"],
      sysadmin: ["Completar missões", "Ver ranking", "Criar desafios"],
    }
  },
  {
    category: "Carteira",
    icon: Wallet,
    items: [
      { name: "Ver saldo", description: "Visualizar JestCoins" },
      { name: "Transferir", description: "Enviar para outros usuários" },
      { name: "Admin carteiras", description: "Gerenciar todas as carteiras" },
    ],
    access: {
      fan: ["Ver saldo", "Transferir"],
      artist_unofficial: ["Ver saldo", "Transferir"],
      artist_official: ["Ver saldo", "Transferir"],
      staff: ["Ver saldo", "Transferir"],
      operator: ["Ver saldo", "Transferir", "Admin carteiras"],
      sysadmin: ["Ver saldo", "Transferir", "Admin carteiras"],
    }
  },
  {
    category: "Gestão de Usuários",
    icon: Shield,
    items: [
      { name: "Ver usuários", description: "Listar todos os usuários" },
      { name: "Editar usuários", description: "Modificar dados" },
      { name: "Verificar artistas", description: "Aprovar artistas oficiais" },
      { name: "Banir usuários", description: "Suspender contas" },
      { name: "Alterar roles", description: "Mudar permissões" },
    ],
    access: {
      fan: [],
      artist_unofficial: [],
      artist_official: [],
      staff: ["Ver usuários", "Editar usuários", "Verificar artistas"],
      operator: ["Ver usuários", "Editar usuários", "Verificar artistas", "Banir usuários"],
      sysadmin: ["Ver usuários", "Editar usuários", "Verificar artistas", "Banir usuários", "Alterar roles"],
    }
  },
  {
    category: "Configurações da Plataforma",
    icon: Settings,
    items: [
      { name: "Módulos", description: "Ativar/desativar funcionalidades" },
      { name: "Navegação", description: "Configurar menus" },
      { name: "Tema", description: "Personalizar aparência" },
      { name: "Integrações", description: "APIs e serviços externos" },
      { name: "JestBrain AI", description: "Configurar IA" },
    ],
    access: {
      fan: [],
      artist_unofficial: [],
      artist_official: [],
      staff: [],
      operator: ["Módulos", "Navegação", "Tema"],
      sysadmin: ["Módulos", "Navegação", "Tema", "Integrações", "JestBrain AI"],
    }
  },
];

// Componente de Card de Role
const RoleCard = ({ role, isSelected, onClick }) => {
  const Icon = role.icon;
  const accessCount = FEATURES.reduce((acc, feature) => 
    acc + (feature.access[role.id]?.length || 0), 0
  );
  const totalFeatures = FEATURES.reduce((acc, f) => acc + f.items.length, 0);
  const percentage = Math.round((accessCount / totalFeatures) * 100);

  return (
    <div 
      onClick={onClick}
      className={cn(
        "relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-300",
        "hover:scale-[1.02]",
        isSelected 
          ? `${role.borderColor} ${role.bgColor}` 
          : "border-borderSubtle bg-surface hover:border-primary/30"
      )}
    >
      {/* Level Badge */}
      <div className={cn(
        "absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
        `bg-gradient-to-br ${role.color} text-white`
      )}>
        {role.level}
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center",
          `bg-gradient-to-br ${role.color}`
        )}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <h3 className="font-semibold text-textPrimary text-sm">{role.label}</h3>
          <p className="text-xs text-textSecondary line-clamp-1">{role.description}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-textSecondary">Acessos</span>
          <span className={role.textColor}>{percentage}%</span>
        </div>
        <div className="h-1.5 bg-surface rounded-full overflow-hidden">
          <div 
            className={cn("h-full rounded-full bg-gradient-to-r", role.color)}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
};

// Componente de Feature Category
const FeatureCategory = ({ feature, selectedRole }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const Icon = feature.icon;
  const roleAccess = feature.access[selectedRole] || [];

  return (
    <div className="border border-borderSubtle rounded-xl overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 bg-surface/50 hover:bg-surface transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="h-4 w-4 text-primary" />
          </div>
          <span className="font-medium text-textPrimary">{feature.category}</span>
          <JBadge variant={roleAccess.length > 0 ? "success" : "secondary"} size="sm">
            {roleAccess.length}/{feature.items.length}
          </JBadge>
        </div>
        {isExpanded ? <ChevronDown className="h-4 w-4 text-textSecondary" /> : <ChevronRight className="h-4 w-4 text-textSecondary" />}
      </button>

      {isExpanded && (
        <div className="p-4 space-y-2">
          {feature.items.map((item) => {
            const hasAccess = roleAccess.includes(item.name);
            return (
              <div 
                key={item.name}
                className={cn(
                  "flex items-center justify-between p-3 rounded-lg transition-colors",
                  hasAccess ? "bg-emerald-500/10" : "bg-surface"
                )}
              >
                <div className="flex items-center gap-3">
                  {hasAccess ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-400/50" />
                  )}
                  <div>
                    <p className={cn(
                      "text-sm font-medium",
                      hasAccess ? "text-textPrimary" : "text-textSecondary"
                    )}>
                      {item.name}
                    </p>
                    <p className="text-xs text-textSecondary">{item.description}</p>
                  </div>
                </div>
                <JBadge 
                  variant={hasAccess ? "success" : "secondary"} 
                  size="sm"
                >
                  {hasAccess ? "Permitido" : "Bloqueado"}
                </JBadge>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Comparison Table Component
const ComparisonTable = () => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-borderSubtle">
            <th className="text-left py-3 px-4 text-sm font-medium text-textSecondary">
              Funcionalidade
            </th>
            {ROLES.map(role => (
              <th key={role.id} className="py-3 px-3 text-center">
                <div className="flex flex-col items-center gap-1">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center",
                    `bg-gradient-to-br ${role.color}`
                  )}>
                    <role.icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-xs font-medium text-textPrimary whitespace-nowrap">
                    {role.label.split(' ')[0]}
                  </span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FEATURES.map((feature) => (
            <React.Fragment key={feature.category}>
              <tr className="bg-surface/30">
                <td colSpan={ROLES.length + 1} className="py-2 px-4">
                  <div className="flex items-center gap-2">
                    <feature.icon className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">{feature.category}</span>
                  </div>
                </td>
              </tr>
              {feature.items.map((item) => (
                <tr key={item.name} className="border-b border-borderSubtle/50 hover:bg-surface/20">
                  <td className="py-2.5 px-4 pl-8">
                    <span className="text-sm text-textPrimary">{item.name}</span>
                  </td>
                  {ROLES.map(role => {
                    const hasAccess = feature.access[role.id]?.includes(item.name);
                    return (
                      <td key={role.id} className="py-2.5 px-3 text-center">
                        {hasAccess ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-400/30 mx-auto" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const AdminPermissions = () => {
  const [activeTab, setActiveTab] = useState("explorer");
  const [selectedRole, setSelectedRole] = useState("fan");

  const selectedRoleData = ROLES.find(r => r.id === selectedRole);

  return (
    <PageShell
      title="Permissões & Roles"
      subtitle="Veja quem pode fazer o quê na plataforma"
      actions={
        <JButton variant="outline" size="sm" onClick={() => {
          const data = JSON.stringify({ roles: ROLES, features: FEATURES }, null, 2);
          const blob = new Blob([data], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'jestfly-permissions.json';
          a.click();
          toast.success("Exportado!");
        }}>
          <Download className="h-4 w-4 mr-1" />
          Exportar
        </JButton>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="explorer" className="data-[state=active]:bg-primary/20">
            Explorador de Roles
          </TabsTrigger>
          <TabsTrigger value="comparison" className="data-[state=active]:bg-primary/20">
            Comparativo Completo
          </TabsTrigger>
        </TabsList>

        {/* Explorer Tab */}
        <TabsContent value="explorer">
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Role Selector */}
            <div className="lg:col-span-4 space-y-4">
              <SlideUp>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Selecione uma Role</JCardTitle>
                    <JCardDescription>
                      Clique para ver as permissões de cada tipo de usuário
                    </JCardDescription>
                  </JCardHeader>
                  <div className="grid grid-cols-1 gap-3">
                    {ROLES.map((role, idx) => (
                      <RoleCard 
                        key={role.id}
                        role={role}
                        isSelected={selectedRole === role.id}
                        onClick={() => setSelectedRole(role.id)}
                      />
                    ))}
                  </div>
                </JCard>
              </SlideUp>
            </div>

            {/* Permissions Display */}
            <div className="lg:col-span-8 space-y-4">
              <SlideUp delay={0.1}>
                {/* Selected Role Header */}
                <JCard className={cn(selectedRoleData?.bgColor, selectedRoleData?.borderColor, "border-2")}>
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-14 h-14 rounded-xl flex items-center justify-center",
                      `bg-gradient-to-br ${selectedRoleData?.color}`
                    )}>
                      {selectedRoleData && <selectedRoleData.icon className="h-7 w-7 text-white" />}
                    </div>
                    <div className="flex-1">
                      <h2 className="text-xl font-bold text-textPrimary">{selectedRoleData?.label}</h2>
                      <p className="text-sm text-textSecondary">{selectedRoleData?.description}</p>
                    </div>
                    <JBadge variant="default" size="lg">
                      Nível {selectedRoleData?.level}
                    </JBadge>
                  </div>
                </JCard>
              </SlideUp>

              <SlideUp delay={0.15}>
                <div className="space-y-3">
                  {FEATURES.map((feature, idx) => (
                    <FeatureCategory 
                      key={feature.category}
                      feature={feature}
                      selectedRole={selectedRole}
                    />
                  ))}
                </div>
              </SlideUp>
            </div>
          </div>
        </TabsContent>

        {/* Comparison Tab */}
        <TabsContent value="comparison">
          <SlideUp>
            <JCard>
              <JCardHeader>
                <JCardTitle>Comparativo de Permissões</JCardTitle>
                <JCardDescription>
                  Veja todas as permissões lado a lado para cada role
                </JCardDescription>
              </JCardHeader>
              <ComparisonTable />
            </JCard>
          </SlideUp>
        </TabsContent>
      </Tabs>

      {/* Quick Info */}
      <SlideUp delay={0.2}>
        <div className="mt-8 grid md:grid-cols-3 gap-4">
          <JCard className="bg-blue-500/5 border-blue-500/20">
            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 text-blue-400 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-400">Fan → Artista</h4>
                <p className="text-xs text-textSecondary mt-1">
                  Qualquer fan pode solicitar ser artista. Após verificação por staff/admin, ganha acesso completo.
                </p>
              </div>
            </div>
          </JCard>
          <JCard className="bg-emerald-500/5 border-emerald-500/20">
            <div className="flex items-start gap-3">
              <Layers className="h-5 w-5 text-emerald-400 mt-0.5" />
              <div>
                <h4 className="font-medium text-emerald-400">Planner é Exclusivo</h4>
                <p className="text-xs text-textSecondary mt-1">
                  Apenas artistas oficiais e admins têm acesso ao Planner para criar automações.
                </p>
              </div>
            </div>
          </JCard>
          <JCard className="bg-red-500/5 border-red-500/20">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-red-400 mt-0.5" />
              <div>
                <h4 className="font-medium text-red-400">Sysadmin = Acesso Total</h4>
                <p className="text-xs text-textSecondary mt-1">
                  Sysadmins têm controle absoluto sobre toda a plataforma, incluindo integrações e IA.
                </p>
              </div>
            </div>
          </JCard>
        </div>
      </SlideUp>
    </PageShell>
  );
};

export default AdminPermissions;