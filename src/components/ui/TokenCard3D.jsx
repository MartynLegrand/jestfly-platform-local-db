import React, { useState, useRef, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Sparkles, Lock, Zap, Crown, Gem, Star, Shield } from "lucide-react";

// Rarity tiers like AAA games
const rarityConfig = {
  common: {
    label: "Common",
    colors: ["#6b7280", "#4b5563"],
    glow: "rgba(107, 114, 128, 0.4)",
    particles: false,
    borderAnim: false
  },
  uncommon: {
    label: "Uncommon",
    colors: ["#22c55e", "#16a34a"],
    glow: "rgba(34, 197, 94, 0.5)",
    particles: false,
    borderAnim: true
  },
  rare: {
    label: "Rare",
    colors: ["#3b82f6", "#2563eb"],
    glow: "rgba(59, 130, 246, 0.6)",
    particles: true,
    borderAnim: true
  },
  epic: {
    label: "Epic",
    colors: ["#a855f7", "#9333ea"],
    glow: "rgba(168, 85, 247, 0.7)",
    particles: true,
    borderAnim: true
  },
  legendary: {
    label: "Legendary",
    colors: ["#f59e0b", "#d97706", "#fbbf24"],
    glow: "rgba(245, 158, 11, 0.8)",
    particles: true,
    borderAnim: true,
    holoEffect: true
  }
};

const rarityIcons = {
  common: Star,
  uncommon: Shield,
  rare: Gem,
  epic: Zap,
  legendary: Crown
};

