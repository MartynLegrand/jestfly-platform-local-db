import React, { useState, useRef, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';

const HolographicCard = ({
  name = "Holographic Genesis #001",
  collection = "Prismatic Collection",
  rarity = "Legendary",
  price = "5.0 ETH",
  imageUrl = "",
  videoUrl = "",
  edition = "1/50",
  attributes = [],
  holoSticker = true,
  // Advanced controls
  holoIntensity = 80,
  rainbowSpeed = 4,
  sparkleAmount = 60,
  glareIntensity = 70,
  patternType = "waves",
  chromeEffect = true,
  primaryHue = 280,
  // New controls
  glassDepth = 50,
  parallaxIntensity = 35,
  borderWidth = 3,
  stickerType = "rainbow",
  metallicBase = false,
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

  // Animate holographic rotation
  useEffect(() => {
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 2) % 360);
    }, 40);
    return () => clearInterval(interval);
  }, []);

  const rarityConfig = {
    Common: { color: '#9CA3AF', border: '#4B5563' },
    Uncommon: { color: '#34D399', border: '#059669' },
    Rare: { color: '#60A5FA', border: '#2563EB' },
    Epic: { color: '#A78BFA', border: '#7C3AED' },
    Legendary: { color: '#FBBF24', border: '#D97706' },
  };

  const patterns = {
    waves: `repeating-linear-gradient(${mouseX * 1.8}deg, transparent 0px, rgba(255,255,255,0.03) 2px, transparent 4px)`,
    grid: `linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)`,
    diagonal: `repeating-linear-gradient(45deg, transparent 0px, rgba(255,255,255,0.02) 1px, transparent 2px, transparent 8px)`,
    circles: `radial-gradient(circle at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.05) 0%, transparent 50%)`,
  };

  const currentRarity = rarityConfig[rarity] || rarityConfig.Common;

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -25);
    setRotateY((x - 0.5) * 25);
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

  // Inverse parallax for glass depth effect
  const imageParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1;
  const imageParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1;

  // Dynamic holo gradient
  const holoGradient = `linear-gradient(${mouseX * 3.6}deg,
    hsla(${primaryHue + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}),
    hsla(${primaryHue + 60 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}),
    hsla(${primaryHue + 120 + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}),
    hsla(${primaryHue + 180 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}),
    hsla(${primaryHue + 240 + mouseX * 2}, 100%, 50%, ${holoIntensity / 200})
  )`;

  const rainbowBorder = `conic-gradient(from ${mouseX * 3.6}deg at 50% 50%,
    hsl(${primaryHue}, 100%, 50%),
    hsl(${primaryHue + 60}, 100%, 50%),
    hsl(${primaryHue + 120}, 100%, 50%),
    hsl(${primaryHue + 180}, 100%, 50%),
    hsl(${primaryHue + 240}, 100%, 50%),
    hsl(${primaryHue + 300}, 100%, 50%),
    hsl(${primaryHue}, 100%, 50%)
  )`;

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
      {/* Ultra-realistic rainbow outer glow with multiple layers */}
      <motion.div
        className="absolute -inset-10 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? holoIntensity / 150 : 0.15 }}
        style={{
          background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
            hsl(${primaryHue}, 100%, 60%),
            hsl(${primaryHue + 60}, 100%, 60%),
            hsl(${primaryHue + 120}, 100%, 60%),
            hsl(${primaryHue + 180}, 100%, 60%),
            hsl(${primaryHue + 240}, 100%, 60%),
            hsl(${primaryHue + 300}, 100%, 60%),
            hsl(${primaryHue}, 100%, 60%)
          )`,
          filter: 'blur(40px)',
        }}
      />
      
      {/* Secondary pulsing glow */}
      <motion.div
        className="absolute -inset-4 rounded-3xl pointer-events-none"
        animate={{ 
          opacity: isHovered ? [0.4, 0.7, 0.4] : 0.2,
          scale: isHovered ? [1, 1.02, 1] : 1,
        }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{
          background: `radial-gradient(ellipse 80% 60% at ${mouseX}% ${mouseY}%, 
            hsla(${primaryHue + mouseX * 2}, 100%, 70%, 0.5) 0%, 
            transparent 60%
          )`,
          filter: 'blur(20px)',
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
        {/* FRONT - Ultra-realistic holographic */}
        <div
          className="absolute inset-0 rounded-2xl backface-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* 3D Edge with rainbow notches */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              background: `conic-gradient(from ${holoAngle}deg,
                hsl(${primaryHue}, 80%, 40%) 0deg,
                hsl(${primaryHue + 60}, 80%, 50%) 60deg,
                hsl(${primaryHue + 120}, 80%, 40%) 120deg,
                hsl(${primaryHue + 180}, 80%, 50%) 180deg,
                hsl(${primaryHue + 240}, 80%, 40%) 240deg,
                hsl(${primaryHue + 300}, 80%, 50%) 300deg,
                hsl(${primaryHue}, 80%, 40%) 360deg
              )`,
              maskImage: `radial-gradient(ellipse 95% 95% at 50% 50%, transparent 93%, black 94%)`,
              WebkitMaskImage: `radial-gradient(ellipse 95% 95% at 50% 50%, transparent 93%, black 94%)`,
              boxShadow: `
                0 6px 0 rgba(0,0,0,0.3),
                0 10px 25px rgba(0,0,0,0.5)
              `,
            }}
          />
          
          {/* Main card surface */}
          <div
            className="absolute rounded-2xl overflow-hidden"
            style={{
              inset: borderWidth,
              background: metallicBase 
                ? 'linear-gradient(135deg, #1a1a2e 0%, #16161d 50%, #1a1a2e 100%)'
                : 'linear-gradient(135deg, #0a0a15 0%, #151525 50%, #0a0a15 100%)',
              boxShadow: `
                inset 0 2px 4px rgba(255,255,255,0.1),
                inset 0 -2px 4px rgba(0,0,0,0.4)
              `,
            }}
          >
          {/* Enhanced holographic rainbow overlay */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(${holoAngle + mouseX * 2}deg,
                hsla(${primaryHue + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}) 0%,
                hsla(${primaryHue + 60 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}) 20%,
                hsla(${primaryHue + 120 + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}) 40%,
                hsla(${primaryHue + 180 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}) 60%,
                hsla(${primaryHue + 240 + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}) 80%,
                hsla(${primaryHue + 300 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}) 100%
              )`,
              mixBlendMode: 'overlay',
              opacity: isHovered ? 1 : 0.4,
            }}
          />
          
          {/* Prismatic light rays */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `
                linear-gradient(${mouseX * 2}deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%),
                linear-gradient(${mouseX * 2 + 60}deg, transparent 45%, rgba(255,255,255,0.08) 50%, transparent 55%),
                linear-gradient(${mouseX * 2 + 120}deg, transparent 45%, rgba(255,255,255,0.08) 50%, transparent 55%)
              `,
              opacity: isHovered ? 1 : 0,
              transition: 'opacity 0.3s',
            }}
          />

          {/* Chrome effect */}
          {chromeEffect && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(${mouseY * 1.8 + 90}deg, 
                  transparent 0%, 
                  rgba(255,255,255,0.15) 45%, 
                  rgba(255,255,255,0.4) 50%, 
                  rgba(255,255,255,0.15) 55%, 
                  transparent 100%)`,
                opacity: isHovered ? 0.9 : 0,
                transition: 'opacity 0.3s',
              }}
            />
          )}

          {/* Pattern overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: patterns[patternType],
              backgroundSize: patternType === 'grid' ? '20px 20px' : 'auto',
            }}
          />

          {/* Sparkles */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `
                radial-gradient(circle at ${mouseX + 10}% ${mouseY - 10}%, white 0%, transparent 1%),
                radial-gradient(circle at ${mouseX - 20}% ${mouseY + 15}%, white 0%, transparent 0.8%),
                radial-gradient(circle at ${mouseX + 30}% ${mouseY + 25}%, white 0%, transparent 1.2%),
                radial-gradient(circle at ${mouseX - 15}% ${mouseY - 20}%, white 0%, transparent 0.6%),
                radial-gradient(circle at ${50 + Math.sin(mouseX / 10) * 20}% ${50 + Math.cos(mouseY / 10) * 20}%, white 0%, transparent 0.8%)
              `,
              opacity: isHovered ? sparkleAmount / 100 : 0,
              transition: 'opacity 0.2s',
            }}
          />

          {/* Glare effect */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `radial-gradient(ellipse 60% 40% at ${mouseX}% ${mouseY}%, rgba(255,255,255,${glareIntensity / 300}) 0%, transparent 70%)`,
              opacity: isHovered ? 1 : 0,
            }}
          />

          {/* Content */}
          <div className="relative z-10 h-full flex flex-col p-5">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div
                className="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider"
                style={{
                  background: `linear-gradient(135deg, ${currentRarity.color}20, ${currentRarity.color}05)`,
                  border: `1px solid ${currentRarity.color}60`,
                  color: currentRarity.color,
                  boxShadow: `0 0 15px ${currentRarity.color}30, inset 0 1px 0 rgba(255,255,255,0.1)`,
                }}
              >
                ✦ {rarity}
              </div>
              <div 
                className="text-xs font-mono px-2 py-1 rounded"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                {edition}
              </div>
            </div>

            {/* Image with glass effect and inverse parallax */}
            <div 
              className="relative flex-1 rounded-xl overflow-hidden mb-4"
              style={{
                boxShadow: `
                  inset 0 0 ${glassDepth}px rgba(0,0,0,0.6),
                  0 0 0 1px rgba(255,255,255,0.1)
                `,
              }}
            >
              {/* Image layer with inverse parallax */}
              <div
                className="absolute inset-0 transition-transform duration-100 ease-out"
                style={{
                  transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.15)`,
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
                      background: `conic-gradient(from ${mouseX * 3.6}deg, 
                        hsl(${primaryHue}, 70%, 30%),
                        hsl(${primaryHue + 120}, 70%, 30%),
                        hsl(${primaryHue + 240}, 70%, 30%),
                        hsl(${primaryHue}, 70%, 30%))`,
                    }}
                  >
                    <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur animate-pulse" />
                  </div>
                )}
              </div>

              {/* Glass overlay with depth */}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `
                    linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 25%),
                    linear-gradient(0deg, rgba(0,0,0,0.3) 0%, transparent 25%),
                    radial-gradient(ellipse 100% 60% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.12) 0%, transparent 50%)
                  `,
                }}
              />

              {/* Glass edge highlight */}
              <div 
                className="absolute inset-0 pointer-events-none rounded-xl"
                style={{
                  boxShadow: `
                    inset 0 2px 0 rgba(255,255,255,0.15),
                    inset 0 -2px 0 rgba(0,0,0,0.2),
                    inset 2px 0 0 rgba(255,255,255,0.08),
                    inset -2px 0 0 rgba(0,0,0,0.1)
                  `,
                }}
              />

              {/* Image holographic overlay */}
              <div 
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(${mouseX * 2}deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%)`,
                  mixBlendMode: 'overlay',
                }}
              />

              {/* Holo sticker */}
              {holoSticker && (
                <div 
                  className="absolute top-3 right-3 w-11 h-11 rounded-full"
                  style={{
                    background: `conic-gradient(from ${mouseX * 5}deg, #ff0080, #ff8c00, #40e0d0, #8a2be2, #00ff88, #ff0080)`,
                    boxShadow: '0 0 20px rgba(255,255,255,0.4)',
                  }}
                >
                  <div className="absolute inset-[3px] rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
                    <span className="text-white text-xs font-bold">NFT</span>
                  </div>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="space-y-3">
              <div>
                <h3 
                  className="text-xl font-bold truncate"
                  style={{
                    background: `linear-gradient(90deg, white, ${currentRarity.color})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
                <p className="text-sm text-gray-400">{collection}</p>
              </div>

              {/* Attributes */}
              {attributes.length > 0 && (
                <div className="flex gap-2">
                  {attributes.slice(0, 2).map((attr, i) => (
                    <div
                      key={i}
                      className="flex-1 px-3 py-2 rounded-lg text-center"
                      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
                    >
                      <p className="text-[10px] text-gray-500 uppercase">{attr.trait}</p>
                      <p className="text-sm font-bold text-white">{attr.value}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Price */}
              <div 
                className="flex items-center justify-between p-3 rounded-xl"
                style={{
                  background: `linear-gradient(135deg, rgba(${currentRarity.color}, 0.1), rgba(255,255,255,0.02))`,
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <span className="text-sm text-gray-400">Preço Atual</span>
                <span className="text-xl font-bold" style={{ color: currentRarity.color }}>{price}</span>
              </div>
            </div>
          </div>

          {/* Inner animated rainbow border */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              padding: '2px',
              background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
                hsl(${primaryHue}, 100%, 50%),
                hsl(${primaryHue + 60}, 100%, 50%),
                hsl(${primaryHue + 120}, 100%, 50%),
                hsl(${primaryHue + 180}, 100%, 50%),
                hsl(${primaryHue + 240}, 100%, 50%),
                hsl(${primaryHue + 300}, 100%, 50%),
                hsl(${primaryHue}, 100%, 50%)
              )`,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: isHovered ? 1 : 0.5,
              transition: 'opacity 0.3s',
            }}
          />
          
          {/* Top highlight edge */}
          <div
            className="absolute top-0 left-6 right-6 h-px pointer-events-none"
            style={{
              background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)`,
            }}
          />
          </div>
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden backface-hidden"
          style={{
            background: 'linear-gradient(135deg, #0a0a15 0%, #151525 100%)',
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Holo border on back */}
          <div 
            className="absolute inset-0 rounded-2xl"
            style={{
              padding: `${borderWidth}px`,
              background: rainbowBorder,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              animation: `rainbowBorder ${rainbowSpeed}s linear infinite`,
            }}
          />

          <div className="relative h-full flex flex-col p-5">
            <div className="text-center mb-4">
              <div 
                className="inline-block px-4 py-2 rounded-lg mb-2"
                style={{
                  background: holoGradient,
                  boxShadow: '0 0 20px rgba(255,255,255,0.2)',
                }}
              >
                <span className="text-xs font-bold tracking-widest text-white">
                  CERTIFICADO DE AUTENTICIDADE
                </span>
              </div>
              <h3 
                className="text-xl font-bold"
                style={{
                  background: `linear-gradient(90deg, white, ${currentRarity.color})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {name}
              </h3>
              <p className="text-sm text-gray-400">{collection}</p>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Token ID', value: certificate.tokenId || '#00001' },
                  { label: 'Edição', value: edition },
                  { label: 'Rede', value: certificate.blockchain || 'Ethereum' },
                  { label: 'Criado', value: certificate.createdAt || '2025' },
                ].map((item, i) => (
                  <div key={i} className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <p className="text-[10px] text-gray-500 uppercase">{item.label}</p>
                    <p className="text-sm font-mono text-white">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Product slider */}
              {hasPhysicalProduct && productImages.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs text-gray-400 mb-2">Produto Incluído:</p>
                  <div className="relative h-28 rounded-lg overflow-hidden bg-white/5">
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
      </motion.div>

      <style>{`
        .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
      `}</style>
    </div>
  );
};

export default HolographicCard;