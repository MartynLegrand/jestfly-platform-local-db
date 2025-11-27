import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Sparkles, Award, Shield } from 'lucide-react';

/**
 * Premium Black Deck Card
 * Estilo carta de baralho preta premium com holografia
 */
const PremiumBlackDeck = ({
  data = {},
  config = {},
  size = "md",
  interactive = true,
  showBack = false,
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const {
    title = "JESTFLY",
    subtitle = "PREMIUM COLLECTION",
    centerSymbol = "♠",
    cornerSymbol = "A",
    edition = "#001",
    holographyIntensity = 0.8,
    suitColor = "from-purple-500 via-blue-500 to-cyan-400",
    texture = "carbon", // carbon, velvet, metal, leather
  } = { ...data, ...config };

  const sizes = {
    sm: "w-48 h-72",
    md: "w-64 h-96",
    lg: "w-80 h-[480px]",
    xl: "w-96 h-[576px]",
  };

  const textures = {
    carbon: "bg-[radial-gradient(circle_at_center,#1a1a1a_0%,#0a0a0a_100%)]",
    velvet: "bg-gradient-to-br from-zinc-900 via-neutral-900 to-stone-900",
    metal: "bg-[linear-gradient(135deg,#2a2a2a_0%,#1a1a1a_50%,#2a2a2a_100%)]",
    leather: "bg-gradient-to-br from-stone-900 via-zinc-900 to-neutral-950",
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current || !interactive) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0 });
  };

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
    <div 
      className={cn("relative", sizes[size])}
      style={{ perspective: '1200px' }}
    >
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
            textures[texture],
            "border border-white/10 shadow-2xl shadow-black/50"
          )}
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Holographic Overlay */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(${135 + mousePos.x * 30}deg, 
                transparent 0%, 
                rgba(255,255,255,${0.05 * holographyIntensity}) 25%, 
                transparent 50%, 
                rgba(147,51,234,${0.1 * holographyIntensity}) 75%, 
                transparent 100%)`,
              mixBlendMode: 'overlay',
            }}
          />

          {/* Rainbow Holography Effect */}
          <div 
            className="absolute inset-0 pointer-events-none opacity-30"
            style={{
              background: `conic-gradient(from ${180 + mousePos.x * 180}deg at ${50 + mousePos.x * 30}% ${50 + mousePos.y * 30}%,
                #ff0080, #ff8c00, #40e0d0, #8a2be2, #ff0080)`,
              mixBlendMode: 'color-dodge',
              opacity: holographyIntensity * 0.3,
            }}
          />

          {/* Grid Pattern */}
          <div 
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 20px, rgba(255,255,255,0.03) 20px, rgba(255,255,255,0.03) 21px),
                               repeating-linear-gradient(90deg, transparent, transparent 20px, rgba(255,255,255,0.03) 20px, rgba(255,255,255,0.03) 21px)`,
            }}
          />

          {/* Content */}
          <div className="relative h-full p-6 flex flex-col">
            {/* Top Corner */}
            <div className="flex items-start justify-between">
              <div className="text-center">
                <span className={cn(
                  "text-2xl font-bold bg-gradient-to-br bg-clip-text text-transparent",
                  suitColor
                )}>
                  {cornerSymbol}
                </span>
                <span className={cn(
                  "block text-lg bg-gradient-to-br bg-clip-text text-transparent",
                  suitColor
                )}>
                  {centerSymbol}
                </span>
              </div>
              <div className="text-right text-white/40 text-xs">
                {edition}
              </div>
            </div>

            {/* Center Symbol */}
            <div className="flex-1 flex items-center justify-center">
              <motion.div
                className="relative"
                animate={{
                  y: [0, -5, 0],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <span 
                  className={cn(
                    "text-[120px] font-bold bg-gradient-to-br bg-clip-text text-transparent",
                    suitColor
                  )}
                  style={{
                    textShadow: `0 0 60px rgba(147,51,234,${holographyIntensity * 0.5})`,
                    filter: `drop-shadow(0 0 20px rgba(147,51,234,${holographyIntensity * 0.3}))`,
                  }}
                >
                  {centerSymbol}
                </span>
              </motion.div>
            </div>

            {/* Title */}
            <div className="text-center mb-4">
              <h3 className={cn(
                "text-xl font-bold tracking-[0.2em] bg-gradient-to-br bg-clip-text text-transparent",
                suitColor
              )}>
                {title}
              </h3>
              <p className="text-white/40 text-xs tracking-widest mt-1">
                {subtitle}
              </p>
            </div>

            {/* Bottom Corner (inverted) */}
            <div className="flex items-end justify-between rotate-180">
              <div className="text-center">
                <span className={cn(
                  "text-2xl font-bold bg-gradient-to-br bg-clip-text text-transparent",
                  suitColor
                )}>
                  {cornerSymbol}
                </span>
                <span className={cn(
                  "block text-lg bg-gradient-to-br bg-clip-text text-transparent",
                  suitColor
                )}>
                  {centerSymbol}
                </span>
              </div>
            </div>
          </div>

          {/* Border Glow */}
          <div 
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              boxShadow: `inset 0 0 30px rgba(147,51,234,${holographyIntensity * 0.2}),
                          0 0 40px rgba(147,51,234,${holographyIntensity * 0.15})`,
            }}
          />
        </div>

        {/* BACK */}
        <div 
          className={cn(
            "absolute inset-0 rounded-2xl overflow-hidden",
            textures[texture],
            "border border-white/10 shadow-2xl shadow-black/50"
          )}
          style={{ 
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          {/* Back Pattern */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-3/4 h-4/5 border border-white/10 rounded-xl flex items-center justify-center">
              <div 
                className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage: `repeating-linear-gradient(45deg, 
                    transparent, transparent 10px, 
                    rgba(147,51,234,0.1) 10px, rgba(147,51,234,0.1) 20px)`,
                }}
              />
              <Sparkles className={cn(
                "w-20 h-20 bg-gradient-to-br bg-clip-text",
                suitColor
              )} style={{ color: 'rgba(147,51,234,0.5)' }} />
            </div>
          </div>

          {/* Certificate Info */}
          <div className="absolute bottom-6 left-6 right-6 text-center">
            <div className="flex items-center justify-center gap-2 text-white/40 text-xs">
              <Shield className="w-3 h-3" />
              <span>CERTIFIED AUTHENTIC</span>
            </div>
            <p className="text-white/20 text-[10px] mt-1">
              Jestfly Premium Collection © 2024
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PremiumBlackDeck;