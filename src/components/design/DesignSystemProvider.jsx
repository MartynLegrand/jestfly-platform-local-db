import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';

// Tokens padrão do Jestfly (Dark Nebula theme)
const DEFAULT_TOKENS = {
  colors: {
    // Backgrounds
    bgPrimary: '#050509',
    bgSecondary: '#0a0a12',
    bgTertiary: '#12121a',
    bgCard: 'rgba(15,15,25,0.8)',
    bgGlass: 'rgba(255,255,255,0.03)',
    
    // Text
    textPrimary: '#ffffff',
    textSecondary: '#a1a1aa',
    textMuted: '#52525b',
    
    // Brand
    primary: '#8B5CF6',
    primaryHover: '#7C3AED',
    primaryGlow: 'rgba(139,92,246,0.4)',
    
    secondary: '#3B82F6',
    secondaryHover: '#2563EB',
    
    accent: '#10B981',
    accentHover: '#059669',
    
    // Status
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
    
    // Borders
    border: 'rgba(255,255,255,0.08)',
    borderHover: 'rgba(255,255,255,0.15)',
    borderActive: 'rgba(139,92,246,0.5)',
    
    // Rarity (NFT)
    rarityCommon: '#6B7280',
    rarityUncommon: '#10B981',
    rarityRare: '#3B82F6',
    rarityEpic: '#8B5CF6',
    rarityLegendary: '#F59E0B',
  },
  
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    '2xl': '3rem',
    '3xl': '4rem',
  },
  
  borders: {
    radiusSm: '0.375rem',
    radiusMd: '0.5rem',
    radiusLg: '0.75rem',
    radiusXl: '1rem',
    radius2xl: '1.5rem',
    radiusFull: '9999px',
  },
  
  typography: {
    fontFamily: "'Inter', system-ui, sans-serif",
    fontSizeXs: '0.75rem',
    fontSizeSm: '0.875rem',
    fontSizeMd: '1rem',
    fontSizeLg: '1.125rem',
    fontSizeXl: '1.25rem',
    fontSize2xl: '1.5rem',
    fontSize3xl: '2rem',
    fontWeightNormal: '400',
    fontWeightMedium: '500',
    fontWeightSemibold: '600',
    fontWeightBold: '700',
  },
  
  effects: {
    shadowSm: '0 1px 2px rgba(0,0,0,0.3)',
    shadowMd: '0 4px 6px rgba(0,0,0,0.4)',
    shadowLg: '0 10px 25px rgba(0,0,0,0.5)',
    shadowGlow: '0 0 20px',
    blurSm: '4px',
    blurMd: '8px',
    blurLg: '16px',
    blurXl: '24px',
    transitionFast: '150ms ease',
    transitionNormal: '300ms ease',
    transitionSlow: '500ms ease',
  },
};

