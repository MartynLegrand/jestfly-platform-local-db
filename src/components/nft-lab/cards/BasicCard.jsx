import React, { useState, useRef, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';

const BasicCard = ({
  name = "Cosmic Explorer #4721",
  collection = "Space Odyssey",
  rarity = "Legendary",
  rarityColor, // Cor customizável do selo
  price = "2.5 ETH",
  imageUrl = "",
  videoUrl = "",
  edition = "1/100",
  attributes = [],
  holoSticker = true,
  // Advanced controls
  glassIntensity = 60,
  borderGlow = 80,
  reflectionSpeed = 3,
  gradientAngle = 135,
  primaryColor = "#8B5CF6",
  secondaryColor = "#3B82F6",
  shadowIntensity = 70,
  borderRadius = 20,
  // New controls
  glassDepth = 50,
  parallaxIntensity = 30,
  stickerType = "holo", // holo, gold, silver, none
  stickerAnimation = "spin", // spin, pulse, shimmer
  metallic = false,
  // Certificate/Product data
  certificate = {},
  hasPhysicalProduct = false,
  productImages = [],
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glowX, setGlowX] = useState(50);
  const [glowY, setGlowY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [productSlide, setProductSlide] = useState(0);
  const [holoAngle, setHoloAngle] = useState(0);

  // Animate holographic effect
  useEffect(() => {
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 1.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Rarity agora é apenas nome + cor customizável (sistema de selos)
  // Se rarityColor foi passado, usa ela; senão usa defaults
  const defaultRarityColors = {
    Common: '#6B7280',
    Uncommon: '#10B981',
    Rare: '#3B82F6',
    Epic: '#8B5CF6',
    Legendary: '#F59E0B',
    Mythic: '#EF4444',
    Divine: '#EC4899',
  };

  // Usa rarityColor se disponível, senão default do rarity, senão primaryColor
  const finalRarityColor = rarityColor || defaultRarityColors[rarity] || primaryColor;

  const stickerStyles = {
    holo: `conic-gradient(from var(--angle), #ff0080, #ff8c00, #40e0d0, #8a2be2, #ff0080)`,
    gold: `linear-gradient(135deg, #FFD700, #B8860B, #FFD700)`,
    silver: `linear-gradient(135deg, #C0C0C0, #808080, #C0C0C0)`,
    rainbow: `conic-gradient(from var(--angle), red, orange, yellow, green, blue, purple, red)`,
  };

  const stickerAnimations = {
    spin: 'stickerSpin 3s linear infinite',
    pulse: 'stickerPulse 2s ease-in-out infinite',
    shimmer: 'stickerShimmer 2s ease-in-out infinite',
  };

  // Rarity config final
  const currentRarity = { 
    color: finalRarityColor, 
    glow: `${finalRarityColor}60` 
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -20);
    setRotateY((x - 0.5) * 20);
    setGlowX(x * 100);
    setGlowY(y * 100);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlowX(50);
    setGlowY(50);
    setIsHovered(false);
  };

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
    onFlip?.(!isFlipped);
  };

  // Inverse parallax for depth effect
  const imageParallaxX = (glowX - 50) * (parallaxIntensity / 100) * -1;
  const imageParallaxY = (glowY - 50) * (parallaxIntensity / 100) * -1;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{
        perspective: '1500px',
        transformStyle: 'preserve-3d',
        '--angle': `${glowX * 3.6}deg`,
      }}
    >
      {/* Ultra-realistic outer glow with layers */}
      <motion.div
        className="absolute -inset-8 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? shadowIntensity / 100 : 0.15 }}
        style={{
          background: `
            radial-gradient(ellipse 70% 50% at ${glowX}% ${glowY}%, ${currentRarity.color}50 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, ${primaryColor}20 0%, transparent 60%)
          `,
          filter: 'blur(30px)',
        }}
      />
      
      {/* Holographic aura ring */}
      <motion.div
        className="absolute -inset-3 rounded-3xl pointer-events-none"
        style={{
          background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
            ${primaryColor}40 0deg,
            ${secondaryColor}40 120deg,
            ${currentRarity.color}40 240deg,
            ${primaryColor}40 360deg
          )`,
          opacity: isHovered ? 0.5 : 0.15,
          filter: 'blur(15px)',
        }}
      />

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
        {/* FRONT SIDE - Enhanced 3D Metal */}
        <div
          className="absolute inset-0 overflow-hidden backface-hidden"
          style={{
            borderRadius: `${borderRadius}px`,
            backfaceVisibility: 'hidden',
          }}
        >
          {/* 3D Edge depth effect */}
          <div
            className="absolute inset-0"
            style={{
              borderRadius: `${borderRadius}px`,
              background: metallic 
                ? `linear-gradient(180deg, #3a3a4a 0%, #1a1a2a 50%, #0a0a15 100%)`
                : `linear-gradient(180deg, rgba(60,60,80,0.8) 0%, rgba(20,20,35,0.9) 100%)`,
              boxShadow: `
                0 6px 0 rgba(0,0,0,0.4),
                0 8px 0 rgba(0,0,0,0.3),
                0 12px 30px rgba(0,0,0,0.5),
                inset 0 2px 0 rgba(255,255,255,0.15)
              `,
            }}
          />
          
          {/* Main card surface */}
          <div
            className="absolute overflow-hidden"
            style={{
              inset: 2,
              borderRadius: `${borderRadius - 2}px`,
              background: metallic 
                ? `linear-gradient(${gradientAngle + (glowX - 50) * 0.5}deg, 
                    rgba(50,50,70,1) 0%, 
                    rgba(35,35,55,1) 25%,
                    rgba(25,25,40,1) 50%, 
                    rgba(35,35,55,1) 75%,
                    rgba(50,50,70,1) 100%)`
                : `linear-gradient(${gradientAngle}deg, rgba(15,15,25,0.98) 0%, rgba(25,25,40,0.95) 50%, rgba(15,15,25,0.98) 100%)`,
              backdropFilter: `blur(${glassIntensity / 5}px)`,
              boxShadow: `
                inset 0 2px 4px rgba(255,255,255,0.1),
                inset 0 -2px 4px rgba(0,0,0,0.3),
                0 0 ${borderGlow / 3}px ${currentRarity.glow}
              `,
            }}
          >
          {/* Enhanced metallic shine with specular highlight */}
          {metallic && (
            <>
              <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(${glowX * 1.8 + 90}deg, 
                    transparent 0%, 
                    rgba(255,255,255,0.15) 42%, 
                    rgba(255,255,255,0.5) 50%, 
                    rgba(255,255,255,0.15) 58%, 
                    transparent 100%)`,
                  opacity: isHovered ? 0.9 : 0.25,
                }}
              />
              {/* Radial specular */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(ellipse 60% 40% at ${glowX}% ${glowY}%, rgba(255,255,255,0.25) 0%, transparent 50%)`,
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 0.2s',
                }}
              />
            </>
          )}
          
          {/* Holographic rainbow sweep on surface */}
          <motion.div
            className="absolute inset-0 pointer-events-none mix-blend-overlay"
            style={{
              background: `linear-gradient(${holoAngle}deg,
                transparent 30%,
                ${primaryColor}20 40%,
                ${secondaryColor}25 50%,
                ${currentRarity.color}20 60%,
                transparent 70%
              )`,
              opacity: isHovered ? 0.8 : 0.3,
            }}
          />

          {/* Animated border reflection */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              borderRadius: `${borderRadius}px`,
              background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.03), transparent) border-box`,
              animation: `borderShine ${reflectionSpeed}s linear infinite`,
            }}
          />

          {/* Top light reflection */}
          <div
            className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
            style={{
              background: `linear-gradient(180deg, rgba(255,255,255,${glassIntensity / 500}) 0%, transparent 100%)`,
              borderRadius: `${borderRadius}px ${borderRadius}px 0 0`,
            }}
          />

          {/* Moving light reflection */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(ellipse 80% 50% at ${glowX}% ${glowY}%, rgba(255,255,255,0.15) 0%, transparent 60%)`,
              opacity: isHovered ? 1 : 0,
            }}
          />

          {/* Content */}
          <div className="relative z-10 h-full flex flex-col p-5">
            {/* Header - Rarity como selo customizável */}
            <div className="flex items-center justify-between mb-4">
              <div
                className="px-3 py-1.5 rounded-full text-xs font-bold tracking-wide flex items-center gap-1.5"
                style={{
                  background: `linear-gradient(135deg, ${currentRarity.color}25, ${currentRarity.color}08)`,
                  border: `1px solid ${currentRarity.color}40`,
                  color: currentRarity.color,
                  boxShadow: `0 0 12px ${currentRarity.color}20`,
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ background: currentRarity.color }} />
                {rarity}
              </div>
              <span className="text-xs text-gray-400 font-medium">{edition}</span>
            </div>

            {/* Image area with glass effect */}
            <div 
              className="relative flex-1 rounded-xl overflow-hidden mb-4"
              style={{
                background: 'linear-gradient(135deg, rgba(30,30,50,0.8), rgba(20,20,35,0.9))',
                boxShadow: `
                  inset 0 2px 10px rgba(0,0,0,0.3), 
                  0 0 0 1px rgba(255,255,255,0.05),
                  inset 0 0 ${glassDepth}px rgba(0,0,0,0.4)
                `,
              }}
            >
              {/* Image with inverse parallax */}
              <div
                className="absolute inset-0 transition-transform duration-100 ease-out"
                style={{
                  transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.1)`,
                }}
              >
                {videoUrl ? (
                  <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                ) : imageUrl ? (
                  <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <div 
                      className="w-24 h-24 rounded-full"
                      style={{
                        background: `linear-gradient(${gradientAngle}deg, ${primaryColor}, ${secondaryColor})`,
                        boxShadow: `0 0 40px ${primaryColor}50`,
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Glass overlay with depth */}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `
                    linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 30%),
                    linear-gradient(0deg, rgba(0,0,0,0.3) 0%, transparent 30%),
                    radial-gradient(ellipse 120% 80% at ${glowX}% ${glowY}%, rgba(255,255,255,0.1) 0%, transparent 50%)
                  `,
                  boxShadow: `inset 0 0 20px rgba(255,255,255,0.05)`,
                }}
              />

              {/* Glass edge highlight */}
              <div 
                className="absolute inset-0 pointer-events-none rounded-xl"
                style={{
                  border: '1px solid rgba(255,255,255,0.1)',
                  boxShadow: `inset 0 1px 0 rgba(255,255,255,0.15), inset 0 -1px 0 rgba(0,0,0,0.2)`,
                }}
              />

              {/* Sticker */}
              {stickerType !== 'none' && holoSticker && (
                <div 
                  className="absolute top-3 right-3 w-10 h-10 rounded-full"
                  style={{
                    background: stickerStyles[stickerType],
                    boxShadow: '0 0 15px rgba(255,255,255,0.3)',
                    animation: stickerAnimations[stickerAnimation],
                  }}
                >
                  <div className="absolute inset-1 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
                    <span className="text-[8px] font-bold text-white">✓</span>
                  </div>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="space-y-3">
              <div>
                <h3 className="text-lg font-bold text-white truncate">{name}</h3>
                <p className="text-sm text-gray-400 truncate">{collection}</p>
              </div>

              {/* Attributes */}
              {attributes.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {attributes.slice(0, 3).map((attr, i) => (
                    <div
                      key={i}
                      className="px-2 py-1 rounded-md text-xs"
                      style={{
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      <span className="text-gray-500">{attr.trait}: </span>
                      <span className="text-white font-medium">{attr.value}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Price */}
              <div 
                className="flex items-center justify-between p-3 rounded-xl"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <span className="text-sm text-gray-400">Preço</span>
                <span 
                  className="text-lg font-bold"
                  style={{
                    background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {price}
                </span>
              </div>
            </div>
          </div>

          {/* Animated gradient border */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              borderRadius: `${borderRadius - 2}px`,
              padding: '2px',
              background: `conic-gradient(from ${holoAngle}deg at 50% 50%, 
                ${primaryColor} 0deg, 
                ${secondaryColor} 90deg, 
                ${currentRarity.color} 180deg, 
                ${primaryColor} 270deg, 
                ${primaryColor} 360deg
              )`,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: isHovered ? 1 : 0.4,
              transition: 'opacity 0.3s',
            }}
          />
          
          {/* Top edge highlight */}
          <div
            className="absolute top-0 left-4 right-4 h-px pointer-events-none"
            style={{ 
              background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)`,
            }}
          />
          </div>
        </div>

        {/* BACK SIDE - Certificate */}
        <div
          className="absolute inset-0 overflow-hidden backface-hidden"
          style={{
            borderRadius: `${borderRadius}px`,
            background: 'linear-gradient(135deg, #0a0a15 0%, #151525 50%, #0a0a15 100%)',
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            boxShadow: `0 0 ${borderGlow / 3}px ${currentRarity.glow}, 0 25px 50px -12px rgba(0,0,0,0.5)`,
          }}
        >
          {/* Certificate content */}
          <div className="relative h-full flex flex-col p-5">
            {/* Header */}
            <div className="text-center mb-6">
              <div 
                className="inline-block px-4 py-2 rounded-lg mb-2"
                style={{
                  background: `linear-gradient(135deg, ${currentRarity.color}20, transparent)`,
                  border: `1px solid ${currentRarity.color}40`,
                }}
              >
                <span className="text-xs font-bold tracking-widest" style={{ color: currentRarity.color }}>
                  CERTIFICADO DE AUTENTICIDADE
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">{name}</h3>
              <p className="text-sm text-gray-400">{collection}</p>
            </div>

            {/* Certificate details */}
            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <p className="text-[10px] text-gray-500 uppercase">Token ID</p>
                  <p className="text-sm font-mono text-white">{certificate.tokenId || '#00001'}</p>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <p className="text-[10px] text-gray-500 uppercase">Edição</p>
                  <p className="text-sm font-mono text-white">{edition}</p>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <p className="text-[10px] text-gray-500 uppercase">Blockchain</p>
                  <p className="text-sm text-white">{certificate.blockchain || 'Ethereum'}</p>
                </div>
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <p className="text-[10px] text-gray-500 uppercase">Criado em</p>
                  <p className="text-sm text-white">{certificate.createdAt || '2025'}</p>
                </div>
              </div>

              {/* Product images slider */}
              {hasPhysicalProduct && productImages.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs text-gray-400 mb-2">Produto Físico Incluído:</p>
                  <div className="relative h-32 rounded-lg overflow-hidden bg-white/5">
                    <img 
                      src={productImages[productSlide]} 
                      alt="Produto" 
                      className="w-full h-full object-cover"
                    />
                    {productImages.length > 1 && (
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                        {productImages.map((_, i) => (
                          <button
                            key={i}
                            onClick={(e) => { e.stopPropagation(); setProductSlide(i); }}
                            className={cn(
                              "w-2 h-2 rounded-full transition-all",
                              i === productSlide ? "bg-white" : "bg-white/30"
                            )}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* QR Code placeholder */}
              <div className="flex justify-center pt-4">
                <div 
                  className="w-20 h-20 rounded-lg p-2"
                  style={{
                    background: 'white',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
                  }}
                >
                  <div 
                    className="w-full h-full"
                    style={{
                      background: `repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                                   repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)`,
                      backgroundBlendMode: 'difference',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center pt-4 border-t border-white/10">
              <p className="text-[10px] text-gray-500">Clique para voltar</p>
            </div>
          </div>
        </div>
      </motion.div>

      <style>{`
        .backface-hidden {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        @keyframes stickerSpin {
          from { --angle: 0deg; filter: hue-rotate(0deg); }
          to { --angle: 360deg; filter: hue-rotate(360deg); }
        }
        @keyframes stickerPulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
        @keyframes stickerShimmer {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.5); }
        }
        @keyframes borderShine {
          0% { transform: translateX(-100%) rotate(45deg); }
          100% { transform: translateX(200%) rotate(45deg); }
        }
        @property --angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
      `}</style>
    </div>
  );
};

export default BasicCard;