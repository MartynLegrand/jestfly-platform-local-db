import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Sparkles, Shield } from "lucide-react";

export default function BasicCard({
  name = "NFT Card",
  collection = "Collection",
  rarity = "rare",
  price = "100",
  currency = "JC",
  edition = "1",
  totalEditions = "100",
  imageUrl,
  artistName,
  attributes = [],
  className
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glowX, setGlowX] = useState(50);
  const [glowY, setGlowY] = useState(50);

  const rarityConfig = {
    common: { color: "#6b7280", glow: "rgba(107,114,128,0.4)", label: "Common" },
    uncommon: { color: "#22c55e", glow: "rgba(34,197,94,0.5)", label: "Uncommon" },
    rare: { color: "#3b82f6", glow: "rgba(59,130,246,0.6)", label: "Rare" },
    epic: { color: "#a855f7", glow: "rgba(168,85,247,0.7)", label: "Epic" },
    legendary: { color: "#f59e0b", glow: "rgba(245,158,11,0.8)", label: "Legendary" }
  };

  const config = rarityConfig[rarity] || rarityConfig.rare;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setGlowX((x / rect.width) * 100);
    setGlowY((y / rect.height) * 100);
    setRotateX(((centerY - y) / centerY) * 12);
    setRotateY(((x - centerX) / centerX) * 12);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlowX(50);
    setGlowY(50);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn("relative w-[320px] h-[450px] cursor-pointer", className)}
      style={{ perspective: "1000px" }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(30px)`,
          transformStyle: "preserve-3d"
        }}
      >
        {/* Shadow */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: "linear-gradient(135deg, #1a1a2e, #0f0f1e)",
            transform: "translateZ(-20px)",
            boxShadow: `0 25px 60px rgba(0,0,0,0.5), 0 0 40px ${config.glow}`
          }}
        />

        {/* Main Card */}
        <div className="relative w-full h-full rounded-2xl overflow-hidden backdrop-blur-xl bg-gradient-to-br from-slate-900/80 via-slate-800/70 to-slate-900/80 border-2 border-white/20">
          
          {/* Glassmorphism overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
          
          {/* Light reflex */}
          <div
            className="absolute inset-0 opacity-50 pointer-events-none mix-blend-overlay"
            style={{
              background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.6) 0%, transparent 50%)`
            }}
          />

          {/* Content */}
          <div className="relative h-full flex flex-col p-5">
            
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div
                className="px-3 py-1.5 rounded-full backdrop-blur-md border text-xs font-bold uppercase tracking-wide"
                style={{
                  backgroundColor: `${config.color}30`,
                  borderColor: `${config.color}60`,
                  color: config.color
                }}
              >
                {config.label}
              </div>
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-bold text-emerald-400">VERIFIED</span>
              </div>
            </div>

            {/* Image Area */}
            <div 
              className="flex-1 rounded-xl overflow-hidden border-2 relative mb-4"
              style={{ borderColor: `${config.color}50` }}
            >
              {imageUrl ? (
                <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div 
                  className="w-full h-full flex items-center justify-center"
                  style={{ background: `linear-gradient(135deg, ${config.color}20, transparent)` }}
                >
                  <Sparkles className="w-16 h-16 opacity-40" style={{ color: config.color }} />
                </div>
              )}
              
              {/* Shine on image */}
              <div
                className="absolute inset-0 opacity-40 mix-blend-overlay pointer-events-none"
                style={{
                  background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.8) 0%, transparent 60%)`
                }}
              />

              {/* Edition badge */}
              <div 
                className="absolute bottom-2 right-2 px-2 py-1 rounded-md backdrop-blur-md text-xs font-mono font-bold"
                style={{
                  backgroundColor: `${config.color}60`,
                  color: "white"
                }}
              >
                #{edition}/{totalEditions}
              </div>
            </div>

            {/* Info */}
            <div className="space-y-3">
              <div>
                <h3 className="text-lg font-bold text-white truncate">{name}</h3>
                <p className="text-sm text-gray-400">{collection}</p>
                {artistName && (
                  <p className="text-xs mt-1" style={{ color: config.color }}>by {artistName}</p>
                )}
              </div>

              {/* Attributes */}
              {attributes.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {attributes.slice(0, 3).map((attr, i) => (
                    <div key={i} className="px-2 py-1 rounded-md bg-white/10 border border-white/20">
                      <div className="text-[10px] text-gray-400">{attr.trait}</div>
                      <div className="text-xs font-bold text-white">{attr.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Price */}
              <div 
                className="flex items-center justify-between px-4 py-3 rounded-xl backdrop-blur-md border"
                style={{
                  backgroundColor: `${config.color}15`,
                  borderColor: `${config.color}40`
                }}
              >
                <span className="text-sm text-gray-300">Price</span>
                <span className="text-xl font-black" style={{ color: config.color }}>
                  {price} <span className="text-sm">{currency}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Bottom glow line */}
          <div 
            className="absolute bottom-0 left-0 right-0 h-1"
            style={{
              background: `linear-gradient(90deg, transparent, ${config.color}, transparent)`
            }}
          />
        </div>
      </div>
    </div>
  );
}