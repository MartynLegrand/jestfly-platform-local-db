import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Shield, Lock, Unlock, Users, Check, X, Save, Plus, Trash2,
  AlertCircle, ChevronDown, ChevronRight, Settings
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassBanner from "@/components/ui/GlassBanner";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RoleGuard from "@/components/auth/RoleGuard";
import { AuditService } from "@/components/services/AuditService";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ROLES = [
  { id: 'fan', label: 'Fan', color: 'text-blue-400', icon: Users },
  { id: 'artist', label: 'Artist', color: 'text-purple-400', icon: Users },
  { id: 'staff', label: 'Staff', color: 'text-emerald-400', icon: Shield },
  { id: 'operator', label: 'Operator', color: 'text-amber-400', icon: Shield },
  { id: 'sysadmin', label: 'Sysadmin', color: 'text-red-400', icon: Lock },
];

const MODULES = [
  { id: 'profile', label: 'Profile', description: 'User profile management' },
  { id: 'community', label: 'Community', description: 'Posts, comments, likes' },
  { id: 'store', label: 'Store', description: 'Store items and purchases' },
  { id: 'airdrop', label: 'Airdrop', description: 'Airdrop campaigns' },
  { id: 'nft', label: 'NFT', description: 'NFT management and trading' },
  { id: 'wallet', label: 'Wallet', description: 'JestCoin transactions' },
  { id: 'bookings', label: 'Bookings', description: 'Booking requests' },
  { id: 'presskit', label: 'Press Kit', description: 'Press kit management' },
  { id: 'planner', label: 'Planner', description: 'Flow and note planning' },
  { id: 'users', label: 'Users', description: 'User management' },
  { id: 'analytics', label: 'Analytics', description: 'Platform analytics' },
  { id: 'config', label: 'Config', description: 'Platform configuration' },
  { id: 'media', label: 'Media', description: 'Media library' },
  { id: 'demos', label: 'Demos', description: 'Demo submissions' },
];

const ACTIONS = [
  { id: 'read', label: 'Read' },
  { id: 'create', label: 'Create' },
  { id: 'update', label: 'Update' },
  { id: 'delete', label: 'Delete' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'full_access', label: 'Full Access' },
];

const DEFAULT_PERMISSIONS = {
  fan: {
    profile: ['read', 'update'],
    community: ['read', 'create'],
    store: ['read'],
    airdrop: ['read'],
    nft: ['read'],
    wallet: ['read'],
  },
  artist: {
    profile: ['read', 'update'],
    community: ['read', 'create', 'update'],
    store: ['read', 'create', 'update'],
    airdrop: ['read', 'create', 'update'],
    nft: ['read', 'create', 'update'],
    wallet: ['read'],
    bookings: ['read', 'update'],
    presskit: ['read', 'update'],
    planner: ['full_access'],
  },
  staff: {
    profile: ['read'],
    community: ['read', 'moderate'],
    store: ['read', 'moderate'],
    users: ['read'],
    demos: ['read', 'update'],
  },
  operator: {
    profile: ['read', 'update'],
    community: ['full_access'],
    store: ['full_access'],
    airdrop: ['full_access'],
    nft: ['full_access'],
    users: ['read', 'update'],
    analytics: ['read'],
    config: ['read', 'update'],
  },
  sysadmin: {
    '*': ['full_access'],
  },
};

