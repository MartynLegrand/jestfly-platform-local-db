/**
 * JESTFLY DESIGN TOKENS
 * Single source of truth for all design decisions
 * Use these tokens across all components for consistency
 */

// ===========================================
// COLOR TOKENS
// ===========================================
export const colors = {
  // Brand
  primary: {
    DEFAULT: '#4F46E5',
    50: 'rgba(79, 70, 229, 0.05)',
    100: 'rgba(79, 70, 229, 0.10)',
    200: 'rgba(79, 70, 229, 0.20)',
    300: 'rgba(79, 70, 229, 0.30)',
    400: 'rgba(79, 70, 229, 0.40)',
    500: '#4F46E5',
    600: '#4338CA',
    700: '#3730A3',
  },
  
  // Backgrounds (Dark Theme)
  background: {
    base: '#050509',
    alt: '#070712',
    elevated: '#0A0A14',
  },
  
  surface: {
    base: '#101018',
    alt: '#111119',
    hover: '#16161F',
    active: '#1A1A24',
  },
  
  // Text
  text: {
    primary: '#F5F5F7',
    secondary: '#A0A0AA',
    tertiary: '#6B6B76',
    muted: '#4A4A55',
    inverse: '#050509',
  },
  
  // Borders
  border: {
    subtle: 'rgba(255, 255, 255, 0.04)',
    default: 'rgba(255, 255, 255, 0.08)',
    strong: 'rgba(255, 255, 255, 0.12)',
    focus: 'rgba(79, 70, 229, 0.50)',
  },
  
  // Status/Semantic
  status: {
    success: '#22C55E',
    successSoft: 'rgba(34, 197, 94, 0.15)',
    warning: '#EAB308',
    warningSoft: 'rgba(234, 179, 8, 0.15)',
    error: '#EF4444',
    errorSoft: 'rgba(239, 68, 68, 0.15)',
    info: '#3B82F6',
    infoSoft: 'rgba(59, 130, 246, 0.15)',
  },
  
  // Accent Colors (for variety)
  accent: {
    purple: '#A855F7',
    pink: '#EC4899',
    cyan: '#06B6D4',
    amber: '#F59E0B',
    emerald: '#10B981',
  },
  
  // Rarity (NFT/Gaming)
  rarity: {
    common: '#9CA3AF',
    uncommon: '#22C55E',
    rare: '#3B82F6',
    epic: '#A855F7',
    legendary: '#F59E0B',
  },
};

// ===========================================
// TYPOGRAPHY TOKENS
// ===========================================
export const typography = {
  fontFamily: {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    mono: "'JetBrains Mono', 'Fira Code', monospace",
  },
  
  fontSize: {
    xs: '0.75rem',      // 12px
    sm: '0.875rem',     // 14px
    base: '1rem',       // 16px
    lg: '1.125rem',     // 18px
    xl: '1.25rem',      // 20px
    '2xl': '1.5rem',    // 24px
    '3xl': '1.875rem',  // 30px
    '4xl': '2.25rem',   // 36px
    '5xl': '3rem',      // 48px
    '6xl': '3.75rem',   // 60px
  },
  
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  
  lineHeight: {
    tight: 1.2,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },
  
  letterSpacing: {
    tighter: '-0.05em',
    tight: '-0.025em',
    normal: '0',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },
};

// ===========================================
// SPACING TOKENS
// ===========================================
export const spacing = {
  0: '0',
  0.5: '0.125rem',  // 2px
  1: '0.25rem',     // 4px
  1.5: '0.375rem',  // 6px
  2: '0.5rem',      // 8px
  2.5: '0.625rem',  // 10px
  3: '0.75rem',     // 12px
  3.5: '0.875rem',  // 14px
  4: '1rem',        // 16px
  5: '1.25rem',     // 20px
  6: '1.5rem',      // 24px
  7: '1.75rem',     // 28px
  8: '2rem',        // 32px
  9: '2.25rem',     // 36px
  10: '2.5rem',     // 40px
  12: '3rem',       // 48px
  14: '3.5rem',     // 56px
  16: '4rem',       // 64px
  20: '5rem',       // 80px
  24: '6rem',       // 96px
};

// ===========================================
// LAYOUT TOKENS
// ===========================================
export const layout = {
  maxWidth: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1400px',
    '7xl': '1600px',
    full: '100%',
  },
  
  containerPadding: {
    mobile: '1rem',
    tablet: '1.5rem',
    desktop: '2rem',
  },
  
  sidebar: {
    width: '256px',
    collapsedWidth: '72px',
  },
  
  topbar: {
    height: '64px',
  },
  
  radioPlayer: {
    height: '72px',
  },
};

// ===========================================
// BORDER RADIUS TOKENS
// ===========================================
export const radius = {
  none: '0',
  sm: '0.25rem',    // 4px
  DEFAULT: '0.5rem', // 8px
  md: '0.625rem',   // 10px
  lg: '0.75rem',    // 12px
  xl: '1rem',       // 16px
  '2xl': '1.25rem', // 20px
  '3xl': '1.5rem',  // 24px
  full: '9999px',
};

