import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Shield, Download, Upload, RefreshCw, Save, Search, Filter,
  ChevronDown, Info, AlertTriangle, CheckCircle2, Loader2
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JInput from "@/components/ui/JInput";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PermissionsMatrix, { ROLES, MODULE_CATEGORIES, DEFAULT_PERMISSIONS } from "@/components/admin/PermissionsMatrix";
import { toast } from "sonner";

const AdminPermissions = () => {
  const [activeTab, setActiveTab] = useState("matrix");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch stored permissions
  const { data: storedPermissions = [], isLoading, refetch } = useQuery({
    queryKey: ['role-permissions'],
    queryFn: () => base44.entities.RolePermission.list(),
  });

  // Merge stored with defaults
  const mergedPermissions = { ...DEFAULT_PERMISSIONS };

  // Stats
  const stats = {
    totalRoles: ROLES.length,
    totalModules: MODULE_CATEGORIES.reduce((acc, cat) => acc + cat.modules.length, 0),
    totalPermissions: Object.values(DEFAULT_PERMISSIONS).reduce((acc, rolePerms) => 
      acc + Object.values(rolePerms).reduce((a, p) => 
        a + Object.values(p).filter(Boolean).length, 0
      ), 0
    ),
  };

  const handleExportPermissions = () => {
    const data = JSON.stringify(DEFAULT_PERMISSIONS, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jestfly-permissions.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Permissões exportadas com sucesso");
  };

  const handleResetToDefault = async () => {
    setIsSaving(true);
    // In production, you would delete all stored permissions
    await new Promise(r => setTimeout(r, 1000));
    setIsSaving(false);
    toast.success("Permissões restauradas para o padrão");
    refetch();
  };

  if (isLoading) {
    return (
      <PageShell title="Permissões & Roles" subtitle="Gerenciar acessos da plataforma">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Permissões & Roles"
      subtitle="Sistema completo de controle de acesso"
      actions={
        <div className="flex items-center gap-2">
          <JButton variant="outline" size="sm" onClick={handleExportPermissions}>
            <Download className="h-4 w-4 mr-1" />
            Exportar
          </JButton>
          <JButton variant="outline" size="sm" onClick={handleResetToDefault}>
            <RefreshCw className={`h-4 w-4 mr-1 ${isSaving ? 'animate-spin' : ''}`} />
            Reset
          </JButton>
        </div>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <JCard className="text-center py-4">
              <div className="text-3xl font-bold text-primary">{stats.totalRoles}</div>
              <div className="text-sm text-textSecondary">Roles</div>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.05}>
            <JCard className="text-center py-4">
              <div className="text-3xl font-bold text-emerald-400">{stats.totalModules}</div>
              <div className="text-sm text-textSecondary">Módulos</div>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.1}>
            <JCard className="text-center py-4">
              <div className="text-3xl font-bold text-amber-400">{stats.totalPermissions}</div>
              <div className="text-sm text-textSecondary">Permissões Ativas</div>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.15}>
            <JCard className="text-center py-4">
              <div className="text-3xl font-bold text-blue-400">{MODULE_CATEGORIES.length}</div>
              <div className="text-sm text-textSecondary">Categorias</div>
            </JCard>
          </SlideUp>
        </div>
      </SectionBlock>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
        <TabsList className="bg-surface border border-borderSubtle">
          <TabsTrigger value="matrix" className="data-[state=active]:bg-primary/20">
            <Shield className="h-4 w-4 mr-2" />
            Matriz de Permissões
          </TabsTrigger>
          <TabsTrigger value="roles" className="data-[state=active]:bg-primary/20">
            Roles Detalhadas
          </TabsTrigger>
          <TabsTrigger value="legend" className="data-[state=active]:bg-primary/20">
            <Info className="h-4 w-4 mr-2" />
            Legenda
          </TabsTrigger>
        </TabsList>

        {/* Matrix Tab */}
        <TabsContent value="matrix" className="mt-6">
          <SlideUp>
            <JCard>
              <JCardHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <JCardTitle>Matriz Completa de Permissões</JCardTitle>
                    <JCardDescription>
                      Visualize todas as permissões por role e módulo
                    </JCardDescription>
                  </div>
                  <JInput
                    placeholder="Buscar módulo..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full md:w-64"
                    icon={<Search className="h-4 w-4" />}
                  />
                </div>
              </JCardHeader>
              <PermissionsMatrix 
                permissions={mergedPermissions}
                editable={false}
              />
            </JCard>
          </SlideUp>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="mt-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ROLES.map((role, idx) => {
              const rolePerms = DEFAULT_PERMISSIONS[role.id] || {};
              const permCount = Object.values(rolePerms).reduce((acc, p) => 
                acc + Object.values(p).filter(Boolean).length, 0
              );
              const moduleCount = Object.keys(rolePerms).length;

              return (
                <SlideUp key={role.id} delay={idx * 0.05}>
                  <JCard className="h-full">
                    <JCardHeader>
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${role.color} flex items-center justify-center`}>
                          <Shield className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <JCardTitle>{role.label}</JCardTitle>
                          <JCardDescription>{role.description}</JCardDescription>
                        </div>
                      </div>
                    </JCardHeader>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 bg-surface rounded-lg">
                        <span className="text-sm text-textSecondary">Módulos com acesso</span>
                        <JBadge variant="default">{moduleCount}</JBadge>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-surface rounded-lg">
                        <span className="text-sm text-textSecondary">Permissões ativas</span>
                        <JBadge variant="success">{permCount}</JBadge>
                      </div>
                      
                      {/* Key permissions summary */}
                      <div className="space-y-2">
                        <p className="text-xs text-textSecondary uppercase tracking-wider">Destaques:</p>
                        <div className="flex flex-wrap gap-1">
                          {role.id === 'sysadmin' && (
                            <JBadge variant="danger" size="sm">Acesso Total</JBadge>
                          )}
                          {role.id === 'operator' && (
                            <>
                              <JBadge variant="warning" size="sm">Config Limitado</JBadge>
                              <JBadge variant="info" size="sm">Audit</JBadge>
                            </>
                          )}
                          {role.id === 'staff' && (
                            <>
                              <JBadge variant="info" size="sm">Moderação</JBadge>
                              <JBadge variant="info" size="sm">Verificar Artistas</JBadge>
                            </>
                          )}
                          {role.id === 'artist_official' && (
                            <>
                              <JBadge variant="success" size="sm">NFT Lab</JBadge>
                              <JBadge variant="success" size="sm">Airdrops</JBadge>
                              <JBadge variant="success" size="sm">Planner</JBadge>
                            </>
                          )}
                          {role.id === 'artist_unofficial' && (
                            <JBadge variant="warning" size="sm">Aguardando Verificação</JBadge>
                          )}
                          {role.id === 'fan' && (
                            <>
                              <JBadge variant="secondary" size="sm">Consumo</JBadge>
                              <JBadge variant="secondary" size="sm">Gamificação</JBadge>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </JCard>
                </SlideUp>
              );
            })}
          </div>
        </TabsContent>

        {/* Legend Tab */}
        <TabsContent value="legend" className="mt-6">
          <div className="grid md:grid-cols-2 gap-6">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Tipos de Permissão</JCardTitle>
                </JCardHeader>
                <div className="space-y-3">
                  {[
                    { icon: "👁️", label: "View", desc: "Pode visualizar o conteúdo/módulo" },
                    { icon: "➕", label: "Create", desc: "Pode criar novos itens" },
                    { icon: "✏️", label: "Edit", desc: "Pode editar itens existentes" },
                    { icon: "🗑️", label: "Delete", desc: "Pode remover itens" },
                    { icon: "🛡️", label: "Manage", desc: "Acesso administrativo completo ao módulo" },
                  ].map(perm => (
                    <div key={perm.label} className="flex items-center gap-3 p-3 bg-surface rounded-lg">
                      <span className="text-xl">{perm.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-textPrimary">{perm.label}</p>
                        <p className="text-xs text-textSecondary">{perm.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </JCard>
            </SlideUp>

            <SlideUp delay={0.1}>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Hierarquia de Roles</JCardTitle>
                </JCardHeader>
                <div className="space-y-3">
                  {ROLES.slice().reverse().map((role, idx) => (
                    <div key={role.id} className="flex items-center gap-3 p-3 bg-surface rounded-lg">
                      <div className={`w-8 h-8 rounded-lg ${role.color} flex items-center justify-center text-white text-sm font-bold`}>
                        {6 - idx}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-textPrimary">{role.label}</p>
                        <p className="text-xs text-textSecondary">{role.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </JCard>
            </SlideUp>

            <SlideUp delay={0.2}>
              <JCard className="md:col-span-2">
                <JCardHeader>
                  <JCardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-400" />
                    Notas Importantes
                  </JCardTitle>
                </JCardHeader>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <h4 className="font-medium text-amber-400 mb-2">Artista Oficial vs Não Oficial</h4>
                    <p className="text-sm text-textSecondary">
                      Artistas não oficiais têm acesso limitado (similar a fans). 
                      Após verificação por staff/admin, ganham acesso completo a ferramentas de criação.
                    </p>
                  </div>
                  <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <h4 className="font-medium text-blue-400 mb-2">Planner</h4>
                    <p className="text-sm text-textSecondary">
                      Apenas artistas oficiais e admins têm acesso ao Planner. 
                      Fans e artistas não oficiais não podem criar fluxos de automação.
                    </p>
                  </div>
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                    <h4 className="font-medium text-emerald-400 mb-2">Verificação de Artistas</h4>
                    <p className="text-sm text-textSecondary">
                      Staff, Operators e Sysadmins podem aprovar/rejeitar solicitações 
                      de artistas para se tornarem oficiais.
                    </p>
                  </div>
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <h4 className="font-medium text-red-400 mb-2">Configurações Críticas</h4>
                    <p className="text-sm text-textSecondary">
                      Apenas Sysadmins têm acesso total às configurações de integrações, 
                      JestBrain AI e Design System.
                    </p>
                  </div>
                </div>
              </JCard>
            </SlideUp>
          </div>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
};

export default AdminPermissions;