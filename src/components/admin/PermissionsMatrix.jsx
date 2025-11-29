/**
 * PermissionsMatrix - Matriz de permissões RBAC
 * Gerencia permissões por role
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Check, X, Save, RefreshCw, AlertTriangle, Info } from 'lucide-react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Default permissions structure
const DEFAULT_PERMISSIONS = {
  // Modules
  'dashboard.view': { label: 'Ver Dashboard', category: 'Dashboard' },
  'dashboard.analytics': { label: 'Ver Analytics', category: 'Dashboard' },
  
  'community.view': { label: 'Ver Comunidade', category: 'Comunidade' },
  'community.post': { label: 'Criar Posts', category: 'Comunidade' },
  'community.moderate': { label: 'Moderar Posts', category: 'Comunidade' },
  
  'store.view': { label: 'Ver Loja', category: 'Loja' },
  'store.purchase': { label: 'Comprar', category: 'Loja' },
  'store.manage': { label: 'Gerenciar Produtos', category: 'Loja' },
  
  'nft.view': { label: 'Ver NFTs', category: 'NFT' },
  'nft.mint': { label: 'Criar NFTs', category: 'NFT' },
  'nft.trade': { label: 'Negociar NFTs', category: 'NFT' },
  'nft.manage': { label: 'Gerenciar Marketplace', category: 'NFT' },
  
  'bookings.view': { label: 'Ver Bookings', category: 'Bookings' },
  'bookings.request': { label: 'Solicitar Booking', category: 'Bookings' },
  'bookings.manage': { label: 'Gerenciar Bookings', category: 'Bookings' },
  
  'planner.view': { label: 'Ver Planner', category: 'Planner' },
  'planner.create': { label: 'Criar Flows', category: 'Planner' },
  'planner.execute': { label: 'Executar Flows', category: 'Planner' },
  
  'live.view': { label: 'Ver Lives', category: 'Live' },
  'live.stream': { label: 'Fazer Lives', category: 'Live' },
  'live.manage': { label: 'Gerenciar Lives', category: 'Live' },
  
  'users.view': { label: 'Ver Usuários', category: 'Admin' },
  'users.manage': { label: 'Gerenciar Usuários', category: 'Admin' },
  'users.delete': { label: 'Deletar Usuários', category: 'Admin' },
  
  'settings.view': { label: 'Ver Configurações', category: 'Admin' },
  'settings.manage': { label: 'Gerenciar Configurações', category: 'Admin' },
  
  'audit.view': { label: 'Ver Audit Logs', category: 'Admin' },
};

// Default role permissions
const DEFAULT_ROLE_PERMISSIONS = {
  fan: [
    'dashboard.view',
    'community.view', 'community.post',
    'store.view', 'store.purchase',
    'nft.view', 'nft.trade',
    'bookings.view', 'bookings.request',
    'live.view',
  ],
  artist: [
    'dashboard.view', 'dashboard.analytics',
    'community.view', 'community.post',
    'store.view', 'store.purchase', 'store.manage',
    'nft.view', 'nft.mint', 'nft.trade',
    'bookings.view', 'bookings.request', 'bookings.manage',
    'planner.view', 'planner.create', 'planner.execute',
    'live.view', 'live.stream',
  ],
  staff: [
    'dashboard.view', 'dashboard.analytics',
    'community.view', 'community.post', 'community.moderate',
    'store.view', 'store.purchase', 'store.manage',
    'nft.view', 'nft.trade', 'nft.manage',
    'bookings.view', 'bookings.manage',
    'live.view', 'live.manage',
    'users.view',
    'settings.view',
    'audit.view',
  ],
  admin: Object.keys(DEFAULT_PERMISSIONS), // All permissions
  sysadmin: Object.keys(DEFAULT_PERMISSIONS), // All permissions
};

export default function PermissionsMatrix({ className = '' }) {
  const [permissions, setPermissions] = useState({});
  const [rolePermissions, setRolePermissions] = useState(DEFAULT_ROLE_PERMISSIONS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const roles = ['fan', 'artist', 'staff', 'admin', 'sysadmin'];
  const categories = [...new Set(Object.values(DEFAULT_PERMISSIONS).map(p => p.category))];

  // Load permissions from DB
  useEffect(() => {
    loadPermissions();
  }, []);

  const loadPermissions = async () => {
    setLoading(true);
    try {
      const configs = await base44.entities.RolePermission.list();
      
      if (configs.length > 0) {
        const dbPermissions = {};
        configs.forEach(config => {
          dbPermissions[config.role] = config.permissions || [];
        });
        setRolePermissions(prev => ({ ...prev, ...dbPermissions }));
      }
    } catch (error) {
      console.error('Error loading permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Toggle permission for a role
  const togglePermission = (role, permission) => {
    if (role === 'sysadmin') return; // Sysadmin always has all

    setRolePermissions(prev => {
      const current = prev[role] || [];
      const updated = current.includes(permission)
        ? current.filter(p => p !== permission)
        : [...current, permission];
      
      return { ...prev, [role]: updated };
    });
    setHasChanges(true);
  };

  // Check if role has permission
  const hasPermission = (role, permission) => {
    return rolePermissions[role]?.includes(permission) || false;
  };

  // Save to DB
  const savePermissions = async () => {
    setSaving(true);
    try {
      for (const role of roles) {
        const existing = await base44.entities.RolePermission.filter({ role });
        
        if (existing.length > 0) {
          await base44.entities.RolePermission.update(existing[0].id, {
            permissions: rolePermissions[role],
            updated_at: new Date().toISOString(),
          });
        } else {
          await base44.entities.RolePermission.create({
            role,
            permissions: rolePermissions[role],
          });
        }
      }
      
      toast.success('Permissões salvas com sucesso!');
      setHasChanges(false);
    } catch (error) {
      console.error('Error saving permissions:', error);
      toast.error('Erro ao salvar permissões');
    } finally {
      setSaving(false);
    }
  };

  // Reset to defaults
  const resetToDefaults = () => {
    setRolePermissions(DEFAULT_ROLE_PERMISSIONS);
    setHasChanges(true);
    toast.info('Permissões resetadas para o padrão');
  };

  if (loading) {
    return (
      <GlassCard className={className}>
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard padding="lg" className={className}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/20">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Matriz de Permissões</h3>
            <p className="text-sm text-gray-400">Configure permissões por role</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasChanges && (
            <JBadge variant="warning">Alterações não salvas</JBadge>
          )}
          <Button variant="outline" size="sm" onClick={resetToDefaults}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Resetar
          </Button>
          <Button 
            size="sm" 
            onClick={savePermissions} 
            disabled={saving || !hasChanges}
            className="bg-primary hover:bg-primary/90"
          >
            {saving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Salvar
          </Button>
        </div>
      </div>

      {/* Permissions table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[250px]">Permissão</TableHead>
              {roles.map(role => (
                <TableHead key={role} className="text-center w-[100px]">
                  <JBadge 
                    variant={role === 'admin' || role === 'sysadmin' ? 'default' : 'secondary'}
                    className="capitalize"
                  >
                    {role}
                  </JBadge>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map(category => (
              <React.Fragment key={category}>
                {/* Category header */}
                <TableRow className="bg-surface/50">
                  <TableCell colSpan={roles.length + 1} className="font-semibold text-primary">
                    {category}
                  </TableCell>
                </TableRow>
                
                {/* Permissions in this category */}
                {Object.entries(DEFAULT_PERMISSIONS)
                  .filter(([_, config]) => config.category === category)
                  .map(([permKey, config]) => (
                    <TableRow key={permKey} className="hover:bg-surface/30">
                      <TableCell>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-2 cursor-help">
                                <span className="text-sm">{config.label}</span>
                                <Info className="h-3 w-3 text-gray-500" />
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs font-mono">{permKey}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                      
                      {roles.map(role => (
                        <TableCell key={role} className="text-center">
                          <Checkbox
                            checked={hasPermission(role, permKey)}
                            onCheckedChange={() => togglePermission(role, permKey)}
                            disabled={role === 'sysadmin'}
                            className={cn(
                              hasPermission(role, permKey) 
                                ? "border-primary bg-primary" 
                                : "border-gray-600"
                            )}
                          />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Warning */}
      <div className="mt-6 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-200 font-medium">Atenção</p>
            <p className="text-xs text-amber-300/70 mt-1">
              Alterações nas permissões afetam imediatamente todos os usuários da role correspondente.
              Sysadmins sempre têm acesso total e não podem ser modificados.
            </p>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}