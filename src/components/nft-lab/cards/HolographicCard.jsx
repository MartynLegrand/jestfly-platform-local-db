import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Shield } from 'lucide-react';

/**
 * HolographicCard - Card NFT com efeitos holográficos vibrantes arco-íris
 */
const HolographicCard = ({
  name = "Cosmic Explorer #4721",
  collection = "Space Odyssey Collection",
  rarity = "Legendary",
  price = "2.5 ETH",
  attributes = [],
  imageUrl = "",
  videoUrl = "",
  edition = "1/100",
  holoSticker = true,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [holoX, setHoloX] = useState(50);
  const [holoY, setHoloY] = useState(50);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = e.clientX - centerX;
    const mouseY = e.clientY - centerY;

    setRotateY((mouseX / rect.width) * 20);
    setRotateX(-(mouseY / rect.height) * 20);
    setHoloX(((e.clientX - rect.left) / rect.width) * 100);
    setHoloY(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setHoloX(50);
    setHoloY(50);
  };

  return (
    <div
      ref={cardRef}
      className="w-[350px] h-[500px] cursor-pointer"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '1000px' }}
    >
      <div
        className="w-full h-full transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(50px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Profundidade */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
            transform: 'translateZ(-20px)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }}
        />

        {/* Card Principal */}
        <div className="relative w-full h-full rounded-2xl overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-slate-900/70 via-slate-800/60 to-slate-900/70 border-2 border-white/30 shadow-2xl">
          
          {/* Rainbow Holographic Overlay */}
          <div
            className="absolute inset-0 opacity-80 mix-blend-color-dodge pointer-events-none transition-opacity duration-300"
            style={{
              background: `linear-gradient(${holoX * 3.6}deg,
                rgba(255, 0, 128, 0.9) 0%,
                rgba(255, 140, 0, 0.9) 10%,
                rgba(64, 224, 208, 0.9) 20%,
                rgba(147, 112, 219, 0.9) 30%,
                rgba(0, 255, 0, 0.9) 40%,
                rgba(255, 20, 147, 0.9) 50%,
                rgba(0, 191, 255, 0.9) 60%,
                rgba(255, 215, 0, 0.9) 70%,
                rgba(255, 105, 180, 0.9) 80%,
                rgba(0, 255, 0, 0.9) 90%,
                rgba(255, 0, 128, 0.9) 100%)`,
            }}
          />

          {/* Inner Content Container */}
          <div className="absolute inset-[3px] backdrop-blur-xl bg-white/10 rounded-xl border border-white/30">
            
            {/* Selo Holo Rotativo */}
            {holoSticker && (
              <div className="absolute top-4 right-4 w-16 h-16 rounded-full z-20">
                <div className="relative w-full h-full">
                  <div
                    className="absolute inset-0 rounded-full transition-transform duration-300"
                    style={{
                      background: `conic-gradient(from ${holoX * 3.6}deg,
                        #ff0080, #ff8c00, #40e0d0, #ff0080, #00ff00,
                        #ff1493, #00bfff, #ffd700, #ff69b4, #ff0080)`,
                      transform: `rotate(${holoX}deg)`,
                    }}
                  />
                  <div className="absolute inset-[3px] rounded-full bg-black/70 backdrop-blur-md flex items-center justify-center border-2 border-white/50">
                    <Shield className="h-8 w-8 text-white drop-shadow-[0_0_12px_rgba(255,255,255,1)]" />
                  </div>
                </div>
              </div>
            )}

            {/* Conteúdo */}
            <div className="absolute inset-0 p-6 flex flex-col">
              {/* Área da Imagem */}
              <div className="h-[240px] rounded-xl overflow-hidden border-2 border-white/40 bg-black/60 backdrop-blur-sm relative shadow-inner mb-4">
                {videoUrl ? (
                  <video
                    src={videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-900/40 to-blue-900/40 flex items-center justify-center backdrop-blur-sm">
                    <div className="text-7xl font-black text-white/40 drop-shadow-2xl">NFT</div>
                  </div>
                )}

                {/* Glare na Imagem */}
                <div
                  className="absolute inset-0 opacity-60 mix-blend-overlay pointer-events-none transition-opacity duration-300"
                  style={{
                    background: `radial-gradient(circle at ${holoX}% ${holoY}%, rgba(255,255,255,1) 0%, transparent 50%)`,
                  }}
                />
              </div>

              {/* Informações */}
              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xl font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,1)] leading-tight line-clamp-2">
                    {name}
                  </h3>
                  <div className="px-3 py-1.5 backdrop-blur-xl bg-purple-500/40 border-2 border-purple-300/60 rounded-full shadow-lg">
                    <span className="text-xs font-bold text-white drop-shadow-lg">{rarity}</span>
                  </div>
                </div>

                <p className="text-sm text-white drop-shadow-lg">{collection}</p>

                {/* Atributos */}
                {attributes.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {attributes.slice(0, 3).map((attr, i) => (
                      <div
                        key={i}
                        className="px-3 py-1.5 backdrop-blur-xl bg-white/20 border border-white/40 rounded-lg"
                      >
                        <div className="text-xs text-white/90">{attr.trait}</div>
                        <div className="text-sm font-bold text-white drop-shadow-md">{attr.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Preço */}
                <div className="flex items-center justify-between pt-3 px-5 py-3 backdrop-blur-xl bg-white/20 border-2 border-white/40 rounded-xl shadow-lg">
                  <span className="text-sm text-white/90 font-medium">Preço Atual</span>
                  <span className="text-xl font-black text-cyan-200 drop-shadow-[0_2px_8px_rgba(34,211,238,1)]">{price}</span>
                </div>
              </div>
            </div>

            {/* Glare Overlay */}
            <div
              className="absolute inset-0 pointer-events-none opacity-40 mix-blend-color-dodge transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle at ${holoX}% ${holoY}%, rgba(255,255,255,0.9) 0%, transparent 40%)`,
              }}
            />
          </div>

          {/* Light reflex nas bordas */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              boxShadow: 'inset 0 0 30px rgba(255,255,255,0.2)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default HolographicCard;