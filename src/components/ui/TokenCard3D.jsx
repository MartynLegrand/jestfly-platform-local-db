import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Sparkles, Lock, Ticket, Image, Award } from "lucide-react";

const variantConfig = {
  digital_only: {
    label: "Digital Only",
    icon: Image,
    gradient: "from-indigo-500/20 via-purple-500/10 to-transparent",
    accentColor: "indigo"
  },
  utility_pass: {
    label: "Utility Pass",
    icon: Award,
    gradient: "from-amber-500/20 via-orange-500/10 to-transparent",
    accentColor: "amber"
  },
  ticket: {
    label: "Event Ticket",
    icon: Ticket,
    gradient: "from-emerald-500/20 via-teal-500/10 to-transparent",
    accentColor: "emerald"
  },
  collectible: {
    label: "Collectible",
    icon: Sparkles,
    gradient: "from-fuchsia-500/20 via-pink-500/10 to-transparent",
    accentColor: "fuchsia"
  }
};

const accentColors = {
  indigo: {
    border: "border-indigo-500/30",
    glow: "shadow-[0_0_30px_rgba(99,102,241,0.3)]",
    text: "text-indigo-400",
    bg: "bg-indigo-500/20"
  },
  amber: {
    border: "border-amber-500/30",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.3)]",
    text: "text-amber-400",
    bg: "bg-amber-500/20"
  },
  emerald: {
    border: "border-emerald-500/30",
    glow: "shadow-[0_0_30px_rgba(16,185,129,0.3)]",
    text: "text-emerald-400",
    bg: "bg-emerald-500/20"
  },
  fuchsia: {
    border: "border-fuchsia-500/30",
    glow: "shadow-[0_0_30px_rgba(217,70,239,0.3)]",
    text: "text-fuchsia-400",
    bg: "bg-fuchsia-500/20"
  },
  sky: {
    border: "border-sky-500/30",
    glow: "shadow-[0_0_30px_rgba(14,165,233,0.3)]",
    text: "text-sky-400",
    bg: "bg-sky-500/20"
  },
  violet: {
    border: "border-violet-500/30",
    glow: "shadow-[0_0_30px_rgba(139,92,246,0.3)]",
    text: "text-violet-400",
    bg: "bg-violet-500/20"
  }
};

export default function TokenCard3D({
  title = "Untitled Token",
  subtitle,
  artistName,
  badgeLabel,
  variant = "digital_only",
  mediaUrl,
  accentColor = "indigo",
  utilityText,
  isOnChain = false,
  supply,
  editionLabel,
  tags = [],
  className,
  size = "default"
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const config = variantConfig[variant] || variantConfig.digital_only;
  const colors = accentColors[accentColor] || accentColors.indigo;
  const IconComponent = config.icon;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;
    
    const rotateXVal = (mouseY / (rect.height / 2)) * -10;
    const rotateYVal = (mouseX / (rect.width / 2)) * 10;
    
    setRotateX(rotateXVal);
    setRotateY(rotateYVal);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  const sizeClasses = {
    small: "w-48 h-64",
    default: "w-64 h-80",
    large: "w-80 h-96"
  };

  return (
    <motion.div
      ref={cardRef}
      className={cn(
        "relative cursor-pointer perspective-1000",
        sizeClasses[size],
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        transformStyle: "preserve-3d",
        transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
        transition: isHovered ? "none" : "transform 0.5s ease-out"
      }}
    >
      {/* Card Container */}
      <div
        className={cn(
          "absolute inset-0 rounded-2xl overflow-hidden",
          "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900",
          "border",
          colors.border,
          isHovered && colors.glow,
          "transition-shadow duration-300"
        )}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Background Gradient Overlay */}
        <div className={cn(
          "absolute inset-0 bg-gradient-to-br",
          config.gradient,
          "opacity-60"
        )} />

        {/* Holographic Effect */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            background: `linear-gradient(
              ${135 + rotateY * 2}deg,
              transparent 0%,
              rgba(255,255,255,0.1) 25%,
              rgba(255,255,255,0.2) 50%,
              rgba(255,255,255,0.1) 75%,
              transparent 100%
            )`
          }}
        />

        {/* Content Container */}
        <div className="relative h-full flex flex-col p-4" style={{ transform: "translateZ(20px)" }}>
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className={cn(
              "flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium",
              colors.bg,
              colors.text
            )}>
              <IconComponent className="w-3 h-3" />
              <span>{badgeLabel || config.label}</span>
            </div>
            {isOnChain && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs">
                <Lock className="w-3 h-3" />
                <span>On-chain</span>
              </div>
            )}
          </div>

          {/* Media Area */}
          <div className="flex-1 relative rounded-xl overflow-hidden bg-black/30 mb-3">
            {mediaUrl ? (
              <img 
                src={mediaUrl} 
                alt={title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Sparkles className={cn("w-12 h-12", colors.text, "opacity-50")} />
              </div>
            )}
            
            {/* Edition Badge */}
            {(supply || editionLabel) && (
              <div className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-xs text-white/80">
                {editionLabel || `${supply} editions`}
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="space-y-1.5">
            <h3 className="font-semibold text-white truncate">{title}</h3>
            {subtitle && (
              <p className="text-xs text-gray-400 truncate">{subtitle}</p>
            )}
            {artistName && (
              <p className={cn("text-xs", colors.text)}>by {artistName}</p>
            )}
          </div>

          {/* Utility Text */}
          {utilityText && (
            <div className="mt-2 pt-2 border-t border-white/10">
              <p className="text-xs text-gray-400 line-clamp-2">{utilityText}</p>
            </div>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {tags.map((tag, idx) => (
                <span 
                  key={idx}
                  className="px-1.5 py-0.5 rounded text-[10px] bg-white/10 text-white/70"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Shine Effect on Hover */}
        <div 
          className={cn(
            "absolute inset-0 pointer-events-none transition-opacity duration-300",
            isHovered ? "opacity-100" : "opacity-0"
          )}
          style={{
            background: `radial-gradient(
              circle at ${50 + rotateY * 2}% ${50 + rotateX * 2}%,
              rgba(255,255,255,0.15) 0%,
              transparent 50%
            )`
          }}
        />
      </div>

      {/* Shadow Layer */}
      <div 
        className="absolute inset-0 rounded-2xl bg-black/50 blur-xl -z-10"
        style={{
          transform: `translateZ(-30px) translateY(10px) scale(0.9)`,
          opacity: isHovered ? 0.8 : 0.4
        }}
      />
    </motion.div>
  );
}