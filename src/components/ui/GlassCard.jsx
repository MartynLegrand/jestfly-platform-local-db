import React from 'react';
import { cn } from "@/lib/utils";

/**
 * GlassCard - Premium glassmorphism card with dot texture
 */
const GlassCard = ({
  children,
  className,
  hover = true,
  glow,
  glowColor = 'purple',
  padding = 'default',
  onClick,
}) => {
  const glowColors = {
    purple: 'hover:shadow-purple-500/10 hover:border-purple-500/20',
    blue: 'hover:shadow-blue-500/10 hover:border-blue-500/20',
    green: 'hover:shadow-emerald-500/10 hover:border-emerald-500/20',
    amber: 'hover:shadow-amber-500/10 hover:border-amber-500/20',
    pink: 'hover:shadow-pink-500/10 hover:border-pink-500/20',
  };

  const paddings = {
    none: '',
    sm: 'p-2 sm:p-3',
    default: 'p-3 sm:p-5',
    lg: 'p-4 sm:p-6',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-xl",
        "bg-gradient-to-br from-white/[0.04] to-white/[0.01]",
        "border border-white/[0.06]",
        "backdrop-blur-sm",
        "transition-all duration-300",
        hover && "hover:border-white/[0.1] hover:bg-white/[0.06]",
        hover && glow && glowColors[glowColor],
        onClick && "cursor-pointer",
        paddings[padding],
        className
      )}
    >
      {/* Dot texture */}
      <div 
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }}
      />

      {/* Top highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

export default GlassCard;