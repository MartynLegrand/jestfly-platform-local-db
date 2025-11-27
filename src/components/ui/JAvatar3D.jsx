import React, { useState } from 'react';
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { User } from "lucide-react";

/**
 * JAvatar3D - Avatar com efeito parallax 3D igual aos NFT cards
 * Use para perfis e dashboards para dar mais vida
 */
const JAvatar3D = ({ 
  className, 
  src,
  fallback,
  size = "default",
  status,
  interactive = true,
  showGlow = true,
  glowColor = "primary",
  ...props 
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });

  const sizes = {
    sm: { container: "h-10 w-10", text: "text-xs", glow: "12px" },
    default: { container: "h-14 w-14", text: "text-sm", glow: "16px" },
    lg: { container: "h-20 w-20", text: "text-lg", glow: "24px" },
    xl: { container: "h-28 w-28", text: "text-2xl", glow: "32px" },
    "2xl": { container: "h-36 w-36", text: "text-3xl", glow: "40px" },
  };

  const statusColors = {
    online: "bg-emerald-500 shadow-emerald-500/50",
    offline: "bg-gray-500",
    busy: "bg-red-500 shadow-red-500/50",
    away: "bg-amber-500 shadow-amber-500/50",
  };

  const glowColors = {
    primary: "rgba(79, 70, 229, 0.4)",
    purple: "rgba(168, 85, 247, 0.4)",
    amber: "rgba(245, 158, 11, 0.4)",
    emerald: "rgba(16, 185, 129, 0.4)",
    pink: "rgba(236, 72, 153, 0.4)",
  };

  const getInitials = (name) => {
    if (!name) return null;
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const handleMouseMove = (e) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setRotation({ x: y * 25, y: -x * 25 });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotation({ x: 0, y: 0 });
  };

  const sizeConfig = sizes[size] || sizes.default;
  const initials = getInitials(fallback);

  return (
    <motion.div
      className="relative inline-block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 800 }}
    >
      {/* Glow effect */}
      {showGlow && (
        <motion.div
          className="absolute inset-0 rounded-2xl opacity-0"
          animate={{
            opacity: isHovered ? 0.8 : 0.3,
            scale: isHovered ? 1.1 : 1,
          }}
          transition={{ duration: 0.3 }}
          style={{
            background: `radial-gradient(circle, ${glowColors[glowColor] || glowColors.primary} 0%, transparent 70%)`,
            filter: `blur(${sizeConfig.glow})`,
          }}
        />
      )}

      {/* 3D Avatar Container */}
      <motion.div
        className={cn(
          "relative rounded-2xl overflow-hidden",
          "border-2 border-white/10",
          "bg-gradient-to-br from-surface via-surfaceAlt to-surface",
          "shadow-xl",
          sizeConfig.container,
          className
        )}
        animate={interactive ? {
          rotateX: rotation.x,
          rotateY: rotation.y,
          scale: isHovered ? 1.05 : 1,
        } : {}}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        style={{ transformStyle: "preserve-3d" }}
        {...props}
      >
        {/* Inner border glow */}
        <div className="absolute inset-0 rounded-2xl border border-white/5" />
        
        {/* Image or Fallback */}
        {src ? (
          <img 
            src={src} 
            alt={fallback || "Avatar"}
            className="w-full h-full object-cover"
          />
        ) : initials ? (
          <div className={cn(
            "w-full h-full flex items-center justify-center",
            "bg-gradient-to-br from-primary/30 via-purple-500/20 to-primary/30",
            "font-bold text-primary",
            sizeConfig.text
          )}>
            {initials}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-surface">
            <User className="w-1/2 h-1/2 text-textSecondary/50" />
          </div>
        )}

        {/* Holographic overlay on hover */}
        {interactive && isHovered && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              background: `linear-gradient(
                ${45 + rotation.y * 2}deg, 
                transparent 20%, 
                rgba(255,255,255,0.15) 40%, 
                rgba(255,255,255,0.25) 50%, 
                rgba(255,255,255,0.15) 60%, 
                transparent 80%
              )`,
            }}
          />
        )}

        {/* Top shine */}
        <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
      </motion.div>

      {/* Status indicator */}
      {status && (
        <motion.span 
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-2 border-background shadow-lg",
            size === "sm" ? "h-3 w-3" : size === "lg" || size === "xl" || size === "2xl" ? "h-5 w-5" : "h-4 w-4",
            statusColors[status]
          )}
          animate={status === "online" ? { scale: [1, 1.1, 1] } : {}}
          transition={{ repeat: Infinity, duration: 2 }}
        />
      )}
    </motion.div>
  );
};

export default JAvatar3D;