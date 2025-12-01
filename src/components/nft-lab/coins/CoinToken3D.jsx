import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Sparkles, Crown, Plane, Building2, Star, Gem, Zap, Shield, Diamond, Hexagon } from 'lucide-react';

/**
 * CoinToken3D - Ultra-realistic 3D metallic coins with holographic effects
 * Inspired by R3F metal rendering and cyber aesthetics
 */

// Premium coin presets with hyper-realistic metal configs
export const COIN_PRESETS = {
  jestcoin: {
    name: 'JestCoin',
    symbol: 'JC',
    icon: 'sparkles',
    colors: {
      metalBase: '#6B21A8',     // Deep purple metal
      metalLight: '#C4B5FD',    // Light purple shine
      metalDark: '#3B0764',     // Dark purple shadow
      holoStart: '#E879F9',     // Pink holo
      holoMid: '#06B6D4',       // Cyan holo
      holoEnd: '#A855F7',       // Purple holo
      glow: '#A78BFA',
      edge: '#7C3AED',
      innerRing: '#DDD6FE',
    },
    pattern: 'cyber-circuit',
    edgeNotches: 120,
    surfaceFinish: 'brushed-radial', // brushed-radial, mirror, satin
  },
  flycoin: {
    name: 'FlyCoin',
    symbol: 'FLY',
    icon: 'plane',
    colors: {
      metalBase: '#0369A1',
      metalLight: '#7DD3FC',
      metalDark: '#0C4A6E',
      holoStart: '#22D3EE',
      holoMid: '#A5F3FC',
      holoEnd: '#0EA5E9',
      glow: '#38BDF8',
      edge: '#0284C7',
      innerRing: '#BAE6FD',
    },
    pattern: 'aero-lines',
    edgeNotches: 100,
    surfaceFinish: 'mirror',
  },
  mansioncoin: {
    name: 'MansionCoin',
    symbol: 'MC',
    icon: 'building',
    colors: {
      metalBase: '#B45309',
      metalLight: '#FDE68A',
      metalDark: '#78350F',
      holoStart: '#FBBF24',
      holoMid: '#F59E0B',
      holoEnd: '#D97706',
      glow: '#FCD34D',
      edge: '#92400E',
      innerRing: '#FEF3C7',
    },
    pattern: 'luxury-geo',
    edgeNotches: 80,
    surfaceFinish: 'satin',
  },
};

const ICONS = {
  sparkles: Sparkles,
  plane: Plane,
  building: Building2,
  crown: Crown,
  star: Star,
  gem: Gem,
  zap: Zap,
  shield: Shield,
  diamond: Diamond,
  hexagon: Hexagon,
};

