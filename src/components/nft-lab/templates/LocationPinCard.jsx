import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { MapPin, Globe, Compass } from 'lucide-react';

/**
 * Premium Location Pin Card
 * Card de localização com parallax invertido revelando pin
 */
const LocationPinCard = ({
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
    locationName = "TOKYO",
    country = "JAPAN",
    coordinates = "35.6762° N, 139.6503° E",
    tagline = "Where Dreams Come Alive",
    imageUrl = "",
    holographyColor = "purple", // purple, blue, green, gold
  } = { ...data, ...config };

  const sizes = {
    sm: "w-48 h-72",
    md: "w-64 h-96",
    lg: "w-80 h-[480px]",
    xl: "w-96 h-[576px]",
  };

  const holoColors = {
    purple: {
      gradient: "from-purple-500 via-violet-500 to-indigo-500",
      glow: "rgba(147,51,234,0.5)",
      accent: "#9333ea",
    },
    blue: {
      gradient: "from-blue-500 via-cyan-500 to-teal-500",
      glow: "rgba(59,130,246,0.5)",
      accent: "#3b82f6",
    },
    green: {
      gradient: "from-emerald-500 via-green-500 to-teal-500",
      glow: "rgba(34,197,94,0.5)",
      accent: "#22c55e",
    },
    gold: {
      gradient: "from-amber-500 via-yellow-500 to-orange-500",
      glow: "rgba(245,158,11,0.5)",
      accent: "#f59e0b",
    },
  };

  const colors = holoColors[holographyColor];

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
      ? `perspective(1000px) rotateY(${mousePos.x * 15}deg) rotateX(${-mousePos.y * 15}deg) ${isFlipped ? 'rotateY(180deg)' : ''}`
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
          className="absolute inset-0 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border border-white/10 shadow-2xl"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Holographic Background Layer (moves back on hover) */}
          <motion.div 
            className="absolute inset-0"
            style={{
              transform: `translate3d(${mousePos.x * -30}px, ${mousePos.y * -30}px, -50px) scale(1.1)`,
            }}
          >
            {/* Holographic Gradient */}
            <div 
              className={cn("absolute inset-0 opacity-30 bg-gradient-to-br", colors.gradient)}
              style={{
                filter: 'blur(40px)',
              }}
            />
            
            {/* Grid Pattern */}
            <div 
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                                  linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
                backgroundSize: '30px 30px',
              }}
            />
          </motion.div>

          {/* Pin Layer (revealed on hover - moves back further) */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transform: `translate3d(${mousePos.x * -50}px, ${mousePos.y * -50}px, -100px)`,
            }}
          >
            <MapPin 
              className="w-32 h-32 opacity-20"
              style={{ color: colors.accent }}
            />
          </motion.div>

          {/* Content Layer (stays in front) */}
          <div className="relative h-full p-6 flex flex-col justify-between z-10">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-white/50" />
                <span className="text-white/50 text-xs uppercase tracking-wider">Location</span>
              </div>
              <Compass 
                className="w-6 h-6"
                style={{ color: colors.accent }}
              />
            </div>

            {/* Center Content */}
            <div className="text-center">
              <motion.div
                style={{
                  transform: `translate3d(${mousePos.x * 10}px, ${mousePos.y * 10}px, 30px)`,
                }}
              >
                <h2 className={cn(
                  "text-4xl font-bold tracking-wider bg-gradient-to-br bg-clip-text text-transparent mb-2",
                  colors.gradient
                )}>
                  {locationName}
                </h2>
                <p className="text-white/60 text-sm uppercase tracking-[0.3em]">
                  {country}
                </p>
              </motion.div>
            </div>

            {/* Footer */}
            <div className="space-y-3">
              <p className="text-white/40 text-center text-sm italic">
                "{tagline}"
              </p>
              <div className="flex items-center justify-center gap-2 text-white/30 text-xs">
                <MapPin className="w-3 h-3" />
                <span>{coordinates}</span>
              </div>
            </div>
          </div>

          {/* Holographic Shimmer */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `conic-gradient(from ${180 + mousePos.x * 180}deg at ${50 + mousePos.x * 30}% ${50 + mousePos.y * 30}%,
                transparent, ${colors.accent}20, transparent, ${colors.accent}10, transparent)`,
              mixBlendMode: 'overlay',
            }}
          />

          {/* Border Glow */}
          <div 
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              boxShadow: `inset 0 0 30px ${colors.glow.replace('0.5', '0.1')},
                          0 0 50px ${colors.glow.replace('0.5', '0.2')}`,
            }}
          />
        </div>

        {/* BACK */}
        <div 
          className="absolute inset-0 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border border-white/10 shadow-2xl p-6"
          style={{ 
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="h-full flex flex-col items-center justify-center text-center">
            <MapPin 
              className="w-16 h-16 mb-4"
              style={{ color: colors.accent }}
            />
            <h3 className="text-white font-bold text-xl mb-2">{locationName}</h3>
            <p className="text-white/50 text-sm mb-4">{country}</p>
            
            <div className="w-full p-4 bg-white/5 rounded-lg mb-4">
              <p className="text-white/40 text-xs uppercase mb-1">Coordinates</p>
              <p className="text-white/80 text-sm font-mono">{coordinates}</p>
            </div>

            <p className="text-white/30 text-xs">
              JESTFLY LOCATION COLLECTION
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default LocationPinCard;