import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";

const BasicCard = ({
  name = "Cosmic Explorer #4721",
  collection = "Space Odyssey",
  rarity = "Legendary",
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
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glowX, setGlowX] = useState(50);
  const [glowY, setGlowY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);

  const rarityConfig = {
    Common: { color: '#6B7280', glow: 'rgba(107,114,128,0.4)' },
    Uncommon: { color: '#10B981', glow: 'rgba(16,185,129,0.4)' },
    Rare: { color: '#3B82F6', glow: 'rgba(59,130,246,0.5)' },
    Epic: { color: '#8B5CF6', glow: 'rgba(139,92,246,0.5)' },
    Legendary: { color: '#F59E0B', glow: 'rgba(245,158,11,0.6)' },
  };

  const currentRarity = rarityConfig[rarity] || rarityConfig.Common;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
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

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{
        perspective: '1500px',
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Outer glow */}
      <div
        className="absolute -inset-4 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{
          background: `radial-gradient(circle at ${glowX}% ${glowY}%, ${currentRarity.glow}, transparent 70%)`,
          opacity: isHovered ? shadowIntensity / 100 : 0,
        }}
      />

      {/* Main card */}
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: 'preserve-3d',
          borderRadius: `${borderRadius}px`,
        }}
      >
        {/* Card base with glass effect */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            borderRadius: `${borderRadius}px`,
            background: `linear-gradient(${gradientAngle}deg, 
              rgba(15,15,25,0.95) 0%, 
              rgba(25,25,40,0.9) 50%, 
              rgba(15,15,25,0.95) 100%)`,
            backdropFilter: `blur(${glassIntensity / 5}px)`,
            boxShadow: `
              0 0 0 1px rgba(255,255,255,0.1),
              0 0 ${borderGlow / 3}px ${currentRarity.glow},
              inset 0 1px 0 rgba(255,255,255,0.1),
              0 25px 50px -12px rgba(0,0,0,0.5)
            `,
          }}
        >
          {/* Animated border reflection */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              borderRadius: `${borderRadius}px`,
              background: `
                linear-gradient(90deg, transparent, rgba(255,255,255,0.03), transparent) border-box
              `,
              animation: `borderShine ${reflectionSpeed}s linear infinite`,
            }}
          />

          {/* Top light reflection */}
          <div
            className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
            style={{
              background: `linear-gradient(180deg, 
                rgba(255,255,255,${glassIntensity / 500}) 0%, 
                transparent 100%)`,
              borderRadius: `${borderRadius}px ${borderRadius}px 0 0`,
            }}
          />

          {/* Moving light reflection */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(
                ellipse 80% 50% at ${glowX}% ${glowY}%, 
                rgba(255,255,255,0.15) 0%, 
                transparent 60%
              )`,
              opacity: isHovered ? 1 : 0,
            }}
          />

          {/* Content */}
          <div className="relative z-10 h-full flex flex-col p-5">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div
                className="px-3 py-1.5 rounded-full text-xs font-bold tracking-wide"
                style={{
                  background: `linear-gradient(135deg, ${currentRarity.color}30, ${currentRarity.color}10)`,
                  border: `1px solid ${currentRarity.color}50`,
                  color: currentRarity.color,
                  boxShadow: `0 0 20px ${currentRarity.color}30`,
                }}
              >
                {rarity}
              </div>
              <span className="text-xs text-gray-400 font-medium">{edition}</span>
            </div>

            {/* Image area */}
            <div 
              className="relative flex-1 rounded-xl overflow-hidden mb-4"
              style={{
                background: 'linear-gradient(135deg, rgba(30,30,50,0.8), rgba(20,20,35,0.9))',
                boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
              }}
            >
              {videoUrl ? (
                <video
                  src={videoUrl}
                  className="w-full h-full object-cover"
                  autoPlay
                  loop
                  muted
                  playsInline
                />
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

              {/* Image overlay shine */}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(135deg, 
                    rgba(255,255,255,0.1) 0%, 
                    transparent 50%, 
                    rgba(0,0,0,0.2) 100%)`,
                }}
              />

              {/* Holo sticker */}
              {holoSticker && (
                <div 
                  className="absolute top-3 right-3 w-10 h-10 rounded-full"
                  style={{
                    background: `conic-gradient(from ${glowX * 3.6}deg, 
                      #ff0080, #ff8c00, #40e0d0, #8a2be2, #ff0080)`,
                    boxShadow: '0 0 15px rgba(255,255,255,0.3)',
                    animation: 'holoSpin 3s linear infinite',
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
        </div>

        {/* Animated border */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius: `${borderRadius}px`,
            padding: '1px',
            background: `linear-gradient(${gradientAngle + glowX}deg, 
              ${primaryColor}80, 
              transparent 40%, 
              transparent 60%, 
              ${secondaryColor}80)`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            opacity: isHovered ? 1 : 0.5,
            transition: 'opacity 0.3s',
          }}
        />
      </div>

      <style>{`
        @keyframes holoSpin {
          from { filter: hue-rotate(0deg); }
          to { filter: hue-rotate(360deg); }
        }
        @keyframes borderShine {
          0% { transform: translateX(-100%) rotate(45deg); }
          100% { transform: translateX(200%) rotate(45deg); }
        }
      `}</style>
    </div>
  );
};

export default BasicCard;