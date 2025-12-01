import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Sparkles, Crown, Plane, Building2, Star, Gem, Zap, Shield } from 'lucide-react';

/**
 * CoinToken3D - Moedas/tokens 3D premium com efeitos avançados
 * Baseado em referências de moedas metálicas com bordas detalhadas
 */

// Presets das moedas principais
export const COIN_PRESETS = {
  jestcoin: {
    name: 'JestCoin',
    symbol: 'JC',
    icon: 'sparkles',
    colors: {
      primary: '#8B5CF6',
      secondary: '#6366F1',
      accent: '#A855F7',
      glow: '#C4B5FD',
    },
    pattern: 'circuit', // circuit, waves, dots, stars
    edgeStyle: 'ridged', // ridged, smooth, beaded
    centerSymbol: '✦',
  },
  flycoin: {
    name: 'FlyCoin',
    symbol: 'FLY',
    icon: 'plane',
    colors: {
      primary: '#0EA5E9',
      secondary: '#0284C7',
      accent: '#38BDF8',
      glow: '#7DD3FC',
    },
    pattern: 'waves',
    edgeStyle: 'smooth',
    centerSymbol: '✈',
  },
  mansioncoin: {
    name: 'MansionCoin',
    symbol: 'MC',
    icon: 'building',
    colors: {
      primary: '#F59E0B',
      secondary: '#D97706',
      accent: '#FBBF24',
      glow: '#FDE68A',
    },
    pattern: 'stars',
    edgeStyle: 'beaded',
    centerSymbol: '🏛',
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
};

const PATTERNS = {
  circuit: (color) => `
    repeating-linear-gradient(0deg, transparent 0px, transparent 4px, ${color}15 4px, ${color}15 5px),
    repeating-linear-gradient(90deg, transparent 0px, transparent 4px, ${color}15 4px, ${color}15 5px)
  `,
  waves: (color) => `
    repeating-radial-gradient(circle at 50% 50%, transparent 0px, transparent 8px, ${color}10 8px, ${color}10 10px)
  `,
  dots: (color) => `
    radial-gradient(circle at 50% 50%, ${color}30 1px, transparent 1px)
  `,
  stars: (color) => `
    conic-gradient(from 0deg at 50% 50%, ${color}20 0deg, transparent 30deg, ${color}20 60deg, transparent 90deg, 
      ${color}20 120deg, transparent 150deg, ${color}20 180deg, transparent 210deg,
      ${color}20 240deg, transparent 270deg, ${color}20 300deg, transparent 330deg, ${color}20 360deg)
  `,
};

export default function CoinToken3D({
  preset = 'jestcoin',
  customConfig,
  size = 'lg', // xs, sm, md, lg, xl, 2xl
  amount,
  showAmount = true,
  showLabel = true,
  animate = true,
  interactive = true,
  glowIntensity = 80,
  spinDuration = 6,
  thickness = 12,
  className,
  onClick,
  // Customização avançada
  customIcon,
  customSymbol,
  customColors,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isSpinning, setIsSpinning] = useState(false);
  const coinRef = useRef(null);

  // Merge config
  const baseConfig = COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;
  const config = {
    ...baseConfig,
    ...customConfig,
    colors: { ...baseConfig.colors, ...customColors },
  };

  const Icon = customIcon ? ICONS[customIcon] : ICONS[config.icon] || Sparkles;
  const symbol = customSymbol || config.centerSymbol;

  // Sizes
  const sizes = {
    xs: { coin: 40, icon: 14, text: 'text-xs', thickness: 6 },
    sm: { coin: 56, icon: 18, text: 'text-sm', thickness: 8 },
    md: { coin: 80, icon: 24, text: 'text-base', thickness: 10 },
    lg: { coin: 120, icon: 36, text: 'text-lg', thickness: 12 },
    xl: { coin: 160, icon: 48, text: 'text-xl', thickness: 14 },
    '2xl': { coin: 200, icon: 64, text: 'text-2xl', thickness: 16 },
  };
  const s = sizes[size] || sizes.lg;

  const handleMouseMove = (e) => {
    if (!coinRef.current || !interactive) return;
    const rect = coinRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMousePos({ x, y });
  };

  const handleClick = () => {
    setIsSpinning(true);
    setTimeout(() => setIsSpinning(false), 1000);
    onClick?.();
  };

  const rotateX = isHovered && interactive ? (mousePos.y - 0.5) * 25 : 0;
  const rotateY = isHovered && interactive ? (mousePos.x - 0.5) * -25 : 0;

  const { primary, secondary, accent, glow } = config.colors;

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {/* Coin Container */}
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
            ? { rotateY: [0, 720] }
            : animate && !isHovered
            ? { rotateY: [0, 360] }
            : { rotateX, rotateY }
        }
        transition={
          isSpinning
            ? { duration: 1, ease: 'easeInOut' }
            : animate && !isHovered
            ? { rotateY: { duration: spinDuration, repeat: Infinity, ease: 'linear' } }
            : { type: 'spring', stiffness: 300, damping: 30 }
        }
        style={{
          width: s.coin,
          height: s.coin,
          perspective: '1000px',
          transformStyle: 'preserve-3d',
        }}
        className={cn(
          "relative cursor-pointer select-none",
          onClick && "hover:scale-105 transition-transform"
        )}
      >
        {/* Glow effect */}
        <motion.div
          className="absolute inset-0 rounded-full blur-xl"
          animate={{ opacity: isHovered ? glowIntensity / 100 : (glowIntensity / 100) * 0.5 }}
          style={{
            background: `radial-gradient(circle, ${glow} 0%, ${primary} 50%, transparent 70%)`,
            transform: 'scale(1.5)',
          }}
        />

        {/* Edge (3D thickness) */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `linear-gradient(180deg, ${accent} 0%, ${secondary} 50%, ${primary} 100%)`,
            transform: `translateZ(-${thickness}px)`,
            boxShadow: `
              inset 0 -4px 8px rgba(0,0,0,0.4),
              0 ${thickness}px 0 ${secondary},
              0 ${thickness + 4}px 8px rgba(0,0,0,0.5)
            `,
          }}
        />

        {/* Edge ridges */}
        {config.edgeStyle === 'ridged' && (
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: `repeating-conic-gradient(
                from 0deg,
                ${accent}40 0deg 3deg,
                ${secondary} 3deg 6deg
              )`,
              maskImage: 'radial-gradient(circle, transparent 85%, black 86%, black 100%)',
              WebkitMaskImage: 'radial-gradient(circle, transparent 85%, black 86%, black 100%)',
            }}
          />
        )}

        {/* Beaded edge */}
        {config.edgeStyle === 'beaded' && (
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: `repeating-conic-gradient(
                from 0deg,
                ${accent} 0deg 2deg,
                transparent 2deg 6deg
              )`,
              maskImage: 'radial-gradient(circle, transparent 88%, black 89%, black 95%, transparent 96%)',
              WebkitMaskImage: 'radial-gradient(circle, transparent 88%, black 89%, black 95%, transparent 96%)',
            }}
          />
        )}

        {/* Main face - outer ring */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `linear-gradient(135deg, ${accent} 0%, ${primary} 40%, ${secondary} 70%, ${primary} 100%)`,
            boxShadow: `
              inset 0 3px 6px rgba(255,255,255,0.5),
              inset 0 -3px 6px rgba(0,0,0,0.3),
              0 4px 12px rgba(0,0,0,0.4)
            `,
          }}
        />

        {/* Inner decorative ring */}
        <div
          className="absolute rounded-full"
          style={{
            inset: s.coin * 0.08,
            border: `2px solid ${accent}80`,
            boxShadow: `inset 0 0 4px ${glow}50`,
          }}
        />

        {/* Pattern layer */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: s.coin * 0.12,
            background: PATTERNS[config.pattern]?.(glow) || PATTERNS.circuit(glow),
            backgroundSize: config.pattern === 'dots' ? '8px 8px' : 'auto',
            opacity: 0.5,
          }}
        />

        {/* Inner face (main area) */}
        <div
          className="absolute rounded-full flex items-center justify-center"
          style={{
            inset: s.coin * 0.15,
            background: `linear-gradient(180deg, 
              ${primary} 0%, 
              ${secondary} 50%,
              ${primary} 100%
            )`,
            boxShadow: `
              inset 0 4px 10px rgba(255,255,255,0.4),
              inset 0 -4px 10px rgba(0,0,0,0.25),
              0 2px 4px rgba(0,0,0,0.2)
            `,
          }}
        >
          {/* Icon/Symbol */}
          <div className="flex flex-col items-center gap-0.5">
            <Icon
              style={{ width: s.icon, height: s.icon }}
              className="text-white drop-shadow-lg"
            />
            <span
              className="font-bold text-white/90"
              style={{ fontSize: s.icon * 0.4, textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}
            >
              {config.symbol}
            </span>
          </div>
        </div>

        {/* Dynamic shine overlay */}
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none overflow-hidden"
          style={{
            background: `linear-gradient(
              ${135 + (mousePos.x - 0.5) * 60}deg,
              transparent 0%,
              rgba(255,255,255,0.5) 45%,
              transparent 50%,
              rgba(255,255,255,0.2) 55%,
              transparent 100%
            )`,
          }}
        />

        {/* Top highlight arc */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: '8%',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.4) 0%, transparent 40%)',
            borderRadius: '50%',
          }}
        />

        {/* Outer border highlight */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `2px solid rgba(255,255,255,${isHovered ? 0.4 : 0.2})`,
            transition: 'border-color 0.3s',
          }}
        />
      </motion.div>

      {/* Amount */}
      {showAmount && amount !== undefined && (
        <motion.span
          className={cn(s.text, "font-bold")}
          style={{ color: primary }}
          animate={{ scale: isHovered ? 1.05 : 1 }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </motion.span>
      )}

      {/* Label */}
      {showLabel && (
        <span className="text-xs text-gray-400 font-medium tracking-wide">
          {config.name}
        </span>
      )}
    </div>
  );
}