// Configurações padrão por componente
const DEFAULT_COMPONENT_CONFIGS = {
  // Primitives
  JButton: {
    category: 'primitives',
    display_name: 'JButton',
    description: 'Botão principal do sistema',
    config: {
      colors: {
        primary: DEFAULT_TOKENS.colors.primary,
        hover: DEFAULT_TOKENS.colors.primaryHover,
        text: DEFAULT_TOKENS.colors.textPrimary,
        glow: DEFAULT_TOKENS.colors.primaryGlow,
      },
      borders: { radius: DEFAULT_TOKENS.borders.radiusMd },
      spacing: { padding: '0.5rem 1rem' },
      effects: { transition: DEFAULT_TOKENS.effects.transitionFast },
    },
  },
  JBadge: {
    category: 'primitives',
    display_name: 'JBadge',
    description: 'Badges e etiquetas',
    config: {
      colors: {
        primary: DEFAULT_TOKENS.colors.primary,
        background: 'rgba(139,92,246,0.2)',
        border: 'rgba(139,92,246,0.3)',
      },
      borders: { radius: DEFAULT_TOKENS.borders.radiusFull },
      typography: { fontSize: DEFAULT_TOKENS.typography.fontSizeXs },
    },
  },
  JCard: {
    category: 'primitives',
    display_name: 'JCard',
    description: 'Card básico',
    config: {
      colors: {
        background: DEFAULT_TOKENS.colors.bgCard,
        border: DEFAULT_TOKENS.colors.border,
      },
      borders: { radius: DEFAULT_TOKENS.borders.radiusLg },
      effects: { blur: DEFAULT_TOKENS.effects.blurMd },
    },
  },
  JInput: {
    category: 'forms',
    display_name: 'JInput',
    description: 'Campo de entrada de texto',
    config: {
      colors: {
        background: 'rgba(255,255,255,0.05)',
        border: DEFAULT_TOKENS.colors.border,
        text: DEFAULT_TOKENS.colors.textPrimary,
        placeholder: DEFAULT_TOKENS.colors.textMuted,
      },
      borders: { radius: DEFAULT_TOKENS.borders.radiusMd },
    },
  },
  JAvatar: {
    category: 'primitives',
    display_name: 'JAvatar',
    description: 'Avatar de usuário',
    config: {
      colors: {
        background: DEFAULT_TOKENS.colors.bgTertiary,
        border: DEFAULT_TOKENS.colors.border,
      },
      borders: { radius: DEFAULT_TOKENS.borders.radiusFull },
    },
  },
  
  // Layout
  GlassCard: {
    category: 'layout',
    display_name: 'GlassCard',
    description: 'Card com efeito glassmorphism',
    config: {
      colors: {
        background: 'rgba(15,15,25,0.6)',
        border: 'rgba(255,255,255,0.08)',
        glow: 'rgba(139,92,246,0.1)',
      },
      borders: { radius: DEFAULT_TOKENS.borders.radiusXl },
      effects: { blur: DEFAULT_TOKENS.effects.blurLg },
    },
  },
  GlassBanner: {
    category: 'layout',
    display_name: 'GlassBanner',
    description: 'Banner com glassmorphism',
    config: {
      colors: {
        background: 'rgba(15,15,25,0.8)',
        border: 'rgba(255,255,255,0.1)',
      },
      borders: { radius: DEFAULT_TOKENS.borders.radius2xl },
    },
  },
  PageShell: {
    category: 'layout',
    display_name: 'PageShell',
    description: 'Container de página',
    config: {
      colors: { background: DEFAULT_TOKENS.colors.bgPrimary },
      spacing: { padding: '1.5rem' },
    },
  },
  
  // NFT
  NFTStoreCard: {
    category: 'nft',
    display_name: 'NFTStoreCard',
    description: 'Card de NFT na loja',
    config: {
      colors: {
        glow: DEFAULT_TOKENS.colors.primaryGlow,
        accent: DEFAULT_TOKENS.colors.primary,
      },
      effects: { transition: DEFAULT_TOKENS.effects.transitionNormal },
    },
  },
  BasicCard: {
    category: 'nft',
    display_name: 'BasicCard',
    description: 'Template NFT básico',
    config: {
      borders: { radius: '20px' },
      effects: { shadow: DEFAULT_TOKENS.effects.shadowLg },
    },
  },
  HolographicCard: {
    category: 'nft',
    display_name: 'HolographicCard',
    description: 'Template NFT holográfico',
    config: {
      colors: { primaryHue: '280' },
      effects: { holoIntensity: '80' },
    },
  },
  PremiumCard: {
    category: 'nft',
    display_name: 'PremiumCard',
    description: 'Template NFT premium',
    config: {
      colors: { metalType: 'gold' },
    },
  },
  
  // Gamification
  BadgeCard: {
    category: 'gamification',
    display_name: 'BadgeCard',
    description: 'Card de conquista/badge',
    config: {
      colors: {
        background: DEFAULT_TOKENS.colors.bgCard,
        accent: DEFAULT_TOKENS.colors.accent,
      },
    },
  },
  ChallengeCard: {
    category: 'gamification',
    display_name: 'ChallengeCard',
    description: 'Card de desafio',
    config: {
      colors: {
        progress: DEFAULT_TOKENS.colors.primary,
      },
    },
  },
  LeaderboardWidget: {
    category: 'gamification',
    display_name: 'LeaderboardWidget',
    description: 'Widget de ranking',
    config: {
      colors: {
        first: '#FFD700',
        second: '#C0C0C0',
        third: '#CD7F32',
      },
    },
  },
  UserSeal: {
    category: 'gamification',
    display_name: 'UserSeal',
    description: 'Selo de nível do usuário',
    config: {
      colors: {
        glow: DEFAULT_TOKENS.colors.primaryGlow,
      },
    },
  },
  
  // Economy
  CoinBalanceCard: {
    category: 'economy',
    display_name: 'CoinBalanceCard',
    description: 'Card de saldo JestCoin',
    config: {
      colors: {
        accent: DEFAULT_TOKENS.colors.accent,
        glow: 'rgba(16,185,129,0.3)',
      },
    },
  },
  TransactionList: {
    category: 'economy',
    display_name: 'TransactionList',
    description: 'Lista de transações',
    config: {
      colors: {
        earn: DEFAULT_TOKENS.colors.success,
        spend: DEFAULT_TOKENS.colors.error,
      },
    },
  },
  
  // Community
  PostCard: {
    category: 'community',
    display_name: 'PostCard',
    description: 'Card de post da comunidade',
    config: {
      colors: {
        background: DEFAULT_TOKENS.colors.bgCard,
        border: DEFAULT_TOKENS.colors.border,
      },
    },
  },
  ActivityCard: {
    category: 'community',
    display_name: 'ActivityCard',
    description: 'Card de atividade',
    config: {},
  },
  
  // Feedback
  LoadingState: {
    category: 'feedback',
    display_name: 'LoadingState',
    description: 'Estado de carregamento',
    config: {
      colors: { spinner: DEFAULT_TOKENS.colors.primary },
    },
  },
  EmptyState: {
    category: 'feedback',
    display_name: 'EmptyState',
    description: 'Estado vazio',
    config: {
      colors: { icon: DEFAULT_TOKENS.colors.textMuted },
    },
  },
  ErrorState: {
    category: 'feedback',
    display_name: 'ErrorState',
    description: 'Estado de erro',
    config: {
      colors: { icon: DEFAULT_TOKENS.colors.error },
    },
  },
};

