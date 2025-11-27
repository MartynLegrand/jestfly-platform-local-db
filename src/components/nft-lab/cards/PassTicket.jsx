import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";

const PassTicket = ({
  name = "VIP Access Pass",
  collection = "Exclusive Events",
  rarity = "Legendary",
  price = "3.0 ETH",
  imageUrl = "",
  videoUrl = "",
  edition = "1/100",
  attributes = [],
  holoSticker = true,
  eventDate = "25 DEZ 2025",
  venue = "Arena Premium",
  // Advanced controls
  passType = "vip", // general, vip, backstage, platinum
  neonIntensity = 70,
  scanlineEffect = true,
  glitchEffect = false,
  ticketStyle = "modern", // modern, retro, minimal, cyberpunk
  accentHue = 280,
  perforationStyle = "circles", // circles, lines, zigzag
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);

  const passConfig = {
    general: { 
      color: '#6B7280', 
      gradient: 'linear-gradient(135deg, #374151 0%, #1f2937 100%)',
      label: 'GENERAL',
      stars: 1
    },
    vip: { 
      color: '#8B5CF6', 
      gradient: 'linear-gradient(135deg, #7c3aed 0%, #4c1d95 100%)',
      label: 'VIP',
      stars: 3
    },
    backstage: { 
      color: '#F59E0B', 
      gradient: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)',
      label: 'BACKSTAGE',
      stars: 4
    },
    platinum: { 
      color: '#E5E4E2', 
      gradient: 'linear-gradient(135deg, #a8a29e 0%, #57534e 100%)',
      label: 'PLATINUM',
      stars: 5
    },
  };

  const currentPass = passConfig[passType];

  const perforations = {
    circles: Array(12).fill(0).map((_, i) => (
      <div
        key={i}
        className="w-3 h-3 rounded-full bg-[#0a0a0f]"
        style={{ boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.5)' }}
      />
    )),
    lines: Array(8).fill(0).map((_, i) => (
      <div
        key={i}
        className="w-1 h-4 rounded-full bg-[#0a0a0f]"
      />
    )),
    zigzag: (
      <div 
        className="w-full h-4"
        style={{
          background: `repeating-linear-gradient(
            90deg,
            transparent 0px,
            transparent 8px,
            #0a0a0f 8px,
            #0a0a0f 12px
          )`,
          clipPath: 'polygon(0 50%, 5% 0, 10% 50%, 15% 0, 20% 50%, 25% 0, 30% 50%, 35% 0, 40% 50%, 45% 0, 50% 50%, 55% 0, 60% 50%, 65% 0, 70% 50%, 75% 0, 80% 50%, 85% 0, 90% 50%, 95% 0, 100% 50%, 95% 100%, 90% 50%, 85% 100%, 80% 50%, 75% 100%, 70% 50%, 65% 100%, 60% 50%, 55% 100%, 50% 50%, 45% 100%, 40% 50%, 35% 100%, 30% 50%, 25% 100%, 20% 50%, 15% 100%, 10% 50%, 5% 100%)',
        }}
      />
    ),
  };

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
      {/* Neon glow */}
      <div
        className="absolute -inset-6 rounded-3xl blur-3xl transition-all duration-500"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, 
            ${currentPass.color}60, 
            ${currentPass.color}20, 
            transparent 70%)`,
          opacity: isHovered ? neonIntensity / 100 : 0.3,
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
        {/* Main ticket */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #12121a 0%, #0a0a0f 100%)',
            boxShadow: `
              0 0 0 1px ${currentPass.color}30,
              0 0 30px ${currentPass.color}20,
              inset 0 1px 0 rgba(255,255,255,0.1)
            `,
          }}
        >
          {/* Scanlines */}
          {scanlineEffect && (
            <div
              className="absolute inset-0 pointer-events-none opacity-10"
              style={{
                background: `repeating-linear-gradient(
                  0deg,
                  transparent 0px,
                  transparent 2px,
                  rgba(255,255,255,0.03) 2px,
                  rgba(255,255,255,0.03) 4px
                )`,
              }}
            />
          )}

          {/* Moving light effect */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `radial-gradient(
                ellipse 60% 40% at ${mouseX}% ${mouseY}%,
                ${currentPass.color}20 0%,
                transparent 70%
              )`,
              opacity: isHovered ? 1 : 0,
            }}
          />

          {/* Neon border glow */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              boxShadow: `
                inset 0 0 ${neonIntensity / 3}px ${currentPass.color}30,
                inset 0 0 ${neonIntensity}px ${currentPass.color}10
              `,
            }}
          />

          {/* Content */}
          <div className="relative h-full flex flex-col">
            {/* Header */}
            <div 
              className="p-5 pb-4"
              style={{
                background: currentPass.gradient,
                boxShadow: `0 4px 20px ${currentPass.color}30`,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div 
                  className="px-3 py-1 rounded text-xs font-bold tracking-widest"
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    color: 'white',
                    boxShadow: `0 0 10px ${currentPass.color}50`,
                  }}
                >
                  {currentPass.label}
                </div>
                <div className="flex gap-0.5">
                  {Array(currentPass.stars).fill(0).map((_, i) => (
                    <span 
                      key={i} 
                      className="text-white text-sm"
                      style={{ textShadow: `0 0 10px ${currentPass.color}` }}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">{name}</h2>
              <p className="text-sm text-white/70">{collection}</p>
            </div>

            {/* Perforation line */}
            <div className="relative py-2 flex items-center justify-around">
              <div 
                className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2"
                style={{
                  background: `repeating-linear-gradient(90deg, 
                    ${currentPass.color}30 0px, 
                    ${currentPass.color}30 8px, 
                    transparent 8px, 
                    transparent 16px)`,
                }}
              />
              {perforationStyle !== 'zigzag' ? perforations[perforationStyle] : perforations.zigzag}
            </div>

            {/* Main content */}
            <div className="flex-1 p-5 pt-3 flex flex-col">
              {/* Image/media */}
              <div 
                className="relative h-40 rounded-xl overflow-hidden mb-4"
                style={{
                  boxShadow: `
                    inset 0 0 30px rgba(0,0,0,0.5),
                    0 0 0 1px ${currentPass.color}20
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
                        ${currentPass.color}30, 
                        transparent 70%)`,
                    }}
                  >
                    <span 
                      className="text-5xl"
                      style={{ 
                        color: currentPass.color,
                        textShadow: `0 0 30px ${currentPass.color}`,
                      }}
                    >
                      ✦
                    </span>
                  </div>
                )}

                {/* Holo sticker */}
                {holoSticker && (
                  <div 
                    className="absolute top-3 right-3 w-10 h-10 rounded-lg"
                    style={{
                      background: `conic-gradient(from ${mouseX * 3.6}deg, 
                        ${currentPass.color}, #fff, ${currentPass.color})`,
                      boxShadow: `0 0 15px ${currentPass.color}60`,
                    }}
                  >
                    <div 
                      className="absolute inset-1 rounded flex items-center justify-center"
                      style={{ background: '#0a0a0f' }}
                    >
                      <span className="text-[8px] font-bold text-white">NFT</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Event details */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div 
                  className="p-3 rounded-lg"
                  style={{
                    background: `${currentPass.color}10`,
                    border: `1px solid ${currentPass.color}20`,
                  }}
                >
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Data</p>
                  <p 
                    className="text-sm font-bold"
                    style={{ color: currentPass.color }}
                  >
                    {eventDate}
                  </p>
                </div>
                <div 
                  className="p-3 rounded-lg"
                  style={{
                    background: `${currentPass.color}10`,
                    border: `1px solid ${currentPass.color}20`,
                  }}
                >
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Local</p>
                  <p 
                    className="text-sm font-bold truncate"
                    style={{ color: currentPass.color }}
                  >
                    {venue}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-auto flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">{edition}</p>
                  <p 
                    className="text-xl font-bold"
                    style={{ color: currentPass.color }}
                  >
                    {price}
                  </p>
                </div>

                {/* QR placeholder */}
                <div 
                  className="w-16 h-16 rounded-lg p-1"
                  style={{
                    background: 'white',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
                  }}
                >
                  <div 
                    className="w-full h-full rounded"
                    style={{
                      background: `repeating-linear-gradient(
                        0deg,
                        #000 0px,
                        #000 2px,
                        #fff 2px,
                        #fff 4px
                      ),
                      repeating-linear-gradient(
                        90deg,
                        #000 0px,
                        #000 2px,
                        #fff 2px,
                        #fff 4px
                      )`,
                      backgroundBlendMode: 'difference',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Animated neon border */}
        <div
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            padding: '2px',
            background: `linear-gradient(${mouseX * 3.6}deg, 
              ${currentPass.color}, 
              transparent 40%, 
              transparent 60%, 
              ${currentPass.color})`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            opacity: isHovered ? 1 : 0.5,
            transition: 'opacity 0.3s',
          }}
        />
      </div>

      <style>{`
        @keyframes glitch {
          0%, 100% { transform: translate(0); }
          20% { transform: translate(-2px, 2px); }
          40% { transform: translate(-2px, -2px); }
          60% { transform: translate(2px, 2px); }
          80% { transform: translate(2px, -2px); }
        }
      `}</style>
    </div>
  );
};

export default PassTicket;