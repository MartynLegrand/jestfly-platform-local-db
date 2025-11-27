import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Ticket, Calendar, MapPin, Star, Sparkles, QrCode } from 'lucide-react';

/**
 * PassTicket - Card estilo ingresso VIP premium para eventos
 */
const PassTicket = ({
  name = "JESTFLY LIVE",
  collection = "Premium Events",
  rarity = "VIP",
  price = "0.5 ETH",
  imageUrl = "",
  eventDate = "31 Dez 2025",
  venue = "Arena Premium",
  edition = "001/500",
}) => {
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
    setRotateY(((x - centerX) / centerX) * 10);
    setRotateX(((centerY - y) / centerY) * 10);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  const tierColors = {
    "GENERAL": { bg: "from-slate-600 to-slate-700", text: "text-slate-200" },
    "VIP": { bg: "from-amber-500 to-yellow-400", text: "text-black" },
    "BACKSTAGE": { bg: "from-purple-500 to-pink-500", text: "text-white" },
    "PLATINUM": { bg: "from-slate-200 via-white to-slate-300", text: "text-black" },
  };

  const tier = tierColors[rarity] || tierColors.VIP;
  const starCount = rarity === 'PLATINUM' ? 5 : rarity === 'BACKSTAGE' ? 4 : rarity === 'VIP' ? 3 : 1;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-[420px] h-[200px] cursor-pointer"
      style={{ perspective: '1000px' }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(30px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Profundidade */}
        <div
          className="absolute inset-0 rounded-xl"
          style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
            transform: 'translateZ(-15px)',
            boxShadow: '0 15px 40px rgba(0,0,0,0.4)',
          }}
        />

        {/* Card Principal */}
        <div className="absolute inset-0 rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 border border-white/20 shadow-2xl">
          
          {/* Ticket Perforations */}
          <div className="absolute left-[70%] top-0 bottom-0 w-px border-l border-dashed border-white/20" />
          <div className="absolute left-[70%] -top-3 w-6 h-6 bg-background rounded-full -translate-x-1/2" />
          <div className="absolute left-[70%] -bottom-3 w-6 h-6 bg-background rounded-full -translate-x-1/2" />

          {/* Neon Glow Background */}
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${30 + glowX * 0.4}% ${50 + glowY * 0.3}%, 
                rgba(236,72,153,0.4) 0%, transparent 50%),
                radial-gradient(circle at ${70 + glowX * 0.2}% ${30 + glowY * 0.3}%, 
                rgba(99,102,241,0.4) 0%, transparent 50%)`,
            }}
          />

          {/* Vegas Lights Animation */}
          <div className="absolute inset-0 overflow-hidden opacity-20 pointer-events-none">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="absolute w-1 h-1 rounded-full animate-pulse"
                style={{
                  left: `${(i * 8) + 5}%`,
                  top: '10%',
                  background: ['#ff0080', '#ff8c00', '#40e0d0', '#ff0080'][i % 4],
                  boxShadow: `0 0 10px ${['#ff0080', '#ff8c00', '#40e0d0', '#ff0080'][i % 4]}`,
                  animationDelay: `${i * 0.1}s`,
                }}
              />
            ))}
          </div>

          {/* Conteúdo Principal */}
          <div className="relative h-full flex">
            {/* Left Side - Main Info */}
            <div className="flex-1 p-5 pr-8 flex flex-col justify-between" style={{ width: '70%' }}>
              {/* Header */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-pink-400" />
                  <span className="text-pink-400 text-xs font-bold tracking-wider">PREMIUM TICKET</span>
                </div>
                <h2 className="text-2xl font-black tracking-tight bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 bg-clip-text text-transparent">
                  {name}
                </h2>
                <p className="text-white/50 text-xs tracking-[0.2em] mt-0.5">{collection}</p>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3 h-3 text-white/40" />
                  <div>
                    <p className="text-white text-xs font-semibold">{venue}</p>
                    <p className="text-white/40 text-[10px]">Local</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3 h-3 text-white/40" />
                  <div>
                    <p className="text-white text-xs font-semibold">{eventDate}</p>
                    <p className="text-white/40 text-[10px]">Data</p>
                  </div>
                </div>
              </div>

              {/* Tier Badge */}
              <div className="flex items-center gap-2">
                <div className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-black bg-gradient-to-r shadow-lg",
                  tier.bg, tier.text
                )}>
                  {rarity}
                </div>
                <div className="flex gap-0.5">
                  {[...Array(starCount)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 text-amber-400 fill-amber-400" />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Side - Stub */}
            <div className="w-[30%] p-4 flex flex-col items-center justify-center bg-white/5">
              <Ticket className="w-8 h-8 text-white/30 mb-2 rotate-90" />
              <p className="text-white/60 text-[10px] uppercase tracking-wider">Admit One</p>
              <p className="text-lg font-black bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent mt-1">
                #{edition}
              </p>
              
              {/* QR Code Placeholder */}
              <div className="mt-3 w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center border border-white/20">
                <QrCode className="w-8 h-8 text-white/40" />
              </div>
            </div>
          </div>

          {/* Holographic Shimmer */}
          <div
            className="absolute inset-0 pointer-events-none rounded-xl"
            style={{
              background: `linear-gradient(${105 + glowX * 0.4}deg, 
                transparent 20%, 
                rgba(255,255,255,0.1) 40%,
                rgba(255,255,255,0.15) 50%,
                rgba(255,255,255,0.1) 60%,
                transparent 80%)`,
            }}
          />

          {/* Neon Border Glow */}
          <div
            className="absolute inset-0 rounded-xl pointer-events-none"
            style={{
              boxShadow: `
                inset 0 0 20px rgba(236,72,153,0.2),
                0 0 30px rgba(236,72,153,0.15),
                0 0 60px rgba(99,102,241,0.1)
              `,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default PassTicket;