export default function AdminPermissions() {
  const queryClient = useQueryClient();
  const [activeRole, setActiveRole] = useState('fan');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingModule, setEditingModule] = useState(null);
  const [localPermissions, setLocalPermissions] = useState({});
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch saved permissions
  const { data: savedPermissions = [], isLoading } = useQuery({
    queryKey: ['role-permissions'],
    queryFn: () => base44.entities.RolePermission.list(),
  });

  // Build permissions map
  useEffect(() => {
    const permsMap = { ...DEFAULT_PERMISSIONS };
    
    savedPermissions.forEach(perm => {
      if (!permsMap[perm.role]) permsMap[perm.role] = {};
      permsMap[perm.role][perm.module] = perm.actions;
    });

    setLocalPermissions(permsMap);
  }, [savedPermissions]);

  // Save mutations
  const saveMutation = useMutation({
    mutationFn: async () => {
      // Delete all existing permissions for role
      const existing = savedPermissions.filter(p => p.role === activeRole);
      await Promise.all(existing.map(p => base44.entities.RolePermission.delete(p.id)));

      // Create new permissions
      const rolePerms = localPermissions[activeRole] || {};
      const toCreate = Object.entries(rolePerms)
        .filter(([_, actions]) => actions.length > 0)
        .map(([module, actions]) => ({
          role: activeRole,
          module,
          actions,
          is_active: true,
        }));

      if (toCreate.length > 0) {
        await base44.entities.RolePermission.bulkCreate(toCreate);
      }

      // Audit log
      await AuditService.logPermissionChange(activeRole, rolePerms);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['role-permissions']);
      setHasChanges(false);
      toast.success('Permissions saved successfully');
    },
    onError: () => {
      toast.error('Failed to save permissions');
    }
  });

  const toggleAction = (module, action) => {
    setLocalPermissions(prev => {
      const rolePerms = { ...(prev[activeRole] || {}) };
      const moduleActions = [...(rolePerms[module] || [])];
      
      if (moduleActions.includes(action)) {
        rolePerms[module] = moduleActions.filter(a => a !== action);
      } else {
        rolePerms[module] = [...moduleActions, action];
      }

      return { ...prev, [activeRole]: rolePerms };
    });
    setHasChanges(true);
  };

  const hasAction = (module, action) => {
    const rolePerms = localPermissions[activeRole] || {};
    const moduleActions = rolePerms[module] || [];
    return moduleActions.includes(action) || moduleActions.includes('full_access');
  };

  const resetToDefault = () => {
    setLocalPermissions(prev => ({
      ...prev,
      [activeRole]: DEFAULT_PERMISSIONS[activeRole] || {}
    }));
    setHasChanges(true);
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <PageShell
        title="Permissions"
        subtitle="Manage role-based access control"
        actions={
          <div className="flex items-center gap-3">
            <JButton variant="ghost" onClick={resetToDefault}>
              Reset to Default
            </JButton>
            <JButton 
              glow 
              onClick={() => saveMutation.mutate()}
              disabled={!hasChanges || saveMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </JButton>
          </div>
        }
      >
        {hasChanges && (
          <GlassBanner
            icon={AlertCircle}
            title="Unsaved changes"
            subtitle="Click 'Save Changes' to apply permissions"
            gradient="from-amber-500/20 via-orange-500/10 to-transparent"
            iconColor="text-amber-400"
            iconBg="bg-amber-500/20"
            compact
            className="mb-6"
          />
        )}

        {/* Role Tabs */}
        <Tabs value={activeRole} onValueChange={setActiveRole}>
          <TabsList className="bg-surface border border-borderSubtle mb-6">
            {ROLES.map(role => (
              <TabsTrigger 
                key={role.id} 
                value={role.id}
                className={cn(
                  "data-[state=active]:bg-primary data-[state=active]:text-white",
                  role.color
                )}
              >
                <role.icon className="h-4 w-4 mr-2" />
                {role.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {ROLES.map(role => (
            <TabsContent key={role.id} value={role.id}>
              {role.id === 'sysadmin' ? (
                <JCard className="p-8 text-center">
                  <Lock className="h-16 w-16 mx-auto mb-4 text-red-400" />
                  <h3 className="text-lg font-semibold text-textPrimary mb-2">
                    System Administrator
                  </h3>
                  <p className="text-textSecondary">
                    Sysadmin has full access to all modules and actions.
                    These permissions cannot be modified.
                  </p>
                </JCard>
              ) : (
                <div className="space-y-4">
                  {MODULES.map((module, idx) => (
                    <SlideUp key={module.id} delay={idx * 0.02}>
                      <JCard className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-textPrimary">{module.label}</h4>
                            <p className="text-sm text-textSecondary">{module.description}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {ACTIONS.map(action => {
                              const isActive = hasAction(module.id, action.id);
                              return (
                                <button
                                  key={action.id}
                                  onClick={() => toggleAction(module.id, action.id)}
                                  className={cn(
                                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                                    isActive
                                      ? "bg-primary text-white"
                                      : "bg-surface border border-borderSubtle text-textSecondary hover:border-primary/50"
                                  )}
                                >
                                  {isActive && <Check className="h-3 w-3 inline mr-1" />}
                                  {action.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </JCard>
                    </SlideUp>
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>

        {/* Permission Matrix Summary */}
        <SectionBlock title="Permission Matrix" className="mt-8">
          <JCard className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-borderSubtle">
                  <th className="text-left p-3 text-sm font-medium text-textSecondary">Module</th>
                  {ROLES.filter(r => r.id !== 'sysadmin').map(role => (
                    <th key={role.id} className={cn("text-center p-3 text-sm font-medium", role.color)}>
                      {role.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MODULES.map(module => (
                  <tr key={module.id} className="border-b border-borderSubtle/50">
                    <td className="p-3 text-sm text-textPrimary">{module.label}</td>
                    {ROLES.filter(r => r.id !== 'sysadmin').map(role => {
                      const perms = localPermissions[role.id]?.[module.id] || [];
                      const hasFullAccess = perms.includes('full_access');
                      const count = hasFullAccess ? ACTIONS.length : perms.length;
                      
                      return (
                        <td key={role.id} className="text-center p-3">
                          {count > 0 ? (
                            <JBadge 
                              variant={hasFullAccess ? "success" : "default"} 
                              size="sm"
                            >
                              {hasFullAccess ? 'Full' : count}
                            </JBadge>
                          ) : (
                            <span className="text-textSecondary">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </JCard>
        </SectionBlock>
      </PageShell>
    </RoleGuard>
  );
}