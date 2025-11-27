import { base44 } from "@/api/base44Client";

// RBAC Permission Service
// Granular role-based access control for all platform operations

const DEFAULT_PERMISSIONS = {
  fan: {
    profile: ['read', 'update_own'],
    community: ['read', 'create_post', 'like', 'comment'],
    store: ['read', 'purchase'],
    airdrop: ['read', 'claim'],
    nft: ['read', 'purchase', 'stake'],
    wallet: ['read', 'transfer'],
  },
  artist: {
    profile: ['read', 'update_own'],
    community: ['read', 'create_post', 'like', 'comment', 'moderate_own'],
    store: ['read', 'purchase', 'create_own', 'update_own', 'delete_own'],
    airdrop: ['read', 'claim', 'create_own', 'update_own'],
    nft: ['read', 'purchase', 'stake', 'create', 'update_own', 'list_for_sale'],
    wallet: ['read', 'transfer'],
    bookings: ['read_own', 'accept', 'reject'],
    presskit: ['read_own', 'update_own'],
    planner: ['full_access'],
  },
  staff: {
    profile: ['read', 'update_own'],
    community: ['read', 'create_post', 'like', 'comment', 'moderate_all'],
    store: ['read', 'moderate'],
    airdrop: ['read'],
    nft: ['read', 'moderate'],
    users: ['read', 'update_basic'],
    demos: ['read', 'review', 'approve', 'reject'],
  },
  operator: {
    // All staff permissions plus
    profile: ['read', 'update_all'],
    community: ['full_access'],
    store: ['full_access'],
    airdrop: ['full_access'],
    nft: ['full_access'],
    users: ['read', 'update', 'suspend'],
    analytics: ['read'],
    config: ['read', 'update'],
  },
  sysadmin: {
    // Full access to everything
    '*': ['full_access'],
  }
};

class PermissionServiceClass {
  constructor() {
    this.cachedPermissions = null;
    this.cacheExpiry = null;
  }

  async getPermissions(userProfile) {
    // Check cache first
    if (this.cachedPermissions && this.cacheExpiry > Date.now()) {
      return this.cachedPermissions;
    }

    const personaType = userProfile?.persona_type || 'fan';
    const basePermissions = DEFAULT_PERMISSIONS[personaType] || DEFAULT_PERMISSIONS.fan;

    // Try to load custom permissions from DB
    try {
      const customPerms = await base44.entities.RolePermission.filter({ 
        role: personaType 
      });
      
      if (customPerms.length > 0) {
        // Merge custom permissions with defaults
        const merged = { ...basePermissions };
        customPerms.forEach(perm => {
          if (perm.module && perm.actions) {
            merged[perm.module] = perm.actions;
          }
        });
        this.cachedPermissions = merged;
      } else {
        this.cachedPermissions = basePermissions;
      }
    } catch {
      this.cachedPermissions = basePermissions;
    }

    // Cache for 5 minutes
    this.cacheExpiry = Date.now() + 5 * 60 * 1000;
    return this.cachedPermissions;
  }

  async can(userProfile, module, action) {
    const permissions = await this.getPermissions(userProfile);
    
    // Sysadmin has full access
    if (permissions['*']?.includes('full_access')) {
      return true;
    }

    const modulePerms = permissions[module];
    if (!modulePerms) return false;

    // Check for full_access on module
    if (modulePerms.includes('full_access')) return true;

    // Check specific action
    return modulePerms.includes(action);
  }

  async canAccessPage(userProfile, pageName) {
    const personaType = userProfile?.persona_type || 'fan';
    
    // Page access rules
    const pageRules = {
      // Admin pages
      AdminDashboard: ['sysadmin', 'operator'],
      AdminUsers: ['sysadmin', 'operator', 'staff'],
      AdminAnalytics: ['sysadmin', 'operator'],
      AdminModules: ['sysadmin'],
      AdminNavigation: ['sysadmin'],
      AdminTheme: ['sysadmin', 'operator'],
      AdminPermissions: ['sysadmin'],
      AdminAudit: ['sysadmin', 'operator'],
      AdminBrain: ['sysadmin'],
      AdminChangelog: ['sysadmin', 'operator'],
      AdminRadio: ['sysadmin', 'operator'],
      AdminLive: ['sysadmin', 'operator'],
      AdminMedia: ['sysadmin', 'operator', 'staff'],
      AdminDesignSystem: ['sysadmin'],
      AdminIntegrations: ['sysadmin'],
      AdminChallenges: ['sysadmin', 'operator'],
      AdminAchievements: ['sysadmin', 'operator'],
      
      // Staff pages
      StaffDashboard: ['sysadmin', 'operator', 'staff'],
      
      // Artist pages (official only)
      ArtistDashboard: ['sysadmin', 'operator', 'artist'],
      ArtistFanbase: ['sysadmin', 'operator', 'artist'],
      ArtistCommunity: ['sysadmin', 'operator', 'artist'],
      ArtistStore: ['sysadmin', 'operator', 'artist'],
      ArtistAirdrop: ['sysadmin', 'operator', 'artist'],
      ArtistNFT: ['sysadmin', 'operator', 'artist'],
      ArtistPlanner: ['sysadmin', 'operator', 'artist'],
      ArtistBookings: ['sysadmin', 'operator', 'artist'],
      ArtistSettings: ['sysadmin', 'operator', 'artist'],
      ArtistPresskit: ['sysadmin', 'operator', 'artist'],
      ArtistNftLab: ['sysadmin', 'operator', 'artist'],
      ArtistNftGenerator: ['sysadmin', 'operator', 'artist'],
      NftCardLab: ['sysadmin', 'operator', 'artist'],
      
      // Fan pages (all authenticated)
      FanDashboard: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
      FanCommunity: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
      FanStore: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
      FanAirdrop: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
      FanProfile: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
      FanResources: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
      FanDemoSubmission: ['sysadmin', 'operator', 'staff', 'artist', 'fan'],
    };

    const allowedRoles = pageRules[pageName];
    if (!allowedRoles) return true; // Public page or not restricted

    return allowedRoles.includes(personaType);
  }

  async requirePermission(userProfile, module, action) {
    const hasPermission = await this.can(userProfile, module, action);
    if (!hasPermission) {
      throw new Error(`Permission denied: ${module}.${action}`);
    }
    return true;
  }

  clearCache() {
    this.cachedPermissions = null;
    this.cacheExpiry = null;
  }
}

export const PermissionService = new PermissionServiceClass();

// React hook for permissions
export function usePermission(userProfile, module, action) {
  const [hasPermission, setHasPermission] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    PermissionService.can(userProfile, module, action)
      .then(setHasPermission)
      .finally(() => setLoading(false));
  }, [userProfile, module, action]);

  return { hasPermission, loading };
}

import React from 'react';

// Permission gate component
export function PermissionGate({ 
  userProfile, 
  module, 
  action, 
  children, 
  fallback = null 
}) {
  const { hasPermission, loading } = usePermission(userProfile, module, action);

  if (loading) return null;
  if (!hasPermission) return fallback;
  return children;
}