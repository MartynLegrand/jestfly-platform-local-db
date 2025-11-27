import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Ticket, Calendar, MapPin, Clock, Star, Sparkles } from 'lucide-react';

/**
 * Premium Vegas Ticket Card
 * Estilo ingresso premium Las Vegas com neon e luzes
 */
const VegasTicketCard = ({
  data = {},
  config = {},
  size = "md",
  interactive = true,
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const {
    eventName = "JESTFLY LIVE",
    eventSubtitle = "THE ULTIMATE EXPERIENCE",
    venue = "MGM GRAND ARENA",
    city = "LAS VEGAS",
    date = "DEC 31, 2024",
    time = "10:00 PM",
    tier = "VIP",
    ticketNumber = "#00001",
    imageUrl = "",
    accentColor = "from-pink-500 via-purple-500 to-indigo-500",
  } = { ...data, ...config };

  const sizes = {
    sm: "w-64 h-40",
    md: "w-80 h-48",
    lg: "w-96 h-56",
    xl: "w-[480px] h-72",
  };

  const tierColors = {
    "GENERAL": "bg-slate-600",
    "VIP": "bg-gradient-to-r from-amber-500 to-yellow-400",
    "BACKSTAGE": "bg-gradient-to-r from-purple-500 to-pink-500",
    "PLATINUM": "bg-gradient-to-r from-slate-300 via-white to-slate-300",
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current || !interactive) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => setMousePos({ x: 0, y: 0 });

  const handleClick = () => {
    if (interactive) {
      setIsFlipped(!isFlipped);
      onFlip?.(!isFlipped);
    }
  };

  const cardStyle = {
    transform: interactive
      ? `perspective(1000px) rotateY(${mousePos.x * 10}deg) rotateX(${-mousePos.y * 10}deg) ${isFlipped ? 'rotateY(180deg)' : ''}`
      : isFlipped ? 'rotateY(180deg)' : undefined,
    transformStyle: 'preserve-3d',
  };

  return (
    <div className={cn("relative", sizes[size])} style={{ perspective: '1200px' }}>
      <motion.div
        ref={cardRef}
        className="relative w-full h-full cursor-pointer"
        style={cardStyle}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        whileHover={interactive ? { scale: 1.02 } : {}}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {/* FRONT */}
        <div 
          className="absolute inset-0 rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 border border-white/20 shadow-2xl"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Ticket Perforations */}
          <div className="absolute left-[70%] top-0 bottom-0 w-px border-l border-dashed border-white/20" />
          <div className="absolute left-[70%] -top-3 w-6 h-6 bg-background rounded-full -translate-x-1/2" />
          <div className="absolute left-[70%] -bottom-3 w-6 h-6 bg-background rounded-full -translate-x-1/2" />

          {/* Neon Glow Background */}
          <div 
            className="absolute inset-0 opacity-30"
            style={{
              background: `radial-gradient(circle at ${30 + mousePos.x * 20}% ${50 + mousePos.y * 20}%, 
                rgba(236,72,153,0.4) 0%, 
                transparent 50%),
                radial-gradient(circle at ${70 + mousePos.x * 20}% ${30 + mousePos.y * 20}%, 
                rgba(99,102,241,0.4) 0%, 
                transparent 50%)`,
            }}
          />

          {/* Vegas Lights Animation */}
          <div className="absolute inset-0 overflow-hidden opacity-20">
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 rounded-full"
                style={{
                  left: `${(i * 8) + 5}%`,
                  top: '10%',
                  background: ['#ff0080', '#ff8c00', '#40e0d0', '#ff0080'][i % 4],
                  boxShadow: `0 0 10px ${['#ff0080', '#ff8c00', '#40e0d0', '#ff0080'][i % 4]}`,
                }}
                animate={{
                  opacity: [0.3, 1, 0.3],
                }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                  delay: i * 0.1,
                }}
              />
            ))}
          </div>

          {/* Main Content */}
          <div className="relative h-full flex">
            {/* Left Side - Main Info */}
            <div className="flex-1 p-4 pr-8 flex flex-col justify-between" style={{ width: '70%' }}>
              {/* Header */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-pink-400" />
                  <span className="text-pink-400 text-xs font-bold tracking-wider">PREMIUM TICKET</span>
                </div>
                <h2 className={cn(
                  "text-2xl font-black tracking-tight bg-gradient-to-r bg-clip-text text-transparent",
                  accentColor
                )}>
                  {eventName}
                </h2>
                <p className="text-white/50 text-xs tracking-[0.2em] mt-0.5">
                  {eventSubtitle}
                </p>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3 h-3 text-white/40" />
                  <div>
                    <p className="text-white text-xs font-semibold">{venue}</p>
                    <p className="text-white/40 text-[10px]">{city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3 h-3 text-white/40" />
                  <div>
                    <p className="text-white text-xs font-semibold">{date}</p>
                    <p className="text-white/40 text-[10px]">{time}</p>
                  </div>
                </div>
              </div>

              {/* Tier Badge */}
              <div className="flex items-center gap-2">
                <div className={cn(
                  "px-3 py-1 rounded-full text-xs font-black text-black",
                  tierColors[tier] || tierColors["GENERAL"]
                )}>
                  {tier}
                </div>
                <div className="flex gap-0.5">
                  {[...Array(tier === 'PLATINUM' ? 5 : tier === 'BACKSTAGE' ? 4 : tier === 'VIP' ? 3 : 1)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 text-amber-400 fill-amber-400" />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Side - Stub */}
            <div className="w-[30%] p-3 flex flex-col items-center justify-center bg-white/5">
              <Ticket className="w-8 h-8 text-white/30 mb-2 rotate-90" />
              <p className="text-white/60 text-[10px] uppercase tracking-wider">Admit One</p>
              <p className={cn(
                "text-lg font-black bg-gradient-to-r bg-clip-text text-transparent mt-1",
                accentColor
              )}>
                {ticketNumber}
              </p>
              
              {/* Barcode */}
              <div className="mt-2 flex gap-px">
                {[...Array(15)].map((_, i) => (
                  <div 
                    key={i}
                    className="bg-white/60"
                    style={{
                      width: Math.random() > 0.5 ? '2px' : '1px',
                      height: '20px',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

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

          {/* Holographic Shimmer */}
          <div 
            className="absolute inset-0 pointer-events-none rounded-xl"
            style={{
              background: `linear-gradient(${105 + mousePos.x * 40}deg, 
                transparent 20%, 
                rgba(255,255,255,0.1) 40%,
                rgba(255,255,255,0.15) 50%,
                rgba(255,255,255,0.1) 60%,
                transparent 80%)`,
            }}
          />
        </div>

        {/* BACK */}
        <div 
          className="absolute inset-0 rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 border border-white/20 shadow-2xl p-4"
          style={{ 
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="h-full flex flex-col items-center justify-center text-center">
            <Ticket className="w-12 h-12 text-pink-400 mb-3" />
            <h3 className="text-white font-bold text-lg mb-1">{eventName}</h3>
            <p className="text-white/50 text-sm mb-4">{venue} • {city}</p>
            
            <div className="w-full grid grid-cols-2 gap-2 text-xs mb-4">
              <div className="bg-white/5 rounded-lg p-2">
                <p className="text-white/40">Date</p>
                <p className="text-white font-semibold">{date}</p>
              </div>
              <div className="bg-white/5 rounded-lg p-2">
                <p className="text-white/40">Time</p>
                <p className="text-white font-semibold">{time}</p>
              </div>
            </div>

            <div className={cn(
              "px-4 py-1.5 rounded-full text-xs font-black text-black",
              tierColors[tier] || tierColors["GENERAL"]
            )}>
              {tier} ACCESS
            </div>

            <p className="text-white/30 text-xs mt-4">
              JESTFLY EVENTS © 2024
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default VegasTicketCard;