/**
 * DesignSystemService - Gerencia tokens e componentes do design system
 * Integrado ao DB para persistência
 */

import { base44 } from "@/api/base44Client";

const DEFAULT_TOKENS = {
  config_key: 'main',
  name: 'JestUI Dark Nebula',
  is_active: true,
  colors: {
    primary: "#4F46E5",
    primaryHover: "#4338CA",
    primaryLight: "#6366F1",
    secondary: "#10B981",
    background: "#050509",
    backgroundAlt: "#0A0A12",
    surface: "#101018",
    surfaceAlt: "#18181F",
    surfaceHover: "#1F1F28",
    textPrimary: "#F5F5F7",
    textSecondary: "#A0A0AA",
    textMuted: "#6B6B75",
    borderSubtle: "rgba(255,255,255,0.08)",
    borderStrong: "rgba(255,255,255,0.15)",
    accentSuccess: "#22c55e",
    accentWarning: "#eab308",
    accentDanger: "#ef4444",
    accentInfo: "#3b82f6",
    gradientPrimary: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)",
    gradientSecondary: "linear-gradient(135deg, #10B981 0%, #06B6D4 100%)",
  },
  typography: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontFamilyMono: "JetBrains Mono, monospace",
    fontSizeBase: "16px",
    fontSizeXs: "12px",
    fontSizeSm: "14px",
    fontSizeLg: "18px",
    fontSizeXl: "20px",
    fontSize2xl: "24px",
    fontSize3xl: "30px",
    fontSize4xl: "36px",
    fontSize5xl: "48px",
    fontWeightNormal: "400",
    fontWeightMedium: "500",
    fontWeightSemibold: "600",
    fontWeightBold: "700",
    lineHeightTight: "1.25",
    lineHeightNormal: "1.5",
    lineHeightRelaxed: "1.75",
    letterSpacingTight: "-0.02em",
    letterSpacingNormal: "0",
    letterSpacingWide: "0.02em",
  },
  spacing: {
    borderRadius: "12px",
    borderRadiusXs: "4px",
    borderRadiusSm: "8px",
    borderRadiusMd: "12px",
    borderRadiusLg: "16px",
    borderRadiusXl: "24px",
    borderRadiusFull: "9999px",
    spacingXs: "4px",
    spacingSm: "8px",
    spacingMd: "16px",
    spacingLg: "24px",
    spacingXl: "32px",
    spacing2xl: "48px",
    spacing3xl: "64px",
  },
  effects: {
    glassBlur: "12px",
    glassOpacity: "0.05",
    glowIntensity: "0.3",
    shadowSoft: "0 4px 24px rgba(0,0,0,0.3)",
    shadowCard: "0 8px 32px rgba(0,0,0,0.4)",
    shadowGlow: "0 0 40px rgba(79,70,229,0.2)",
    transitionFast: "150ms",
    transitionNormal: "300ms",
    transitionSlow: "500ms",
    animationBounce: "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
    animationSmooth: "cubic-bezier(0.4, 0, 0.2, 1)",
  },
  components: {
    buttonBorderRadius: "8px",
    buttonPaddingX: "16px",
    buttonPaddingY: "8px",
    buttonFontWeight: "500",
    cardBorderRadius: "12px",
    cardPadding: "20px",
    inputBorderRadius: "8px",
    inputPadding: "12px",
    badgeBorderRadius: "9999px",
    avatarBorderRadius: "12px",
    modalBorderRadius: "16px",
    tooltipBorderRadius: "6px",
  },
};

class DesignSystemServiceClass {
  constructor() {
    this.cachedTokens = null;
  }

  // Obter tokens ativos
  async getActiveTokens() {
    if (this.cachedTokens) return this.cachedTokens;

    try {
      const tokens = await base44.entities.DesignTokens.filter({
        config_key: 'main',
        is_active: true,
      });

      if (tokens.length > 0) {
        this.cachedTokens = this._mergeWithDefaults(tokens[0]);
        return this.cachedTokens;
      }

      // Create default if not exists
      const created = await base44.entities.DesignTokens.create(DEFAULT_TOKENS);
      this.cachedTokens = this._mergeWithDefaults(created);
      return this.cachedTokens;
    } catch (error) {
      console.error('Error fetching tokens:', error);
      return DEFAULT_TOKENS;
    }
  }

