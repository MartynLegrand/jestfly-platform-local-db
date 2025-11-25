import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Shield, Sparkles } from "lucide-react";

export default function HolographicCard({
  name = "NFT Card",
  collection = "Collection",
  rarity = "legendary",
  price = "500",
  currency = "JC",
  edition = "1",
  totalEditions = "100",
  imageUrl,
  artistName,
  attributes = [],
  holoSticker = true,
  className
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [holoX, setHoloX] = useState(50);
  const [holoY, setHoloY] = useState(50);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setHoloX((x / rect.width) * 100);
    setHoloY((y / rect.height) * 100);
    setRotateX(((centerY - y) / centerY) * 15);
    setRotateY(((x - centerX) / centerX) * 15);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setHoloX(50);
    setHoloY(50);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn("relative w-[320px] h-[460px] cursor-pointer", className)}
      style={{ perspective: "1000px" }}
    >
      <div
        className="w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(40px)`,
          transformStyle: "preserve-3d"
        }}
      >
        {/* Depth shadow */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: "linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)",
            transform: "translateZ(-25px)",
            boxShadow: "0 30px 80px rgba(0,0,0,0.6)"
          }}
        />

        {/* Main card */}
        <div className="relative w-full h-full rounded-2xl overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-slate-900/70 via-slate-800/60 to-slate-900/70 border-2 border-white/30 shadow-2xl">
          
          {/* Rainbow holographic effect */}
          <div
            className="absolute inset-0 opacity-70 mix-blend-color-dodge"
            style={{
              background: `
                linear-gradient(
                  ${holoX * 3.6}deg,
                  rgba(255, 0, 128, 0.8) 0%,
                  rgba(255, 140, 0, 0.8) 12%,
                  rgba(255, 255, 0, 0.8) 24%,
                  rgba(0, 255, 0, 0.8) 36%,
                  rgba(0, 255, 255, 0.8) 48%,
                  rgba(0, 128, 255, 0.8) 60%,
                  rgba(128, 0, 255, 0.8) 72%,
                  rgba(255, 0, 128, 0.8) 84%,
                  rgba(255, 140, 0, 0.8) 100%
                )
              `
            }}
          />

          {/* Inner glass layer */}
          <div className="absolute inset-[3px] backdrop-blur-xl bg-black/40 rounded-xl border border-white/20">
            
            {/* Holo Sticker */}
            {holoSticker && (
              <div className="absolute top-4 right-4 w-14 h-14 z-20">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(from ${holoX * 3.6}deg,
                      #ff0080, #ff8c00, #40e0d0, #00ff00, #ff1493,
                      #00bfff, #ffd700, #ff69b4, #ff0080)`,
                    animation: "spin 4s linear infinite"
                  }}
                />
                <div className="absolute inset-[2px] rounded-full bg-black/70 backdrop-blur-md flex items-center justify-center border border-white/40">
                  <Shield className="h-7 w-7 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                </div>
              </div>
            )}

            {/* Content */}
            <div className="absolute inset-0 p-5 flex flex-col">
              
              {/* Image area */}
              <div className="h-[220px] rounded-xl overflow-hidden border-2 border-white/30 bg-black/40 relative mb-4">
                {imageUrl ? (
                  <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-900/40 to-blue-900/40 flex items-center justify-center">
                    <div className="text-6xl font-black text-white/30">NFT</div>
                  </div>
                )}
                
                {/* Shine on image */}
                <div
                  className="absolute inset-0 opacity-50 mix-blend-overlay"
                  style={{
                    background: `radial-gradient(circle at ${holoX}% ${holoY}%, rgba(255,255,255,0.9) 0%, transparent 50%)`
                  }}
                />

                {/* Edition */}
                <div className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/60 backdrop-blur-md text-xs font-mono font-bold text-white border border-white/30">
                  #{edition}/{totalEditions}
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xl font-bold text-white drop-shadow-lg leading-tight">{name}</h3>
                  <div className="px-3 py-1 backdrop-blur-xl bg-purple-500/40 border border-purple-300/50 rounded-full">
                    <span className="text-xs font-bold text-white">{rarity}</span>
                  </div>
                </div>

                <p className="text-sm text-white/80">{collection}</p>
                {artistName && <p className="text-xs text-cyan-300">by {artistName}</p>}

                {/* Attributes */}
                {attributes.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {attributes.slice(0, 3).map((attr, i) => (
                      <div key={i} className="px-2 py-1 backdrop-blur-xl bg-white/15 border border-white/30 rounded-lg">
                        <div className="text-[10px] text-white/70">{attr.trait}</div>
                        <div className="text-xs font-bold text-white">{attr.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Price */}
                <div className="flex items-center justify-between px-4 py-3 backdrop-blur-xl bg-white/15 border border-white/30 rounded-xl">
                  <span className="text-sm text-white/80">Price</span>
                  <span className="text-xl font-black text-cyan-200 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">
                    {price} {currency}
                  </span>
                </div>
              </div>
            </div>

            {/* Mouse follow glow */}
            <div
              className="absolute inset-0 pointer-events-none opacity-30 mix-blend-color-dodge"
              style={{
                background: `radial-gradient(circle at ${holoX}% ${holoY}%, rgba(255,255,255,0.8) 0%, transparent 40%)`
              }}
            />
          </div>

          {/* Border glow */}
          <div className="absolute inset-0 rounded-2xl pointer-events-none" style={{ boxShadow: "inset 0 0 30px rgba(255,255,255,0.15)" }} />
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}