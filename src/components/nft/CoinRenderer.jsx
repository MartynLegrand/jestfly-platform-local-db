import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Sparkles, Crown, Zap, Star, Gem } from 'lucide-react';

/**
 * CoinRenderer - Renderiza moedas/tokens 3D com efeitos neon
 * Diferente do NFTCardRenderer que é para cards colecionáveis
 */

const COIN_PRESETS = {
  jestcoin: {
    name: 'JestCoin',
    symbol: 'JC',
    color: '#8B5CF6',
    secondaryColor: '#6366F1',
    icon: Sparkles,
    metalType: 'purple',
  },
  gold: {
    name: 'Gold Token',
    symbol: 'G',
    color: '#F59E0B',
    secondaryColor: '#D97706',
    icon: Crown,
    metalType: 'gold',
  },
  silver: {
    name: 'Silver Token',
    symbol: 'S',
    color: '#9CA3AF',
    secondaryColor: '#6B7280',
    icon: Star,
    metalType: 'silver',
  },
  platinum: {
    name: 'Platinum Token',
    symbol: 'P',
    color: '#E5E7EB',
    secondaryColor: '#D1D5DB',
    icon: Gem,
    metalType: 'platinum',
  },
  energy: {
    name: 'Energy Token',
    symbol: 'E',
    color: '#10B981',
    secondaryColor: '#059669',
    icon: Zap,
    metalType: 'emerald',
  },
};

const METAL_GRADIENTS = {
  purple: 'linear-gradient(135deg, #8B5CF6 0%, #6366F1 50%, #4F46E5 100%)',
  gold: 'linear-gradient(135deg, #FCD34D 0%, #F59E0B 50%, #D97706 100%)',
  silver: 'linear-gradient(135deg, #E5E7EB 0%, #9CA3AF 50%, #6B7280 100%)',
  platinum: 'linear-gradient(135deg, #F3F4F6 0%, #E5E7EB 50%, #D1D5DB 100%)',
  emerald: 'linear-gradient(135deg, #34D399 0%, #10B981 50%, #059669 100%)',
};

