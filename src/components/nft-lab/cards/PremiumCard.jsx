import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";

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
  frameColor = "#FFD700", // Gold
  frameStyle = "ornate", // ornate, minimal, classic
  innerGlow = 60,
  metalType = "gold", // gold, silver, bronze, platinum
  embossDepth = 70,
  textureType = "leather", // leather, velvet, carbon, marble
  luxuryLevel = 80,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);

  const metalColors = {
    gold: { primary: '#FFD700', secondary: '#B8860B', highlight: '#FFF8DC', shadow: '#8B7500' },
    silver: { primary: '#C0C0C0', secondary: '#808080', highlight: '#F5F5F5', shadow: '#505050' },
    bronze: { primary: '#CD7F32', secondary: '#8B4513', highlight: '#DEB887', shadow: '#5C3317' },
    platinum: { primary: '#E5E4E2', secondary: '#A9A9A9', highlight: '#FFFFFF', shadow: '#696969' },
  };

  const textures = {
    leather: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 100 100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\' opacity=\'0.08\'/%3E%3C/svg%3E")',
    velvet: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.05) 100%)',
    carbon: `repeating-linear-gradient(
      45deg,
      rgba(0,0,0,0.1) 0px,
      rgba(0,0,0,0.1) 1px,
      transparent 1px,
      transparent 3px
    )`,
    marble: `radial-gradient(ellipse at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.05) 0%, transparent 60%)`,
  };

  const currentMetal = metalColors[metalType];

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -15);
    setRotateY((x - 0.5) * 15);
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
      {/* Luxury glow */}
      <div
        className="absolute -inset-8 rounded-3xl blur-3xl transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, 
            ${currentMetal.primary}40, 
            ${currentMetal.secondary}20, 
            transparent 70%)`,
          opacity: isHovered ? luxuryLevel / 100 : 0.2,
        }}
      />

      {/* Card */}
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Outer frame */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: `linear-gradient(
              ${135 + mouseX * 0.5}deg,
              ${currentMetal.highlight} 0%,
              ${currentMetal.primary} 20%,
              ${currentMetal.secondary} 40%,
              ${currentMetal.primary} 60%,
              ${currentMetal.highlight} 80%,
              ${currentMetal.primary} 100%
            )`,
            padding: '8px',
            boxShadow: `
              0 0 0 1px ${currentMetal.shadow}80,
              0 4px 20px ${currentMetal.shadow}60,
              inset 0 1px 2px ${currentMetal.highlight}80,
              inset 0 -1px 2px ${currentMetal.shadow}60
            `,
          }}
        >
          {/* Frame emboss lines */}
          {frameStyle === 'ornate' && (
            <>
              <div 
                className="absolute inset-3 rounded-xl pointer-events-none"
                style={{
                  border: `1px solid ${currentMetal.highlight}40`,
                  boxShadow: `inset 0 0 0 1px ${currentMetal.shadow}30`,
                }}
              />
              <div 
                className="absolute top-1 left-1/2 -translate-x-1/2 w-20 h-1"
                style={{
                  background: `linear-gradient(90deg, transparent, ${currentMetal.highlight}60, transparent)`,
                }}
              />
              <div 
                className="absolute bottom-1 left-1/2 -translate-x-1/2 w-20 h-1"
                style={{
                  background: `linear-gradient(90deg, transparent, ${currentMetal.highlight}60, transparent)`,
                }}
              />
            </>
          )}

          {/* Inner card */}
          <div
            className="relative w-full h-full rounded-xl overflow-hidden"
            style={{
              background: `linear-gradient(150deg, #0c0c14 0%, #0a0a12 50%, #080810 100%)`,
              boxShadow: `
                inset 0 2px 10px rgba(0,0,0,0.8),
                inset 0 0 ${innerGlow}px ${currentMetal.primary}10
              `,
            }}
          >
            {/* Texture overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: textures[textureType] }}
            />

            {/* Light reflection */}
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-200"
              style={{
                background: `radial-gradient(
                  ellipse 50% 30% at ${mouseX}% ${mouseY}%,
                  rgba(255,255,255,0.08) 0%,
                  transparent 70%
                )`,
                opacity: isHovered ? 1 : 0,
              }}
            />

            {/* Content */}
            <div className="relative z-10 h-full flex flex-col p-5">
              {/* Premium badge */}
              <div className="flex items-center justify-between mb-4">
                <div
                  className="flex items-center gap-2 px-3 py-1.5 rounded"
                  style={{
                    background: `linear-gradient(135deg, ${currentMetal.primary}30, ${currentMetal.secondary}20)`,
                    border: `1px solid ${currentMetal.primary}50`,
                    boxShadow: `0 0 15px ${currentMetal.primary}20`,
                  }}
                >
                  <span style={{ color: currentMetal.primary }}>♛</span>
                  <span 
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: currentMetal.primary }}
                  >
                    Premium
                  </span>
                </div>
                <span 
                  className="text-sm font-mono"
                  style={{ color: currentMetal.primary }}
                >
                  {edition}
                </span>
              </div>

              {/* Image */}
              <div 
                className="relative flex-1 rounded-lg overflow-hidden mb-4"
                style={{
                  border: `2px solid ${currentMetal.secondary}40`,
                  boxShadow: `
                    inset 0 0 30px rgba(0,0,0,0.6),
                    0 0 20px ${currentMetal.primary}15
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
                      background: `radial-gradient(circle at 50% 50%, 
                        ${currentMetal.secondary}30, 
                        transparent 70%)`,
                    }}
                  >
                    <div 
                      className="text-6xl"
                      style={{ 
                        color: currentMetal.primary,
                        textShadow: `0 0 30px ${currentMetal.primary}60`,
                      }}
                    >
                      ♛
                    </div>
                  </div>
                )}

                {/* Image vignette */}
                <div 
                  className="absolute inset-0"
                  style={{
                    background: 'radial-gradient(circle at 50% 50%, transparent 50%, rgba(0,0,0,0.4) 100%)',
                  }}
                />

                {/* Holo seal */}
                {holoSticker && (
                  <div 
                    className="absolute bottom-3 right-3"
                    style={{
                      width: '50px',
                      height: '50px',
                      background: `conic-gradient(from ${mouseX * 3.6}deg, 
                        ${currentMetal.primary}, 
                        ${currentMetal.highlight}, 
                        ${currentMetal.secondary}, 
                        ${currentMetal.primary})`,
                      borderRadius: '50%',
                      boxShadow: `0 0 20px ${currentMetal.primary}60`,
                    }}
                  >
                    <div 
                      className="absolute inset-1 rounded-full flex items-center justify-center"
                      style={{ 
                        background: '#0a0a12',
                        border: `1px solid ${currentMetal.primary}60`,
                      }}
                    >
                      <span 
                        className="text-xs font-bold"
                        style={{ color: currentMetal.primary }}
                      >
                        VIP
                      </span>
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
                        style={{
                          background: `${currentMetal.primary}08`,
                          border: `1px solid ${currentMetal.primary}20`,
                        }}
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
                    background: `linear-gradient(135deg, ${currentMetal.primary}15, ${currentMetal.secondary}10)`,
                    border: `1px solid ${currentMetal.primary}30`,
                    boxShadow: `inset 0 1px 0 ${currentMetal.highlight}20`,
                  }}
                >
                  <div>
                    <p className="text-xs text-gray-500">Valor Exclusivo</p>
                    <p 
                      className="text-2xl font-bold"
                      style={{ color: currentMetal.primary }}
                    >
                      {price}
                    </p>
                  </div>
                  <div 
                    className="text-3xl"
                    style={{ color: currentMetal.primary }}
                  >
                    ◆
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Corner ornaments for ornate style */}
        {frameStyle === 'ornate' && (
          <>
            {['top-1 left-1', 'top-1 right-1', 'bottom-1 left-1', 'bottom-1 right-1'].map((pos, i) => (
              <div
                key={i}
                className={`absolute ${pos} w-4 h-4`}
                style={{
                  background: `radial-gradient(circle, ${currentMetal.highlight} 0%, ${currentMetal.primary} 50%, transparent 70%)`,
                }}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default PremiumCard;