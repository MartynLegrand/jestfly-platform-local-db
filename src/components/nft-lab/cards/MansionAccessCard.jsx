import React, { useState, useRef, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';
import { Upload, Key, Crown, Star, Gem, Building2, Shield, Sparkles } from 'lucide-react';

/**
 * MansionAccessCard - Ultra-premium glass cube access card with 3D inner item
 * Highest level of visual realism with metallic frame and holographic effects
 */

const MansionAccessCard = ({
  name = "Mansion Access Pass",
  collection = "Jestfly Premium",
  rarity = "Legendary",
  accessLevel = "VIP",
  edition = "1/100",
  innerItem = {
    type: 'key',
    imageUrl: '',
    rotation: true,
  },
  primaryColor = "#F59E0B",
  secondaryColor = "#D97706",
  accentColor = "#FBBF24",
  glassColor = "rgba(255,255,255,0.08)",
  glassOpacity = 60,
  glowIntensity = 80,
  cubeRotation = true,
  cubeSize = 55,
  parallaxIntensity = 50,
  showReflection = true,
  metalType = "gold", // gold, platinum, chrome, obsidian
  certificate = {},
  onItemChange,
  editable = false,
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cubeAngle, setCubeAngle] = useState(0);
  const [holoAngle, setHoloAngle] = useState(0);

  // Metal configurations for ultra-realistic rendering
  const metalConfigs = {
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
    platinum: {
      base: '#8A8A9A',
      light: '#E8E8F0',
      bright: '#FFFFFF',
      mid: '#B8B8C8',
      dark: '#5A5A6A',
      shadow: '#3A3A4A',
      holo1: '#00D4FF',
      holo2: '#9D4EDD',
      holo3: '#FF6B9D',
    },
    chrome: {
      base: '#606068',
      light: '#FFFFFF',
      bright: '#FFFFFF',
      mid: '#A0A0B0',
      dark: '#404048',
      shadow: '#202028',
      holo1: '#FF00FF',
      holo2: '#00FFFF',
      holo3: '#FFFF00',
    },
    obsidian: {
      base: '#1a1a22',
      light: '#4a4a58',
      bright: '#6a6a78',
      mid: '#2a2a32',
      dark: '#0a0a10',
      shadow: '#000000',
      holo1: '#8B5CF6',
      holo2: '#06B6D4',
      holo3: '#F59E0B',
    },
  };

  const currentMetal = metalConfigs[metalType] || metalConfigs.gold;

  // Access level configs
  const accessLevels = {
    VIP: { icon: Star, label: 'VIP Access', color: '#F59E0B' },
    VVIP: { icon: Crown, label: 'VVIP Access', color: '#8B5CF6' },
    Platinum: { icon: Gem, label: 'Platinum Access', color: '#E5E4E2' },
    Diamond: { icon: Sparkles, label: 'Diamond Access', color: '#38BDF8' },
  };

  const currentAccess = accessLevels[accessLevel] || accessLevels.VIP;
  const AccessIcon = currentAccess.icon;

  // Inner item icons
  const innerItemIcons = {
    key: Key,
    crown: Crown,
    star: Star,
    gem: Gem,
    building: Building2,
    shield: Shield,
  };

  const InnerIcon = innerItemIcons[innerItem.type] || Key;

  // Animations
  useEffect(() => {
    const holoInterval = setInterval(() => {
      setHoloAngle(prev => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(holoInterval);
  }, []);

  useEffect(() => {
    if (!cubeRotation || !isHovered) return;
    const interval = setInterval(() => {
      setCubeAngle(prev => prev + 0.8);
    }, 30);
    return () => clearInterval(interval);
  }, [cubeRotation, isHovered]);

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -18);
    setRotateY((x - 0.5) * 18);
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

  // Enhanced parallax
  const itemParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -2;
  const itemParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -2;

  // Generate edge notches
  const generateEdgeNotches = () => {
    return `repeating-conic-gradient(from 0deg, ${currentMetal.light}50 0deg 3deg, ${currentMetal.dark} 3deg 6deg)`;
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
      {/* Multi-layer ambient glow */}
      <motion.div
        className="absolute -inset-12 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? glowIntensity / 100 : 0.25 }}
        style={{
          background: `
            radial-gradient(ellipse 70% 50% at ${mouseX}% ${mouseY}%, ${currentMetal.light}50 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, ${primaryColor}30 0%, transparent 60%)
          `,
          filter: 'blur(40px)',
        }}
      />

      {/* Holographic aura */}
      <motion.div
        className="absolute -inset-5 rounded-3xl pointer-events-none"
        style={{
          background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
            ${currentMetal.holo1}40 0deg,
            ${currentMetal.holo2}40 120deg,
            ${currentMetal.holo3}40 240deg,
            ${currentMetal.holo1}40 360deg
          )`,
          opacity: isHovered ? 0.6 : 0.2,
          filter: 'blur(25px)',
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
          className="absolute inset-0 rounded-2xl backface-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* 3D Edge with coin-like notches */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: generateEdgeNotches(),
              boxShadow: `
                0 8px 0 ${currentMetal.dark},
                0 10px 0 ${currentMetal.shadow},
                0 14px 40px rgba(0,0,0,0.6)
              `,
            }}
          />

          {/* Metallic frame */}
          <div
            className="absolute rounded-2xl overflow-hidden"
            style={{
              inset: 3,
              background: `linear-gradient(${135 + (mouseX - 50) * 0.5}deg,
                ${currentMetal.bright} 0%,
                ${currentMetal.light} 15%,
                ${currentMetal.mid} 30%,
                ${currentMetal.base} 50%,
                ${currentMetal.mid} 70%,
                ${currentMetal.light} 85%,
                ${currentMetal.bright} 100%
              )`,
              boxShadow: `
                inset 0 2px 6px ${currentMetal.bright}60,
                inset 0 -2px 6px ${currentMetal.shadow}80
              `,
            }}
          >
            {/* Specular highlight */}
            {showReflection && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(${140 + (mouseX - 50) * 0.8}deg,
                    transparent 0%,
                    ${currentMetal.bright}50 42%,
                    ${currentMetal.bright}90 50%,
                    ${currentMetal.bright}50 58%,
                    transparent 100%
                  )`,
                  opacity: isHovered ? 0.9 : 0.25,
                }}
              />
            )}

            {/* Holographic sweep on frame */}
            <motion.div
              className="absolute inset-0 pointer-events-none mix-blend-overlay"
              style={{
                background: `linear-gradient(${holoAngle}deg,
                  transparent 35%,
                  ${currentMetal.holo1}25 42%,
                  ${currentMetal.holo2}30 50%,
                  ${currentMetal.holo3}25 58%,
                  transparent 65%
                )`,
                opacity: isHovered ? 0.8 : 0.3,
              }}
            />
          </div>

          {/* Inner card surface */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 10,
              background: `linear-gradient(160deg, #0a0a12 0%, #08080c 50%, #0a0a12 100%)`,
              boxShadow: `
                inset 0 4px 20px rgba(0,0,0,0.8),
                inset 0 0 60px ${currentMetal.base}10,
                0 -2px 0 ${currentMetal.dark}
              `,
            }}
          >
            {/* Subtle inner glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse 80% 50% at 50% 0%, ${currentMetal.base}15 0%, transparent 60%)`,
              }}
            />

            {/* Header */}
            <div className="relative z-10 p-4 flex items-center justify-between">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-md relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${currentAccess.color}30, ${currentAccess.color}10)`,
                  border: `1px solid ${currentAccess.color}50`,
                  boxShadow: `0 0 15px ${currentAccess.color}20`,
                }}
              >
                <AccessIcon className="w-4 h-4" style={{ color: currentAccess.color }} />
                <span 
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: currentAccess.color }}
                >
                  {currentAccess.label}
                </span>
                {/* Badge shine */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
                  style={{
                    background: `linear-gradient(90deg, transparent, ${currentAccess.color}40, transparent)`,
                    width: '50%',
                  }}
                />
              </div>
              <span 
                className="text-sm font-mono"
                style={{ color: currentMetal.light }}
              >
                {edition}
              </span>
            </div>

            {/* Glass Cube Container */}
            <div className="relative flex-1 flex items-center justify-center px-8 py-2">
              <div
                className="relative"
                style={{
                  width: `${cubeSize}%`,
                  aspectRatio: '1',
                  perspective: '1000px',
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Glass cube outer glow */}
                <motion.div
                  className="absolute -inset-4 rounded-2xl pointer-events-none"
                  animate={{ opacity: isHovered ? 0.6 : 0.3 }}
                  style={{
                    background: `radial-gradient(circle at 50% 50%, ${primaryColor}40 0%, transparent 70%)`,
                    filter: 'blur(20px)',
                  }}
                />

                {/* Glass cube */}
                <div
                  className="absolute inset-0 rounded-2xl overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, 
                      rgba(255,255,255,0.12) 0%, 
                      rgba(255,255,255,0.04) 50%, 
                      rgba(255,255,255,0.08) 100%
                    )`,
                    backdropFilter: `blur(${glassOpacity / 8}px)`,
                    border: '1px solid rgba(255,255,255,0.2)',
                    boxShadow: `
                      inset 0 0 50px rgba(255,255,255,0.08),
                      inset 0 4px 8px rgba(255,255,255,0.15),
                      inset 0 -4px 8px rgba(0,0,0,0.3),
                      0 10px 40px rgba(0,0,0,0.4),
                      0 0 0 1px rgba(255,255,255,0.1)
                    `,
                    transform: `rotateY(${cubeAngle * 0.3}deg)`,
                    transition: 'transform 0.1s linear',
                  }}
                >
                  {/* Inner edges highlight */}
                  <div className="absolute inset-3 rounded-xl border border-white/10" />
                  
                  {/* Refraction lines */}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `
                        linear-gradient(45deg, transparent 40%, rgba(255,255,255,0.1) 50%, transparent 60%),
                        linear-gradient(-45deg, transparent 40%, rgba(255,255,255,0.05) 50%, transparent 60%)
                      `,
                    }}
                  />

                  {/* Inner item with parallax */}
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      transform: `translate(${itemParallaxX}px, ${itemParallaxY}px)`,
                      transition: 'transform 0.1s ease-out',
                    }}
                  >
                    {innerItem.imageUrl ? (
                      <img
                        src={innerItem.imageUrl}
                        alt="Inner item"
                        className="w-3/4 h-3/4 object-contain"
                        style={{
                          filter: `drop-shadow(0 0 25px ${primaryColor}80) drop-shadow(0 4px 8px rgba(0,0,0,0.5))`,
                        }}
                      />
                    ) : (
                      <InnerIcon
                        className="w-16 h-16"
                        style={{ 
                          color: primaryColor,
                          filter: `drop-shadow(0 0 20px ${primaryColor}80) drop-shadow(0 4px 8px rgba(0,0,0,0.4))`,
                        }}
                      />
                    )}
                  </div>

                  {/* Glass top reflection */}
                  <div
                    className="absolute inset-0 pointer-events-none rounded-2xl"
                    style={{
                      background: `linear-gradient(180deg, rgba(255,255,255,0.2) 0%, transparent 40%)`,
                    }}
                  />

                  {/* Holo shimmer on glass */}
                  <motion.div
                    className="absolute inset-0 pointer-events-none mix-blend-overlay"
                    style={{
                      background: `linear-gradient(${holoAngle + 45}deg,
                        transparent 30%,
                        ${currentMetal.holo1}15 42%,
                        ${currentMetal.holo2}20 50%,
                        ${currentMetal.holo3}15 58%,
                        transparent 70%
                      )`,
                      opacity: isHovered ? 1 : 0.4,
                    }}
                  />
                </div>

                {/* Shadow under cube */}
                <div
                  className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-3/4 h-6 rounded-full blur-xl"
                  style={{
                    background: `radial-gradient(ellipse, ${primaryColor}50, transparent 70%)`,
                  }}
                />
              </div>

              {/* Edit overlay */}
              {editable && (
                <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition-opacity cursor-pointer rounded-xl mx-8 my-4">
                  <div className="flex flex-col items-center gap-2 text-white">
                    <Upload className="w-8 h-8" />
                    <span className="text-sm">Trocar Item</span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onItemChange?.({ ...innerItem, imageUrl: URL.createObjectURL(file) });
                      }
                    }}
                  />
                </label>
              )}
            </div>

            {/* Info Section */}
            <div className="relative z-10 p-4 space-y-3">
              <div>
                <h3
                  className="text-xl font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${accentColor} 50%, ${primaryColor} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
                <p className="text-sm text-gray-400">{collection}</p>
              </div>

              {/* Access box */}
              <div
                className="p-4 rounded-lg relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor}20, ${primaryColor}08)`,
                  border: `1px solid ${primaryColor}35`,
                  boxShadow: `inset 0 1px 0 ${currentMetal.light}15`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" style={{ color: primaryColor }} />
                    <span className="text-sm text-gray-300">Acesso Exclusivo</span>
                  </div>
                  <span 
                    className="text-lg font-bold"
                    style={{ 
                      background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${primaryColor} 100%)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    MANSION
                  </span>
                </div>
                {/* Shine animation */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 4, repeat: Infinity, repeatDelay: 3 }}
                  style={{
                    background: `linear-gradient(90deg, transparent, ${primaryColor}20, transparent)`,
                    width: '30%',
                  }}
                />
              </div>
            </div>

            {/* Corner accents */}
            {[
              { pos: 'top-0 left-0', r: 'rounded-tl-2xl' },
              { pos: 'top-0 right-0', r: 'rounded-tr-2xl' },
              { pos: 'bottom-0 left-0', r: 'rounded-bl-2xl' },
              { pos: 'bottom-0 right-0', r: 'rounded-br-2xl' },
            ].map((corner, i) => (
              <div
                key={i}
                className={`absolute ${corner.pos} w-8 h-8 pointer-events-none ${corner.r}`}
                style={{
                  borderTop: corner.pos.includes('top') ? `2px solid ${primaryColor}50` : 'none',
                  borderBottom: corner.pos.includes('bottom') ? `2px solid ${primaryColor}50` : 'none',
                  borderLeft: corner.pos.includes('left') ? `2px solid ${primaryColor}50` : 'none',
                  borderRight: corner.pos.includes('right') ? `2px solid ${primaryColor}50` : 'none',
                }}
              />
            ))}
          </div>

          {/* Top edge highlight */}
          <div
            className="absolute top-3 left-8 right-8 h-px pointer-events-none"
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
              boxShadow: `0 8px 0 ${currentMetal.dark}, 0 12px 30px rgba(0,0,0,0.5)`,
            }}
          />

          {/* Back frame */}
          <div
            className="absolute rounded-2xl"
            style={{
              inset: 3,
              background: `linear-gradient(180deg, ${currentMetal.light} 0%, ${currentMetal.base} 50%, ${currentMetal.dark} 100%)`,
            }}
          />

          {/* Back content */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 10,
              background: `linear-gradient(160deg, #0a0a12 0%, #050508 100%)`,
            }}
          >
            <div className="relative h-full flex flex-col p-5">
              <div className="text-center mb-5">
                <div
                  className="inline-block px-5 py-2 rounded-md mb-3"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}30, ${primaryColor}10)`,
                    border: `1px solid ${primaryColor}50`,
                  }}
                >
                  <span 
                    className="text-[10px] font-bold tracking-[0.2em]"
                    style={{ 
                      background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${primaryColor} 100%)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    CERTIFICADO DE ACESSO
                  </span>
                </div>
                <h3
                  className="text-xl font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.bright} 0%, ${primaryColor} 100%)`,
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
                    { label: 'Token ID', value: certificate.tokenId || '#MC001' },
                    { label: 'Nível', value: accessLevel },
                    { label: 'Edição', value: edition },
                    { label: 'Blockchain', value: certificate.blockchain || 'Ethereum' },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-md"
                      style={{ 
                        background: `${primaryColor}10`,
                        border: `1px solid ${primaryColor}25`,
                      }}
                    >
                      <p className="text-[10px] uppercase tracking-wider" style={{ color: primaryColor }}>{item.label}</p>
                      <p className="text-sm font-mono text-white">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-md" style={{ background: `${primaryColor}08` }}>
                  <p className="text-xs font-bold mb-2" style={{ color: primaryColor }}>BENEFÍCIOS</p>
                  <ul className="text-xs text-gray-400 space-y-1">
                    <li>• Acesso ilimitado à Mansion</li>
                    <li>• Eventos exclusivos</li>
                    <li>• NFTs e airdrops especiais</li>
                    <li>• Comunidade VIP</li>
                  </ul>
                </div>

                <div className="flex justify-center pt-2">
                  <div
                    className="w-20 h-20 rounded-lg p-2"
                    style={{ 
                      background: 'white',
                      boxShadow: `0 4px 20px rgba(0,0,0,0.4), 0 0 0 2px ${primaryColor}30`,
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

export default MansionAccessCard;