export default function CoinRenderer({
  preset = 'jestcoin',
  customConfig,
  size = 'md',
  amount,
  showAmount = true,
  showLabel = true,
  animate = true,
  glowIntensity = 70,
  spinSpeed = 8,
  className,
  onClick,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const coinRef = useRef(null);

  const config = customConfig || COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;
  const Icon = config.icon || Sparkles;

  const sizes = {
    xs: { coin: 32, icon: 12, text: 'text-xs' },
    sm: { coin: 48, icon: 16, text: 'text-sm' },
    md: { coin: 72, icon: 24, text: 'text-base' },
    lg: { coin: 96, icon: 32, text: 'text-lg' },
    xl: { coin: 128, icon: 48, text: 'text-xl' },
    '2xl': { coin: 160, icon: 56, text: 'text-2xl' },
  };

  const s = sizes[size] || sizes.md;

  const handleMouseMove = (e) => {
    if (!coinRef.current) return;
    const rect = coinRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMousePos({ x, y });
  };

  const rotateX = isHovered ? (mousePos.y - 0.5) * 30 : 0;
  const rotateY = isHovered ? (mousePos.x - 0.5) * -30 : 0;

  const glowColor = config.color;
  const glowOpacity = (glowIntensity / 100) * (isHovered ? 1 : 0.6);

  return (
    <div 
      className={cn("flex flex-col items-center gap-2", className)}
      onClick={onClick}
    >
      {/* Coin Container */}
      <motion.div
        ref={coinRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setMousePos({ x: 0.5, y: 0.5 });
        }}
        animate={animate && !isHovered ? {
          rotateY: [0, 360],
        } : {
          rotateX,
          rotateY,
        }}
        transition={animate && !isHovered ? {
          rotateY: {
            duration: spinSpeed,
            repeat: Infinity,
            ease: 'linear',
          }
        } : {
          type: 'spring',
          stiffness: 300,
          damping: 30,
        }}
        style={{
          width: s.coin,
          height: s.coin,
          perspective: '1000px',
          transformStyle: 'preserve-3d',
        }}
        className={cn(
          "relative cursor-pointer",
          onClick && "hover:scale-105 transition-transform"
        )}
      >
        {/* Glow effect */}
        <div 
          className="absolute inset-0 rounded-full blur-xl transition-opacity duration-300"
          style={{
            background: glowColor,
            opacity: glowOpacity,
            transform: 'scale(1.3)',
          }}
        />

        {/* Outer ring (edge) */}
        <div 
          className="absolute inset-0 rounded-full"
          style={{
            background: METAL_GRADIENTS[config.metalType] || METAL_GRADIENTS.purple,
            boxShadow: `
              inset 0 2px 4px rgba(255,255,255,0.3),
              inset 0 -2px 4px rgba(0,0,0,0.3),
              0 4px 12px rgba(0,0,0,0.4)
            `,
          }}
        />

        {/* Inner circle (face) */}
        <div 
          className="absolute rounded-full flex items-center justify-center"
          style={{
            inset: s.coin * 0.1,
            background: `linear-gradient(180deg, 
              ${config.color}dd 0%, 
              ${config.secondaryColor} 50%,
              ${config.color}aa 100%
            )`,
            boxShadow: `
              inset 0 4px 8px rgba(255,255,255,0.4),
              inset 0 -4px 8px rgba(0,0,0,0.2),
              0 2px 4px rgba(0,0,0,0.2)
            `,
          }}
        >
          {/* Symbol/Icon */}
          <Icon 
            style={{ width: s.icon, height: s.icon }}
            className="text-white drop-shadow-lg"
          />
        </div>

        {/* Shine overlay */}
        <motion.div 
          className="absolute inset-0 rounded-full pointer-events-none overflow-hidden"
          style={{
            background: `linear-gradient(
              ${135 + (mousePos.x - 0.5) * 60}deg,
              transparent 0%,
              rgba(255,255,255,0.4) 45%,
              transparent 50%,
              rgba(255,255,255,0.1) 55%,
              transparent 100%
            )`,
          }}
        />

        {/* Edge highlight */}
        <div 
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `2px solid rgba(255,255,255,${isHovered ? 0.3 : 0.15})`,
          }}
        />
      </motion.div>

      {/* Amount */}
      {showAmount && amount !== undefined && (
        <motion.span 
          className={cn(s.text, "font-bold text-white")}
          animate={{ scale: isHovered ? 1.05 : 1 }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </motion.span>
      )}

      {/* Label */}
      {showLabel && (
        <span className="text-xs text-gray-400 font-medium">
          {config.name}
        </span>
      )}
    </div>
  );
}

/**
 * CoinStack - Multiple coins stacked
 */
export function CoinStack({
  preset = 'jestcoin',
  count = 3,
  size = 'md',
  className,
}) {
  const sizes = {
    sm: 48,
    md: 72,
    lg: 96,
  };
  const s = sizes[size] || sizes.md;
  const offset = s * 0.15;

  return (
    <div 
      className={cn("relative", className)}
      style={{ 
        width: s, 
        height: s + (count - 1) * offset,
      }}
    >
      {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            bottom: i * offset,
            zIndex: count - i,
          }}
        >
          <CoinRenderer
            preset={preset}
            size={size}
            showAmount={false}
            showLabel={false}
            animate={false}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * CoinBalance - Display balance with coin icon
 */
export function CoinBalance({
  preset = 'jestcoin',
  amount,
  size = 'md',
  showChange,
  changeAmount,
  className,
}) {
  const config = COIN_PRESETS[preset] || COIN_PRESETS.jestcoin;
  const Icon = config.icon || Sparkles;

  const sizes = {
    sm: { icon: 16, text: 'text-sm' },
    md: { icon: 20, text: 'text-lg' },
    lg: { icon: 28, text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div 
        className="rounded-full p-1.5"
        style={{ backgroundColor: `${config.color}20` }}
      >
        <Icon 
          style={{ width: s.icon, height: s.icon, color: config.color }}
        />
      </div>
      <div className="flex flex-col">
        <span className={cn(s.text, "font-bold text-white")}>
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </span>
        {showChange && changeAmount !== undefined && (
          <span className={cn(
            "text-xs font-medium",
            changeAmount >= 0 ? "text-emerald-400" : "text-red-400"
          )}>
            {changeAmount >= 0 ? '+' : ''}{changeAmount.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}