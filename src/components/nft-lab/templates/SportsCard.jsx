import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Trophy, Star, Zap } from 'lucide-react';

/**
 * Sports Card Template
 * Card esportivo com elemento principal em parallax de destaque
 */
const SportsCard = ({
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
    athleteName = "PLAYER NAME",
    teamName = "TEAM",
    position = "FORWARD",
    number = "10",
    stats = [
      { label: "SPD", value: 92 },
      { label: "SHO", value: 88 },
      { label: "PAS", value: 85 },
      { label: "DRI", value: 90 },
    ],
    imageUrl = "",
    sportIcon = "⚽",
    accentColor = "from-amber-500 to-orange-600",
    bgColor = "from-slate-900 via-slate-800 to-slate-900",
    rating = 95,
    rarity = "legendary",
  } = { ...data, ...config };

  const sizes = {
    sm: "w-48 h-72",
    md: "w-64 h-96",
    lg: "w-80 h-[480px]",
    xl: "w-96 h-[576px]",
  };

  const rarityColors = {
    common: "border-slate-500",
    uncommon: "border-emerald-500",
    rare: "border-blue-500",
    epic: "border-purple-500",
    legendary: "border-amber-500",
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
      ? `perspective(1000px) rotateY(${mousePos.x * 20}deg) rotateX(${-mousePos.y * 20}deg) ${isFlipped ? 'rotateY(180deg)' : ''}`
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
        whileHover={interactive ? { scale: 1.03 } : {}}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {/* FRONT */}
        <div 
          className={cn(
            "absolute inset-0 rounded-2xl overflow-hidden",
            `bg-gradient-to-br ${bgColor}`,
            "border-2 shadow-2xl",
            rarityColors[rarity]
          )}
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Dynamic Light Effect */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${50 + mousePos.x * 50}% ${30 + mousePos.y * 30}%, 
                rgba(255,255,255,0.15) 0%, transparent 50%)`,
            }}
          />

          {/* Top Bar */}
          <div className={cn(
            "absolute top-0 left-0 right-0 h-14 bg-gradient-to-r flex items-center justify-between px-4",
            accentColor
          )}>
            <div className="flex items-center gap-2">
              <span className="text-3xl">{sportIcon}</span>
              <span className="text-white font-bold text-lg">{number}</span>
            </div>
            <div className="flex items-center gap-1 bg-black/30 px-3 py-1 rounded-full">
              <Star className="w-4 h-4 text-white fill-white" />
              <span className="text-white font-bold">{rating}</span>
            </div>
          </div>

          {/* Player Image Area */}
          <div className="absolute top-14 left-0 right-0 bottom-32 flex items-center justify-center overflow-hidden">
            {imageUrl ? (
              <motion.img
                src={imageUrl}
                alt={athleteName}
                className="w-full h-full object-cover"
                style={{
                  transform: `translate3d(${mousePos.x * 15}px, ${mousePos.y * 15}px, 50px)`,
                }}
              />
            ) : (
              <div className="text-[100px] opacity-20">
                {sportIcon}
              </div>
            )}
            
            {/* Floating Sport Element - Parallax */}
            <motion.div
              className="absolute text-6xl"
              style={{
                transform: `translate3d(${mousePos.x * -40}px, ${mousePos.y * -40}px, 80px)`,
                filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.5))',
              }}
            >
              {sportIcon}
            </motion.div>
          </div>

          {/* Player Info */}
          <div className={cn(
            "absolute bottom-0 left-0 right-0 bg-gradient-to-r p-4",
            accentColor
          )}>
            <div className="flex items-end justify-between mb-3">
              <div>
                <p className="text-white/70 text-xs uppercase tracking-wider">{position}</p>
                <h3 className="text-white font-bold text-xl tracking-wide">{athleteName}</h3>
                <p className="text-white/70 text-sm">{teamName}</p>
              </div>
              <Trophy className="w-8 h-8 text-white/80" />
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-4 gap-2">
              {stats.map((stat, idx) => (
                <div key={idx} className="text-center">
                  <div className="text-white font-bold text-lg">{stat.value}</div>
                  <div className="text-white/60 text-[10px] uppercase">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Shine Effect */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(${105 + mousePos.x * 30}deg, 
                transparent 40%, 
                rgba(255,255,255,0.1) 50%, 
                transparent 60%)`,
            }}
          />
        </div>

        {/* BACK */}
        <div 
          className={cn(
            "absolute inset-0 rounded-2xl overflow-hidden",
            `bg-gradient-to-br ${bgColor}`,
            "border-2 shadow-2xl p-6",
            rarityColors[rarity]
          )}
          style={{ 
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="h-full flex flex-col">
            <div className="text-center mb-4">
              <span className="text-4xl mb-2 block">{sportIcon}</span>
              <h3 className="text-white font-bold text-lg">{athleteName}</h3>
              <p className="text-white/50 text-sm">{teamName}</p>
            </div>

            {/* Extended Stats */}
            <div className="flex-1 grid grid-cols-2 gap-3">
              {stats.map((stat, idx) => (
                <div key={idx} className="bg-white/5 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-white/60 text-xs uppercase">{stat.label}</span>
                    <span className="text-white font-bold">{stat.value}</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full rounded-full bg-gradient-to-r", accentColor)}
                      style={{ width: `${stat.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-center">
              <p className="text-white/30 text-xs">
                JESTFLY SPORTS COLLECTION
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default SportsCard;