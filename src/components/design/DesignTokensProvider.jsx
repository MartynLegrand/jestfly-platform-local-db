import React, { createContext, useContext, useEffect, useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

// Pre-computed immutable fallback tokens - NEVER null/undefined
const SAFE_FALLBACK_TOKENS = Object.freeze({
  colors: Object.freeze({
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
  }),
  typography: Object.freeze({
    fontFamily: "Inter, system-ui, sans-serif",
    fontSizeBase: "16px",
    fontSizeXs: "12px",
    fontSizeSm: "14px",
    fontSizeLg: "18px",
    fontSizeXl: "20px",
    fontSize2xl: "24px",
  }),
  spacing: Object.freeze({
    borderRadius: "12px",
    borderRadiusSm: "8px",
    borderRadiusLg: "16px",
  }),
  effects: Object.freeze({
    glassBlur: "12px",
    glassOpacity: 0.05,
    glowIntensity: 0.3,
    shadowSoft: "0 4px 24px rgba(0,0,0,0.3)",
  }),
  components: Object.freeze({
    buttonBorderRadius: "8px",
    cardBorderRadius: "12px",
  }),
});

const DesignTokensContext = createContext({
  tokens: SAFE_FALLBACK_TOKENS,
  updateTokens: () => {},
  defaultTokens: SAFE_FALLBACK_TOKENS,
});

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
  // Initialize with safe tokens that guarantee all properties exist
  const [tokens, setTokens] = useState(() => createSafeTokens(defaultTokens));

  // Apply default tokens to DOM immediately on mount
  useEffect(() => {
    applyTokensToDOM(createSafeTokens(defaultTokens));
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
    // Always use createSafeTokens to guarantee all properties exist
    const safeTokens = savedTokens 
      ? createSafeTokens({
          colors: { ...defaultTokens.colors, ...(savedTokens.colors || {}) },
          typography: { ...defaultTokens.typography, ...(savedTokens.typography || {}) },
          spacing: { ...defaultTokens.spacing, ...(savedTokens.spacing || {}) },
          effects: { ...defaultTokens.effects, ...(savedTokens.effects || {}) },
          components: { ...defaultTokens.components, ...(savedTokens.components || {}) }
        })
      : createSafeTokens(defaultTokens);
    
    setTokens(safeTokens);
    applyTokensToDOM(safeTokens);
  }, [savedTokens]);

  const updateTokens = (newTokens) => {
    const merged = createSafeTokens({
      colors: { ...tokens.colors, ...(newTokens?.colors || {}) },
      typography: { ...tokens.typography, ...(newTokens?.typography || {}) },
      spacing: { ...tokens.spacing, ...(newTokens?.spacing || {}) },
      effects: { ...tokens.effects, ...(newTokens?.effects || {}) },
      components: { ...tokens.components, ...(newTokens?.components || {}) }
    });
    setTokens(merged);
    applyTokensToDOM(merged);
  };

  return (
    <DesignTokensContext.Provider value={{ tokens, updateTokens, defaultTokens }}>
      {children}
    </DesignTokensContext.Provider>
  );
}

// Pre-computed safe fallback tokens (never changes)
const FALLBACK_TOKENS = Object.freeze({
  colors: Object.freeze({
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
  }),
  typography: Object.freeze({
    fontFamily: "Inter, system-ui, sans-serif",
    fontSizeBase: "16px",
    fontSizeXs: "12px",
    fontSizeSm: "14px",
    fontSizeLg: "18px",
    fontSizeXl: "20px",
    fontSize2xl: "24px",
  }),
  spacing: Object.freeze({
    borderRadius: "12px",
    borderRadiusSm: "8px",
    borderRadiusLg: "16px",
  }),
  effects: Object.freeze({
    glassBlur: "12px",
    glassOpacity: 0.05,
    glowIntensity: 0.3,
    shadowSoft: "0 4px 24px rgba(0,0,0,0.3)",
  }),
  components: Object.freeze({
    buttonBorderRadius: "8px",
    cardBorderRadius: "12px",
  }),
});

const FALLBACK_RESPONSE = Object.freeze({
  tokens: FALLBACK_TOKENS,
  updateTokens: () => {},
  defaultTokens: FALLBACK_TOKENS,
});

export function useDesignTokens() {
  const context = useContext(DesignTokensContext);
  
  // Always return valid tokens even outside provider
  if (!context || !context.tokens) {
    return FALLBACK_RESPONSE;
  }
  
  // Ensure tokens always have all required properties with deep safety check
  const tokens = context.tokens;
  
  // Quick validation - if colors.primary exists, assume tokens are valid
  if (tokens?.colors?.primary) {
    return {
      tokens,
      updateTokens: context.updateTokens || (() => {}),
      defaultTokens: FALLBACK_TOKENS,
    };
  }
  
  // Fallback: merge with safe defaults
  const safeTokens = createSafeTokens(tokens);
  
  return {
    tokens: safeTokens,
    updateTokens: context.updateTokens || (() => {}),
    defaultTokens: FALLBACK_TOKENS,
  };
}

export { defaultTokens, createSafeTokens };