/**
 * PermissionService - Verificação de permissões RBAC
 * Integrado ao DB
 */

import { base44 } from "@/api/base44Client";

// Cache de permissões
let permissionsCache = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

class PermissionServiceClass {
  // Carregar permissões do DB
  async loadPermissions() {
    const now = Date.now();
    
    if (permissionsCache && (now - cacheTimestamp) < CACHE_TTL) {
      return permissionsCache;
    }

    try {
      const roleConfigs = await base44.entities.RolePermission.list();
      
      const permissions = {};
      roleConfigs.forEach(config => {
        permissions[config.role] = config.permissions || [];
      });

      permissionsCache = permissions;
      cacheTimestamp = now;
      
      return permissions;
    } catch (error) {
      console.error('Error loading permissions:', error);
      return this._getDefaultPermissions();
    }
  }

  // Verificar se usuário tem permissão
  async hasPermission(userId, permission) {
    try {
      // Buscar profile do usuário
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      const profile = profiles[0];
      
      if (!profile) return false;

      const role = profile.persona_type || 'fan';
      
      // Sysadmin/operator tem tudo
      if (role === 'sysadmin' || role === 'operator') {
        return true;
      }

      const permissions = await this.loadPermissions();
      const rolePermissions = permissions[role] || [];
      
      return rolePermissions.includes(permission);
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  }

  // Verificar múltiplas permissões (AND)
  async hasAllPermissions(userId, permissionList) {
    for (const perm of permissionList) {
      if (!(await this.hasPermission(userId, perm))) {
        return false;
      }
    }
    return true;
  }

  // Verificar se tem alguma das permissões (OR)
  async hasAnyPermission(userId, permissionList) {
    for (const perm of permissionList) {
      if (await this.hasPermission(userId, perm)) {
        return true;
      }
    }
    return false;
  }

  // Obter todas as permissões do usuário
  async getUserPermissions(userId) {
    try {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      const profile = profiles[0];
      
      if (!profile) return [];

      const role = profile.persona_type || 'fan';
      
      // Sysadmin tem tudo
      if (role === 'sysadmin' || role === 'operator') {
        return Object.keys(this._getAllPermissions());
      }

      const permissions = await this.loadPermissions();
      return permissions[role] || [];
    } catch (error) {
      console.error('Error getting user permissions:', error);
      return [];
    }
  }

  // Verificar se é admin
  async isAdmin(userId) {
    try {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      const profile = profiles[0];
      
      if (!profile) return false;

      const role = profile.persona_type;
      return ['admin', 'sysadmin', 'operator'].includes(role);
    } catch (error) {
      return false;
    }
  }

  // Verificar se é staff ou superior
  async isStaffOrHigher(userId) {
    try {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      const profile = profiles[0];
      
      if (!profile) return false;

      const role = profile.persona_type;
      return ['staff', 'admin', 'sysadmin', 'operator'].includes(role);
    } catch (error) {
      return false;
    }
  }

  // Invalidar cache
  invalidateCache() {
    permissionsCache = null;
    cacheTimestamp = 0;
  }

  // Permissões padrão (fallback)
  _getDefaultPermissions() {
    return {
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
        'store.view', 'store.manage',
        'nft.view', 'nft.manage',
        'bookings.view', 'bookings.manage',
        'live.view', 'live.manage',
        'users.view',
      ],
      admin: [
        'dashboard.view', 'dashboard.analytics',
        'community.view', 'community.post', 'community.moderate',
        'store.view', 'store.purchase', 'store.manage',
        'nft.view', 'nft.mint', 'nft.trade', 'nft.manage',
        'bookings.view', 'bookings.request', 'bookings.manage',
        'planner.view', 'planner.create', 'planner.execute',
        'live.view', 'live.stream', 'live.manage',
        'users.view', 'users.manage',
        'settings.view', 'settings.manage',
        'audit.view',
      ],
    };
  }

  // Lista de todas as permissões disponíveis
  _getAllPermissions() {
    return {
      'dashboard.view': true,
      'dashboard.analytics': true,
      'community.view': true,
      'community.post': true,
      'community.moderate': true,
      'store.view': true,
      'store.purchase': true,
      'store.manage': true,
      'nft.view': true,
      'nft.mint': true,
      'nft.trade': true,
      'nft.manage': true,
      'bookings.view': true,
      'bookings.request': true,
      'bookings.manage': true,
      'planner.view': true,
      'planner.create': true,
      'planner.execute': true,
      'live.view': true,
      'live.stream': true,
      'live.manage': true,
      'users.view': true,
      'users.manage': true,
      'users.delete': true,
      'settings.view': true,
      'settings.manage': true,
      'audit.view': true,
    };
  }
}

export const permissionService = new PermissionServiceClass();
export default permissionService;