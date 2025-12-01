import React, { useState, useRef, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';

/**
 * TraditionalCard - Ultra-realistic playing card NFT with metallic finishes
 * Inspired by premium black metal collectible cards
 */
const TraditionalCard = ({
  name = "Ace of Spades",
  collection = "Royal Deck",
  rarity = "Rare",
  price = "1.5 ETH",
  imageUrl = "",
  videoUrl = "",
  edition = "1/52",
  attributes = [],
  holoSticker = true,
  suit = "spades",
  number = "A",
  // Advanced controls
  cardStock = "metallic",
  cornerStyle = "classic",
  suitSize = 60,
  borderWidth = 12,
  patternDensity = 50,
  edgeWear = 0,
  // New controls
  holoLetters = true,
  holoIcons = true,
  glassDepth = 50,
  parallaxIntensity = 30,
  metalType = "blackiron",
  stickerType = "holo",
  showBorderGlow = true,
  showReflection = true,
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

  // Animate holo effect
  useEffect(() => {
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 1.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const suitConfig = {
    spades: { symbol: '♠' },
    hearts: { symbol: '♥' },
    diamonds: { symbol: '♦' },
    clubs: { symbol: '♣' },
  };

  // Ultra-realistic metal configurations
  const metalColors = {
    blackiron: {
      base: '#0d0d12',
      light: '#3a3a48',
      bright: '#5a5a68',
      mid: '#1a1a22',
      dark: '#050508',
      shadow: '#000000',
      edge: '#2a2a38',
    },
    black: {
      base: '#1a1a1a',
      light: '#4a4a4a',
      bright: '#6a6a6a',
      mid: '#2a2a2a',
      dark: '#0a0a0a',
      shadow: '#000000',
      edge: '#3a3a3a',
    },
    silver: {
      base: '#8a8a9a',
      light: '#d4d4e0',
      bright: '#ffffff',
      mid: '#a8a8b8',
      dark: '#5a5a6a',
      shadow: '#3a3a4a',
      edge: '#c0c0d0',
    },
    gold: {
      base: '#9A7B2D',
      light: '#FFE5A0',
      bright: '#FFFDF0',
      mid: '#D4A846',
      dark: '#5C4A1A',
      shadow: '#3D2F0E',
      edge: '#B8963A',
    },
  };

  const currentMetal = metalColors[metalType] || metalColors.blackiron;
  const currentSuit = suitConfig[suit] || suitConfig.spades;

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

  // Inverse parallax
  const imageParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1.5;
  const imageParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1.5;

  // Dynamic holo gradient
  const holoGradient = `linear-gradient(${holoAngle}deg, 
    rgba(255,0,128,0.7), 
    rgba(255,140,0,0.7), 
    rgba(64,224,208,0.7), 
    rgba(138,43,226,0.7), 
    rgba(0,255,136,0.7),
    rgba(255,0,128,0.7))`;

  // Generate edge notches
  const generateEdgeNotches = () => {
    return `repeating-conic-gradient(from 0deg, ${currentMetal.light}50 0deg 2deg, ${currentMetal.dark} 2deg 4deg)`;
  };

  // Render corner element
  const renderCorner = (position, isRotated) => {
    return (
      <div 
        className="absolute flex flex-col items-center gap-1"
        style={{
          top: position.includes('top') ? '16px' : 'auto',
          bottom: position.includes('bottom') ? '16px' : 'auto',
          left: position.includes('left') ? '16px' : 'auto',
          right: position.includes('right') ? '16px' : 'auto',
          transform: isRotated ? 'rotate(180deg)' : 'none',
        }}
      >
        {/* Number */}
        {holoLetters ? (
          <span
            className="font-black leading-none"
            style={{
              fontSize: '26px',
              background: holoGradient,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 12px rgba(255,255,255,0.7))',
            }}
          >
            {number}
          </span>
        ) : (
          <span
            className="font-black leading-none"
            style={{
              fontSize: '26px',
              color: currentMetal.bright,
              textShadow: `0 2px 0 ${currentMetal.dark}, 0 0 20px ${currentMetal.bright}40`,
            }}
          >
            {number}
          </span>
        )}
        
        {/* Suit */}
        {holoIcons ? (
          <span
            className="leading-none"
            style={{
              fontSize: '24px',
              background: holoGradient,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 15px rgba(255,255,255,0.8))',
            }}
          >
            {currentSuit.symbol}
          </span>
        ) : (
          <span
            className="leading-none"
            style={{
              fontSize: '24px',
              color: currentMetal.bright,
              textShadow: `0 2px 0 ${currentMetal.dark}, 0 0 20px ${currentMetal.bright}40`,
            }}
          >
            {currentSuit.symbol}
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{ perspective: '1600px' }}
    >
      {/* Ambient glow */}
      <motion.div
        className="absolute -inset-8 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? 0.6 : 0.2 }}
        style={{
          background: `
            radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.2) 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, ${currentMetal.light}30 0%, transparent 60%)
          `,
          filter: 'blur(30px)',
        }}
      />

      {/* Holo aura when hovered */}
      {isHovered && (
        <motion.div
          className="absolute -inset-4 rounded-3xl pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          style={{
            background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
              rgba(255,0,128,0.3) 0deg,
              rgba(0,255,255,0.3) 90deg,
              rgba(255,255,0,0.3) 180deg,
              rgba(128,0,255,0.3) 270deg,
              rgba(255,0,128,0.3) 360deg
            )`,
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
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-2xl backface-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* 3D Edge with coin-like notches */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: generateEdgeNotches(),
              boxShadow: `
                0 8px 0 ${currentMetal.shadow},
                0 10px 0 ${currentMetal.dark},
                0 14px 35px rgba(0,0,0,0.6)
              `,
            }}
          />

          {/* Outer metallic frame */}
          <div
            className="absolute rounded-2xl overflow-hidden"
            style={{
              inset: 3,
              background: `linear-gradient(180deg, 
                ${currentMetal.bright} 0%, 
                ${currentMetal.light} 10%,
                ${currentMetal.mid} 30%,
                ${currentMetal.base} 50%,
                ${currentMetal.mid} 70%,
                ${currentMetal.light} 90%,
                ${currentMetal.bright} 100%
              )`,
              boxShadow: `
                inset 0 2px 4px ${currentMetal.bright}50,
                inset 0 -2px 4px ${currentMetal.shadow}80
              `,
            }}
          >
            {/* Specular highlight */}
            {showReflection && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(${135 + (mouseX - 50) * 0.8}deg, 
                    transparent 0%, 
                    ${currentMetal.bright}40 45%, 
                    ${currentMetal.bright}80 50%, 
                    ${currentMetal.bright}40 55%, 
                    transparent 100%)`,
                  opacity: isHovered ? 0.8 : 0.2,
                }}
              />
            )}
          </div>

          {/* Inner card surface */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: borderWidth,
              background: `linear-gradient(170deg, ${currentMetal.base} 0%, ${currentMetal.dark} 50%, ${currentMetal.base} 100%)`,
              boxShadow: `
                inset 0 4px 15px rgba(0,0,0,0.6),
                inset 0 -2px 0 ${currentMetal.light}20,
                0 -2px 0 ${currentMetal.shadow}
              `,
            }}
          >
            {/* Subtle texture */}
            <div
              className="absolute inset-0 pointer-events-none opacity-10"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
              }}
            />

            {/* Holo sweep on surface */}
            <motion.div
              className="absolute inset-0 pointer-events-none mix-blend-overlay"
              style={{
                background: `linear-gradient(${holoAngle + 45}deg,
                  transparent 35%,
                  rgba(255,0,128,0.15) 42%,
                  rgba(0,255,255,0.2) 50%,
                  rgba(255,255,0,0.15) 58%,
                  transparent 65%
                )`,
                opacity: isHovered ? 1 : 0.3,
              }}
            />

            {/* Corner elements */}
            {renderCorner('top left', false)}
            {renderCorner('bottom right', true)}

            {/* Center image area with glass effect */}
            <div 
              className="absolute rounded-xl overflow-hidden"
              style={{
                top: '75px',
                left: '50px',
                right: '50px',
                bottom: '110px',
                border: `2px solid ${currentMetal.light}30`,
                boxShadow: `
                  inset 0 0 ${glassDepth}px rgba(0,0,0,0.7),
                  inset 0 4px 15px rgba(0,0,0,0.5),
                  0 0 0 1px ${currentMetal.dark}
                `,
              }}
            >
              {/* Image with parallax */}
              <motion.div
                className="absolute inset-0"
                style={{
                  transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.2)`,
                }}
              >
                {videoUrl ? (
                  <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                ) : imageUrl ? (
                  <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div 
                    className="w-full h-full flex items-center justify-center"
                    style={{ background: `radial-gradient(circle at 50% 40%, ${currentMetal.mid} 0%, ${currentMetal.dark} 100%)` }}
                  >
                    <span
                      className="text-9xl"
                      style={{
                        background: holoGradient,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 30px rgba(255,255,255,0.4))',
                      }}
                    >
                      {currentSuit.symbol}
                    </span>
                  </div>
                )}
              </motion.div>

              {/* Glass overlays */}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `
                    linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 25%),
                    linear-gradient(0deg, rgba(0,0,0,0.4) 0%, transparent 30%),
                    radial-gradient(ellipse 100% 60% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.15) 0%, transparent 50%)
                  `,
                }}
              />

              {/* Glass edge bevel */}
              <div 
                className="absolute inset-0 pointer-events-none rounded-xl"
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
                style={{ background: 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(0,0,0,0.5) 100%)' }}
              />
            </div>

            {/* Bottom info */}
            <div className="absolute left-0 right-0 bottom-3 text-center px-6">
              <h3 
                className="text-lg font-bold mb-0.5"
                style={{
                  background: holoLetters ? holoGradient : `linear-gradient(90deg, ${currentMetal.bright}, ${currentMetal.light})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: holoLetters ? 'drop-shadow(0 0 5px rgba(255,255,255,0.5))' : 'none',
                }}
              >
                {name}
              </h3>
              <p 
                className="text-xl font-black"
                style={{
                  background: holoGradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.5))',
                }}
              >
                {price}
              </p>
            </div>

            {/* Holo sticker */}
            {holoSticker && (
              <div 
                className="absolute top-3 right-3"
                style={{
                  width: '40px',
                  height: '40px',
                }}
              >
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(from ${holoAngle}deg,
                      #ff6b6b, #feca57, #48dbfb, #ff9ff3, #54a0ff, #5f27cd, #ff6b6b)`,
                    boxShadow: '0 0 20px rgba(255,255,255,0.4)',
                  }}
                />
                <div 
                  className="absolute inset-1 rounded-full flex items-center justify-center"
                  style={{ 
                    background: `linear-gradient(135deg, ${currentMetal.light} 0%, ${currentMetal.base} 50%, ${currentMetal.dark} 100%)`,
                    boxShadow: `inset 0 2px 4px ${currentMetal.bright}50`,
                  }}
                >
                  <span className="text-[9px] font-black text-white">NFT</span>
                </div>
              </div>
            )}
          </div>

          {/* Top edge highlight */}
          <div
            className="absolute top-3 left-6 right-6 h-px pointer-events-none"
            style={{ background: `linear-gradient(90deg, transparent, ${currentMetal.bright}60, transparent)` }}
          />
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl backface-hidden overflow-hidden"
          style={{
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Back edge */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: generateEdgeNotches(),
              boxShadow: `0 8px 0 ${currentMetal.shadow}, 0 12px 30px rgba(0,0,0,0.5)`,
            }}
          />
          
          {/* Back surface */}
          <div
            className="absolute rounded-2xl"
            style={{
              inset: 3,
              background: `linear-gradient(180deg, ${currentMetal.light} 0%, ${currentMetal.base} 50%, ${currentMetal.dark} 100%)`,
            }}
          />

          {/* Pattern background */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{ inset: borderWidth }}
          >
            <div 
              className="absolute inset-0"
              style={{
                background: `
                  repeating-linear-gradient(45deg, transparent 0px, transparent 10px, ${currentMetal.light}10 10px, ${currentMetal.light}10 11px),
                  repeating-linear-gradient(-45deg, transparent 0px, transparent 10px, ${currentMetal.light}08 10px, ${currentMetal.light}08 11px),
                  ${currentMetal.base}
                `,
              }}
            />

            <div className="relative h-full flex flex-col p-5">
              <div className="text-center mb-4">
                <div 
                  className="inline-block px-4 py-2 rounded-lg mb-2"
                  style={{
                    background: holoGradient,
                    boxShadow: '0 0 20px rgba(255,255,255,0.3)',
                  }}
                >
                  <span className="text-xs font-bold tracking-widest text-white">CERTIFICADO</span>
                </div>
                <h3 
                  className="text-xl font-bold"
                  style={{
                    background: holoGradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
              </div>

              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Token ID', value: certificate.tokenId || '#00001' },
                    { label: 'Edição', value: edition },
                    { label: 'Rede', value: certificate.blockchain || 'Ethereum' },
                    { label: 'Criado', value: certificate.createdAt || '2025' },
                  ].map((item, i) => (
                    <div 
                      key={i} 
                      className="p-2 rounded-lg"
                      style={{ background: `${currentMetal.light}15`, border: `1px solid ${currentMetal.light}20` }}
                    >
                      <p className="text-[10px] uppercase" style={{ color: currentMetal.light }}>{item.label}</p>
                      <p className="text-sm font-mono text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-center pt-4">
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

export default TraditionalCard;