export default function TokenCard3D({
  title = "Untitled Token",
  subtitle,
  artistName,
  rarity = "common",
  mediaUrl,
  price,
  currency = "JC",
  edition,
  totalEditions,
  isOnChain = false,
  className,
  size = "default",
  onClick
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [particles, setParticles] = useState([]);

  const config = rarityConfig[rarity] || rarityConfig.common;
  const RarityIcon = rarityIcons[rarity] || Star;

  // Generate floating particles for rare+ cards
  useEffect(() => {
    if (config.particles && isHovered) {
      const interval = setInterval(() => {
        setParticles(prev => {
          const newParticles = [...prev, {
            id: Date.now(),
            x: Math.random() * 100,
            y: 100 + Math.random() * 20,
            size: 2 + Math.random() * 3,
            duration: 2 + Math.random() * 2
          }].slice(-15);
          return newParticles;
        });
      }, 200);
      return () => clearInterval(interval);
    }
  }, [config.particles, isHovered]);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setMousePos({ x, y });
    
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;
    
    setRotateX((mouseY / (rect.height / 2)) * -15);
    setRotateY((mouseX / (rect.width / 2)) * 15);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
    setParticles([]);
  };

  const sizeClasses = {
    small: "w-52 h-72",
    default: "w-64 h-88",
    large: "w-80 h-[420px]"
  };

  const primaryColor = config.colors[0];
  const secondaryColor = config.colors[1];

  return (
    <motion.div
      ref={cardRef}
      className={cn(
        "relative cursor-pointer select-none",
        sizeClasses[size],
        className
      )}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: "1000px",
      }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      {/* Main Card */}
      <div
        className="absolute inset-0 rounded-2xl overflow-hidden"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: "preserve-3d",
          transition: isHovered ? "none" : "transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)"
        }}
      >
        {/* Animated Border Glow */}
        {config.borderAnim && (
          <div 
            className="absolute -inset-[2px] rounded-2xl z-0"
            style={{
              background: `linear-gradient(${isHovered ? 45 + rotateY * 4 : 45}deg, ${primaryColor}, ${secondaryColor}, ${config.colors[2] || primaryColor}, ${secondaryColor})`,
              backgroundSize: "300% 300%",
              animation: isHovered ? "borderFlow 2s ease infinite" : "none"
            }}
          />
        )}

        {/* Card Inner */}
        <div 
          className={cn(
            "absolute inset-[2px] rounded-xl overflow-hidden",
            "bg-gradient-to-br from-[#0a0a0f] via-[#12121a] to-[#0a0a0f]"
          )}
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Holographic Prismatic Effect for Legendary */}
          {config.holoEffect && (
            <div 
              className="absolute inset-0 z-10 pointer-events-none mix-blend-overlay opacity-40"
              style={{
                background: `
                  linear-gradient(
                    ${125 + rotateY * 3}deg,
                    transparent 0%,
                    rgba(255, 0, 128, 0.3) 20%,
                    rgba(0, 255, 255, 0.3) 40%,
                    rgba(255, 255, 0, 0.3) 60%,
                    rgba(128, 0, 255, 0.3) 80%,
                    transparent 100%
                  )
                `
              }}
            />
          )}

          {/* Metallic Shine Effect */}
          <div 
            className="absolute inset-0 z-20 pointer-events-none opacity-0 transition-opacity duration-200"
            style={{
              opacity: isHovered ? 0.6 : 0,
              background: `
                radial-gradient(
                  ellipse 80% 50% at ${mousePos.x}% ${mousePos.y}%,
                  rgba(255,255,255,0.25) 0%,
                  transparent 60%
                )
              `
            }}
          />

          {/* Rarity Header Band */}
          <div 
            className="relative h-10 flex items-center justify-between px-4"
            style={{
              background: `linear-gradient(90deg, ${primaryColor}20, transparent, ${secondaryColor}20)`
            }}
          >
            <div 
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
              style={{ color: primaryColor }}
            >
              <RarityIcon className="w-4 h-4" />
              <span>{config.label}</span>
            </div>
            {isOnChain && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                <Lock className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-medium text-emerald-400">MINTED</span>
              </div>
            )}
          </div>

          {/* Media Container with Frame */}
          <div className="relative mx-3 mt-1 rounded-lg overflow-hidden aspect-square">
            {/* Inner Frame Glow */}
            <div 
              className="absolute inset-0 rounded-lg"
              style={{
                boxShadow: `inset 0 0 30px ${config.glow}`
              }}
            />
            
            {mediaUrl ? (
              <img 
                src={mediaUrl} 
                alt={title}
                className="w-full h-full object-cover"
                style={{ transform: "translateZ(10px)" }}
              />
            ) : (
              <div 
                className="w-full h-full flex items-center justify-center"
                style={{
                  background: `radial-gradient(circle at center, ${primaryColor}30, transparent)`
                }}
              >
                <Sparkles 
                  className="w-16 h-16 opacity-60"
                  style={{ color: primaryColor }}
                />
              </div>
            )}

            {/* Floating Particles */}
            {particles.map(p => (
              <motion.div
                key={p.id}
                className="absolute rounded-full pointer-events-none"
                style={{
                  left: `${p.x}%`,
                  width: p.size,
                  height: p.size,
                  backgroundColor: primaryColor,
                  boxShadow: `0 0 ${p.size * 2}px ${primaryColor}`
                }}
                initial={{ y: 0, opacity: 1 }}
                animate={{ y: -150, opacity: 0 }}
                transition={{ duration: p.duration, ease: "easeOut" }}
              />
            ))}

            {/* Edition Badge */}
            {edition && (
              <div 
                className="absolute bottom-2 right-2 px-2 py-1 rounded-md backdrop-blur-md text-xs font-mono font-bold"
                style={{
                  background: `${primaryColor}40`,
                  border: `1px solid ${primaryColor}60`,
                  color: "white"
                }}
              >
                #{edition}{totalEditions ? ` / ${totalEditions}` : ""}
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="p-4 space-y-3" style={{ transform: "translateZ(15px)" }}>
            {/* Title & Artist */}
            <div>
              <h3 className="font-bold text-white text-lg leading-tight truncate">{title}</h3>
              {artistName && (
                <p className="text-sm mt-0.5" style={{ color: primaryColor }}>
                  by {artistName}
                </p>
              )}
              {subtitle && (
                <p className="text-xs text-gray-500 mt-1 truncate">{subtitle}</p>
              )}
            </div>

            {/* Price Section */}
            {price !== undefined && (
              <div 
                className="flex items-center justify-between pt-3 border-t"
                style={{ borderColor: `${primaryColor}30` }}
              >
                <span className="text-xs text-gray-500 uppercase tracking-wide">Price</span>
                <div className="flex items-center gap-1.5">
                  <span 
                    className="text-lg font-bold"
                    style={{ color: primaryColor }}
                  >
                    {typeof price === 'number' ? price.toLocaleString() : price}
                  </span>
                  <span className="text-xs text-gray-400">{currency}</span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Rarity Glow Line */}
          <div 
            className="absolute bottom-0 left-0 right-0 h-1"
            style={{
              background: `linear-gradient(90deg, transparent, ${primaryColor}, ${secondaryColor}, ${primaryColor}, transparent)`
            }}
          />
        </div>

        {/* Outer Glow on Hover */}
        {isHovered && (
          <div 
            className="absolute -inset-4 rounded-3xl pointer-events-none -z-10"
            style={{
              background: `radial-gradient(ellipse at center, ${config.glow}, transparent 70%)`,
              filter: "blur(20px)"
            }}
          />
        )}
      </div>

      {/* Drop Shadow */}
      <div 
        className="absolute inset-0 rounded-2xl -z-20"
        style={{
          transform: `translateY(${isHovered ? 15 : 8}px) scale(0.95)`,
          background: "rgba(0,0,0,0.5)",
          filter: `blur(${isHovered ? 25 : 15}px)`,
          transition: "all 0.3s ease"
        }}
      />

      <style jsx>{`
        @keyframes borderFlow {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </motion.div>
  );
}