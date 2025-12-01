/**
 * BorderStyles - 10 different border styles for NFT cards
 * Futuristic, Retro, Minimal, Ornate, etc.
 */

export const BORDER_STYLES = {
  // 1. Cyber Neon - Futuristic glowing lines
  cyberNeon: {
    name: 'Cyber Neon',
    icon: '⚡',
    css: (primaryColor, secondaryColor) => ({
      border: 'none',
      boxShadow: `
        0 0 0 1px ${primaryColor}40,
        0 0 0 3px transparent,
        0 0 0 4px ${primaryColor}60,
        0 0 20px ${primaryColor}40,
        inset 0 0 20px ${primaryColor}10
      `,
      background: `
        linear-gradient(${primaryColor}20, transparent) padding-box,
        linear-gradient(135deg, ${primaryColor}, ${secondaryColor}, ${primaryColor}) border-box
      `,
    }),
    clipPath: 'none',
  },

  // 2. Retro 80s - Synthwave style with gradients
  retro80s: {
    name: 'Retro 80s',
    icon: '🌴',
    css: (primaryColor, secondaryColor) => ({
      border: '4px solid transparent',
      backgroundImage: `
        linear-gradient(#0a0a0f, #0a0a0f),
        linear-gradient(180deg, #FF00FF, #00FFFF, #FF00FF)
      `,
      backgroundOrigin: 'border-box',
      backgroundClip: 'padding-box, border-box',
      boxShadow: `
        0 0 30px #FF00FF40,
        0 0 60px #00FFFF20,
        inset 0 0 30px rgba(255,0,255,0.1)
      `,
    }),
    clipPath: 'none',
  },

  // 3. Tech Grid - Circuit board style
  techGrid: {
    name: 'Tech Grid',
    icon: '🔲',
    css: (primaryColor) => ({
      border: `2px solid ${primaryColor}60`,
      boxShadow: `
        0 0 0 1px ${primaryColor}30,
        0 0 0 4px #0a0a0f,
        0 0 0 5px ${primaryColor}40,
        0 0 0 8px #0a0a0f,
        0 0 0 9px ${primaryColor}20
      `,
    }),
    beforeCss: (primaryColor) => `
      content: '';
      position: absolute;
      inset: -8px;
      background: 
        linear-gradient(90deg, ${primaryColor}20 1px, transparent 1px) 0 0 / 10px 10px,
        linear-gradient(${primaryColor}20 1px, transparent 1px) 0 0 / 10px 10px;
      pointer-events: none;
      opacity: 0.5;
    `,
  },

  // 4. Crystal Facets - Geometric cuts
  crystalFacets: {
    name: 'Crystal',
    icon: '💎',
    css: (primaryColor, secondaryColor) => ({
      border: 'none',
      boxShadow: `
        0 4px 0 ${primaryColor}40,
        0 8px 0 ${secondaryColor}30,
        0 12px 30px rgba(0,0,0,0.5),
        inset 0 2px 0 rgba(255,255,255,0.2),
        inset 0 -2px 0 rgba(0,0,0,0.3)
      `,
    }),
    clipPath: 'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)',
  },

  // 5. Hologram Frame - Iridescent border
  hologramFrame: {
    name: 'Hologram',
    icon: '🌈',
    css: (angle = 0) => ({
      border: '3px solid transparent',
      backgroundImage: `
        linear-gradient(#0a0a0f, #0a0a0f),
        conic-gradient(from ${angle}deg, #ff0080, #ff8c00, #40e0d0, #8a2be2, #00ff88, #ff0080)
      `,
      backgroundOrigin: 'border-box',
      backgroundClip: 'padding-box, border-box',
      boxShadow: '0 0 25px rgba(255,0,128,0.3), 0 0 50px rgba(0,255,136,0.2)',
    }),
    animated: true,
  },

  // 6. Minimal Float - Subtle shadow only
  minimalFloat: {
    name: 'Minimal',
    icon: '○',
    css: () => ({
      border: '1px solid rgba(255,255,255,0.08)',
      boxShadow: `
        0 20px 60px rgba(0,0,0,0.4),
        0 8px 25px rgba(0,0,0,0.3),
        inset 0 1px 0 rgba(255,255,255,0.1)
      `,
    }),
  },

  // 7. Gold Ornate - Classic luxury frame
  goldOrnate: {
    name: 'Ornate',
    icon: '👑',
    css: () => ({
      border: '6px solid',
      borderImage: 'linear-gradient(135deg, #FFD700, #B8860B, #FFD700, #B8860B, #FFD700) 1',
      boxShadow: `
        0 0 0 2px #3D2F0E,
        0 0 0 4px #B8860B,
        0 0 0 6px #3D2F0E,
        0 0 20px rgba(255,215,0,0.3),
        inset 0 0 30px rgba(255,215,0,0.1)
      `,
    }),
  },

  // 8. Glitch Frame - Distorted/offset borders
  glitchFrame: {
    name: 'Glitch',
    icon: '📺',
    css: (primaryColor) => ({
      border: `2px solid ${primaryColor}`,
      boxShadow: `
        -3px -3px 0 #00FFFF40,
        3px 3px 0 #FF00FF40,
        0 0 20px ${primaryColor}30
      `,
    }),
    animation: 'glitchBorder 0.3s infinite',
  },

  // 9. Plasma Edge - Animated gradient border
  plasmaEdge: {
    name: 'Plasma',
    icon: '🔥',
    css: (primaryColor, secondaryColor) => ({
      border: '3px solid transparent',
      backgroundImage: `
        linear-gradient(#0a0a0f, #0a0a0f),
        linear-gradient(var(--plasma-angle, 0deg), ${primaryColor}, ${secondaryColor}, ${primaryColor})
      `,
      backgroundOrigin: 'border-box',
      backgroundClip: 'padding-box, border-box',
      boxShadow: `0 0 30px ${primaryColor}40`,
    }),
    animated: true,
    animationProperty: '--plasma-angle',
  },

  // 10. Matrix Code - Digital rain effect border
  matrixCode: {
    name: 'Matrix',
    icon: '🖥️',
    css: () => ({
      border: '2px solid #00FF00',
      boxShadow: `
        0 0 5px #00FF00,
        0 0 10px #00FF00,
        0 0 20px #00FF0060,
        inset 0 0 20px rgba(0,255,0,0.1)
      `,
    }),
    beforeCss: () => `
      content: '10110100101';
      position: absolute;
      top: -20px;
      left: 0;
      right: 0;
      font-family: monospace;
      font-size: 8px;
      color: #00FF0060;
      letter-spacing: 2px;
      text-align: center;
      pointer-events: none;
    `,
  },
};

// Helper to get border style with colors
export function getBorderStyle(styleName, primaryColor = '#8B5CF6', secondaryColor = '#3B82F6', angle = 0) {
  const style = BORDER_STYLES[styleName];
  if (!style) return {};
  
  if (typeof style.css === 'function') {
    return style.css(primaryColor, secondaryColor, angle);
  }
  return style.css;
}

// Get all border style names
export function getBorderStyleNames() {
  return Object.keys(BORDER_STYLES);
}

// Get border style info
export function getBorderStyleInfo(styleName) {
  return BORDER_STYLES[styleName] || null;
}

export default BORDER_STYLES;