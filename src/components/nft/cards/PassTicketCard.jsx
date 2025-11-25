import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Ticket, Sparkles, Star, QrCode } from "lucide-react";

export default function PassTicketCard({
  name = "VIP Pass",
  collection = "Event Collection",
  rarity = "epic",
  price = "250",
  currency = "JC",
  edition = "1",
  totalEditions = "100",
  imageUrl,
  artistName,
  eventDate = "25 Dec 2025",
  venue = "Premium Arena",
  className
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glowX, setGlowX] = useState(50);
  const [glowY, setGlowY] = useState(50);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setGlowX((x / rect.width) * 100);
    setGlowY((y / rect.height) * 100);
    setRotateX(((centerY - y) / centerY) * 8);
    setRotateY(((x - centerX) / centerX) * 8);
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
      className={cn("relative w-[480px] h-[260px] cursor-pointer", className)}
      style={{ perspective: "1000px" }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(25px)`,
          transformStyle: "preserve-3d"
        }}
      >
        {/* Depth */}
        <div
          className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-900 to-indigo-900"
          style={{
            transform: "translateZ(-20px)",
            boxShadow: "0 30px 80px rgba(0,0,0,0.5)"
          }}
        />

        {/* Main card */}
        <div className="absolute inset-0 rounded-2xl backdrop-blur-2xl bg-gradient-to-br from-purple-900/60 via-purple-800/50 to-indigo-900/60 border-2 border-white/30 overflow-hidden shadow-2xl">
          
          {/* Light reflex on border */}
          <div
            className="absolute inset-0 rounded-2xl opacity-60 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.5) 0%, transparent 40%)`,
              mixBlendMode: "overlay"
            }}
          />

          {/* Moving border glow */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              boxShadow: `inset 0 0 40px rgba(168,85,247,0.3),
                          0 0 20px rgba(168,85,247,0.2),
                          ${(glowX - 50) * 0.3}px ${(glowY - 50) * 0.3}px 30px rgba(255,255,255,0.25)`
            }}
          />

          {/* Background pattern */}
          <div className="absolute inset-0 opacity-5">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 35px, rgba(255,255,255,.1) 35px, rgba(255,255,255,.1) 70px)"
              }}
            />
          </div>

          {/* Content */}
          <div className="relative h-full flex">
            
            {/* Left side - Info */}
            <div className="flex-1 p-5 flex flex-col justify-between border-r-2 border-dashed border-white/30 backdrop-blur-sm bg-white/5">
              
              {/* Header */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Ticket className="h-5 w-5 text-purple-300" />
                  <div>
                    <p className="text-[10px] text-purple-300 font-bold uppercase tracking-widest">VIP Access</p>
                    <h3 className="text-xl font-black text-white leading-tight">{name}</h3>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3 w-3 text-purple-400" />
                    <span className="text-xs text-gray-200">{collection}</span>
                  </div>
                  {artistName && <p className="text-xs text-purple-300">by {artistName}</p>}
                  <div className="inline-block px-2 py-0.5 bg-purple-500/30 backdrop-blur-md rounded-full border border-purple-400/50">
                    <span className="text-[10px] font-bold text-purple-200">{rarity}</span>
                  </div>
                </div>
              </div>

              {/* Event Details */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">Venue</span>
                  <span className="text-xs text-white font-bold">{venue}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">Date</span>
                  <span className="text-xs text-white font-bold">{eventDate}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">Value</span>
                  <span className="text-base font-black bg-clip-text text-transparent bg-gradient-to-r from-purple-300 to-pink-300">
                    {price} {currency}
                  </span>
                </div>
              </div>

              {/* Edition */}
              <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                <Star className="h-3 w-3" />
                <span className="font-mono">#{edition}/{totalEditions}</span>
              </div>
            </div>

            {/* Right side - Visual */}
            <div className="w-[160px] p-4 flex flex-col items-center justify-between backdrop-blur-sm bg-white/5">
              
              {/* Image/QR area */}
              <div className="w-full aspect-square rounded-lg overflow-hidden border-2 border-white/30 bg-black/30 backdrop-blur-md relative">
                {imageUrl ? (
                  <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-600/30 to-pink-600/30 flex items-center justify-center">
                    <QrCode className="h-14 w-14 text-purple-300/60" />
                  </div>
                )}

                {/* Shine on image */}
                <div
                  className="absolute inset-0 opacity-40 mix-blend-overlay"
                  style={{
                    background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.8) 0%, transparent 60%)`
                  }}
                />
              </div>

              {/* Holo seal */}
              <div className="relative w-12 h-12 my-2">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(from ${glowX * 3.6}deg,
                      #a855f7, #ec4899, #06b6d4, #10b981, #f59e0b,
                      #3b82f6, #8b5cf6, #ec4899, #a855f7)`,
                    animation: "spin 3s linear infinite"
                  }}
                />
                <div className="absolute inset-[2px] rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center border border-white/30">
                  <Sparkles className="h-5 w-5 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                </div>
              </div>

              <p className="text-[8px] text-gray-500 uppercase tracking-widest text-center font-bold">Authentic</p>
            </div>
          </div>

          {/* Dynamic light reflex */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none opacity-15"
            style={{
              background: `linear-gradient(${glowX * 3.6}deg, transparent 40%, rgba(255,255,255,0.6) 50%, transparent 60%)`
            }}
          />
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