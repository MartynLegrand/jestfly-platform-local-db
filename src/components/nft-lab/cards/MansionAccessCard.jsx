import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload } from 'lucide-react';

/**
 * MansionAccessCard - Ultra-premium card made of polygonal crystals
 * Center key is a customizable PNG upload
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
      base: '#9A7B2D',
      light: '#FFE5A0',
      bright: '#FFFDF0',
      mid: '#D4A846',
      dark: '#5C4A1A',
      shadow: '#3D2F0E',
    },
    platinum: {
      base: '#8A8A9A',
      light: '#E8E8F0',
      bright: '#FFFFFF',
      mid: '#B8B8C8',
      dark: '#5A5A6A',
      shadow: '#3A3A4A',
    },
    obsidian: {
      base: '#1a1a22',
      light: '#4a4a58',
      bright: '#6a6a78',
      mid: '#2a2a32',
      dark: '#0a0a10',
      shadow: '#000000',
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

  // Generate polygonal crystal pattern
  const generateCrystals = () => {
    const crystals = [];
    const count = crystalDensity;
    
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const size = 20 + Math.random() * 40;
      const rotation = Math.random() * 360;
      const opacity = 0.1 + Math.random() * 0.3;
      const hueShift = Math.random() * 60 - 30;
      
      crystals.push(
        <polygon
          key={i}
          points={generatePolygonPoints(x, y, size)}
          fill={`url(#crystalGradient${i % 3})`}
          opacity={opacity * (crystalOpacity / 100)}
          style={{
            filter: 'blur(0.5px)',
            transform: `rotate(${rotation}deg)`,
            transformOrigin: `${x}% ${y}%`,
          }}
        />
      );
    }
    return crystals;
  };

  const generatePolygonPoints = (cx, cy, size) => {
    const points = [];
    const sides = 5 + Math.floor(Math.random() * 3); // 5-7 sides
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const variance = 0.7 + Math.random() * 0.6;
      const r = (size / 2) * variance;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      points.push(`${x},${y}`);
    }
    return points.join(' ');
  };

  // Handle key image upload
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && onKeyImageChange) {
      onKeyImageChange(file);
    }
  };

  // Parallax for depth
  const parallaxX = (mouseX - 50) * -0.3;
  const parallaxY = (mouseY - 50) * -0.3;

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
            radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, ${crystalColor}50 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, ${crystalSecondary}30 0%, transparent 60%)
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
              ${crystalColor}40 0deg,
              ${crystalSecondary}40 120deg,
              #FF6B9D40 240deg,
              ${crystalColor}40 360deg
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
          {/* Edge depth */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `linear-gradient(180deg, ${metal.light}60 0%, ${metal.dark} 100%)`,
              boxShadow: `
                0 8px 0 ${metal.shadow},
                0 12px 30px rgba(0,0,0,0.6)
              `,
            }}
          />

          {/* Metal frame */}
          <div
            className="absolute rounded-2xl overflow-hidden"
            style={{
              inset: 3,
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
            {/* Specular on frame */}
            <motion.div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(${140 + (mouseX - 50) * 0.7}deg,
                  transparent 0%,
                  ${metal.bright}40 45%,
                  ${metal.bright}80 50%,
                  ${metal.bright}40 55%,
                  transparent 100%
                )`,
                opacity: isHovered ? 0.7 : 0.2,
              }}
            />
          </div>

          {/* Inner crystal surface */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 12,
              background: `linear-gradient(160deg, #0a0a15 0%, #05050a 50%, #08080f 100%)`,
              boxShadow: `
                inset 0 4px 20px rgba(0,0,0,0.9),
                inset 0 0 60px ${crystalColor}08
              `,
            }}
          >
            {/* Crystal pattern SVG */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="crystalGradient0" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={crystalColor} stopOpacity="0.4" />
                  <stop offset="100%" stopColor={crystalSecondary} stopOpacity="0.1" />
                </linearGradient>
                <linearGradient id="crystalGradient1" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={crystalSecondary} stopOpacity="0.3" />
                  <stop offset="100%" stopColor={crystalColor} stopOpacity="0.15" />
                </linearGradient>
                <linearGradient id="crystalGradient2" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#FF6B9D" stopOpacity="0.2" />
                  <stop offset="100%" stopColor={crystalColor} stopOpacity="0.1" />
                </linearGradient>
              </defs>
              {generateCrystals()}
            </svg>

            {/* Crystal shimmer overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `
                  linear-gradient(${mouseX * 2}deg, transparent 40%, ${crystalColor}15 50%, transparent 60%),
                  linear-gradient(${mouseX * 2 + 90}deg, transparent 40%, ${crystalSecondary}10 50%, transparent 60%)
                `,
                opacity: isHovered ? 1 : 0.3,
              }}
            />

            {/* Header */}
            <div className="relative z-10 p-4 flex items-center justify-between">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-md"
                style={{
                  background: `linear-gradient(135deg, ${crystalColor}30, ${crystalColor}10)`,
                  border: `1px solid ${crystalColor}50`,
                  boxShadow: `0 0 15px ${crystalColor}20`,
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

            {/* Center Key Area */}
            <div className="relative flex-1 flex items-center justify-center px-8 py-4" style={{ minHeight: '200px' }}>
              {/* Crystal frame for key */}
              <div
                className="relative w-40 h-40 rounded-2xl overflow-hidden"
                style={{
                  background: `
                    linear-gradient(135deg, ${crystalColor}20, ${crystalSecondary}10),
                    linear-gradient(225deg, ${crystalSecondary}15, transparent)
                  `,
                  border: `2px solid ${crystalColor}30`,
                  boxShadow: `
                    0 0 40px ${crystalColor}20,
                    inset 0 0 30px ${crystalColor}10
                  `,
                  transform: `translate(${parallaxX}px, ${parallaxY}px)`,
                }}
              >
                {/* Crystal facets on container */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `
                      linear-gradient(45deg, transparent 30%, ${crystalColor}10 50%, transparent 70%),
                      linear-gradient(-45deg, transparent 30%, ${crystalSecondary}08 50%, transparent 70%)
                    `,
                  }}
                />

                {/* Key Image or Default */}
                <div className="absolute inset-0 flex items-center justify-center">
                  {keyImageUrl ? (
                    <img
                      src={keyImageUrl}
                      alt="Access Key"
                      className="w-full h-full object-contain p-4"
                      style={{
                        transform: `scale(${keyScale / 100})`,
                        filter: keyGlow 
                          ? `drop-shadow(0 0 20px ${crystalColor}80) drop-shadow(0 4px 8px rgba(0,0,0,0.5))`
                          : 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))',
                      }}
                    />
                  ) : (
                    <div
                      className="text-7xl"
                      style={{
                        color: crystalColor,
                        filter: `drop-shadow(0 0 30px ${crystalColor}80) drop-shadow(0 4px 8px rgba(0,0,0,0.5))`,
                        textShadow: `0 0 40px ${crystalColor}`,
                      }}
                    >
                      🔑
                    </div>
                  )}
                </div>

                {/* Editable overlay */}
                {editable && (
                  <label className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 hover:opacity-100 transition-opacity cursor-pointer rounded-2xl">
                    <div className="flex flex-col items-center gap-2 text-white">
                      <Upload className="w-8 h-8" />
                      <span className="text-sm">Upload PNG</span>
                    </div>
                    <input
                      type="file"
                      accept="image/png"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                )}

                {/* Glass reflection */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 40%)`,
                  }}
                />
              </div>

              {/* Glow under key */}
              <div
                className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-32 h-8 rounded-full blur-xl"
                style={{
                  background: `radial-gradient(ellipse, ${crystalColor}50, transparent 70%)`,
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

              {/* Price box */}
              <div
                className="p-3 rounded-lg flex items-center justify-between"
                style={{
                  background: `linear-gradient(135deg, ${crystalColor}15, ${crystalSecondary}08)`,
                  border: `1px solid ${crystalColor}30`,
                }}
              >
                <span className="text-sm text-gray-400">Valor</span>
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

            {/* Corner accents */}
            {['top-0 left-0', 'top-0 right-0', 'bottom-0 left-0', 'bottom-0 right-0'].map((pos, i) => (
              <div
                key={i}
                className={`absolute ${pos} w-6 h-6 pointer-events-none`}
                style={{
                  borderTop: pos.includes('top') ? `2px solid ${crystalColor}40` : 'none',
                  borderBottom: pos.includes('bottom') ? `2px solid ${crystalColor}40` : 'none',
                  borderLeft: pos.includes('left') ? `2px solid ${crystalColor}40` : 'none',
                  borderRight: pos.includes('right') ? `2px solid ${crystalColor}40` : 'none',
                  borderRadius: pos.includes('top') && pos.includes('left') ? '8px 0 0 0' :
                               pos.includes('top') && pos.includes('right') ? '0 8px 0 0' :
                               pos.includes('bottom') && pos.includes('left') ? '0 0 0 8px' : '0 0 8px 0',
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
          {/* Back edge */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `linear-gradient(180deg, ${metal.light}50 0%, ${metal.dark} 100%)`,
              boxShadow: `0 8px 0 ${metal.shadow}, 0 12px 30px rgba(0,0,0,0.5)`,
            }}
          />

          {/* Back frame */}
          <div
            className="absolute rounded-2xl"
            style={{
              inset: 3,
              background: `linear-gradient(180deg, ${metal.light} 0%, ${metal.base} 50%, ${metal.dark} 100%)`,
            }}
          />

          {/* Back content */}
          <div
            className="absolute rounded-xl overflow-hidden"
            style={{
              inset: 12,
              background: `linear-gradient(160deg, #0a0a15 0%, #050508 100%)`,
            }}
          >
            {/* Crystal pattern on back */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="backCrystal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={crystalColor} stopOpacity="0.2" />
                  <stop offset="100%" stopColor={crystalSecondary} stopOpacity="0.05" />
                </linearGradient>
              </defs>
              {Array.from({ length: 15 }).map((_, i) => (
                <polygon
                  key={i}
                  points={generatePolygonPoints(Math.random() * 100, Math.random() * 100, 30 + Math.random() * 30)}
                  fill="url(#backCrystal)"
                  opacity={0.3}
                />
              ))}
            </svg>

            <div className="relative h-full flex flex-col p-5">
              {/* Header */}
              <div className="text-center mb-5">
                <div
                  className="inline-block px-5 py-2 rounded-md mb-3"
                  style={{
                    background: `linear-gradient(135deg, ${crystalColor}25, ${crystalColor}08)`,
                    border: `1px solid ${crystalColor}40`,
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
                      className="p-3 rounded-md"
                      style={{
                        background: `${crystalColor}08`,
                        border: `1px solid ${crystalColor}20`,
                      }}
                    >
                      <p className="text-[10px] uppercase tracking-wider" style={{ color: crystalColor }}>{item.label}</p>
                      <p className="text-sm font-mono text-white">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-md" style={{ background: `${crystalColor}05` }}>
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
                      boxShadow: `0 4px 20px rgba(0,0,0,0.4), 0 0 0 2px ${crystalColor}30`,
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