import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Crown, Shield } from 'lucide-react';

/**
 * PremiumCard - Card NFT premium Black & Gold com moldura dourada realista
 */
const PremiumCard = ({
  name = "Cosmic Explorer #4721",
  collection = "Space Odyssey Collection",
  rarity = "Legendary",
  price = "2.5 ETH",
  attributes = [],
  imageUrl = "",
  videoUrl = "",
  edition = "1/100",
  primaryColor = "#FFD700",
  secondaryColor = "#000000",
  holoSticker = true,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [shineX, setShineX] = useState(50);
  const [shineY, setShineY] = useState(50);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setShineX((x / rect.width) * 100);
    setShineY((y / rect.height) * 100);
    setRotateY(((x - centerX) / centerX) * 15);
    setRotateX(((centerY - y) / centerY) * 15);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-[360px] h-[520px] cursor-pointer"
      style={{ perspective: '1000px' }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(50px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Profundidade do card */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: `linear-gradient(135deg, ${primaryColor}dd, ${primaryColor}99)`,
            transform: 'translateZ(-30px)',
            boxShadow: `0 30px 80px ${primaryColor}40`,
          }}
        />

        {/* Moldura dourada externa */}
        <div
          className="absolute inset-0 rounded-2xl p-[6px] shadow-2xl"
          style={{
            background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}dd, ${primaryColor}bb)`,
            boxShadow: `0 0 40px ${primaryColor}66`,
          }}
        >
          {/* Brilho na moldura */}
          <div
            className="absolute inset-0 rounded-2xl opacity-40 pointer-events-none"
            style={{
              background: `linear-gradient(${shineX * 3.6}deg, transparent 30%, rgba(255,255,255,0.8) 50%, transparent 70%)`,
            }}
          />

          {/* Fundo preto interno */}
          <div
            className="relative w-full h-full rounded-xl overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${secondaryColor}, ${secondaryColor}ee, ${secondaryColor})`,
            }}
          >
            {/* Glassmorphism layer */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />

            {/* Badge Premium no topo */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
              <div
                className="px-6 py-2 rounded-full border-2 shadow-lg"
                style={{
                  background: `linear-gradient(90deg, ${primaryColor}, ${primaryColor}ee, ${primaryColor})`,
                  borderColor: secondaryColor,
                  boxShadow: `0 4px 20px ${primaryColor}80`,
                }}
              >
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4" style={{ color: secondaryColor }} />
                  <span className="text-xs font-black tracking-wider" style={{ color: secondaryColor }}>PREMIUM</span>
                </div>
              </div>
            </div>

            {/* Selo Holo */}
            {holoSticker && (
              <div className="absolute top-4 right-4 z-10">
                <div className="relative w-16 h-16">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `conic-gradient(from ${shineX * 3.6}deg,
                        #ff0080, #ff8c00, #40e0d0, #00ff00, #ff1493,
                        #00bfff, #ffd700, #ff69b4, #ff0080)`,
                      animation: 'spin 4s linear infinite',
                    }}
                  />
                  <div
                    className="absolute inset-[2px] rounded-full backdrop-blur-sm flex items-center justify-center border border-white/30"
                    style={{ backgroundColor: `${secondaryColor}b3` }}
                  >
                    <Shield className="h-8 w-8 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" style={{ color: primaryColor }} />
                  </div>
                </div>
              </div>
            )}

            {/* Conteúdo */}
            <div className="absolute inset-0 p-6 flex flex-col">
              {/* Header */}
              <div className="mt-4 mb-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 pr-20">
                    <h3
                      className="text-2xl font-black leading-tight"
                      style={{
                        color: 'transparent',
                        backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}dd)`,
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        filter: `drop-shadow(0 2px 10px ${primaryColor}99)`,
                      }}
                    >
                      {name}
                    </h3>
                    <p className="text-sm text-gray-300 mt-1">{collection}</p>
                  </div>
                  <div
                    className="px-3 py-1 backdrop-blur-md rounded-lg border"
                    style={{
                      backgroundColor: `${primaryColor}33`,
                      borderColor: `${primaryColor}66`,
                    }}
                  >
                    <span className="text-xs font-bold" style={{ color: primaryColor }}>{rarity}</span>
                  </div>
                </div>
                <div
                  className="inline-flex items-center gap-2 px-4 py-1 backdrop-blur-md rounded-full border"
                  style={{
                    background: `linear-gradient(90deg, ${primaryColor}1a, ${primaryColor}33, ${primaryColor}1a)`,
                    borderColor: `${primaryColor}4d`,
                  }}
                >
                  <span className="text-xs font-mono font-bold" style={{ color: primaryColor }}>#{edition}</span>
                </div>
              </div>

              {/* Área da Imagem */}
              <div
                className="flex-1 rounded-xl overflow-hidden relative shadow-inner"
                style={{
                  borderWidth: '3px',
                  borderStyle: 'solid',
                  borderColor: `${primaryColor}99`,
                }}
              >
                {videoUrl ? (
                  <video
                    src={videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="absolute inset-0 w-full h-full"
                    style={{
                      background: `linear-gradient(135deg, ${primaryColor}33, ${secondaryColor})`,
                    }}
                  />
                )}

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-4/5 h-4/5 backdrop-blur-md bg-white/10 border-2 border-white/30 rounded-lg shadow-2xl flex items-center justify-center">
                    {!imageUrl && !videoUrl && (
                      <Crown className="h-24 w-24 opacity-30" style={{ color: primaryColor }} />
                    )}
                  </div>
                </div>

                {/* Shine Effect */}
                <div
                  className="absolute inset-0 opacity-40 mix-blend-overlay pointer-events-none transition-opacity duration-300"
                  style={{
                    background: `radial-gradient(circle at ${shineX}% ${shineY}%, ${primaryColor}ff 0%, transparent 60%)`,
                  }}
                />
              </div>

              {/* Footer */}
              <div className="mt-4 space-y-2">
                {/* Atributos */}
                {attributes.length > 0 && (
                  <div className="flex gap-2 flex-wrap mb-3">
                    {attributes.slice(0, 3).map((attr, i) => (
                      <div
                        key={i}
                        className="px-3 py-1 rounded-lg backdrop-blur-md border"
                        style={{
                          backgroundColor: `${primaryColor}1a`,
                          borderColor: `${primaryColor}4d`,
                        }}
                      >
                        <div className="text-xs text-gray-400">{attr.trait}</div>
                        <div className="text-sm font-bold" style={{ color: primaryColor }}>{attr.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Preço */}
                <div
                  className="flex items-center justify-between px-5 py-3 backdrop-blur-xl rounded-xl border"
                  style={{
                    background: `linear-gradient(90deg, ${primaryColor}1a, ${primaryColor}33, ${primaryColor}1a)`,
                    borderColor: `${primaryColor}66`,
                  }}
                >
                  <span className="text-sm text-gray-300">Valor</span>
                  <span
                    className="text-xl font-black"
                    style={{
                      color: 'transparent',
                      backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}dd)`,
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                    }}
                  >
                    {price}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default PremiumCard;