const DesignSystemContext = createContext({
  tokens: DEFAULT_TOKENS,
  componentConfigs: DEFAULT_COMPONENT_CONFIGS,
  getComponentConfig: () => ({}),
  updateComponentConfig: async () => {},
  resetToDefaults: async () => {},
  isLoading: false,
});

export function DesignSystemProvider({ children }) {
  const [componentConfigs, setComponentConfigs] = useState(DEFAULT_COMPONENT_CONFIGS);

  // Carregar configs do banco
  const { data: savedConfigs = [], isLoading, refetch } = useQuery({
    queryKey: ['ui-component-configs'],
    queryFn: () => base44.entities.UIComponentConfig.list(),
    staleTime: 1000 * 60 * 5, // 5 min cache
  });

  // Merge configs salvos com defaults
  useEffect(() => {
    if (savedConfigs.length > 0) {
      const merged = { ...DEFAULT_COMPONENT_CONFIGS };
      savedConfigs.forEach(saved => {
        if (saved.is_active && merged[saved.component_id]) {
          merged[saved.component_id] = {
            ...merged[saved.component_id],
            ...saved,
            config: {
              ...merged[saved.component_id].config,
              ...saved.config,
            },
          };
        }
      });
      setComponentConfigs(merged);
    }
  }, [savedConfigs]);

  // Obter config de um componente específico
  const getComponentConfig = (componentId, pageOverride = null) => {
    const base = componentConfigs[componentId]?.config || {};
    if (pageOverride) {
      const overrides = componentConfigs[componentId]?.page_overrides?.[pageOverride] || {};
      return { ...base, ...overrides };
    }
    return base;
  };

  // Atualizar config de um componente
  const updateComponentConfig = async (componentId, newConfig) => {
    const existing = savedConfigs.find(c => c.component_id === componentId);
    const defaultConfig = DEFAULT_COMPONENT_CONFIGS[componentId];
    
    const data = {
      component_id: componentId,
      category: defaultConfig?.category || 'primitives',
      display_name: defaultConfig?.display_name || componentId,
      description: defaultConfig?.description || '',
      config: newConfig,
      is_active: true,
    };

    if (existing) {
      await base44.entities.UIComponentConfig.update(existing.id, data);
    } else {
      await base44.entities.UIComponentConfig.create(data);
    }
    
    refetch();
  };

  // Resetar para defaults
  const resetToDefaults = async (componentId = null) => {
    if (componentId) {
      const existing = savedConfigs.find(c => c.component_id === componentId);
      if (existing) {
        await base44.entities.UIComponentConfig.delete(existing.id);
      }
    } else {
      // Reset all
      for (const config of savedConfigs) {
        await base44.entities.UIComponentConfig.delete(config.id);
      }
    }
    refetch();
  };

  return (
    <DesignSystemContext.Provider
      value={{
        tokens: DEFAULT_TOKENS,
        componentConfigs,
        getComponentConfig,
        updateComponentConfig,
        resetToDefaults,
        isLoading,
      }}
    >
      {children}
    </DesignSystemContext.Provider>
  );
}

export function useDesignSystem() {
  return useContext(DesignSystemContext);
}

export function useComponentConfig(componentId, pageOverride = null) {
  const { getComponentConfig } = useDesignSystem();
  return getComponentConfig(componentId, pageOverride);
}

export { DEFAULT_TOKENS, DEFAULT_COMPONENT_CONFIGS };