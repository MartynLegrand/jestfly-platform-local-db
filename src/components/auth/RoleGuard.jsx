import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Shield, AlertTriangle, Loader2 } from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import { createPageUrl } from "@/utils";

/**
 * Role Guard Component
 * Protects pages/components based on user persona and permissions
 * 
 * Usage:
 * <RoleGuard allowedRoles={["artist", "admin"]}>
 *   <ProtectedContent />
 * </RoleGuard>
 */

const RoleGuard = ({ 
  children, 
  allowedRoles = [], 
  requireOfficial = false,
  fallback = null,
  redirectTo = null 
}) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        setUser(null);
      }
      setLoading(false);
    };
    loadUser();
  }, []);

  // Fetch user profile to get persona
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['role-guard-profile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.Profile.filter({ created_by: user?.email });
      return profiles[0] || null;
    },
    enabled: !!user?.email
  });

  const isLoading = loading || profileLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not logged in
  if (!user) {
    if (redirectTo) {
      window.location.href = redirectTo;
      return null;
    }
    return fallback || (
      <AccessDenied 
        title="Authentication Required"
        message="Please log in to access this page."
        showLogin
      />
    );
  }

  // Check role based on profile persona or user role
  const userPersona = profile?.persona_type || 'fan';
  const userRole = user.role || 'user';
  
  // Admin role from Base44 auth always has access
  const isAdmin = userRole === 'admin';
  const hasAllowedRole = allowedRoles.length === 0 || 
                         allowedRoles.includes(userPersona) || 
                         (isAdmin && allowedRoles.includes('admin'));

  // Check official artist requirement
  const isOfficial = profile?.is_official_artist || false;
  const meetsOfficialRequirement = !requireOfficial || isOfficial || isAdmin;

  if (!hasAllowedRole || !meetsOfficialRequirement) {
    if (redirectTo) {
      window.location.href = redirectTo;
      return null;
    }
    return fallback || (
      <AccessDenied 
        title="Access Denied"
        message={`This page requires ${allowedRoles.join(' or ')} access.`}
        currentRole={userPersona}
      />
    );
  }

  return children;
};

// Access Denied Component
const AccessDenied = ({ title, message, currentRole, showLogin }) => (
  <div className="flex items-center justify-center min-h-[400px] p-6">
    <JCard className="max-w-md text-center p-8">
      <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
        <Shield className="h-8 w-8 text-red-400" />
      </div>
      <h2 className="text-xl font-semibold text-textPrimary mb-2">{title}</h2>
      <p className="text-textSecondary mb-6">{message}</p>
      {currentRole && (
        <p className="text-xs text-textSecondary mb-4">
          Your current role: <span className="text-primary capitalize">{currentRole}</span>
        </p>
      )}
      <div className="flex gap-3 justify-center">
        {showLogin ? (
          <JButton onClick={() => base44.auth.redirectToLogin()}>
            Log In
          </JButton>
        ) : (
          <JButton variant="outline" onClick={() => window.history.back()}>
            Go Back
          </JButton>
        )}
        <JButton variant="ghost" onClick={() => window.location.href = createPageUrl("Landing")}>
          Home
        </JButton>
      </div>
    </JCard>
  </div>
);

// HOC version for wrapping entire pages
export const withRoleGuard = (WrappedComponent, options = {}) => {
  return function GuardedComponent(props) {
    return (
      <RoleGuard {...options}>
        <WrappedComponent {...props} />
      </RoleGuard>
    );
  };
};

export default RoleGuard;