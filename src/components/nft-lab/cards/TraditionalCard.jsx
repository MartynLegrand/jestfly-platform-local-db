import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";

const TraditionalCard = ({
  name = "Ace of Spades",
  collection = "Royal Deck",
  rarity = "Rare",
  price = "1.5 ETH",
  imageUrl = "",
  videoUrl = "",
  edition = "1/52",
  attributes = [],
  holoSticker = true,
  suit = "spades", // spades, hearts, diamonds, clubs
  number = "A",
  // Advanced controls
  cardStock = "linen", // linen, plastic, vintage, foil
  cornerStyle = "classic", // classic, rounded, square
  suitSize = 60,
  borderWidth = 12,
  patternDensity = 50,
  backDesign = "geometric", // geometric, floral, minimal
  edgeWear = 0,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);

  const suitConfig = {
    spades: { symbol: '♠', color: '#1a1a2e', accent: '#2d2d44' },
    hearts: { symbol: '♥', color: '#dc2626', accent: '#ef4444' },
    diamonds: { symbol: '♦', color: '#dc2626', accent: '#ef4444' },
    clubs: { symbol: '♣', color: '#1a1a2e', accent: '#2d2d44' },
  };

  const stockStyles = {
    linen: 'linear-gradient(180deg, #fefefe 0%, #f5f5f0 100%)',
    plastic: 'linear-gradient(135deg, #ffffff 0%, #f0f0f5 50%, #ffffff 100%)',
    vintage: 'linear-gradient(180deg, #f5f0e6 0%, #ebe5d5 100%)',
    foil: `linear-gradient(${135 + mouseX * 0.5}deg, #ffffff 0%, #e8e8f0 25%, #ffffff 50%, #e8e8f0 75%, #ffffff 100%)`,
  };

  const currentSuit = suitConfig[suit];
  const borderRadius = cornerStyle === 'rounded' ? 24 : cornerStyle === 'square' ? 8 : 16;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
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

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{ perspective: '1500px' }}
    >
      {/* Soft shadow */}
      <div
        className="absolute inset-4 rounded-2xl blur-2xl transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, 
            rgba(0,0,0,0.4), 
            rgba(0,0,0,0.2) 70%)`,
          opacity: isHovered ? 0.8 : 0.4,
          transform: `translateY(${isHovered ? 15 : 10}px)`,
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
        {/* Card base */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            borderRadius: `${borderRadius}px`,
            background: stockStyles[cardStock],
            boxShadow: `
              0 0 0 1px rgba(0,0,0,0.1),
              0 2px 4px rgba(0,0,0,0.1),
              0 8px 16px rgba(0,0,0,0.1),
              inset 0 0 0 ${borderWidth}px #fff,
              inset 0 0 0 ${borderWidth + 1}px rgba(0,0,0,0.05)
            `,
          }}
        >
          {/* Card texture */}
          <div
            className="absolute inset-0 pointer-events-none opacity-30"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${patternDensity / 100}' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Edge wear effect */}
          {edgeWear > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `
                  radial-gradient(ellipse at 0% 0%, rgba(139,119,101,${edgeWear / 200}) 0%, transparent 20%),
                  radial-gradient(ellipse at 100% 0%, rgba(139,119,101,${edgeWear / 200}) 0%, transparent 20%),
                  radial-gradient(ellipse at 0% 100%, rgba(139,119,101,${edgeWear / 200}) 0%, transparent 20%),
                  radial-gradient(ellipse at 100% 100%, rgba(139,119,101,${edgeWear / 200}) 0%, transparent 20%)
                `,
                borderRadius: `${borderRadius}px`,
              }}
            />
          )}

          {/* Glare effect */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `linear-gradient(
                ${mouseX * 1.8 + 90}deg,
                transparent 0%,
                rgba(255,255,255,0.4) 45%,
                rgba(255,255,255,0.8) 50%,
                rgba(255,255,255,0.4) 55%,
                transparent 100%
              )`,
              opacity: isHovered ? 0.3 : 0,
            }}
          />

          {/* Content */}
          <div 
            className="relative h-full flex flex-col p-5"
            style={{ margin: `${borderWidth}px` }}
          >
            {/* Top left corner */}
            <div className="absolute top-2 left-3 text-center">
              <div 
                className="text-2xl font-bold leading-none"
                style={{ color: currentSuit.color }}
              >
                {number}
              </div>
              <div 
                className="text-xl leading-none mt-0.5"
                style={{ color: currentSuit.color }}
              >
                {currentSuit.symbol}
              </div>
            </div>

            {/* Top right corner (inverted) */}
            <div className="absolute top-2 right-3 text-center rotate-180">
              <div 
                className="text-2xl font-bold leading-none"
                style={{ color: currentSuit.color }}
              >
                {number}
              </div>
              <div 
                className="text-xl leading-none mt-0.5"
                style={{ color: currentSuit.color }}
              >
                {currentSuit.symbol}
              </div>
            </div>

            {/* Center content */}
            <div className="flex-1 flex items-center justify-center py-12">
              {videoUrl || imageUrl ? (
                <div 
                  className="w-full h-full rounded-lg overflow-hidden"
                  style={{
                    boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.1)',
                  }}
                >
                  {videoUrl ? (
                    <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                  ) : (
                    <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                  )}
                </div>
              ) : (
                <div 
                  className="relative"
                  style={{ 
                    fontSize: `${suitSize * 1.5}px`,
                    color: currentSuit.color,
                    textShadow: `0 4px 20px ${currentSuit.color}30`,
                  }}
                >
                  {currentSuit.symbol}
                  
                  {/* Decorative pattern around suit */}
                  <div 
                    className="absolute inset-0 flex items-center justify-center opacity-10"
                    style={{ fontSize: `${suitSize * 3}px` }}
                  >
                    {currentSuit.symbol}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom left corner */}
            <div className="absolute bottom-2 left-3 text-center rotate-180">
              <div 
                className="text-2xl font-bold leading-none"
                style={{ color: currentSuit.color }}
              >
                {number}
              </div>
              <div 
                className="text-xl leading-none mt-0.5"
                style={{ color: currentSuit.color }}
              >
                {currentSuit.symbol}
              </div>
            </div>

            {/* Bottom right corner */}
            <div className="absolute bottom-2 right-3 text-center">
              <div 
                className="text-2xl font-bold leading-none"
                style={{ color: currentSuit.color }}
              >
                {number}
              </div>
              <div 
                className="text-xl leading-none mt-0.5"
                style={{ color: currentSuit.color }}
              >
                {currentSuit.symbol}
              </div>
            </div>

            {/* Info overlay at bottom */}
            <div 
              className="absolute bottom-0 left-0 right-0 p-4"
              style={{
                background: 'linear-gradient(0deg, rgba(255,255,255,0.95) 0%, transparent 100%)',
                margin: `${borderWidth}px`,
                marginBottom: 0,
                borderRadius: `0 0 ${borderRadius - borderWidth}px ${borderRadius - borderWidth}px`,
              }}
            >
              <div className="flex items-end justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-800 truncate">{name}</h3>
                  <p className="text-xs text-gray-500">{collection}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">{edition}</p>
                  <p 
                    className="text-sm font-bold"
                    style={{ color: currentSuit.color }}
                  >
                    {price}
                  </p>
                </div>
              </div>
            </div>

            {/* Holo sticker */}
            {holoSticker && (
              <div 
                className="absolute top-16 right-4"
                style={{
                  width: '36px',
                  height: '36px',
                  background: `conic-gradient(from ${mouseX * 3.6}deg, 
                    #ff6b6b, #feca57, #48dbfb, #ff9ff3, #54a0ff, #ff6b6b)`,
                  borderRadius: '50%',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
                }}
              >
                <div 
                  className="absolute inset-1 rounded-full flex items-center justify-center"
                  style={{ background: 'white' }}
                >
                  <span className="text-[8px] font-bold text-gray-600">AUTH</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TraditionalCard;