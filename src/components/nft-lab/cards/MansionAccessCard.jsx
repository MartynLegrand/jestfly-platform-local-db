import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload } from 'lucide-react';

/**
 * MansionAccessCard - Card de cristal com bordas de vidro facetado e chave PNG customizável
 */

const MansionAccessCard = ({
  name = "Mansion Access Pass",
  collection = "Jestfly Premium",
  rarity = "Legendary",
  accessLevel = "VIP",
  edition = "1/100",
  price = "500 JC",
  // Crystal and visual settings
  crystalColor = "#8B5CF6",
  crystalSecondary = "#3B82F6",
  crystalOpacity = 70,
  crystalDensity = 30,
  glowIntensity = 80,
  holoEnabled = true,
  // Center key image
  keyImageUrl = "",
  keyScale = 100,
  keyGlow = true,
  // Metal frame
  metalType = "gold",
  // Callbacks
  onKeyImageChange,
  editable = false,
  // Certificate
  certificate = {},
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

  // Metal presets
  const metals = {
    gold: {
      base: '#B8963A',
      light: '#FFE5A0',
      bright: '#FFFDF0',
      mid: '#D4A846',
      dark: '#7A6128',
      shadow: '#4D3E1C',
    },
    platinum: {
      base: '#A8A8B8',
      light: '#E8E8F0',
      bright: '#FFFFFF',
      mid: '#C8C8D8',
      dark: '#707080',
      shadow: '#484858',
    },
    obsidian: {
      base: '#2a2a32',
      light: '#5a5a68',
      bright: '#8a8a98',
      mid: '#3a3a42',
      dark: '#1a1a20',
      shadow: '#0a0a10',
    },
  };

  const metal = metals[metalType] || metals.gold;

  // Animate holo
  useEffect(() => {
    if (!holoEnabled) return;
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 1.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [holoEnabled]);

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

  // Generate glass crystals with realistic facets
  const generateGlassCrystals = () => {
    const crystals = [];
    const count = crystalDensity;
    
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const size = 15 + Math.random() * 35;
      const rotation = Math.random() * 360;
      const opacity = 0.15 + Math.random() * 0.35;
      const sides = 5 + Math.floor(Math.random() * 3);
      
      // Generate polygon points for glass crystal
      const points = [];
      for (let j = 0; j < sides; j++) {
        const angle = (j / sides) * Math.PI * 2 - Math.PI / 2;
        const variance = 0.7 + Math.random() * 0.5;
        const r = (size / 2) * variance;
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;
        points.push(`${px},${py}`);
      }
      
      const gradientId = `crystal-grad-${i}`;
      
      crystals.push(
        <g key={i}>
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={crystalColor} stopOpacity={opacity * 0.6} />
              <stop offset="50%" stopColor={crystalSecondary} stopOpacity={opacity * 0.3} />
              <stop offset="100%" stopColor="white" stopOpacity={opacity * 0.15} />
            </linearGradient>
          </defs>
          <polygon
            points={points.join(' ')}
            fill={`url(#${gradientId})`}
            stroke="white"
            strokeWidth="0.3"
            strokeOpacity={opacity * 0.5}
            style={{
              filter: 'blur(0.3px)',
              transform: `rotate(${rotation}deg)`,
              transformOrigin: `${x}% ${y}%`,
            }}
          />
        </g>
      );
    }
    return crystals;
  };

  // Parallax for depth
  const parallaxX = (mouseX - 50) * -0.25;
  const parallaxY = (mouseY - 50) * -0.25;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative w-[320px] h-[460px] cursor-pointer"
      style={{ perspective: '1500px' }}
    >
      {/* Ambient crystal glow */}
      <motion.div
        className="absolute -inset-10 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? glowIntensity / 100 : 0.25 }}
        style={{
          background: `
            radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, ${crystalColor}60 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, ${crystalSecondary}40 0%, transparent 60%)
          `,
          filter: 'blur(40px)',
        }}
      />

      {/* Holographic aura */}
      {holoEnabled && (
        <motion.div
          className="absolute -inset-4 rounded-3xl pointer-events-none"
          style={{
            background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
              ${crystalColor}50 0deg,
              ${crystalSecondary}50 120deg,
              #FF6B9D50 240deg,
              ${crystalColor}50 360deg
            )`,
            opacity: isHovered ? 0.5 : 0.15,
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
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* CRYSTAL GLASS BORDER - Multi-layer faceted effect */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `
                linear-gradient(${135 + (mouseX - 50) * 0.3}deg,
                  rgba(255,255,255,0.5) 0%,
                  rgba(255,255,255,0.15) 15%,
                  ${crystalColor}20 30%,
                  rgba(255,255,255,0.08) 50%,
                  ${crystalSecondary}15 70%,
                  rgba(255,255,255,0.12) 85%,
                  rgba(255,255,255,0.4) 100%
                )
              `,
              boxShadow: `
                0 0 0 1px rgba(255,255,255,0.5),
                0 0 0 3px rgba(255,255,255,0.15),
                0 12px 40px rgba(0,0,0,0.7),
                0 4px 16px ${crystalColor}30,
                inset 0 3px 12px rgba(255,255,255,0.4),
                inset 0 -3px 12px rgba(0,0,0,0.4),
                inset 3px 0 12px rgba(255,255,255,0.15),
                inset -3px 0 12px rgba(0,0,0,0.2)
              `,
              backdropFilter: 'blur(12px)',
            }}
          >
            {/* Crystal facets - diagonal cuts */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `
                  linear-gradient(${45 + (mouseX - 50) * 0.5}deg, 
                    transparent 0%, 
                    rgba(255,255,255,0.5) 10%, 
                    transparent 20%,
                    transparent 30%,
                    rgba(255,255,255,0.3) 40%,
                    transparent 50%
                  ),
                  linear-gradient(${-45 + (mouseY - 50) * 0.5}deg, 
                    transparent 50%, 
                    rgba(255,255,255,0.4) 60%, 
                    transparent 70%,
                    transparent 80%,
                    rgba(255,255,255,0.2) 90%,
                    transparent 100%
                  )
                `,
              }}
            />
            
            {/* Crystal refraction lines */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `
                  repeating-linear-gradient(
                    ${60 + (mouseX - 50) * 0.2}deg,
                    transparent 0px,
                    transparent 20px,
                    rgba(255,255,255,0.08) 21px,
                    rgba(255,255,255,0.15) 22px,
                    transparent 23px
                  ),
                  repeating-linear-gradient(
                    ${-60 + (mouseY - 50) * 0.2}deg,
                    transparent 0px,
                    transparent 25px,
                    rgba(${parseInt(crystalColor.slice(1,3),16)},${parseInt(crystalColor.slice(3,5),16)},${parseInt(crystalColor.slice(5,7),16)},0.1) 26px,
                    rgba(255,255,255,0.1) 27px,
                    transparent 28px
                  )
                `,
              }}
            />

            {/* Crystal edge bevel - top */}
            <div
              className="absolute top-0 left-0 right-0 h-3 pointer-events-none"
              style={{
                background: `linear-gradient(180deg, 
                  rgba(255,255,255,0.7) 0%, 
                  rgba(255,255,255,0.3) 40%,
                  transparent 100%
                )`,
                borderRadius: '16px 16px 0 0',
              }}
            />
            
            {/* Crystal edge bevel - left */}
            <div
              className="absolute top-0 left-0 bottom-0 w-3 pointer-events-none"
              style={{
                background: `linear-gradient(90deg, 
                  rgba(255,255,255,0.5) 0%, 
                  rgba(255,255,255,0.2) 40%,
                  transparent 100%
                )`,
                borderRadius: '16px 0 0 16px',
              }}
            />
            
            {/* Crystal edge bevel - bottom */}
            <div
              className="absolute bottom-0 left-0 right-0 h-3 pointer-events-none"
              style={{
                background: `linear-gradient(0deg, 
                  rgba(0,0,0,0.4) 0%, 
                  rgba(0,0,0,0.15) 40%,
                  transparent 100%
                )`,
                borderRadius: '0 0 16px 16px',
              }}
            />
            
            {/* Crystal edge bevel - right */}
            <div
              className="absolute top-0 right-0 bottom-0 w-3 pointer-events-none"
              style={{
                background: `linear-gradient(-90deg, 
                  rgba(0,0,0,0.3) 0%, 
                  rgba(0,0,0,0.1) 40%,
                  transparent 100%
                )`,
                borderRadius: '0 16px 16px 0',
              }}
            />

            {/* Prismatic rainbow refraction on edges */}
            <div
              className="absolute inset-0 pointer-events-none rounded-2xl"
              style={{
                background: `
                  conic-gradient(from ${holoAngle}deg at 0% 0%, 
                    transparent 0deg, 
                    rgba(255,100,150,0.2) 20deg, 
                    rgba(100,200,255,0.15) 40deg, 
                    transparent 60deg
                  ),
                  conic-gradient(from ${holoAngle + 90}deg at 100% 0%, 
                    transparent 0deg, 
                    rgba(150,100,255,0.2) 20deg, 
                    rgba(100,255,200,0.15) 40deg, 
                    transparent 60deg
                  ),
                  conic-gradient(from ${holoAngle + 180}deg at 100% 100%, 
                    transparent 0deg, 
                    rgba(255,200,100,0.2) 20deg, 
                    rgba(255,100,200,0.15) 40deg, 
                    transparent 60deg
                  ),
                  conic-gradient(from ${holoAngle + 270}deg at 0% 100%, 
                    transparent 0deg, 
                    rgba(100,255,255,0.2) 20deg, 
                    rgba(200,100,255,0.15) 40deg, 
                    transparent 60deg
                  )
                `,
                opacity: isHovered ? 0.8 : 0.3,
              }}
            />
            
            {/* Moving light caustics on crystal surface */}
            <motion.div
              className="absolute inset-0 pointer-events-none rounded-2xl"
              style={{
                background: `
                  radial-gradient(ellipse 30% 20% at ${mouseX}% ${mouseY}%, 
                    rgba(255,255,255,0.6) 0%, 
                    rgba(255,255,255,0.2) 30%,
                    transparent 60%
                  ),
                  radial-gradient(ellipse 20% 30% at ${100 - mouseX}% ${100 - mouseY}%, 
                    rgba(255,255,255,0.3) 0%, 
                    transparent 50%
                  )
                `,
                opacity: isHovered ? 1 : 0.4,
              }}
            />
          </div>

          {/* Metal inner frame */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 8,
              background: `linear-gradient(${135 + (mouseX - 50) * 0.5}deg,
                ${metal.bright} 0%,
                ${metal.light} 20%,
                ${metal.mid} 40%,
                ${metal.base} 60%,
                ${metal.dark} 80%,
                ${metal.shadow} 100%
              )`,
              boxShadow: `
                inset 0 2px 6px ${metal.bright}50,
                inset 0 -2px 6px ${metal.shadow}80,
                0 0 0 1px ${metal.light}30
              `,
            }}
          >
            {/* Specular on frame */}
            <motion.div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(${140 + (mouseX - 50) * 0.7}deg,
                  transparent 0%,
                  ${metal.bright}40 45%,
                  ${metal.bright}90 50%,
                  ${metal.bright}40 55%,
                  transparent 100%
                )`,
                opacity: isHovered ? 0.8 : 0.2,
              }}
            />
          </div>

          {/* Inner crystal surface with SVG crystals */}
          <div
            className="absolute rounded-lg overflow-hidden"
            style={{
              inset: 16,
              background: `linear-gradient(160deg, rgba(10,10,20,0.98) 0%, rgba(5,5,10,0.95) 50%, rgba(8,8,15,0.98) 100%)`,
              boxShadow: `
                inset 0 4px 20px rgba(0,0,0,0.9),
                inset 0 0 60px ${crystalColor}12
              `,
            }}
          >
            {/* Crystal pattern SVG - Glass facets */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {generateGlassCrystals()}
            </svg>

            {/* Glass shimmer overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `
                  linear-gradient(${mouseX * 2}deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%),
                  radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.12) 0%, transparent 50%)
                `,
                opacity: isHovered ? 1 : 0.3,
              }}
            />

            {/* Header */}
            <div className="relative z-10 p-4 flex items-center justify-between">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-md backdrop-blur-sm"
                style={{
                  background: `linear-gradient(135deg, ${crystalColor}35, ${crystalColor}12)`,
                  border: `1px solid ${crystalColor}60`,
                  boxShadow: `
                    0 0 20px ${crystalColor}25,
                    inset 0 1px 0 rgba(255,255,255,0.2)
                  `,
                }}
              >
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: crystalColor }}>
                  {accessLevel} ACCESS
                </span>
              </div>
              <span className="text-sm font-mono" style={{ color: metal.light }}>
                {edition}
              </span>
            </div>

            {/* Center Key Area with glass frame */}
            <div className="relative flex-1 flex items-center justify-center px-8 py-4" style={{ minHeight: '200px' }}>
              {/* Glass crystal frame for key */}
              <div
                className="relative w-40 h-40 rounded-2xl overflow-hidden backdrop-blur-md"
                style={{
                  background: `
                    linear-gradient(135deg, 
                      rgba(255,255,255,0.18) 0%, 
                      rgba(255,255,255,0.06) 50%, 
                      rgba(255,255,255,0.12) 100%
                    ),
                    linear-gradient(225deg, ${crystalColor}25, ${crystalSecondary}15)
                  `,
                  border: `2px solid rgba(255,255,255,0.35)`,
                  boxShadow: `
                    0 0 50px ${crystalColor}30,
                    inset 0 0 40px ${crystalColor}15,
                    inset 0 4px 12px rgba(255,255,255,0.2),
                    inset 0 -4px 12px rgba(0,0,0,0.3),
                    0 8px 32px rgba(0,0,0,0.4)
                  `,
                  transform: `translate(${parallaxX}px, ${parallaxY}px)`,
                }}
              >
                {/* Glass facets - beveled edges */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `
                      linear-gradient(45deg, rgba(255,255,255,0.25) 0%, transparent 30%),
                      linear-gradient(-45deg, rgba(255,255,255,0.15) 0%, transparent 30%),
                      linear-gradient(135deg, transparent 70%, rgba(255,255,255,0.2) 100%),
                      linear-gradient(225deg, transparent 70%, rgba(255,255,255,0.1) 100%)
                    `,
                  }}
                />

                {/* Inner glass edge highlights */}
                <div
                  className="absolute rounded-2xl pointer-events-none"
                  style={{
                    inset: 4,
                    border: '1px solid rgba(255,255,255,0.25)',
                    boxShadow: `
                      inset 0 2px 0 rgba(255,255,255,0.3),
                      inset 0 -2px 0 rgba(0,0,0,0.2)
                    `,
                  }}
                />

                {/* Key Image or Default */}
                <div className="absolute inset-0 flex items-center justify-center">
                  {keyImageUrl ? (
                    <img
                      src={keyImageUrl}
                      alt="Access Key"
                      className="w-full h-full object-contain p-6"
                      style={{
                        transform: `scale(${keyScale / 100})`,
                        filter: keyGlow 
                          ? `drop-shadow(0 0 25px ${crystalColor}90) drop-shadow(0 4px 12px rgba(0,0,0,0.6))`
                          : 'drop-shadow(0 4px 12px rgba(0,0,0,0.6))',
                      }}
                    />
                  ) : (
                    <div
                      className="text-8xl"
                      style={{
                        color: crystalColor,
                        filter: `drop-shadow(0 0 35px ${crystalColor}90) drop-shadow(0 6px 12px rgba(0,0,0,0.6))`,
                      }}
                    >
                      🔑
                    </div>
                  )}
                </div>

                {/* Editable overlay */}
                {editable && (
                  <label className="absolute inset-0 flex items-center justify-center bg-black/70 opacity-0 hover:opacity-100 transition-opacity cursor-pointer rounded-2xl">
                    <div className="flex flex-col items-center gap-2 text-white">
                      <Upload className="w-8 h-8" />
                      <span className="text-sm font-medium">Upload PNG</span>
                    </div>
                    <input
                      type="file"
                      accept="image/png,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && onKeyImageChange) {
                          onKeyImageChange(file);
                        }
                      }}
                    />
                  </label>
                )}

                {/* Glass top reflection */}
                <div
                  className="absolute inset-0 pointer-events-none rounded-2xl"
                  style={{
                    background: `linear-gradient(180deg, rgba(255,255,255,0.25) 0%, transparent 50%)`,
                  }}
                />

                {/* Holographic shimmer on glass */}
                {holoEnabled && (
                  <motion.div
                    className="absolute inset-0 pointer-events-none rounded-2xl"
                    style={{
                      background: `linear-gradient(${holoAngle + 60}deg,
                        transparent 30%,
                        ${crystalColor}20 45%,
                        ${crystalSecondary}25 50%,
                        rgba(255,255,255,0.2) 55%,
                        transparent 70%
                      )`,
                      opacity: isHovered ? 0.7 : 0.3,
                      mixBlendMode: 'overlay',
                    }}
                  />
                )}
              </div>

              {/* Glow under key */}
              <div
                className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-36 h-10 rounded-full blur-2xl"
                style={{
                  background: `radial-gradient(ellipse, ${crystalColor}60, transparent 70%)`,
                }}
              />
            </div>

            {/* Bottom info */}
            <div className="relative z-10 p-4 space-y-3">
              <div>
                <h3
                  className="text-xl font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${metal.bright} 0%, ${crystalColor} 50%, ${crystalSecondary} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
                <p className="text-sm text-gray-400">{collection}</p>
              </div>

              {/* Price box with glass effect */}
              <div
                className="p-3 rounded-lg flex items-center justify-between backdrop-blur-sm"
                style={{
                  background: `linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))`,
                  border: `1px solid rgba(255,255,255,0.15)`,
                  boxShadow: `
                    0 4px 20px rgba(0,0,0,0.3),
                    inset 0 1px 0 rgba(255,255,255,0.15)
                  `,
                }}
              >
                <span className="text-sm text-gray-300">Valor</span>
                <span
                  className="text-lg font-bold"
                  style={{
                    background: `linear-gradient(90deg, ${metal.bright}, ${crystalColor})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {price}
                </span>
              </div>
            </div>

            {/* Glass corner crystals */}
            {[
              { pos: 'top-2 left-2', angle: 45 },
              { pos: 'top-2 right-2', angle: 135 },
              { pos: 'bottom-2 left-2', angle: -45 },
              { pos: 'bottom-2 right-2', angle: -135 },
            ].map((corner, i) => (
              <div
                key={i}
                className={`absolute ${corner.pos} w-8 h-8 pointer-events-none`}
                style={{
                  background: `linear-gradient(${corner.angle}deg, rgba(255,255,255,0.3), transparent)`,
                  clipPath: 'polygon(0 0, 100% 0, 0 100%)',
                  filter: 'blur(0.5px)',
                }}
              />
            ))}
          </div>
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}
        >
          {/* Glass back edge */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `
                linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.05)),
                linear-gradient(225deg, ${metal.light}40, ${metal.dark}60)
              `,
              boxShadow: `0 8px 32px rgba(0,0,0,0.5)`,
              backdropFilter: 'blur(8px)',
            }}
          />

          {/* Metal back frame */}
          <div
            className="absolute rounded-xl"
            style={{
              inset: 8,
              background: `linear-gradient(180deg, ${metal.light} 0%, ${metal.base} 50%, ${metal.dark} 100%)`,
            }}
          />

          {/* Back content */}
          <div
            className="absolute rounded-lg overflow-hidden"
            style={{
              inset: 16,
              background: `linear-gradient(160deg, rgba(10,10,20,0.98) 0%, rgba(5,5,10,0.95) 100%)`,
            }}
          >
            {/* Subtle crystal pattern on back */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {Array.from({ length: 12 }).map((_, i) => {
                const x = Math.random() * 100;
                const y = Math.random() * 100;
                const size = 20 + Math.random() * 25;
                const sides = 5 + Math.floor(Math.random() * 2);
                const points = [];
                for (let j = 0; j < sides; j++) {
                  const angle = (j / sides) * Math.PI * 2;
                  const px = x + Math.cos(angle) * size / 2;
                  const py = y + Math.sin(angle) * size / 2;
                  points.push(`${px},${py}`);
                }
                return (
                  <polygon
                    key={i}
                    points={points.join(' ')}
                    fill={crystalColor}
                    opacity={0.15}
                  />
                );
              })}
            </svg>

            <div className="relative h-full flex flex-col p-5">
              {/* Header */}
              <div className="text-center mb-5">
                <div
                  className="inline-block px-5 py-2 rounded-md mb-3 backdrop-blur-sm"
                  style={{
                    background: `linear-gradient(135deg, ${crystalColor}30, ${crystalColor}10)`,
                    border: `1px solid ${crystalColor}50`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.15)`,
                  }}
                >
                  <span
                    className="text-[10px] font-bold tracking-[0.2em]"
                    style={{
                      background: `linear-gradient(135deg, ${metal.bright} 0%, ${crystalColor} 100%)`,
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
                    background: `linear-gradient(135deg, ${metal.bright} 0%, ${crystalColor} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
              </div>

              {/* Details */}
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Token ID', value: certificate.tokenId || '#MC001' },
                    { label: 'Nível', value: accessLevel },
                    { label: 'Edição', value: edition },
                    { label: 'Rede', value: certificate.blockchain || 'Polygon' },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-md backdrop-blur-sm"
                      style={{
                        background: `${crystalColor}10`,
                        border: `1px solid ${crystalColor}25`,
                      }}
                    >
                      <p className="text-[10px] uppercase tracking-wider" style={{ color: crystalColor }}>{item.label}</p>
                      <p className="text-sm font-mono text-white">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-md backdrop-blur-sm" style={{ background: `${crystalColor}08` }}>
                  <p className="text-xs font-bold mb-2" style={{ color: crystalColor }}>BENEFÍCIOS</p>
                  <ul className="text-xs text-gray-400 space-y-1">
                    <li>• Acesso ilimitado à Mansion</li>
                    <li>• Eventos exclusivos VIP</li>
                    <li>• NFTs e airdrops especiais</li>
                    <li>• Comunidade privada</li>
                  </ul>
                </div>

                {/* QR */}
                <div className="flex justify-center pt-2">
                  <div
                    className="w-16 h-16 rounded-lg p-1.5"
                    style={{
                      background: 'white',
                      boxShadow: `0 4px 20px rgba(0,0,0,0.5), 0 0 0 2px ${crystalColor}40`,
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
    </div>
  );
};

export default MansionAccessCard;