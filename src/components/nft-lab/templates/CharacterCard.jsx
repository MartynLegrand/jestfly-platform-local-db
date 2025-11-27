import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { User, Shield, Sparkles, Star } from 'lucide-react';

/**
 * Character Card Template
 * Card para personagem com PNG transparente e depth layers
 */
const CharacterCard = ({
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
    characterName = "HERO",
    title = "The Legendary",
    characterImage = "",
    level = 99,
    rarity = "legendary",
    attributes = [
      { name: "STR", value: 95, color: "text-red-400" },
      { name: "INT", value: 88, color: "text-blue-400" },
      { name: "AGI", value: 92, color: "text-green-400" },
      { name: "LUK", value: 75, color: "text-amber-400" },
    ],
    backgroundGradient = "from-indigo-900 via-purple-900 to-violet-900",
    frameColor = "from-amber-400 via-yellow-400 to-amber-500",
  } = { ...data, ...config };

  const sizes = {
    sm: "w-48 h-72",
    md: "w-64 h-96",
    lg: "w-80 h-[480px]",
    xl: "w-96 h-[576px]",
  };

  const rarityStyles = {
    common: { border: "border-slate-400", glow: "shadow-slate-400/20" },
    uncommon: { border: "border-emerald-400", glow: "shadow-emerald-400/30" },
    rare: { border: "border-blue-400", glow: "shadow-blue-400/30" },
    epic: { border: "border-purple-400", glow: "shadow-purple-400/40" },
    legendary: { border: "border-amber-400", glow: "shadow-amber-400/50" },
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
          className={cn(
            "absolute inset-0 rounded-2xl overflow-hidden",
            `bg-gradient-to-br ${backgroundGradient}`,
            "border-2 shadow-2xl",
            rarityStyles[rarity].border,
            rarityStyles[rarity].glow
          )}
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Background Layer (moves back) */}
          <motion.div 
            className="absolute inset-0"
            style={{
              transform: `translate3d(${mousePos.x * -20}px, ${mousePos.y * -20}px, -30px)`,
            }}
          >
            {/* Radial Gradient */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1)_0%,transparent_70%)]" />
            
            {/* Stars/Particles */}
            {[...Array(20)].map((_, i) => (
              <div
                key={i}
                className="absolute w-1 h-1 bg-white/30 rounded-full"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animation: `twinkle ${2 + Math.random() * 2}s infinite`,
                }}
              />
            ))}
          </motion.div>

          {/* Character Layer (mid-depth) */}
          <motion.div
            className="absolute inset-0 flex items-end justify-center"
            style={{
              transform: `translate3d(${mousePos.x * 10}px, ${mousePos.y * 5}px, 20px)`,
            }}
          >
            {characterImage ? (
              <img
                src={characterImage}
                alt={characterName}
                className="h-4/5 w-auto object-contain drop-shadow-2xl"
                style={{
                  filter: `drop-shadow(0 20px 40px rgba(0,0,0,0.5))`,
                }}
              />
            ) : (
              <div className="h-4/5 w-3/4 flex items-center justify-center">
                <User className="w-32 h-32 text-white/20" />
              </div>
            )}
          </motion.div>

          {/* Foreground Frame (moves forward) */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              transform: `translate3d(${mousePos.x * 20}px, ${mousePos.y * 20}px, 40px)`,
            }}
          >
            {/* Top Ornament */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2">
              <div className={cn(
                "w-16 h-8 rounded-b-full bg-gradient-to-r",
                frameColor
              )} />
            </div>

            {/* Corner Decorations */}
            <div className="absolute top-4 left-4">
              <Star className="w-4 h-4 text-amber-400" />
            </div>
            <div className="absolute top-4 right-4">
              <Star className="w-4 h-4 text-amber-400" />
            </div>
          </motion.div>

          {/* Info Overlay */}
          <div className="absolute inset-x-0 top-0 p-4 flex items-start justify-between z-10">
            <div className={cn(
              "px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r text-white",
              frameColor
            )}>
              LV.{level}
            </div>
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "w-3 h-3",
                    i < (rarity === 'legendary' ? 5 : rarity === 'epic' ? 4 : rarity === 'rare' ? 3 : 2)
                      ? "text-amber-400 fill-amber-400"
                      : "text-white/20"
                  )}
                />
              ))}
            </div>
          </div>

          {/* Bottom Info */}
          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/50 to-transparent z-10">
            <div className="text-center mb-3">
              <p className="text-white/60 text-xs uppercase tracking-wider">{title}</p>
              <h3 className="text-white font-bold text-xl tracking-wide">{characterName}</h3>
            </div>

            {/* Attribute Bars */}
            <div className="grid grid-cols-4 gap-2">
              {attributes.map((attr, idx) => (
                <div key={idx} className="text-center">
                  <div className={cn("text-sm font-bold", attr.color)}>{attr.value}</div>
                  <div className="text-white/40 text-[10px]">{attr.name}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Glare Effect */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(${105 + mousePos.x * 30}deg, 
                transparent 30%, 
                rgba(255,255,255,0.1) 45%,
                rgba(255,255,255,0.15) 50%,
                rgba(255,255,255,0.1) 55%,
                transparent 70%)`,
            }}
          />
        </div>

        {/* BACK */}
        <div 
          className={cn(
            "absolute inset-0 rounded-2xl overflow-hidden",
            `bg-gradient-to-br ${backgroundGradient}`,
            "border-2 shadow-2xl p-6",
            rarityStyles[rarity].border
          )}
          style={{ 
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="h-full flex flex-col">
            <div className="text-center mb-4">
              <Shield className="w-12 h-12 mx-auto mb-2 text-amber-400" />
              <h3 className="text-white font-bold text-lg">{characterName}</h3>
              <p className="text-white/50 text-sm">{title}</p>
            </div>

            <div className="flex-1 space-y-3">
              {attributes.map((attr, idx) => (
                <div key={idx} className="bg-white/5 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-white/60 text-xs uppercase">{attr.name}</span>
                    <span className={cn("font-bold", attr.color)}>{attr.value}</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600"
                      style={{ width: `${attr.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-4">
              <p className="text-white/30 text-xs">
                JESTFLY CHARACTER COLLECTION
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default CharacterCard;