// ===========================================
// SHADOW TOKENS
// ===========================================
export const shadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  DEFAULT: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  
  // Glow effects
  glow: {
    primary: '0 0 20px rgba(79, 70, 229, 0.3)',
    primaryStrong: '0 0 30px rgba(79, 70, 229, 0.4)',
    success: '0 0 20px rgba(34, 197, 94, 0.3)',
    warning: '0 0 20px rgba(234, 179, 8, 0.3)',
    error: '0 0 20px rgba(239, 68, 68, 0.3)',
  },
  
  // Card shadows
  card: '0 4px 20px rgba(0, 0, 0, 0.25)',
  cardHover: '0 8px 30px rgba(0, 0, 0, 0.35)',
  
  // Elevation
  elevated: '0 8px 32px rgba(0, 0, 0, 0.4)',
};

// ===========================================
// ANIMATION TOKENS
// ===========================================
export const animation = {
  duration: {
    instant: '50ms',
    fast: '100ms',
    normal: '200ms',
    slow: '300ms',
    slower: '500ms',
  },
  
  easing: {
    linear: 'linear',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
};

// ===========================================
// Z-INDEX TOKENS
// ===========================================
export const zIndex = {
  hide: -1,
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  sidebar: 40,
  modal: 50,
  popover: 60,
  tooltip: 70,
  toast: 80,
  overlay: 90,
  max: 100,
};

// ===========================================
// COMPONENT TOKENS (Semantic)
// ===========================================
export const components = {
  button: {
    height: {
      sm: '32px',
      md: '40px',
      lg: '48px',
    },
    padding: {
      sm: '0 12px',
      md: '0 16px',
      lg: '0 24px',
    },
  },
  
  input: {
    height: {
      sm: '32px',
      md: '40px',
      lg: '48px',
    },
  },
  
  card: {
    padding: {
      sm: '12px',
      md: '16px',
      lg: '24px',
    },
    borderRadius: radius.xl,
  },
  
  avatar: {
    size: {
      xs: '24px',
      sm: '32px',
      md: '40px',
      lg: '48px',
      xl: '64px',
      '2xl': '80px',
    },
  },
  
  badge: {
    height: {
      sm: '20px',
      md: '24px',
      lg: '28px',
    },
  },
};

// ===========================================
// UTILITY: Generate CSS Variables
// ===========================================
export const generateCSSVariables = () => `
  :root {
    /* Primary */
    --color-primary: ${colors.primary.DEFAULT};
    --color-primary-50: ${colors.primary[50]};
    --color-primary-100: ${colors.primary[100]};
    --color-primary-200: ${colors.primary[200]};
    --color-primary-soft: ${colors.primary[100]};
    
    /* Backgrounds */
    --color-background: ${colors.background.base};
    --color-background-alt: ${colors.background.alt};
    --color-background-elevated: ${colors.background.elevated};
    
    /* Surfaces */
    --color-surface: ${colors.surface.base};
    --color-surface-alt: ${colors.surface.alt};
    --color-surface-hover: ${colors.surface.hover};
    
    /* Text */
    --color-text-primary: ${colors.text.primary};
    --color-text-secondary: ${colors.text.secondary};
    --color-text-tertiary: ${colors.text.tertiary};
    
    /* Borders */
    --color-border-subtle: ${colors.border.subtle};
    --color-border-default: ${colors.border.default};
    --color-border-strong: ${colors.border.strong};
    
    /* Status */
    --color-success: ${colors.status.success};
    --color-warning: ${colors.status.warning};
    --color-error: ${colors.status.error};
    --color-info: ${colors.status.info};
    
    /* Shadows */
    --shadow-card: ${shadows.card};
    --shadow-glow: ${shadows.glow.primary};
    
    /* Layout */
    --sidebar-width: ${layout.sidebar.width};
    --sidebar-collapsed: ${layout.sidebar.collapsedWidth};
    --topbar-height: ${layout.topbar.height};
    
    /* Animation */
    --duration-fast: ${animation.duration.fast};
    --duration-normal: ${animation.duration.normal};
    --duration-slow: ${animation.duration.slow};
    --ease-default: ${animation.easing.easeInOut};
  }
`;

// ===========================================
// UTILITY: Tailwind Config Extension
// ===========================================
export const tailwindExtend = {
  colors: {
    background: 'var(--color-background)',
    backgroundAlt: 'var(--color-background-alt)',
    surface: 'var(--color-surface)',
    surfaceAlt: 'var(--color-surface-alt)',
    primary: 'var(--color-primary)',
    primarySoft: 'var(--color-primary-soft)',
    textPrimary: 'var(--color-text-primary)',
    textSecondary: 'var(--color-text-secondary)',
    borderSubtle: 'var(--color-border-subtle)',
  },
};

export default {
  colors,
  typography,
  spacing,
  layout,
  radius,
  shadows,
  animation,
  zIndex,
  components,
  generateCSSVariables,
  tailwindExtend,
};