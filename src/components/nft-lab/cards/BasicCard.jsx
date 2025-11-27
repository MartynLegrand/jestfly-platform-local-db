import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Shield } from 'lucide-react';

/**
 * BasicCard - Card NFT básico de alta qualidade com glassmorphism e efeitos 3D
 */
const BasicCard = ({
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
  const [glowX, setGlowX] = useState(50);
  const [glowY, setGlowY] = useState(50);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const percentX = (x / rect.width) * 100;
    const percentY = (y / rect.height) * 100;

    setGlowX(percentX);
    setGlowY(percentY);
    setRotateY(((x - centerX) / centerX) * 15);
    setRotateX(((centerY - y) / centerY) * 15);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  const rarityColors = {
    Common: "bg-slate-500/30 border-slate-400/50 text-slate-300",
    Uncommon: "bg-emerald-500/30 border-emerald-400/50 text-emerald-300",
    Rare: "bg-blue-500/30 border-blue-400/50 text-blue-300",
    Epic: "bg-purple-500/30 border-purple-400/50 text-purple-300",
    Legendary: "bg-amber-500/30 border-amber-400/50 text-amber-300",
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-[350px] h-[500px] cursor-pointer"
      style={{ perspective: '1000px' }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(50px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Card Base com profundidade */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
            transform: 'translateZ(-20px)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }}
        />

        {/* Card Principal */}
        <div className="absolute inset-0 rounded-2xl overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-slate-900/80 via-slate-800/70 to-slate-900/80 border-2 border-white/30 shadow-2xl">
          
          {/* Light Reflex nas bordas */}
          <div
            className="absolute inset-0 rounded-2xl opacity-60 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.4) 0%, transparent 50%)`,
              mixBlendMode: 'overlay',
            }}
          />

          {/* Efeito holográfico sutil */}
          <div
            className="absolute inset-0 opacity-30 mix-blend-color-dodge pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${glowX}% ${glowY}%,
                rgba(139, 92, 246, 0.6) 0%,
                rgba(59, 130, 246, 0.4) 25%,
                rgba(236, 72, 153, 0.3) 50%,
                transparent 70%)`,
            }}
          />

          {/* Área da Imagem */}
          <div className="absolute top-6 left-6 right-6 h-[240px] rounded-xl overflow-hidden bg-gradient-to-br from-purple-900/30 to-blue-900/30 border-2 border-white/20 backdrop-blur-sm">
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
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/40 to-blue-900/40">
                <div className="text-6xl opacity-20">🎨</div>
              </div>
            )}

            {/* Selo Holo */}
            {holoSticker && (
              <div className="absolute top-3 right-3">
                <div
                  className="w-12 h-12 rounded-full border-2 border-white/40 backdrop-blur-sm flex items-center justify-center shadow-lg"
                  style={{
                    background: `conic-gradient(from ${glowX}deg,
                      #ff0080, #ff8c00, #40e0d0, #9370db, #ff0080)`,
                  }}
                >
                  <Shield className="w-5 h-5 text-white drop-shadow-lg" />
                </div>
              </div>
            )}

            {/* Glare effect na imagem */}
            <div
              className="absolute inset-0 opacity-40 mix-blend-overlay pointer-events-none"
              style={{
                background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.8) 0%, transparent 50%)`,
              }}
            />
          </div>

          {/* Conteúdo */}
          <div className="absolute bottom-0 left-0 right-0 p-6 space-y-3">
            {/* Nome e Raridade */}
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xl font-bold text-white leading-tight line-clamp-2">
                {name}
              </h3>
              <div className={cn(
                "px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border whitespace-nowrap",
                rarityColors[rarity] || rarityColors.Common
              )}>
                {rarity}
              </div>
            </div>

            {/* Coleção e Edição */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-white/70">{collection}</p>
              <span className="text-xs font-mono text-white/50">#{edition}</span>
            </div>

            {/* Atributos */}
            {attributes.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {attributes.slice(0, 3).map((attr, i) => (
                  <div
                    key={i}
                    className="px-3 py-1.5 rounded-lg backdrop-blur-md bg-white/5 border border-white/10"
                  >
                    <div className="text-xs text-white/60">{attr.trait}</div>
                    <div className="text-sm font-bold text-white">{attr.value}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Preço */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <span className="text-xs text-white/60">Preço Atual</span>
              <span className="text-lg font-bold text-white">{price}</span>
            </div>
          </div>

          {/* Reflexo interno nas bordas */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              boxShadow: `inset 0 0 20px rgba(255,255,255,0.1),
                          inset ${(rotateY / 15) * 10}px ${(rotateX / 15) * 10}px 30px rgba(255,255,255,0.05)`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default BasicCard;