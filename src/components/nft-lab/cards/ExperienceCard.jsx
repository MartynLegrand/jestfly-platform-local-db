import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { BORDER_STYLES, getBorderStyle } from '../BorderStyles';

/**
 * ExperienceCard - Premium Pass/Ticket for events and experiences
 * Replaces PassTicket with more texture options
 */
const ExperienceCard = ({
  name = "VIP Experience Pass",
  collection = "Exclusive Events",
  rarity = "Legendary",
  price = "500 JC",
  imageUrl = "",
  videoUrl = "",
  edition = "1/100",
  attributes = [],
  holoSticker = true,
  eventDate = "25 DEZ 2025",
  venue = "Arena Premium",
  // Advanced controls
  experienceType = "vip", // general, vip, backstage, platinum, diamond
  textureType = "metallic", // metallic, leather, carbon, holographic, velvet, marble, wood, fabric, brushed, glass
  borderStyle = "cyberNeon", // From BorderStyles
  neonIntensity = 70,
  scanlineEffect = true,
  orientation = "vertical",
  glassDepth = 50,
  parallaxIntensity = 30,
  // Colors
  primaryColor = "#8B5CF6",
  secondaryColor = "#3B82F6",
  // Certificate
  certificate = {},
  hasPhysicalProduct = false,
  productImages = [],
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [holoAngle, setHoloAngle] = useState(0);

  // Animate holo
  useEffect(() => {
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const experienceConfig = {
    general: { 
      color: '#6B7280', 
      gradient: 'linear-gradient(135deg, #374151 0%, #1f2937 100%)',
      label: 'GENERAL',
      stars: 1,
      icon: '🎫'
    },
    vip: { 
      color: primaryColor, 
      gradient: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
      label: 'VIP',
      stars: 3,
      icon: '⭐'
    },
    backstage: { 
      color: '#F59E0B', 
      gradient: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)',
      label: 'BACKSTAGE',
      stars: 4,
      icon: '🎭'
    },
    platinum: { 
      color: '#E5E4E2', 
      gradient: 'linear-gradient(135deg, #E5E4E2 0%, #a8a29e 100%)',
      label: 'PLATINUM',
      stars: 5,
      icon: '💠'
    },
    diamond: { 
      color: '#00D4FF', 
      gradient: 'linear-gradient(135deg, #00D4FF 0%, #9D4EDD 100%)',
      label: 'DIAMOND',
      stars: 5,
      icon: '💎'
    },
  };

  // Texture patterns
  const textures = {
    metallic: `
      repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)
    `,
    leather: `
      url("data:image/svg+xml,%3Csvg viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.15'/%3E%3C/svg%3E")
    `,
    carbon: `
      repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(0,0,0,0.2) 2px, rgba(0,0,0,0.2) 4px),
      repeating-linear-gradient(-45deg, transparent, transparent 2px, rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px)
    `,
    holographic: `
      conic-gradient(from ${holoAngle}deg at 50% 50%, 
        rgba(255,0,128,0.1), rgba(0,255,255,0.1), 
        rgba(255,255,0,0.1), rgba(128,0,255,0.1), rgba(255,0,128,0.1))
    `,
    velvet: `
      radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.1) 0%, transparent 50%)
    `,
    marble: `
      linear-gradient(135deg, rgba(255,255,255,0.05) 0%, transparent 50%, rgba(255,255,255,0.05) 100%),
      linear-gradient(225deg, rgba(255,255,255,0.03) 0%, transparent 50%)
    `,
    wood: `
      repeating-linear-gradient(90deg, rgba(139,90,43,0.1) 0px, rgba(139,90,43,0.05) 2px, transparent 2px, transparent 10px)
    `,
    fabric: `
      repeating-linear-gradient(0deg, transparent, transparent 1px, rgba(255,255,255,0.02) 1px, rgba(255,255,255,0.02) 2px),
      repeating-linear-gradient(90deg, transparent, transparent 1px, rgba(255,255,255,0.02) 1px, rgba(255,255,255,0.02) 2px)
    `,
    brushed: `
      repeating-linear-gradient(90deg, transparent 0px, transparent 1px, rgba(255,255,255,0.05) 1px, transparent 2px)
    `,
    glass: `
      linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 50%, rgba(255,255,255,0.05) 100%)
    `,
  };

  const currentExperience = experienceConfig[experienceType] || experienceConfig.vip;
  const isHorizontal = orientation === 'horizontal';
  const currentBorderStyle = getBorderStyle(borderStyle, currentExperience.color, secondaryColor, holoAngle);

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setRotateX((y - 0.5) * -15);
    setRotateY((x - 0.5) * 15);
    setMouseX(x * 100);
    setMouseY(y * 100);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setMouseX(50);
    setMouseY(50);
    setIsHovered(false);
  };

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
    onFlip?.(!isFlipped);
  };

  const imageParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1;
  const imageParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1;

  const cardWidth = isHorizontal ? 520 : 340;
  const cardHeight = isHorizontal ? 240 : 480;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative cursor-pointer group"
      style={{ 
        width: cardWidth, 
        height: cardHeight,
        perspective: '1500px' 
      }}
    >
      {/* Glow */}
      <motion.div
        className="absolute -inset-6 rounded-3xl blur-3xl transition-all duration-500"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, ${currentExperience.color}60, ${currentExperience.color}20, transparent 70%)`,
          opacity: isHovered ? neonIntensity / 100 : 0.3,
        }}
      />

      {/* Flip container */}
      <motion.div
        className="relative w-full h-full"
        animate={{
          rotateX: rotateX,
          rotateY: rotateY + (isFlipped ? 180 : 0),
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #12121a 0%, #0a0a0f 100%)',
            ...currentBorderStyle,
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Texture overlay */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{ background: textures[textureType] }}
          />

          {/* Scanlines */}
          {scanlineEffect && (
            <div className="absolute inset-0 pointer-events-none opacity-10" style={{
              background: `repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)`,
            }} />
          )}

          {/* Light effect */}
          <div className="absolute inset-0 pointer-events-none transition-opacity duration-200" style={{
            background: `radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, ${currentExperience.color}20 0%, transparent 70%)`,
            opacity: isHovered ? 1 : 0,
          }} />

          {/* Content */}
          <div className={cn("relative h-full flex", isHorizontal ? "flex-row" : "flex-col")}>
            {/* Header */}
            <div 
              className={cn("p-5", isHorizontal ? "w-48" : "pb-4")}
              style={{
                background: currentExperience.gradient,
                boxShadow: `0 4px 20px ${currentExperience.color}30`,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="px-3 py-1 rounded text-xs font-bold tracking-widest" style={{
                  background: 'rgba(0,0,0,0.3)',
                  color: 'white',
                }}>
                  {currentExperience.icon} {currentExperience.label}
                </div>
                <div className="flex gap-0.5">
                  {Array(currentExperience.stars).fill(0).map((_, i) => (
                    <span key={i} className="text-white text-sm">★</span>
                  ))}
                </div>
              </div>
              <h2 className={cn("font-black text-white tracking-tight", isHorizontal ? "text-xl" : "text-2xl")}>{name}</h2>
              <p className="text-sm text-white/70">{collection}</p>
            </div>

            {/* Main content */}
            <div className={cn("flex-1 p-5 flex flex-col", isHorizontal ? "pt-5" : "pt-3")}>
              {/* Image with glass */}
              <div 
                className={cn("relative rounded-xl overflow-hidden mb-4", isHorizontal ? "h-24" : "h-40")}
                style={{
                  boxShadow: `inset 0 0 ${glassDepth}px rgba(0,0,0,0.5), 0 0 0 1px ${currentExperience.color}20`,
                }}
              >
                <div className="absolute inset-0 transition-transform duration-100" style={{
                  transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.15)`,
                }}>
                  {videoUrl ? (
                    <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                  ) : imageUrl ? (
                    <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{
                      background: `radial-gradient(circle at 50% 50%, ${currentExperience.color}30, transparent 70%)`,
                    }}>
                      <span className="text-5xl">{currentExperience.icon}</span>
                    </div>
                  )}
                </div>

                {/* Glass overlay */}
                <div className="absolute inset-0" style={{
                  background: `linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 30%),
                               linear-gradient(0deg, rgba(0,0,0,0.3) 0%, transparent 30%),
                               radial-gradient(ellipse at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.1) 0%, transparent 50%)`,
                }} />

                {/* Sticker */}
                {holoSticker && (
                  <div className="absolute top-3 right-3 w-10 h-10 rounded-lg" style={{
                    background: `conic-gradient(from ${holoAngle}deg, ${currentExperience.color}, #fff, ${currentExperience.color})`,
                    boxShadow: `0 0 15px ${currentExperience.color}60`,
                  }}>
                    <div className="absolute inset-1 rounded flex items-center justify-center bg-black/70">
                      <span className="text-[8px] font-bold text-white">NFT</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Event details */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 rounded-lg" style={{ background: `${currentExperience.color}10`, border: `1px solid ${currentExperience.color}20` }}>
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Data</p>
                  <p className="text-sm font-bold" style={{ color: currentExperience.color }}>{eventDate}</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: `${currentExperience.color}10`, border: `1px solid ${currentExperience.color}20` }}>
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Local</p>
                  <p className="text-sm font-bold truncate" style={{ color: currentExperience.color }}>{venue}</p>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-auto flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">{edition}</p>
                  <p className="text-xl font-bold" style={{ color: currentExperience.color }}>{price}</p>
                </div>
                <div className="w-14 h-14 rounded-lg p-1 bg-white" style={{ boxShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>
                  <div className="w-full h-full rounded" style={{
                    background: `repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                                 repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)`,
                    backgroundBlendMode: 'difference',
                  }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #0a0a15 0%, #151525 100%)',
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            ...currentBorderStyle,
          }}
        >
          <div className="h-full flex flex-col p-6">
            <div className="text-center mb-4">
              <div className="inline-block px-4 py-2 rounded-lg" style={{ background: currentExperience.gradient }}>
                <span className="text-xs font-bold tracking-widest text-white">CERTIFICADO DE EXPERIÊNCIA</span>
              </div>
              <h3 className="text-xl font-bold text-white mt-2">{name}</h3>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Token ID', value: certificate.tokenId || '#00001' },
                  { label: 'Edição', value: edition },
                  { label: 'Tipo', value: currentExperience.label },
                  { label: 'Data', value: eventDate },
                ].map((item, i) => (
                  <div key={i} className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <p className="text-[10px] text-gray-500 uppercase">{item.label}</p>
                    <p className="text-sm font-mono text-white">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-center pt-4">
                <div className="w-20 h-20 rounded-lg p-2 bg-white" style={{ boxShadow: '0 4px 15px rgba(0,0,0,0.3)' }}>
                  <div className="w-full h-full" style={{
                    background: `repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                                 repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)`,
                    backgroundBlendMode: 'difference',
                  }} />
                </div>
              </div>
            </div>

            <div className="text-center pt-2">
              <p className="text-[10px] text-gray-500">Clique para voltar</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ExperienceCard;