/**
 * CoinStack3D - Multiple coins stacked with 3D effect
 */
export function CoinStack3D({
  preset = 'jestcoin',
  count = 5,
  size = 'md',
  className,
}) {
  const sizes = { sm: 56, md: 80, lg: 120 };
  const s = sizes[size] || sizes.md;
  const offset = 8;

  return (
    <div
      className={cn("relative", className)}
      style={{
        width: s,
        height: s + (Math.min(count, 8) - 1) * offset + 20,
        perspective: '1000px',
      }}
    >
      {Array.from({ length: Math.min(count, 8) }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            bottom: i * offset,
            zIndex: count - i,
          }}
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: i * 0.1, type: 'spring', stiffness: 300 }}
        >
          <CoinToken3D
            preset={preset}
            size={size}
            showAmount={false}
            showLabel={false}
            animate={false}
            interactive={false}
          />
        </motion.div>
      ))}
    </div>
  );
}

/**
 * CoinShowcase - Display all 3 main coins side by side
 */
export function CoinShowcase({ size = 'lg', className }) {
  return (
    <div className={cn("flex items-center justify-center gap-8", className)}>
      <CoinToken3D preset="jestcoin" size={size} showAmount={false} />
      <CoinToken3D preset="flycoin" size={size} showAmount={false} />
      <CoinToken3D preset="mansioncoin" size={size} showAmount={false} />
    </div>
  );
}

/**
 * CoinBalance3D - Inline balance display with mini coin
 */
export function CoinBalance3D({
  preset = 'jestcoin',
  amount,
  showChange,
  changeAmount,
  size = 'sm',
  className,
}) {
  const config = COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;
  const Icon = ICONS[config.icon] || Sparkles;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center"
        style={{
          background: `linear-gradient(135deg, ${config.colors.primary}, ${config.colors.secondary})`,
          boxShadow: `0 2px 8px ${config.colors.primary}40`,
        }}
      >
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div className="flex flex-col">
        <span className="text-lg font-bold text-white">
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
          <span className="text-xs text-gray-400 ml-1">{config.symbol}</span>
        </span>
        {showChange && changeAmount !== undefined && (
          <span
            className={cn(
              "text-xs font-medium",
              changeAmount >= 0 ? "text-emerald-400" : "text-red-400"
            )}
          >
            {changeAmount >= 0 ? '+' : ''}{changeAmount.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}