  // Merge com defaults
  _mergeWithDefaults(tokens) {
    return {
      ...DEFAULT_TOKENS,
      ...tokens,
      colors: { ...DEFAULT_TOKENS.colors, ...tokens.colors },
      typography: { ...DEFAULT_TOKENS.typography, ...tokens.typography },
      spacing: { ...DEFAULT_TOKENS.spacing, ...tokens.spacing },
      effects: { ...DEFAULT_TOKENS.effects, ...tokens.effects },
      components: { ...DEFAULT_TOKENS.components, ...tokens.components },
    };
  }

  // Atualizar tokens
  async updateTokens(updates) {
    const current = await this.getActiveTokens();

    const merged = {
      ...current,
      ...updates,
      colors: { ...current.colors, ...updates.colors },
      typography: { ...current.typography, ...updates.typography },
      spacing: { ...current.spacing, ...updates.spacing },
      effects: { ...current.effects, ...updates.effects },
      components: { ...current.components, ...updates.components },
      updated_at: new Date().toISOString(),
    };

    try {
      const existing = await base44.entities.DesignTokens.filter({
        config_key: 'main',
      });

      if (existing.length > 0) {
        await base44.entities.DesignTokens.update(existing[0].id, merged);
      } else {
        await base44.entities.DesignTokens.create(merged);
      }

      this.cachedTokens = null;
      return { success: true };
    } catch (error) {
      console.error('Error updating tokens:', error);
      throw error;
    }
  }

  // Resetar para defaults
  async resetToDefaults() {
    return this.updateTokens(DEFAULT_TOKENS);
  }

  // Exportar tokens como CSS
  exportAsCSS(tokens) {
    let css = ':root {\n';

    const processGroup = (group, prefix = '') => {
      Object.entries(group).forEach(([key, value]) => {
        if (typeof value === 'object') {
          processGroup(value, `${prefix}${key}-`);
        } else {
          const cssVar = `--${prefix}${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
          css += `  ${cssVar}: ${value};\n`;
        }
      });
    };

    processGroup(tokens.colors, 'color-');
    processGroup(tokens.typography, 'font-');
    processGroup(tokens.spacing, 'space-');
    processGroup(tokens.effects, 'effect-');
    processGroup(tokens.components, 'comp-');

    css += '}\n';
    return css;
  }

  // Exportar como JSON
  exportAsJSON(tokens) {
    return JSON.stringify(tokens, null, 2);
  }

  // Aplicar tokens ao DOM
  applyToDOM(tokens) {
    const root = document.documentElement;

    const applyGroup = (group, prefix = '') => {
      Object.entries(group).forEach(([key, value]) => {
        if (typeof value === 'object') {
          applyGroup(value, `${prefix}${key}-`);
        } else {
          const cssVar = `--${prefix}${key}`;
          root.style.setProperty(cssVar, value);
        }
      });
    };

    if (tokens.colors) applyGroup(tokens.colors, '');
    if (tokens.typography) applyGroup(tokens.typography, '');
    if (tokens.spacing) applyGroup(tokens.spacing, '');
    if (tokens.effects) applyGroup(tokens.effects, '');
    if (tokens.components) applyGroup(tokens.components, '');
  }

  // Invalidar cache
  invalidateCache() {
    this.cachedTokens = null;
  }

  // Obter defaults
  getDefaults() {
    return { ...DEFAULT_TOKENS };
  }

  // Listar presets
  async listPresets() {
    return base44.entities.DesignTokens.filter({ is_preset: true });
  }

  // Salvar preset
  async saveAsPreset(name, tokens) {
    return base44.entities.DesignTokens.create({
      ...tokens,
      config_key: `preset_${Date.now()}`,
      name,
      is_preset: true,
      is_active: false,
    });
  }

  // Carregar preset
  async loadPreset(presetId) {
    const preset = await base44.entities.DesignTokens.get(presetId);
    if (!preset) throw new Error('Preset não encontrado');

    await this.updateTokens({
      colors: preset.colors,
      typography: preset.typography,
      spacing: preset.spacing,
      effects: preset.effects,
      components: preset.components,
    });

    return { success: true };
  }
}

export const designSystemService = new DesignSystemServiceClass();
export default designSystemService;