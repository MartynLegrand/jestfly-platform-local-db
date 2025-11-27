import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";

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
  patternType = "waves", // waves, grid, diagonal, circles
  borderWidth = 3,
  chromeEffect = true,
  primaryHue = 280,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);

  const rarityConfig = {
    Common: { color: '#9CA3AF', border: '#4B5563' },
    Uncommon: { color: '#34D399', border: '#059669' },
    Rare: { color: '#60A5FA', border: '#2563EB' },
    Epic: { color: '#A78BFA', border: '#7C3AED' },
    Legendary: { color: '#FBBF24', border: '#D97706' },
  };

  const currentRarity = rarityConfig[rarity] || rarityConfig.Common;

  const patterns = {
    waves: `repeating-linear-gradient(
      ${mouseX * 1.8}deg,
      transparent 0px,
      rgba(255,255,255,0.03) 2px,
      transparent 4px
    )`,
    grid: `
      linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
    `,
    diagonal: `repeating-linear-gradient(
      45deg,
      transparent 0px,
      rgba(255,255,255,0.02) 1px,
      transparent 2px,
      transparent 8px
    )`,
    circles: `radial-gradient(circle at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.05) 0%, transparent 50%)`,
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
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

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{ perspective: '1500px' }}
    >
      {/* Rainbow outer glow */}
      <div
        className="absolute -inset-6 rounded-3xl blur-3xl transition-opacity duration-500"
        style={{
          background: `conic-gradient(from ${mouseX * 3.6}deg at 50% 50%,
            hsl(${primaryHue}, 100%, 60%),
            hsl(${primaryHue + 60}, 100%, 60%),
            hsl(${primaryHue + 120}, 100%, 60%),
            hsl(${primaryHue + 180}, 100%, 60%),
            hsl(${primaryHue + 240}, 100%, 60%),
            hsl(${primaryHue + 300}, 100%, 60%),
            hsl(${primaryHue}, 100%, 60%)
          )`,
          opacity: isHovered ? holoIntensity / 200 : 0.1,
        }}
      />

      {/* Card container */}
      <div
        className="relative w-full h-full transition-transform duration-150 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Main card */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #0a0a15 0%, #151525 50%, #0a0a15 100%)',
            border: `${borderWidth}px solid transparent`,
            backgroundClip: 'padding-box',
          }}
        >
          {/* Holographic rainbow overlay */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `
                linear-gradient(
                  ${mouseX * 3.6}deg,
                  hsla(${primaryHue + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}),
                  hsla(${primaryHue + 60 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}),
                  hsla(${primaryHue + 120 + mouseX * 2}, 100%, 50%, ${holoIntensity / 200}),
                  hsla(${primaryHue + 180 + mouseX * 2}, 100%, 50%, ${holoIntensity / 250}),
                  hsla(${primaryHue + 240 + mouseX * 2}, 100%, 50%, ${holoIntensity / 200})
                )
              `,
              mixBlendMode: 'overlay',
              opacity: isHovered ? 1 : 0.3,
            }}
          />

          {/* Chrome/metallic effect */}
          {chromeEffect && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(
                  ${mouseY * 1.8 + 90}deg,
                  transparent 0%,
                  rgba(255,255,255,0.1) 45%,
                  rgba(255,255,255,0.3) 50%,
                  rgba(255,255,255,0.1) 55%,
                  transparent 100%
                )`,
                opacity: isHovered ? 0.8 : 0,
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
                radial-gradient(circle at ${mouseX - 15}% ${mouseY - 20}%, white 0%, transparent 0.6%)
              `,
              opacity: isHovered ? sparkleAmount / 100 : 0,
              transition: 'opacity 0.2s',
            }}
          />

          {/* Glare effect */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `radial-gradient(
                ellipse 60% 40% at ${mouseX}% ${mouseY}%,
                rgba(255,255,255,${glareIntensity / 300}) 0%,
                transparent 70%
              )`,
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
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#888',
                }}
              >
                {edition}
              </div>
            </div>

            {/* Image */}
            <div 
              className="relative flex-1 rounded-xl overflow-hidden mb-4"
              style={{
                boxShadow: `
                  inset 0 0 30px rgba(0,0,0,0.5),
                  0 0 0 1px rgba(255,255,255,0.1)
                `,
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
                      hsl(${primaryHue}, 70%, 30%)
                    )`,
                  }}
                >
                  <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur animate-pulse" />
                </div>
              )}

              {/* Image holographic overlay */}
              <div 
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(
                    ${mouseX * 2}deg,
                    transparent 30%,
                    rgba(255,255,255,0.1) 50%,
                    transparent 70%
                  )`,
                  mixBlendMode: 'overlay',
                }}
              />

              {/* Holo sticker */}
              {holoSticker && (
                <div 
                  className="absolute top-3 right-3 w-11 h-11 rounded-full"
                  style={{
                    background: `conic-gradient(from ${mouseX * 5}deg, 
                      #ff0080, #ff8c00, #40e0d0, #8a2be2, #00ff88, #ff0080)`,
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
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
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
                  background: `linear-gradient(135deg, 
                    rgba(${currentRarity.color}, 0.1), 
                    rgba(255,255,255,0.02))`,
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <span className="text-sm text-gray-400">Preço Atual</span>
                <span 
                  className="text-xl font-bold"
                  style={{ color: currentRarity.color }}
                >
                  {price}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Animated rainbow border */}
        <div
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            padding: `${borderWidth}px`,
            background: `conic-gradient(from ${mouseX * 3.6}deg at 50% 50%,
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
            animation: `rainbowBorder ${rainbowSpeed}s linear infinite`,
            opacity: isHovered ? 1 : 0.6,
            transition: 'opacity 0.3s',
          }}
        />
      </div>

      <style>{`
        @keyframes rainbowBorder {
          0% { filter: hue-rotate(0deg); }
          100% { filter: hue-rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default HolographicCard;