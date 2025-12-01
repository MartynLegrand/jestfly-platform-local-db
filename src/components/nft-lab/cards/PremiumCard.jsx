import React, { useState, useRef, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';

/**
 * PremiumCard - Ultra-realistic metallic NFT card with cyber/holo effects
 * Inspired by physical trading cards with premium metal finishes
 */
const PremiumCard = ({
  name = "Royal Crown #001",
  collection = "Premium Vault",
  rarity = "Legendary",
  price = "10 ETH",
  imageUrl = "",
  videoUrl = "",
  edition = "1/10",
  attributes = [],
  holoSticker = true,
  // Advanced controls
  frameStyle = "ornate",
  innerGlow = 80,
  metalType = "gold",
  embossDepth = 70,
  textureType = "brushed",
  luxuryLevel = 100,
  // New controls
  glassDepth = 80,
  parallaxIntensity = 50,
  stickerType = "gold",
  animationSpeed = 4,
  holoEnabled = true,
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
  const [productSlide, setProductSlide] = useState(0);
  const [holoAngle, setHoloAngle] = useState(0);

  // Animate holographic effect
  useEffect(() => {
    if (!holoEnabled) return;
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [holoEnabled]);

  // Ultra-realistic metal configurations with proper light behavior
  const metalColors = {
    gold: { 
      base: '#9A7B2D',
      light: '#FFE5A0',
      bright: '#FFFDF0',
      mid: '#D4A846',
      dark: '#5C4A1A',
      shadow: '#3D2F0E',
      holo1: '#FF6B9D',
      holo2: '#00D4FF',
      holo3: '#9D4EDD',
    },
    silver: { 
      base: '#8A8A8A',
      light: '#E8E8E8',
      bright: '#FFFFFF',
      mid: '#B8B8B8',
      dark: '#4A4A4A',
      shadow: '#2A2A2A',
      holo1: '#00D4FF',
      holo2: '#9D4EDD',
      holo3: '#FF6B9D',
    },
    bronze: { 
      base: '#8B5A2B',
      light: '#DEB887',
      bright: '#FFE4C4',
      mid: '#B8763C',
      dark: '#5C3D1F',
      shadow: '#3D2810',
      holo1: '#00D4FF',
      holo2: '#22C55E',
      holo3: '#FF6B9D',
    },
    platinum: { 
      base: '#A9A9A9',
      light: '#E8E8E8',
      bright: '#FFFFFF',
      mid: '#C4C4C4',
      dark: '#666666',
      shadow: '#3A3A3A',
      holo1: '#9D4EDD',
      holo2: '#00D4FF',
      holo3: '#FF6B9D',
    },
    chrome: {
      base: '#707070',
      light: '#FFFFFF',
      bright: '#FFFFFF',
      mid: '#AAAAAA',
      dark: '#404040',
      shadow: '#202020',
      holo1: '#FF00FF',
      holo2: '#00FFFF',
      holo3: '#FFFF00',
    },
  };

  // Surface textures
  const textures = {
    brushed: (metal) => `
      repeating-linear-gradient(90deg, 
        ${metal.light}08 0px, 
        transparent 1px, 
        transparent 2px
      )
    `,
    carbon: (metal) => `
      repeating-linear-gradient(45deg, 
        ${metal.dark}15 0px, 
        ${metal.dark}15 1px, 
        transparent 1px, 
        transparent 3px
      ),
      repeating-linear-gradient(-45deg, 
        ${metal.dark}10 0px, 
        ${metal.dark}10 1px, 
        transparent 1px, 
        transparent 3px
      )
    `,
    mirror: () => 'none',
    matte: (metal) => `
      radial-gradient(ellipse at 50% 0%, ${metal.light}10 0%, transparent 60%)
    `,
  };

  const currentMetal = metalColors[metalType] || metalColors.gold;

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -20);
    setRotateY((x - 0.5) * 20);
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

  // Enhanced inverse parallax for depth
  const imageParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -2;
  const imageParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -2;
  const frameParallaxX = (mouseX - 50) * (parallaxIntensity / 200);
  const frameParallaxY = (mouseY - 50) * (parallaxIntensity / 200);

  // Dynamic gradient angle based on mouse
  const dynamicAngle = 135 + (mouseX - 50) * 0.8;
  const specularX = mouseX;
  const specularY = mouseY;

  // Generate edge notches for realistic coin-like rim
  const generateRimPattern = () => {
    return `repeating-conic-gradient(from 0deg, ${currentMetal.light}60 0deg 2deg, ${currentMetal.dark} 2deg 4deg)`;
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{ perspective: '1800px' }}
    >
      {/* Multi-layer luxury glow */}
      <motion.div
        className="absolute -inset-12 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? luxuryLevel / 100 : 0.25 }}
        transition={{ duration: 0.5 }}
        style={{
          background: `
            radial-gradient(ellipse 80% 60% at ${mouseX}% ${mouseY}%, ${currentMetal.light}40 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, ${currentMetal.base}20 0%, transparent 70%)
          `,
          filter: 'blur(40px)',
        }}
      />

      {/* Holographic outer aura */}
      {holoEnabled && (
        <motion.div
          className="absolute -inset-4 rounded-3xl pointer-events-none"
          style={{
            background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
              ${currentMetal.holo1}30 0deg,
              ${currentMetal.holo2}30 120deg,
              ${currentMetal.holo3}30 240deg,
              ${currentMetal.holo1}30 360deg
            )`,
            opacity: isHovered ? 0.6 : 0.2,
            filter: 'blur(20px)',
          }}
        />
      )}

      {/* Flip container */}
      <motion.div
        className="relative w-full h-full"
        animate={{
          rotateX: rotateX,
          rotateY: rotateY + (isFlipped ? 180 : 0),
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-2xl backface-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* 3D Edge/Rim with notches like a coin */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: generateRimPattern(),
              maskImage: 'linear-gradient(black, black)',
              boxShadow: `
                0 8px 0 ${currentMetal.dark},
                0 10px 0 ${currentMetal.shadow},
                0 12px 30px rgba(0,0,0,0.6),
                0 20px 50px rgba(0,0,0,0.4)
              `,
            }}
          />

          {/* Outer metallic frame - main surface */}
          <div
            className="absolute rounded-2xl overflow-hidden"
            style={{
              inset: 2,
              background: `
                linear-gradient(${dynamicAngle}deg,
                  ${currentMetal.bright} 0%,
                  ${currentMetal.light} 15%,
                  ${currentMetal.mid} 30%,
                  ${currentMetal.base} 50%,
                  ${currentMetal.mid} 70%,
                  ${currentMetal.light} 85%,
                  ${currentMetal.bright} 100%
                )
              `,
              boxShadow: `
                inset 0 2px 4px ${currentMetal.bright}80,
                inset 0 -2px 4px ${currentMetal.shadow}60
              `,
            }}
          >
            {/* Surface texture */}
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{ background: textures[textureType]?.(currentMetal) || 'none' }}
            />

            {/* Holographic rainbow sweep */}
            {holoEnabled && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(${holoAngle}deg,
                    transparent 35%,
                    ${currentMetal.holo1}30 45%,
                    ${currentMetal.holo2}40 50%,
                    ${currentMetal.holo3}30 55%,
                    transparent 65%
                  )`,
                }}
              />
            )}

            {/* Frame ornate details */}
            {frameStyle === 'ornate' && (
              <>
                {/* Outer decorative border */}
                <div 
                  className="absolute rounded-xl pointer-events-none"
                  style={{
                    inset: 6,
                    border: `2px solid ${currentMetal.bright}50`,
                    boxShadow: `
                      inset 0 1px 0 ${currentMetal.bright}40,
                      0 1px 0 ${currentMetal.shadow}40
                    `,
                  }}
                />
                {/* Inner decorative border */}
                <div 
                  className="absolute rounded-lg pointer-events-none"
                  style={{
                    inset: 12,
                    border: `1px solid ${currentMetal.light}30`,
                  }}
                />
              </>
            )}

            {/* Dynamic specular highlight - follows mouse */}
            <motion.div
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                background: `
                  radial-gradient(ellipse 60% 40% at ${specularX}% ${specularY}%, 
                    ${currentMetal.bright}90 0%, 
                    ${currentMetal.bright}40 20%,
                    transparent 50%
                  )
                `,
                opacity: isHovered ? 1 : 0.3,
              }}
            />

            {/* Top edge highlight */}
            <div
              className="absolute top-0 left-4 right-4 h-px pointer-events-none"
              style={{ background: `linear-gradient(90deg, transparent, ${currentMetal.bright}, transparent)` }}
            />
          </div>

          {/* Inner card panel */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 10,
              background: `linear-gradient(170deg, #0a0a12 0%, #050508 50%, #08080c 100%)`,
              boxShadow: `
                inset 0 4px 20px rgba(0,0,0,0.8),
                inset 0 0 ${innerGlow}px ${currentMetal.base}10,
                0 -2px 0 ${currentMetal.dark}
              `,
            }}
          >
            {/* Subtle inner glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse 80% 50% at 50% 0%, ${currentMetal.base}08 0%, transparent 60%)`,
              }}
            />

            {/* Content */}
            <div className="relative z-10 h-full flex flex-col p-5">
              {/* Premium badge with metallic emboss */}
              <div className="flex items-center justify-between mb-4">
                <div
                  className="flex items-center gap-2 px-3 py-1.5 rounded-md relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.base}40, ${currentMetal.dark}30)`,
                    border: `1px solid ${currentMetal.light}40`,
                    boxShadow: `
                      0 0 20px ${currentMetal.base}20,
                      inset 0 1px 0 ${currentMetal.light}30,
                      inset 0 -1px 0 ${currentMetal.dark}40
                    `,
                  }}
                >
                  <span className="text-sm" style={{ 
                    color: currentMetal.light,
                    textShadow: `0 1px 2px ${currentMetal.dark}`,
                  }}>♛</span>
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ 
                    background: `linear-gradient(135deg, ${currentMetal.light} 0%, ${currentMetal.mid} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                    Premium
                  </span>
                  {/* Badge shine */}
                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
                    style={{
                      background: `linear-gradient(90deg, transparent, ${currentMetal.bright}40, transparent)`,
                      width: '50%',
                    }}
                  />
                </div>
                <span 
                  className="text-sm font-mono"
                  style={{ 
                    color: currentMetal.light,
                    textShadow: `0 0 10px ${currentMetal.base}40`,
                  }}
                >
                  {edition}
                </span>
              </div>

              {/* Image viewport with deep 3D glass effect */}
              <div 
                className="relative flex-1 rounded-lg overflow-hidden mb-4"
                style={{
                  border: `3px solid ${currentMetal.mid}40`,
                  boxShadow: `
                    inset 0 0 ${glassDepth}px rgba(0,0,0,0.8),
                    inset 0 8px 20px rgba(0,0,0,0.6),
                    inset 0 -4px 12px ${currentMetal.base}10,
                    0 0 30px ${currentMetal.base}15,
                    0 4px 0 ${currentMetal.dark}40
                  `,
                }}
              >
                {/* Deep image layer with parallax */}
                <motion.div
                  className="absolute inset-0"
                  style={{
                    transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.25)`,
                  }}
                >
                  {videoUrl ? (
                    <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                  ) : imageUrl ? (
                    <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                  ) : (
                    <div 
                      className="w-full h-full flex items-center justify-center"
                      style={{ 
                        background: `
                          radial-gradient(circle at 50% 40%, ${currentMetal.mid}30 0%, transparent 50%),
                          linear-gradient(180deg, ${currentMetal.dark}20 0%, transparent 100%)
                        ` 
                      }}
                    >
                      <div 
                        className="text-8xl"
                        style={{ 
                          color: currentMetal.light,
                          textShadow: `
                            0 0 60px ${currentMetal.base}80,
                            0 4px 0 ${currentMetal.dark}
                          `,
                          filter: 'drop-shadow(0 8px 20px rgba(0,0,0,0.5))',
                        }}
                      >
                        ♛
                      </div>
                    </div>
                  )}
                </motion.div>

                {/* Glass layers */}
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `
                      linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 20%),
                      linear-gradient(0deg, rgba(0,0,0,0.5) 0%, transparent 40%),
                      radial-gradient(ellipse 120% 80% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.1) 0%, transparent 40%)
                    `,
                  }}
                />

                {/* Holographic shimmer on image */}
                {holoEnabled && (
                  <motion.div
                    className="absolute inset-0 pointer-events-none mix-blend-overlay"
                    style={{
                      background: `linear-gradient(${holoAngle + 45}deg,
                        transparent 30%,
                        ${currentMetal.holo1}20 40%,
                        ${currentMetal.holo2}25 50%,
                        ${currentMetal.holo3}20 60%,
                        transparent 70%
                      )`,
                      opacity: isHovered ? 0.8 : 0.4,
                    }}
                  />
                )}

                {/* Frame edge bevels */}
                <div 
                  className="absolute inset-0 pointer-events-none rounded-lg"
                  style={{
                    boxShadow: `
                      inset 2px 0 0 ${currentMetal.light}15,
                      inset -2px 0 0 rgba(0,0,0,0.3),
                      inset 0 2px 0 ${currentMetal.light}20,
                      inset 0 -2px 0 rgba(0,0,0,0.4)
                    `,
                  }}
                />

                {/* Vignette */}
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'radial-gradient(circle at 50% 50%, transparent 30%, rgba(0,0,0,0.6) 100%)' }}
                />

                {/* Premium holographic seal */}
                {holoSticker && (
                  <div 
                    className="absolute bottom-3 right-3"
                    style={{
                      width: '52px',
                      height: '52px',
                    }}
                  >
                    {/* Outer holo ring */}
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(from ${holoAngle}deg,
                          ${currentMetal.holo1} 0deg,
                          ${currentMetal.holo2} 120deg,
                          ${currentMetal.holo3} 240deg,
                          ${currentMetal.holo1} 360deg
                        )`,
                        boxShadow: `0 0 25px ${currentMetal.base}80`,
                      }}
                    />
                    {/* Inner metallic disc */}
                    <div 
                      className="absolute inset-1 rounded-full flex items-center justify-center overflow-hidden"
                      style={{ 
                        background: `linear-gradient(135deg, ${currentMetal.light} 0%, ${currentMetal.base} 50%, ${currentMetal.dark} 100%)`,
                        boxShadow: `
                          inset 0 2px 4px ${currentMetal.bright}60,
                          inset 0 -2px 4px ${currentMetal.shadow}60
                        `,
                      }}
                    >
                      <span 
                        className="text-[10px] font-black tracking-wider relative z-10"
                        style={{ 
                          color: currentMetal.dark,
                          textShadow: `0 1px 0 ${currentMetal.bright}`,
                        }}
                      >
                        VIP
                      </span>
                      {/* Seal shine */}
                      <div 
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(135deg, ${currentMetal.bright}60 0%, transparent 50%)`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Info section */}
              <div className="space-y-3">
                <div>
                  <h3 
                    className="text-xl font-bold"
                    style={{
                      background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${currentMetal.light} 50%, ${currentMetal.mid} 100%)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      textShadow: `0 0 30px ${currentMetal.base}30`,
                    }}
                  >
                    {name}
                  </h3>
                  <p className="text-sm text-gray-400">{collection}</p>
                </div>

                {/* Attributes with metallic style */}
                {attributes.length > 0 && (
                  <div className="flex gap-2">
                    {attributes.slice(0, 2).map((attr, i) => (
                      <div
                        key={i}
                        className="flex-1 p-2.5 rounded-md text-center relative overflow-hidden"
                        style={{ 
                          background: `linear-gradient(135deg, ${currentMetal.base}15, ${currentMetal.dark}10)`,
                          border: `1px solid ${currentMetal.mid}25`,
                          boxShadow: `inset 0 1px 0 ${currentMetal.light}10`,
                        }}
                      >
                        <p className="text-[10px] uppercase tracking-wider" style={{ color: currentMetal.mid }}>{attr.trait}</p>
                        <p className="text-sm font-bold text-white">{attr.value}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Price section with premium metallic */}
                <div 
                  className="flex items-center justify-between p-4 rounded-lg relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.base}20, ${currentMetal.dark}15)`,
                    border: `1px solid ${currentMetal.mid}30`,
                    boxShadow: `
                      inset 0 1px 0 ${currentMetal.light}20,
                      0 4px 15px rgba(0,0,0,0.2)
                    `,
                  }}
                >
                  <div>
                    <p className="text-xs text-gray-400">Valor Exclusivo</p>
                    <p 
                      className="text-2xl font-bold"
                      style={{ 
                        background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${currentMetal.light} 100%)`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {price}
                    </p>
                  </div>
                  <div 
                    className="text-3xl"
                    style={{ 
                      color: currentMetal.light,
                      textShadow: `0 0 20px ${currentMetal.base}60`,
                      filter: 'drop-shadow(0 2px 0 rgba(0,0,0,0.3))',
                    }}
                  >
                    ◆
                  </div>
                  {/* Price section shine */}
                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ duration: 4, repeat: Infinity, repeatDelay: 3 }}
                    style={{
                      background: `linear-gradient(90deg, transparent, ${currentMetal.bright}20, transparent)`,
                      width: '30%',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Corner accents */}
          {frameStyle === 'ornate' && (
            <>
              {[
                { pos: 'top-1 left-1', origin: 'top left' },
                { pos: 'top-1 right-1', origin: 'top right' },
                { pos: 'bottom-1 left-1', origin: 'bottom left' },
                { pos: 'bottom-1 right-1', origin: 'bottom right' },
              ].map((corner, i) => (
                <div
                  key={i}
                  className={`absolute ${corner.pos} w-5 h-5 pointer-events-none`}
                  style={{
                    background: `radial-gradient(circle at ${corner.origin}, ${currentMetal.bright} 0%, ${currentMetal.light}60 30%, transparent 60%)`,
                  }}
                />
              ))}
            </>
          )}
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden backface-hidden"
          style={{
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Back edge */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: generateRimPattern(),
              boxShadow: `
                0 8px 0 ${currentMetal.dark},
                0 12px 30px rgba(0,0,0,0.5)
              `,
            }}
          />
          
          {/* Back metallic surface */}
          <div
            className="absolute rounded-2xl"
            style={{
              inset: 2,
              background: `linear-gradient(180deg, ${currentMetal.mid} 0%, ${currentMetal.base} 50%, ${currentMetal.dark} 100%)`,
              boxShadow: `
                inset 0 2px 4px ${currentMetal.bright}40,
                inset 0 -2px 4px ${currentMetal.shadow}60
              `,
            }}
          />

          {/* Back content panel */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 10,
              background: `linear-gradient(170deg, #0a0a12 0%, #050508 100%)`,
              boxShadow: `inset 0 4px 20px rgba(0,0,0,0.8)`,
            }}
          >
            <div className="relative h-full flex flex-col p-6">
              {/* Certificate header */}
              <div className="text-center mb-5">
                <div 
                  className="inline-block px-5 py-2 rounded-md mb-3 relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.base}30, ${currentMetal.dark}20)`,
                    border: `1px solid ${currentMetal.mid}40`,
                    boxShadow: `inset 0 1px 0 ${currentMetal.light}20`,
                  }}
                >
                  <span 
                    className="text-[10px] font-bold tracking-[0.2em]"
                    style={{ 
                      background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${currentMetal.light} 100%)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    CERTIFICADO DE AUTENTICIDADE
                  </span>
                </div>
                <h3 
                  className="text-xl font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${currentMetal.light} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
                <p className="text-sm text-gray-400">{collection}</p>
              </div>

              <div className="flex-1 space-y-4">
                {/* Certificate details */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Token ID', value: certificate.tokenId || '#00001' },
                    { label: 'Edição', value: edition },
                    { label: 'Blockchain', value: certificate.blockchain || 'Ethereum' },
                    { label: 'Criado em', value: certificate.createdAt || '2025' },
                  ].map((item, i) => (
                    <div 
                      key={i} 
                      className="p-3 rounded-md"
                      style={{ 
                        background: `${currentMetal.base}10`,
                        border: `1px solid ${currentMetal.mid}20`,
                      }}
                    >
                      <p className="text-[10px] uppercase tracking-wider" style={{ color: currentMetal.mid }}>{item.label}</p>
                      <p className="text-sm font-mono text-white">{item.value}</p>
                    </div>
                  ))}
                </div>

                {/* Physical product preview */}
                {hasPhysicalProduct && productImages.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs mb-2" style={{ color: currentMetal.mid }}>Produto Físico Incluído:</p>
                    <div 
                      className="relative h-24 rounded-lg overflow-hidden"
                      style={{ 
                        background: `${currentMetal.base}10`,
                        border: `1px solid ${currentMetal.mid}20`,
                      }}
                    >
                      <img src={productImages[productSlide]} alt="Produto" className="w-full h-full object-cover" />
                      {productImages.length > 1 && (
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {productImages.map((_, i) => (
                            <button
                              key={i}
                              onClick={(e) => { e.stopPropagation(); setProductSlide(i); }}
                              className={cn(
                                "w-2 h-2 rounded-full transition-all",
                                i === productSlide 
                                  ? "bg-white scale-110" 
                                  : "bg-white/30 hover:bg-white/50"
                              )}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* QR Code */}
                <div className="flex justify-center pt-3">
                  <div 
                    className="w-20 h-20 rounded-lg p-2 relative"
                    style={{ 
                      background: 'white',
                      boxShadow: `0 4px 20px rgba(0,0,0,0.4), 0 0 0 2px ${currentMetal.mid}30`,
                    }}
                  >
                    <div 
                      className="w-full h-full"
                      style={{
                        background: `
                          repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                          repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)
                        `,
                        backgroundBlendMode: 'difference',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="text-center pt-3">
                <p className="text-[10px] text-gray-500">Toque para voltar</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <style>{`
        .backface-hidden { 
          backface-visibility: hidden; 
          -webkit-backface-visibility: hidden; 
        }
      `}</style>
    </div>
  );
};

export default PremiumCard;