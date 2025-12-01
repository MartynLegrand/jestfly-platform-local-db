import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

const DesignTokensContext = createContext(null);

// Safe tokens with all properties guaranteed
const createSafeTokens = (tokens) => ({
  colors: { 
    primary: "#4F46E5",
    primaryHover: "#4338CA",
    background: "#050509",
    backgroundAlt: "#0A0A12",
    surface: "#101018",
    surfaceAlt: "#18181F",
    textPrimary: "#F5F5F7",
    textSecondary: "#A0A0AA",
    borderSubtle: "rgba(255,255,255,0.08)",
    accentSuccess: "#22c55e",
    accentWarning: "#eab308",
    accentDanger: "#ef4444",
    accentInfo: "#3b82f6",
    ...(tokens?.colors || {})
  },
  typography: { 
    fontFamily: "Inter, system-ui, sans-serif",
    fontSizeBase: "16px",
    fontSizeXs: "12px",
    fontSizeSm: "14px",
    fontSizeLg: "18px",
    fontSizeXl: "20px",
    fontSize2xl: "24px",
    ...(tokens?.typography || {})
  },
  spacing: { 
    borderRadius: "12px",
    borderRadiusSm: "8px",
    borderRadiusLg: "16px",
    ...(tokens?.spacing || {})
  },
  effects: { 
    glassBlur: "12px",
    glassOpacity: 0.05,
    glowIntensity: 0.3,
    shadowSoft: "0 4px 24px rgba(0,0,0,0.3)",
    ...(tokens?.effects || {})
  },
  components: { 
    buttonBorderRadius: "8px",
    cardBorderRadius: "12px",
    ...(tokens?.components || {})
  }
});

// Default tokens
const defaultTokens = {
  colors: {
    primary: "#4F46E5",
    primaryHover: "#4338CA",
    background: "#050509",
    backgroundAlt: "#0A0A12",
    surface: "#101018",
    surfaceAlt: "#18181F",
    textPrimary: "#F5F5F7",
    textSecondary: "#A0A0AA",
    borderSubtle: "rgba(255,255,255,0.08)",
    accentSuccess: "#22c55e",
    accentWarning: "#eab308",
    accentDanger: "#ef4444",
    accentInfo: "#3b82f6"
  },
  typography: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSizeBase: "16px",
    fontSizeXs: "12px",
    fontSizeSm: "14px",
    fontSizeLg: "18px",
    fontSizeXl: "20px",
    fontSize2xl: "24px",
    fontSize3xl: "30px",
    fontSize4xl: "36px",
    fontSize5xl: "48px",
    lineHeightTight: "1.25",
    lineHeightNormal: "1.5",
    lineHeightRelaxed: "1.75"
  },
  spacing: {
    borderRadius: "12px",
    borderRadiusSm: "8px",
    borderRadiusLg: "16px",
    borderRadiusFull: "9999px",
    spacingXs: "4px",
    spacingSm: "8px",
    spacingMd: "16px",
    spacingLg: "24px",
    spacingXl: "32px"
  },
  effects: {
    glassBlur: "12px",
    glassOpacity: 0.05,
    glowIntensity: 0.3,
    shadowSoft: "0 4px 24px rgba(0,0,0,0.3)",
    shadowCard: "0 8px 32px rgba(0,0,0,0.4)",
    transitionFast: "150ms",
    transitionNormal: "300ms",
    transitionSlow: "500ms"
  },
  components: {
    buttonBorderRadius: "8px",
    cardBorderRadius: "12px",
    inputBorderRadius: "8px",
    badgeBorderRadius: "9999px",
    avatarBorderRadius: "12px"
  }
};

// Apply tokens to CSS variables
function applyTokensToDOM(tokens) {
  const root = document.documentElement;
  
  // Colors
  if (tokens.colors) {
    Object.entries(tokens.colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
  }
  
  // Typography
  if (tokens.typography) {
    Object.entries(tokens.typography).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
  }
  
  // Spacing
  if (tokens.spacing) {
    Object.entries(tokens.spacing).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
  }
  
  // Effects
  if (tokens.effects) {
    Object.entries(tokens.effects).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, typeof value === 'number' ? value : value);
    });
  }
  
  // Components
  if (tokens.components) {
    Object.entries(tokens.components).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
  }
}

export function DesignTokensProvider({ children }) {
  const [tokens, setTokens] = useState(defaultTokens);

  // Apply default tokens to DOM immediately on mount
  useEffect(() => {
    applyTokensToDOM(defaultTokens);
  }, []);

  const { data: savedTokens } = useQuery({
    queryKey: ['design-tokens'],
    queryFn: async () => {
      try {
        const results = await base44.entities.DesignTokens.filter({ config_key: 'main', is_active: true });
        return results[0] || null;
      } catch (e) {
        console.warn('Design tokens not found, using defaults');
        return null;
      }
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    retry: false,
  });

  useEffect(() => {
    if (savedTokens) {
      const mergedTokens = {
        colors: { ...defaultTokens.colors, ...(savedTokens.colors || {}) },
        typography: { ...defaultTokens.typography, ...(savedTokens.typography || {}) },
        spacing: { ...defaultTokens.spacing, ...(savedTokens.spacing || {}) },
        effects: { ...defaultTokens.effects, ...(savedTokens.effects || {}) },
        components: { ...defaultTokens.components, ...(savedTokens.components || {}) }
      };
      setTokens(mergedTokens);
      applyTokensToDOM(mergedTokens);
    } else {
      setTokens(defaultTokens);
      applyTokensToDOM(defaultTokens);
    }
  }, [savedTokens]);

  const updateTokens = (newTokens) => {
    const merged = {
      colors: { ...tokens.colors, ...newTokens.colors },
      typography: { ...tokens.typography, ...newTokens.typography },
      spacing: { ...tokens.spacing, ...newTokens.spacing },
      effects: { ...tokens.effects, ...newTokens.effects },
      components: { ...tokens.components, ...newTokens.components }
    };
    setTokens(merged);
    applyTokensToDOM(merged);
  };

  return (
    <DesignTokensContext.Provider value={{ tokens, updateTokens, defaultTokens }}>
      {children}
    </DesignTokensContext.Provider>
  );
}

export function useDesignTokens() {
  const context = useContext(DesignTokensContext);
  
  // Always return valid tokens even outside provider
  if (!context) {
    return { 
      tokens: defaultTokens, 
      updateTokens: () => {}, 
      defaultTokens 
    };
  }
  
  // Ensure tokens always exists with all required properties
  const safeTokens = {
    colors: { ...defaultTokens.colors, ...(context.tokens?.colors || {}) },
    typography: { ...defaultTokens.typography, ...(context.tokens?.typography || {}) },
    spacing: { ...defaultTokens.spacing, ...(context.tokens?.spacing || {}) },
    effects: { ...defaultTokens.effects, ...(context.tokens?.effects || {}) },
    components: { ...defaultTokens.components, ...(context.tokens?.components || {}) }
  };
  
  return {
    tokens: safeTokens,
    updateTokens: context.updateTokens || (() => {}),
    defaultTokens: context.defaultTokens || defaultTokens
  };
}

export { defaultTokens };