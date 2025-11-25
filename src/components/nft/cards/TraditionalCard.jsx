import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";

const suitSymbols = {
  spades: "♠",
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣"
};

const suitColors = {
  spades: "#1a1a2e",
  hearts: "#dc2626",
  diamonds: "#dc2626",
  clubs: "#1a1a2e"
};

export default function TraditionalCard({
  name = "Card Name",
  collection = "Collection",
  rarity = "rare",
  price = "100",
  currency = "JC",
  suit = "spades",
  cardNumber = "A",
  edition = "1",
  totalEditions = "100",
  imageUrl,
  artistName,
  className
}) {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [shineX, setShineX] = useState(50);
  const [shineY, setShineY] = useState(50);

  const suitSymbol = suitSymbols[suit] || "♠";
  const suitColor = suitColors[suit] || "#1a1a2e";

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setShineX((x / rect.width) * 100);
    setShineY((y / rect.height) * 100);
    setRotateX(((centerY - y) / centerY) * 10);
    setRotateY(((x - centerX) / centerX) * 10);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setShineX(50);
    setShineY(50);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn("relative w-[300px] h-[420px] cursor-pointer", className)}
      style={{ perspective: "1000px" }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(30px)`,
          transformStyle: "preserve-3d"
        }}
      >
        {/* Shadow */}
        <div
          className="absolute inset-0 rounded-xl"
          style={{
            background: "#0a0a0a",
            transform: "translateZ(-20px)",
            boxShadow: "0 25px 60px rgba(0,0,0,0.6)"
          }}
        />

        {/* Main card - traditional playing card style */}
        <div className="relative w-full h-full rounded-xl overflow-hidden bg-gradient-to-br from-gray-100 to-white border-4 border-gray-200 shadow-xl">
          
          {/* Classic pattern border */}
          <div className="absolute inset-2 rounded-lg border-2 border-gray-300/50" />

          {/* Top left corner */}
          <div className="absolute top-4 left-4 flex flex-col items-center">
            <span className="text-2xl font-bold" style={{ color: suitColor }}>{cardNumber}</span>
            <span className="text-xl" style={{ color: suitColor }}>{suitSymbol}</span>
          </div>

          {/* Bottom right corner (inverted) */}
          <div className="absolute bottom-4 right-4 flex flex-col items-center rotate-180">
            <span className="text-2xl font-bold" style={{ color: suitColor }}>{cardNumber}</span>
            <span className="text-xl" style={{ color: suitColor }}>{suitSymbol}</span>
          </div>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center p-12">
            
            {/* Center image area */}
            <div className="w-40 h-48 rounded-lg overflow-hidden border-2 border-gray-300 shadow-inner bg-gradient-to-br from-gray-50 to-gray-100 relative mb-3">
              {imageUrl ? (
                <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-8xl" style={{ color: suitColor }}>{suitSymbol}</span>
                </div>
              )}

              {/* Shine overlay */}
              <div
                className="absolute inset-0 opacity-30 mix-blend-overlay"
                style={{
                  background: `radial-gradient(circle at ${shineX}% ${shineY}%, rgba(255,255,255,0.9) 0%, transparent 60%)`
                }}
              />
            </div>

            {/* Name and collection */}
            <h3 className="text-lg font-bold text-gray-800 text-center leading-tight">{name}</h3>
            <p className="text-xs text-gray-500 mt-1">{collection}</p>
            {artistName && <p className="text-xs text-gray-400">by {artistName}</p>}
          </div>

          {/* Bottom info bar */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-gray-200 to-transparent p-4 pt-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span 
                  className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                  style={{ 
                    backgroundColor: `${suitColor}20`,
                    color: suitColor
                  }}
                >
                  {rarity}
                </span>
                <span className="text-xs text-gray-500 font-mono">#{edition}/{totalEditions}</span>
              </div>
              <span className="font-bold text-gray-800">{price} {currency}</span>
            </div>
          </div>

          {/* Holographic shine effect */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              background: `linear-gradient(${shineX * 3.6}deg, transparent 30%, rgba(255,255,255,0.8) 50%, transparent 70%)`
            }}
          />
        </div>
      </div>
    </div>
  );
}