export default function CoinToken3D({
  preset = 'jestcoin',
  customConfig,
  size = 'lg',
  amount,
  showAmount = true,
  showLabel = true,
  animate = true,
  interactive = true,
  glowIntensity = 100,
  spinDuration = 8,
  holoEnabled = true,
  className,
  onClick,
  customColors,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isSpinning, setIsSpinning] = useState(false);
  const [holoAngle, setHoloAngle] = useState(0);
  const coinRef = useRef(null);

  // Animate holographic effect
  useEffect(() => {
    if (!holoEnabled) return;
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 1) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [holoEnabled]);

  const baseConfig = COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;
  const config = {
    ...baseConfig,
    ...customConfig,
    colors: { ...baseConfig.colors, ...customColors },
  };

  const Icon = ICONS[config.icon] || Sparkles;

  // Sizes with proper proportions
  const sizes = {
    xs: { coin: 48, icon: 16, text: 'text-xs', edge: 4, border: 3 },
    sm: { coin: 64, icon: 22, text: 'text-sm', edge: 5, border: 4 },
    md: { coin: 96, icon: 32, text: 'text-base', edge: 7, border: 5 },
    lg: { coin: 140, icon: 48, text: 'text-lg', edge: 10, border: 6 },
    xl: { coin: 180, icon: 64, text: 'text-xl', edge: 12, border: 7 },
    '2xl': { coin: 240, icon: 80, text: 'text-2xl', edge: 16, border: 8 },
  };
  const s = sizes[size] || sizes.lg;

  const { metalBase, metalLight, metalDark, holoStart, holoMid, holoEnd, glow, edge, innerRing } = config.colors;

  const handleMouseMove = (e) => {
    if (!coinRef.current || !interactive) return;
    const rect = coinRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMousePos({ x, y });
  };

  const handleClick = () => {
    setIsSpinning(true);
    setTimeout(() => setIsSpinning(false), 1200);
    onClick?.();
  };

  // 3D rotation based on mouse
  const rotateX = isHovered && interactive ? (mousePos.y - 0.5) * 35 : 0;
  const rotateY = isHovered && interactive ? (mousePos.x - 0.5) * -35 : 0;

  // Dynamic light position
  const lightX = mousePos.x * 100;
  const lightY = mousePos.y * 100;

  // Generate edge notches SVG pattern
  const generateEdgeNotches = () => {
    const notches = config.edgeNotches || 100;
    const segments = [];
    for (let i = 0; i < notches; i++) {
      const angle = (i / notches) * 360;
      segments.push(`${metalLight}40 ${angle}deg ${angle + (360/notches/2)}deg, ${metalDark}80 ${angle + (360/notches/2)}deg ${angle + (360/notches)}deg`);
    }
    return `repeating-conic-gradient(from 0deg, ${segments.join(', ')})`;
  };

  // Surface patterns
  const getSurfacePattern = () => {
    switch (config.surfaceFinish) {
      case 'brushed-radial':
        return `repeating-conic-gradient(from 0deg at 50% 50%, ${metalLight}08 0deg, transparent 2deg, ${metalLight}04 4deg)`;
      case 'mirror':
        return `linear-gradient(135deg, ${metalLight}15 0%, transparent 50%, ${metalLight}10 100%)`;
      case 'satin':
        return `radial-gradient(ellipse at 30% 20%, ${metalLight}20 0%, transparent 50%)`;
      default:
        return 'none';
    }
  };

  // Inner pattern based on preset
  const getInnerPattern = () => {
    switch (config.pattern) {
      case 'cyber-circuit':
        return `
          repeating-linear-gradient(0deg, ${innerRing}08 0px, transparent 1px, transparent 6px),
          repeating-linear-gradient(90deg, ${innerRing}08 0px, transparent 1px, transparent 6px),
          repeating-linear-gradient(45deg, ${innerRing}05 0px, transparent 1px, transparent 8px)
        `;
      case 'aero-lines':
        return `
          repeating-linear-gradient(60deg, ${innerRing}06 0px, transparent 1px, transparent 4px),
          repeating-linear-gradient(-60deg, ${innerRing}06 0px, transparent 1px, transparent 4px)
        `;
      case 'luxury-geo':
        return `
          repeating-conic-gradient(from 0deg at 50% 50%, ${innerRing}08 0deg, transparent 15deg, ${innerRing}05 30deg, transparent 45deg)
        `;
      default:
        return 'none';
    }
  };

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {/* Main coin container */}
      <motion.div
        ref={coinRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setMousePos({ x: 0.5, y: 0.5 });
        }}
        onClick={handleClick}
        animate={
          isSpinning
            ? { rotateY: [0, 1080] }
            : animate && !isHovered
            ? { rotateY: [0, 360] }
            : { rotateX, rotateY }
        }
        transition={
          isSpinning
            ? { duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94] }
            : animate && !isHovered
            ? { rotateY: { duration: spinDuration, repeat: Infinity, ease: 'linear' } }
            : { type: 'spring', stiffness: 200, damping: 25 }
        }
        style={{
          width: s.coin,
          height: s.coin,
          transformStyle: 'preserve-3d',
          perspective: '1200px',
        }}
        className="relative cursor-pointer select-none"
      >
        {/* Outer glow - pulsing */}
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: -s.coin * 0.25,
            background: `radial-gradient(circle at 50% 50%, ${glow}60 0%, ${metalBase}30 40%, transparent 70%)`,
            filter: 'blur(20px)',
          }}
          animate={{
            opacity: isHovered ? glowIntensity / 100 : (glowIntensity / 100) * 0.4,
            scale: isHovered ? 1.1 : 1,
          }}
        />

        {/* Holographic rainbow ring - outermost */}
        {holoEnabled && (
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: `conic-gradient(from ${holoAngle}deg at 50% 50%, 
                ${holoStart} 0deg, 
                ${holoMid} 60deg, 
                ${holoEnd} 120deg, 
                ${holoStart} 180deg, 
                ${holoMid} 240deg, 
                ${holoEnd} 300deg, 
                ${holoStart} 360deg
              )`,
              opacity: isHovered ? 0.7 : 0.4,
              transition: 'opacity 0.3s',
              maskImage: `radial-gradient(circle, transparent 80%, black 82%, black 100%)`,
              WebkitMaskImage: `radial-gradient(circle, transparent 80%, black 82%, black 100%)`,
            }}
          />
        )}

        {/* Edge with realistic notches */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: generateEdgeNotches(),
            maskImage: `radial-gradient(circle, transparent 84%, black 85%, black 100%)`,
            WebkitMaskImage: `radial-gradient(circle, transparent 84%, black 85%, black 100%)`,
            boxShadow: `
              0 ${s.edge}px ${s.edge * 2}px ${metalDark}80,
              0 ${s.edge * 2}px ${s.edge * 4}px rgba(0,0,0,0.5)
            `,
          }}
        />

        {/* 3D depth shadow */}
        <div
          className="absolute rounded-full"
          style={{
            inset: s.border,
            boxShadow: `
              0 ${s.edge}px 0 ${metalDark},
              0 ${s.edge + 2}px 0 ${metalDark}80,
              0 ${s.edge + 4}px 0 ${metalDark}40,
              inset 0 -${s.edge/2}px ${s.edge}px ${metalDark}60
            `,
            background: `linear-gradient(180deg, ${metalBase} 0%, ${metalDark} 100%)`,
          }}
        />

        {/* Main metallic face */}
        <div
          className="absolute rounded-full overflow-hidden"
          style={{
            inset: s.border,
            background: `
              radial-gradient(ellipse 120% 80% at ${lightX}% ${lightY}%, ${metalLight} 0%, transparent 50%),
              linear-gradient(180deg, 
                ${metalLight}40 0%, 
                ${metalBase} 25%, 
                ${metalDark} 75%, 
                ${metalBase} 100%
              )
            `,
            boxShadow: `
              inset 0 ${s.edge/2}px ${s.edge}px ${metalLight}80,
              inset 0 -${s.edge/2}px ${s.edge}px ${metalDark}60
            `,
          }}
        >
          {/* Surface finish texture */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: getSurfacePattern() }}
          />

          {/* Dynamic specular highlight */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(${135 + (mousePos.x - 0.5) * 90}deg,
                transparent 0%,
                ${metalLight}80 ${40 + (mousePos.y - 0.5) * 20}%,
                ${metalLight}FF ${50 + (mousePos.x - 0.5) * 10}%,
                ${metalLight}80 ${60 - (mousePos.y - 0.5) * 20}%,
                transparent 100%
              )`,
              opacity: isHovered ? 0.6 : 0.2,
            }}
          />
        </div>

        {/* Raised inner rim */}
        <div
          className="absolute rounded-full"
          style={{
            inset: s.coin * 0.12,
            background: `linear-gradient(135deg, ${metalLight}60 0%, ${metalBase} 50%, ${metalDark} 100%)`,
            boxShadow: `
              inset 0 2px 4px ${metalLight}60,
              inset 0 -2px 4px ${metalDark}80,
              0 1px 2px ${metalDark}40
            `,
            border: `1px solid ${metalLight}30`,
          }}
        />

        {/* Inner decorative pattern ring */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: s.coin * 0.15,
            background: getInnerPattern(),
            opacity: 0.6,
          }}
        />

        {/* Center medallion */}
        <div
          className="absolute rounded-full flex items-center justify-center overflow-hidden"
          style={{
            inset: s.coin * 0.2,
            background: `
              radial-gradient(ellipse 100% 80% at ${lightX}% ${lightY}%, ${metalLight}50 0%, transparent 60%),
              linear-gradient(180deg, 
                ${metalLight}30 0%, 
                ${metalBase} 30%,
                ${metalDark} 70%, 
                ${metalBase} 100%
              )
            `,
            boxShadow: `
              inset 0 4px 12px ${metalLight}50,
              inset 0 -4px 12px ${metalDark}60,
              0 2px 8px ${metalDark}40
            `,
            border: `2px solid ${metalLight}25`,
          }}
        >
          {/* Icon with embossed effect */}
          <div className="relative flex flex-col items-center gap-0.5">
            {/* Icon shadow for depth */}
            <Icon
              style={{ 
                width: s.icon, 
                height: s.icon,
                filter: `drop-shadow(0 2px 0 ${metalDark}80) drop-shadow(0 -1px 0 ${metalLight}60)`,
              }}
              className="relative z-10"
              color={metalLight}
            />
            {/* Symbol text */}
            <span
              className="font-black tracking-wider relative z-10"
              style={{ 
                fontSize: s.icon * 0.35,
                color: metalLight,
                textShadow: `0 2px 0 ${metalDark}, 0 -1px 0 ${metalLight}80`,
              }}
            >
              {config.symbol}
            </span>
          </div>

          {/* Inner shine overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 30% 25%, ${metalLight}50 0%, transparent 40%)`,
            }}
          />
        </div>

        {/* Top reflection arc */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: s.border + 2,
            left: '15%',
            right: '15%',
            height: s.coin * 0.15,
            background: `linear-gradient(180deg, ${metalLight}50 0%, transparent 100%)`,
            borderRadius: '50% 50% 0 0',
            opacity: 0.7,
          }}
        />

        {/* Holographic shimmer across surface */}
        {holoEnabled && (
          <motion.div
            className="absolute rounded-full pointer-events-none overflow-hidden"
            style={{ inset: s.border }}
            animate={{ 
              background: [
                `linear-gradient(${holoAngle}deg, transparent 40%, ${holoStart}30 48%, ${holoMid}40 50%, ${holoEnd}30 52%, transparent 60%)`,
                `linear-gradient(${holoAngle + 180}deg, transparent 40%, ${holoStart}30 48%, ${holoMid}40 50%, ${holoEnd}30 52%, transparent 60%)`,
              ]
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        )}

        {/* Outer edge highlight */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `1px solid ${metalLight}40`,
            boxShadow: `inset 0 1px 0 ${metalLight}30`,
          }}
        />
      </motion.div>

      {/* Amount display */}
      {showAmount && amount !== undefined && (
        <motion.span
          className={cn(s.text, "font-bold tabular-nums")}
          style={{ 
            background: `linear-gradient(135deg, ${metalLight} 0%, ${glow} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: `0 0 20px ${glow}40`,
          }}
          animate={{ scale: isHovered ? 1.05 : 1 }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </motion.span>
      )}

      {/* Label */}
      {showLabel && (
        <span className="text-xs text-gray-400 font-semibold tracking-wider uppercase">
          {config.name}
        </span>
      )}
    </div>
  );
}

/**
 * CoinStack3D - Premium stacked coins with 3D depth
 */
export function CoinStack3D({
  preset = 'jestcoin',
  count = 5,
  size = 'md',
  className,
}) {
  const sizes = { sm: 64, md: 96, lg: 140 };
  const s = sizes[size] || sizes.md;
  const offset = 6;

  const config = COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;

  return (
    <div
      className={cn("relative", className)}
      style={{
        width: s,
        height: s + (Math.min(count, 6) - 1) * offset + 30,
        perspective: '1200px',
      }}
    >
      {Array.from({ length: Math.min(count, 6) }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            bottom: i * offset,
            left: 0,
            zIndex: count - i,
            filter: i > 0 ? 'brightness(0.9)' : 'none',
          }}
          initial={{ y: -60, opacity: 0, rotateX: -30 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          transition={{ delay: i * 0.08, type: 'spring', stiffness: 400, damping: 25 }}
        >
          <CoinToken3D
            preset={preset}
            size={size}
            showAmount={false}
            showLabel={false}
            animate={i === 0}
            interactive={i === 0}
            glowIntensity={i === 0 ? 100 : 0}
            holoEnabled={i === 0}
          />
        </motion.div>
      ))}
      {/* Stack shadow */}
      <div 
        className="absolute rounded-full blur-xl"
        style={{
          bottom: -10,
          left: '10%',
          right: '10%',
          height: 20,
          background: `radial-gradient(ellipse, ${config.colors.metalDark}60 0%, transparent 70%)`,
        }}
      />
    </div>
  );
}

/**
 * CoinShowcase - Premium display of all 3 coins with dramatic lighting
 */
export function CoinShowcase({ size = 'lg', className }) {
  const [hoveredCoin, setHoveredCoin] = useState(null);

  return (
    <div className={cn("relative flex items-center justify-center gap-6 py-8", className)}>
      {/* Background glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 via-cyan-500/5 to-amber-500/5 blur-3xl" />
      
      {['jestcoin', 'flycoin', 'mansioncoin'].map((preset, i) => (
        <motion.div
          key={preset}
          onMouseEnter={() => setHoveredCoin(preset)}
          onMouseLeave={() => setHoveredCoin(null)}
          animate={{
            y: hoveredCoin === preset ? -10 : 0,
            scale: hoveredCoin === preset ? 1.05 : 1,
            zIndex: hoveredCoin === preset ? 10 : i,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        >
          <CoinToken3D 
            preset={preset} 
            size={size} 
            showAmount={false}
            glowIntensity={hoveredCoin === preset ? 120 : 60}
          />
        </motion.div>
      ))}
    </div>
  );
}

/**
 * CoinBalance3D - Compact inline balance with mini premium coin
 */
export function CoinBalance3D({
  preset = 'jestcoin',
  amount,
  showChange,
  changeAmount,
  className,
}) {
  const config = COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;
  const { metalBase, metalLight, glow } = config.colors;
  const Icon = ICONS[config.icon] || Sparkles;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {/* Mini coin */}
      <div
        className="relative w-10 h-10 rounded-full flex items-center justify-center overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${metalLight} 0%, ${metalBase} 50%, ${metalBase}CC 100%)`,
          boxShadow: `
            0 2px 8px ${metalBase}60,
            inset 0 2px 4px ${metalLight}60,
            inset 0 -2px 4px ${metalBase}80
          `,
        }}
      >
        <Icon className="w-5 h-5 relative z-10" style={{ color: '#fff', filter: `drop-shadow(0 1px 0 ${metalBase})` }} />
        {/* Shine */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{ background: `linear-gradient(135deg, ${metalLight}60 0%, transparent 50%)` }}
        />
      </div>
      
      {/* Balance info */}
      <div className="flex flex-col">
        <span 
          className="text-xl font-bold"
          style={{
            background: `linear-gradient(135deg, ${metalLight} 0%, ${glow} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
          <span className="text-xs text-gray-400 ml-1">{config.symbol}</span>
        </span>
        {showChange && changeAmount !== undefined && (
          <span
            className={cn(
              "text-xs font-semibold",
              changeAmount >= 0 ? "text-emerald-400" : "text-red-400"
            )}
          >
            {changeAmount >= 0 ? '+' : ''}{changeAmount.toLocaleString()} hoje
          </span>
        )}
      </div>
    </div>
  );
}