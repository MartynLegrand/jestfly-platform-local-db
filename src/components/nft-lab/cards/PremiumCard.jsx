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
      style={{ perspective: '1500px' }}
    >
      {/* Luxury glow */}
      <div
        className="absolute -inset-8 rounded-3xl blur-3xl transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, ${currentMetal.primary}50, ${currentMetal.secondary}30, transparent 70%)`,
          opacity: isHovered ? luxuryLevel / 100 : 0.2,
        }}
      />

      {/* Flip container */}
      <div
        className="relative w-full h-full transition-transform duration-700 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY + (isFlipped ? 180 : 0)}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-2xl backface-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Outer metallic frame with realistic lighting */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: currentMetal.gradient,
              backgroundSize: '400% 400%',
              animation: `metalShift ${animationSpeed}s ease infinite`,
              padding: '8px',
              boxShadow: `
                0 0 0 1px ${currentMetal.shadow}80,
                0 4px 20px ${currentMetal.shadow}60,
                inset 0 2px 4px ${currentMetal.highlight}80,
                inset 0 -2px 4px ${currentMetal.shadow}60,
                0 20px 40px rgba(0,0,0,0.4)
              `,
              transform: `translate(${frameParallaxX}px, ${frameParallaxY}px)`,
            }}
          >
            {/* Frame detail lines */}
            {frameStyle === 'ornate' && (
              <>
                <div 
                  className="absolute inset-3 rounded-xl pointer-events-none"
                  style={{
                    border: `1px solid ${currentMetal.highlight}50`,
                    boxShadow: `inset 0 0 0 1px ${currentMetal.shadow}40`,
                  }}
                />
                <div 
                  className="absolute inset-5 rounded-lg pointer-events-none"
                  style={{
                    border: `1px solid ${currentMetal.highlight}30`,
                  }}
                />
              </>
            )}

            {/* Realtime metallic shine */}
            <div
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                background: `linear-gradient(${dynamicAngle}deg, 
                  transparent 0%, 
                  ${currentMetal.highlight}40 ${mouseX - 10}%, 
                  ${currentMetal.highlight}80 ${mouseX}%, 
                  ${currentMetal.highlight}40 ${mouseX + 10}%, 
                  transparent 100%)`,
                opacity: isHovered ? 0.8 : 0.3,
                transition: 'opacity 0.3s',
              }}
            />

            {/* Inner card */}
            <div
              className="relative w-full h-full rounded-xl overflow-hidden"
              style={{
                background: `linear-gradient(150deg, #0c0c14 0%, #0a0a12 50%, #080810 100%)`,
                boxShadow: `
                  inset 0 2px 10px rgba(0,0,0,0.8),
                  inset 0 0 ${innerGlow}px ${currentMetal.primary}15
                `,
              }}
            >
              {/* Texture overlay */}
              <div className="absolute inset-0 pointer-events-none" style={{ background: textures[textureType] }} />

              {/* Emboss effect based on mouse */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.06) 0%, transparent 70%)`,
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 0.2s',
                }}
              />

              {/* Content */}
              <div className="relative z-10 h-full flex flex-col p-5">
                {/* Premium badge */}
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="flex items-center gap-2 px-3 py-1.5 rounded"
                    style={{
                      background: `linear-gradient(135deg, ${currentMetal.primary}40, ${currentMetal.secondary}30)`,
                      border: `1px solid ${currentMetal.primary}60`,
                      boxShadow: `0 0 15px ${currentMetal.primary}30, inset 0 1px 0 ${currentMetal.highlight}40`,
                    }}
                  >
                    <span style={{ color: currentMetal.primary }}>♛</span>
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: currentMetal.primary }}>
                      Premium
                    </span>
                  </div>
                  <span className="text-sm font-mono" style={{ color: currentMetal.primary }}>{edition}</span>
                </div>

                {/* Image with deep glass effect and inverse parallax */}
                <div 
                  className="relative flex-1 rounded-lg overflow-hidden mb-4"
                  style={{
                    border: `2px solid ${currentMetal.secondary}50`,
                    boxShadow: `
                      inset 0 0 ${glassDepth}px rgba(0,0,0,0.7),
                      0 0 20px ${currentMetal.primary}20,
                      inset 0 4px 8px rgba(0,0,0,0.5)
                    `,
                  }}
                >
                  {/* Image layer with inverse parallax */}
                  <div
                    className="absolute inset-0 transition-transform duration-100 ease-out"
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
                        style={{ background: `radial-gradient(circle at 50% 50%, ${currentMetal.secondary}40, transparent 70%)` }}
                      >
                        <div className="text-7xl" style={{ color: currentMetal.primary, textShadow: `0 0 40px ${currentMetal.primary}80` }}>♛</div>
                      </div>
                    )}
                  </div>

                  {/* Multi-layer glass effect */}
                  <div 
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `
                        linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 25%),
                        linear-gradient(0deg, rgba(0,0,0,0.4) 0%, transparent 30%),
                        radial-gradient(ellipse 150% 100% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.08) 0%, transparent 50%)
                      `,
                    }}
                  />

                  {/* Glass edge with 3D effect */}
                  <div 
                    className="absolute inset-0 pointer-events-none rounded-lg"
                    style={{
                      boxShadow: `
                        inset 0 2px 0 ${currentMetal.highlight}20,
                        inset 0 -2px 0 rgba(0,0,0,0.3),
                        inset 2px 0 0 ${currentMetal.highlight}10,
                        inset -2px 0 0 rgba(0,0,0,0.2)
                      `,
                    }}
                  />

                  {/* Vignette */}
                  <div 
                    className="absolute inset-0"
                    style={{ background: 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(0,0,0,0.5) 100%)' }}
                  />

                  {/* Holo seal */}
                  {holoSticker && (
                    <div 
                      className="absolute bottom-3 right-3"
                      style={{
                        width: '50px',
                        height: '50px',
                        background: `conic-gradient(from ${mouseX * 3.6}deg, ${currentMetal.primary}, ${currentMetal.highlight}, ${currentMetal.secondary}, ${currentMetal.primary})`,
                        borderRadius: '50%',
                        boxShadow: `0 0 20px ${currentMetal.primary}80`,
                      }}
                    >
                      <div 
                        className="absolute inset-1 rounded-full flex items-center justify-center"
                        style={{ background: '#0a0a12', border: `1px solid ${currentMetal.primary}80` }}
                      >
                        <span className="text-xs font-bold" style={{ color: currentMetal.primary }}>VIP</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="space-y-3">
                  <div>
                    <h3 
                      className="text-xl font-bold"
                      style={{
                        background: `linear-gradient(90deg, ${currentMetal.highlight}, ${currentMetal.primary})`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {name}
                    </h3>
                    <p className="text-sm text-gray-500">{collection}</p>
                  </div>

                  {/* Attributes */}
                  {attributes.length > 0 && (
                    <div className="flex gap-2">
                      {attributes.slice(0, 2).map((attr, i) => (
                        <div
                          key={i}
                          className="flex-1 p-2 rounded text-center"
                          style={{ background: `${currentMetal.primary}10`, border: `1px solid ${currentMetal.primary}25` }}
                        >
                          <p className="text-[10px] uppercase" style={{ color: currentMetal.secondary }}>{attr.trait}</p>
                          <p className="text-sm font-bold text-white">{attr.value}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Price */}
                  <div 
                    className="flex items-center justify-between p-4 rounded-lg"
                    style={{
                      background: `linear-gradient(135deg, ${currentMetal.primary}18, ${currentMetal.secondary}12)`,
                      border: `1px solid ${currentMetal.primary}35`,
                      boxShadow: `inset 0 1px 0 ${currentMetal.highlight}25`,
                    }}
                  >
                    <div>
                      <p className="text-xs text-gray-500">Valor Exclusivo</p>
                      <p className="text-2xl font-bold" style={{ color: currentMetal.primary }}>{price}</p>
                    </div>
                    <div className="text-3xl" style={{ color: currentMetal.primary }}>◆</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Corner ornaments for ornate style */}
          {frameStyle === 'ornate' && (
            <>
              {['top-0 left-0', 'top-0 right-0', 'bottom-0 left-0', 'bottom-0 right-0'].map((pos, i) => (
                <div
                  key={i}
                  className={`absolute ${pos} w-6 h-6 pointer-events-none`}
                  style={{
                    background: `radial-gradient(circle at ${i % 2 === 0 ? '100%' : '0%'} ${i < 2 ? '100%' : '0%'}, 
                      ${currentMetal.highlight} 0%, ${currentMetal.primary} 40%, transparent 70%)`,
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
            background: `linear-gradient(135deg, #0c0c14 0%, #0a0a12 100%)`,
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            boxShadow: `0 0 30px ${currentMetal.primary}30`,
          }}
        >
          {/* Metallic border on back */}
          <div 
            className="absolute inset-0 rounded-2xl"
            style={{
              padding: '4px',
              background: currentMetal.gradient,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />

          <div className="relative h-full flex flex-col p-6">
            <div className="text-center mb-4">
              <div 
                className="inline-block px-4 py-2 rounded-lg mb-2"
                style={{
                  background: `linear-gradient(135deg, ${currentMetal.primary}30, transparent)`,
                  border: `1px solid ${currentMetal.primary}50`,
                }}
              >
                <span className="text-xs font-bold tracking-widest" style={{ color: currentMetal.primary }}>
                  CERTIFICADO DE AUTENTICIDADE
                </span>
              </div>
              <h3 className="text-xl font-bold" style={{
                background: `linear-gradient(90deg, ${currentMetal.highlight}, ${currentMetal.primary})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>{name}</h3>
              <p className="text-sm text-gray-400">{collection}</p>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Token ID', value: certificate.tokenId || '#00001' },
                  { label: 'Edição', value: edition },
                  { label: 'Blockchain', value: certificate.blockchain || 'Ethereum' },
                  { label: 'Criado em', value: certificate.createdAt || '2025' },
                ].map((item, i) => (
                  <div key={i} className="p-3 rounded-lg" style={{ background: `${currentMetal.primary}08`, border: `1px solid ${currentMetal.primary}20` }}>
                    <p className="text-[10px] uppercase" style={{ color: currentMetal.secondary }}>{item.label}</p>
                    <p className="text-sm font-mono text-white">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Product images */}
              {hasPhysicalProduct && productImages.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs mb-2" style={{ color: currentMetal.secondary }}>Produto Físico Incluído:</p>
                  <div className="relative h-28 rounded-lg overflow-hidden" style={{ background: `${currentMetal.primary}10` }}>
                    <img src={productImages[productSlide]} alt="Produto" className="w-full h-full object-cover" />
                    {productImages.length > 1 && (
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                        {productImages.map((_, i) => (
                          <button
                            key={i}
                            onClick={(e) => { e.stopPropagation(); setProductSlide(i); }}
                            className={cn("w-2 h-2 rounded-full", i === productSlide ? "bg-white" : "bg-white/30")}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* QR */}
              <div className="flex justify-center pt-4">
                <div className="w-20 h-20 rounded-lg p-2" style={{ background: 'white', boxShadow: '0 4px 15px rgba(0,0,0,0.3)' }}>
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
      </div>

      <style>{`
        .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        @keyframes metalShift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
};

export default PremiumCard;