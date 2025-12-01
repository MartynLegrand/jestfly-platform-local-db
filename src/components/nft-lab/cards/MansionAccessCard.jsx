import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload } from 'lucide-react';
import { BORDER_STYLES, getBorderStyle } from '../BorderStyles';

/**
 * MansionAccessCard - Crystal card with glass borders and photo inside crystal
 * Photo appears with crystal/holographic transparent effect
 */

const MansionAccessCard = ({
  name = "Mansion Access Pass",
  collection = "Jestfly Premium",
  rarity = "Legendary",
  accessLevel = "VIP",
  edition = "1/100",
  price = "500 JC",
  // Crystal photo - main feature
  crystalPhotoUrl = "",
  onCrystalPhotoChange,
  editable = false,
  // Crystal settings
  crystalColor = "#8B5CF6",
  crystalSecondary = "#3B82F6",
  crystalOpacity = 70,
  crystalFacets = 8,
  glowIntensity = 80,
  holoEnabled = true,
  // Border
  borderStyle = "crystalFacets",
  // Metal frame
  metalType = "gold",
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
  const currentBorderStyle = getBorderStyle(borderStyle, crystalColor, crystalSecondary, holoAngle);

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

  // Generate crystal facets SVG
  const generateCrystalFacets = () => {
    const facets = [];
    const cx = 50, cy = 50;
    
    for (let i = 0; i < crystalFacets; i++) {
      const angle1 = (i / crystalFacets) * Math.PI * 2;
      const angle2 = ((i + 1) / crystalFacets) * Math.PI * 2;
      const r1 = 45 + Math.random() * 5;
      const r2 = 45 + Math.random() * 5;
      
      const x1 = cx + Math.cos(angle1) * r1;
      const y1 = cy + Math.sin(angle1) * r1;
      const x2 = cx + Math.cos(angle2) * r2;
      const y2 = cy + Math.sin(angle2) * r2;
      
      const opacity = 0.1 + Math.random() * 0.2;
      
      facets.push(
        <polygon
          key={i}
          points={`${cx},${cy} ${x1},${y1} ${x2},${y2}`}
          fill={i % 2 === 0 ? crystalColor : crystalSecondary}
          opacity={opacity}
          stroke="white"
          strokeWidth="0.2"
          strokeOpacity={0.3}
        />
      );
    }
    return facets;
  };

  // Parallax
  const parallaxX = (mouseX - 50) * -0.2;
  const parallaxY = (mouseY - 50) * -0.2;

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
      {/* Crystal glow */}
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
          style={{ 
            backfaceVisibility: 'hidden',
            ...currentBorderStyle,
          }}
        >
          {/* Glass crystal outer edge */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `
                linear-gradient(135deg, 
                  rgba(255,255,255,0.3) 0%, 
                  rgba(255,255,255,0.1) 25%,
                  rgba(255,255,255,0.05) 50%, 
                  rgba(255,255,255,0.15) 75%,
                  rgba(255,255,255,0.25) 100%
                )
              `,
              backdropFilter: 'blur(10px)',
              boxShadow: `
                inset 0 2px 10px rgba(255,255,255,0.3),
                inset 0 -2px 10px rgba(0,0,0,0.2),
                0 0 40px ${crystalColor}30
              `,
            }}
          >
            {/* Crystal facet reflections */}
            <svg
              className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {generateCrystalFacets()}
            </svg>
          </div>

          {/* Metal frame layer */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 6,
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
                inset 0 -2px 6px ${metal.shadow}80
              `,
            }}
          >
            {/* Metal specular */}
            <div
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

          {/* Inner content area */}
          <div
            className="absolute rounded-lg overflow-hidden"
            style={{
              inset: 14,
              background: `linear-gradient(160deg, rgba(10,10,20,0.95) 0%, rgba(5,5,10,0.98) 100%)`,
              boxShadow: `
                inset 0 4px 20px rgba(0,0,0,0.9),
                inset 0 0 60px ${crystalColor}08
              `,
            }}
          >
            {/* Header */}
            <div className="relative z-10 p-4 flex items-center justify-between">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-md backdrop-blur-sm"
                style={{
                  background: `linear-gradient(135deg, ${crystalColor}35, ${crystalColor}12)`,
                  border: `1px solid ${crystalColor}60`,
                }}
              >
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: crystalColor }}>
                  💎 {accessLevel}
                </span>
              </div>
              <span className="text-sm font-mono" style={{ color: metal.light }}>
                {edition}
              </span>
            </div>

            {/* Crystal Photo Area - Main Feature */}
            <div className="relative flex-1 flex items-center justify-center px-6 py-4" style={{ minHeight: '220px' }}>
              {/* Crystal container for photo */}
              <div
                className="relative w-44 h-44 overflow-hidden"
                style={{
                  clipPath: `polygon(
                    50% 0%, 
                    85% 15%, 
                    100% 50%, 
                    85% 85%, 
                    50% 100%, 
                    15% 85%, 
                    0% 50%, 
                    15% 15%
                  )`,
                  background: `
                    linear-gradient(135deg, 
                      rgba(255,255,255,0.25) 0%, 
                      rgba(255,255,255,0.08) 50%, 
                      rgba(255,255,255,0.15) 100%
                    )
                  `,
                  boxShadow: `
                    0 0 60px ${crystalColor}40,
                    inset 0 0 40px rgba(255,255,255,0.1)
                  `,
                  transform: `translate(${parallaxX}px, ${parallaxY}px)`,
                }}
              >
                {/* Photo with crystal effect */}
                {crystalPhotoUrl ? (
                  <>
                    <img
                      src={crystalPhotoUrl}
                      alt="Crystal content"
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{
                        opacity: crystalOpacity / 100,
                        filter: 'saturate(1.2) contrast(1.1)',
                        mixBlendMode: 'luminosity',
                      }}
                    />
                    {/* Crystal overlay on photo */}
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `
                          linear-gradient(135deg, ${crystalColor}30 0%, transparent 50%, ${crystalSecondary}20 100%),
                          radial-gradient(ellipse at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.25) 0%, transparent 50%)
                        `,
                        mixBlendMode: 'overlay',
                      }}
                    />
                  </>
                ) : (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle, ${crystalColor}30, transparent 70%)`,
                    }}
                  >
                    <span className="text-7xl" style={{ filter: `drop-shadow(0 0 20px ${crystalColor})` }}>
                      💎
                    </span>
                  </div>
                )}

                {/* Glass facet overlay */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `
                      linear-gradient(45deg, rgba(255,255,255,0.3) 0%, transparent 30%),
                      linear-gradient(-45deg, rgba(255,255,255,0.15) 0%, transparent 30%),
                      linear-gradient(135deg, transparent 70%, rgba(255,255,255,0.2) 100%)
                    `,
                  }}
                />

                {/* Holographic shimmer */}
                {holoEnabled && (
                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(${holoAngle}deg,
                        transparent 30%,
                        ${crystalColor}25 45%,
                        ${crystalSecondary}30 50%,
                        rgba(255,255,255,0.25) 55%,
                        transparent 70%
                      )`,
                      opacity: isHovered ? 0.8 : 0.4,
                      mixBlendMode: 'overlay',
                    }}
                  />
                )}

                {/* Editable overlay */}
                {editable && (
                  <label className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 hover:opacity-100 transition-opacity cursor-pointer">
                    <div className="flex flex-col items-center gap-2 text-white">
                      <Upload className="w-8 h-8" />
                      <span className="text-sm font-medium">Upload Foto</span>
                      <span className="text-xs text-gray-300">Aparece como cristal</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && onCrystalPhotoChange) {
                          onCrystalPhotoChange(file);
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              {/* Crystal glow under */}
              <div
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-40 h-12 rounded-full blur-2xl"
                style={{
                  background: `radial-gradient(ellipse, ${crystalColor}70, transparent 70%)`,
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

              {/* Price */}
              <div
                className="p-3 rounded-lg flex items-center justify-between backdrop-blur-sm"
                style={{
                  background: `linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))`,
                  border: `1px solid rgba(255,255,255,0.15)`,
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
          </div>
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{ 
            transform: 'rotateY(180deg)', 
            backfaceVisibility: 'hidden',
            ...currentBorderStyle,
          }}
        >
          {/* Glass back */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.05))`,
              backdropFilter: 'blur(10px)',
            }}
          />

          {/* Metal back frame */}
          <div
            className="absolute rounded-xl"
            style={{
              inset: 6,
              background: `linear-gradient(180deg, ${metal.light} 0%, ${metal.base} 50%, ${metal.dark} 100%)`,
            }}
          />

          {/* Back content */}
          <div
            className="absolute rounded-lg overflow-hidden"
            style={{
              inset: 14,
              background: `linear-gradient(160deg, rgba(10,10,20,0.98) 0%, rgba(5,5,10,0.95) 100%)`,
            }}
          >
            <div className="relative h-full flex flex-col p-5">
              {/* Header */}
              <div className="text-center mb-5">
                <div
                  className="inline-block px-5 py-2 rounded-md mb-3 backdrop-blur-sm"
                  style={{
                    background: `linear-gradient(135deg, ${crystalColor}30, ${crystalColor}10)`,
                    border: `1px solid ${crystalColor}50`,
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
                    CERTIFICADO CRYSTAL ACCESS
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
                    { label: 'Nivel', value: accessLevel },
                    { label: 'Edicao', value: edition },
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
                  <p className="text-xs font-bold mb-2" style={{ color: crystalColor }}>BENEFICIOS</p>
                  <ul className="text-xs text-gray-400 space-y-1">
                    <li>• Acesso ilimitado a Mansion</li>
                    <li>• Eventos exclusivos VIP</li>
                    <li>• NFTs e airdrops especiais</li>
                    <li>• Comunidade privada</li>
                  </ul>
                </div>

                {/* QR */}
                <div className="flex justify-center pt-2">
                  <div
                    className="w-16 h-16 rounded-lg p-1.5 bg-white"
                    style={{ boxShadow: `0 4px 20px rgba(0,0,0,0.5), 0 0 0 2px ${crystalColor}40` }}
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