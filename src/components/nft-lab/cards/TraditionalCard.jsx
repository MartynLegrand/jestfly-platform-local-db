import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";

/**
 * TraditionalCard - Card estilo baralho clássico com naipes
 */
const TraditionalCard = ({
  name = "Cosmic Explorer #4721",
  collection = "Space Odyssey Collection",
  rarity = "Legendary",
  price = "2.5 ETH",
  suit = "spades",
  number = "A",
  imageUrl = "",
  videoUrl = "",
  holoSticker = true,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glareX, setGlareX] = useState(50);
  const [glareY, setGlareY] = useState(50);

  const suitSymbols = {
    spades: '♠',
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
  };

  const suitColors = {
    spades: 'text-white',
    hearts: 'text-red-500',
    diamonds: 'text-red-500',
    clubs: 'text-white',
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;

    setRotateY((mouseX / rect.width) * 20);
    setRotateX(-(mouseY / rect.height) * 20);
    setGlareX(((e.clientX - rect.left) / rect.width) * 100);
    setGlareY(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlareX(50);
    setGlareY(50);
  };

  return (
    <div
      ref={cardRef}
      className="w-[340px] h-[500px] cursor-pointer"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '1000px' }}
    >
      <div
        className="w-full h-full transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(15px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Sombra */}
        <div className="absolute inset-0 rounded-2xl bg-black blur-lg opacity-70" style={{ transform: 'translateZ(-15px)' }} />

        {/* Card Principal */}
        <div className="relative w-full h-full backdrop-blur-2xl bg-gradient-to-br from-white/15 via-white/10 to-white/5 border-2 border-white/30 rounded-2xl overflow-hidden shadow-2xl">
          
          {/* Camada de vidro interna */}
          <div className="absolute inset-[2px] rounded-xl bg-gradient-to-br from-white/10 to-transparent border border-white/20" />

          {/* Selo holográfico */}
          {holoSticker && (
            <div className="absolute top-4 right-4 z-20">
              <div className="relative w-16 h-16">
                <div
                  className="absolute inset-0 rounded-full transition-transform duration-300"
                  style={{
                    background: `conic-gradient(from ${glareX * 3.6}deg,
                      #ff0080, #ff8c00, #40e0d0, #ff0080, #00ff00,
                      #ff1493, #00bfff, #ffd700, #ff69b4, #ff0080)`,
                    transform: `rotate(${glareX}deg)`,
                  }}
                />
                <div className="absolute inset-[2px] rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center border border-white/30">
                  <span className={cn('text-3xl', suitColors[suit])}>{suitSymbols[suit]}</span>
                </div>
              </div>
            </div>
          )}

          {/* Card Corner Numbers - Top Left */}
          <div className="absolute top-4 left-4 flex flex-col items-center gap-1 backdrop-blur-xl bg-white/15 p-3 rounded-xl border border-white/30 shadow-lg">
            <span className={cn('text-3xl font-bold drop-shadow-lg', suitColors[suit])}>{number}</span>
            <span className={cn('text-4xl leading-none drop-shadow-lg', suitColors[suit])}>{suitSymbols[suit]}</span>
          </div>

          {/* Card Corner Numbers - Bottom Right (rotated) */}
          <div className="absolute bottom-4 right-4 flex flex-col items-center gap-1 rotate-180 backdrop-blur-xl bg-white/15 p-3 rounded-xl border border-white/30 shadow-lg">
            <span className={cn('text-3xl font-bold drop-shadow-lg', suitColors[suit])}>{number}</span>
            <span className={cn('text-4xl leading-none drop-shadow-lg', suitColors[suit])}>{suitSymbols[suit]}</span>
          </div>

          {/* Center Media */}
          <div className="absolute inset-0 flex items-center justify-center p-16">
            <div className="relative w-full h-full rounded-xl overflow-hidden border-2 border-white/40 backdrop-blur-sm bg-white/10 shadow-inner">
              {videoUrl ? (
                <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
              ) : imageUrl ? (
                <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-white/15 to-transparent flex items-center justify-center">
                  <span className={cn('text-9xl drop-shadow-2xl', suitColors[suit])}>{suitSymbols[suit]}</span>
                </div>
              )}
            </div>
          </div>

          {/* Card Info Bar */}
          <div className="absolute bottom-0 left-0 right-0 bg-black/50 backdrop-blur-xl p-4 border-t border-white/30">
            <h3 className="text-lg font-bold text-white drop-shadow-lg truncate">{name}</h3>
            <div className="flex items-center justify-between mt-1">
              <span className="text-sm text-white/90">{collection}</span>
              <span className="text-sm font-bold text-yellow-300 drop-shadow-lg">{price}</span>
            </div>
          </div>

          {/* Rarity Badge */}
          <div className="absolute top-4 right-24 px-3 py-1.5 bg-purple-500/30 backdrop-blur-xl rounded-full border border-purple-400/50 shadow-lg">
            <span className="text-xs font-bold text-purple-200">{rarity}</span>
          </div>

          {/* Glare Effect */}
          <div
            className="absolute inset-0 pointer-events-none opacity-40 transition-opacity duration-300 mix-blend-overlay"
            style={{
              background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.6) 0%, transparent 50%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default TraditionalCard;