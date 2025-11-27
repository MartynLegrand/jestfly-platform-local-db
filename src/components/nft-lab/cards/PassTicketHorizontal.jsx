import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";

const PassTicketHorizontal = ({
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
  passType = "vip",
  neonIntensity = 70,
  scanlineEffect = true,
  perforationStyle = "circles",
  glassDepth = 50,
  parallaxIntensity = 30,
  // Certificate
  certificate = {},
  hasPhysicalProduct = false,
  productImages = [],
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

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

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setRotateX((y - 0.5) * -12);
    setRotateY((x - 0.5) * 12);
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

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
    onFlip?.(!isFlipped);
  };

  const imageParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1;
  const imageParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1;

  const perforations = {
    circles: Array(8).fill(0).map((_, i) => (
      <div
        key={i}
        className="w-4 h-4 rounded-full bg-[#0a0a0f]"
        style={{ boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.5)' }}
      />
    )),
    lines: Array(6).fill(0).map((_, i) => (
      <div key={i} className="w-1 h-6 rounded-full bg-[#0a0a0f]" />
    )),
    zigzag: null,
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative w-[520px] h-[240px] cursor-pointer group"
      style={{ perspective: '1500px' }}
    >
      {/* Neon glow */}
      <div
        className="absolute -inset-6 rounded-3xl blur-3xl transition-all duration-500"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, ${currentPass.color}60, ${currentPass.color}20, transparent 70%)`,
          opacity: isHovered ? neonIntensity / 100 : 0.3,
        }}
      />

      {/* Flip container */}
      <div
        className="relative w-full h-full transition-transform duration-700 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY + (isFlipped ? 180 : 0)}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden backface-hidden"
          style={{
            background: 'linear-gradient(180deg, #12121a 0%, #0a0a0f 100%)',
            boxShadow: `
              0 0 0 1px ${currentPass.color}30,
              0 0 30px ${currentPass.color}20,
              inset 0 1px 0 rgba(255,255,255,0.1)
            `,
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Scanlines */}
          {scanlineEffect && (
            <div
              className="absolute inset-0 pointer-events-none opacity-10"
              style={{
                background: `repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)`,
              }}
            />
          )}

          {/* Light effect */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `radial-gradient(ellipse 60% 80% at ${mouseX}% ${mouseY}%, ${currentPass.color}20 0%, transparent 70%)`,
              opacity: isHovered ? 1 : 0,
            }}
          />

          {/* Content - Horizontal layout */}
          <div className="relative h-full flex">
            {/* Left section - Image */}
            <div 
              className="w-48 h-full relative overflow-hidden"
              style={{
                boxShadow: `inset 0 0 ${glassDepth}px rgba(0,0,0,0.5)`,
              }}
            >
              <div
                className="absolute inset-0 transition-transform duration-100"
                style={{
                  transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.15)`,
                }}
              >
                {videoUrl ? (
                  <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                ) : imageUrl ? (
                  <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div 
                    className="w-full h-full flex items-center justify-center"
                    style={{ background: `radial-gradient(circle at 50% 50%, ${currentPass.color}30, transparent 70%)` }}
                  >
                    <span className="text-5xl" style={{ color: currentPass.color, textShadow: `0 0 30px ${currentPass.color}` }}>✦</span>
                  </div>
                )}
              </div>

              {/* Glass overlay */}
              <div 
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(90deg, transparent 60%, rgba(0,0,0,0.5) 100%),
                               linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 30%)`,
                }}
              />

              {/* Sticker */}
              {holoSticker && (
                <div 
                  className="absolute top-3 left-3 w-8 h-8 rounded-lg"
                  style={{
                    background: `conic-gradient(from ${mouseX * 3.6}deg, ${currentPass.color}, #fff, ${currentPass.color})`,
                    boxShadow: `0 0 15px ${currentPass.color}60`,
                  }}
                >
                  <div className="absolute inset-1 rounded flex items-center justify-center" style={{ background: '#0a0a0f' }}>
                    <span className="text-[6px] font-bold text-white">NFT</span>
                  </div>
                </div>
              )}
            </div>

            {/* Perforation */}
            <div className="w-8 flex flex-col items-center justify-around py-4">
              <div className="absolute inset-y-0 w-px left-1/2 -translate-x-1/2" style={{
                background: `repeating-linear-gradient(180deg, ${currentPass.color}30 0px, ${currentPass.color}30 8px, transparent 8px, transparent 16px)`,
              }} />
              {perforations[perforationStyle]}
            </div>

            {/* Right section - Info */}
            <div className="flex-1 p-5 flex flex-col">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div 
                    className="inline-block px-3 py-1 rounded text-xs font-bold tracking-widest mb-2"
                    style={{
                      background: currentPass.gradient,
                      color: 'white',
                      boxShadow: `0 0 10px ${currentPass.color}50`,
                    }}
                  >
                    {currentPass.label}
                  </div>
                  <h2 className="text-xl font-black text-white">{name}</h2>
                  <p className="text-sm text-white/60">{collection}</p>
                </div>
                <div className="flex gap-0.5">
                  {Array(currentPass.stars).fill(0).map((_, i) => (
                    <span key={i} className="text-sm" style={{ color: currentPass.color, textShadow: `0 0 10px ${currentPass.color}` }}>★</span>
                  ))}
                </div>
              </div>

              {/* Event details */}
              <div className="flex gap-4 mb-3">
                <div className="p-2 rounded-lg flex-1" style={{ background: `${currentPass.color}10`, border: `1px solid ${currentPass.color}20` }}>
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Data</p>
                  <p className="text-sm font-bold" style={{ color: currentPass.color }}>{eventDate}</p>
                </div>
                <div className="p-2 rounded-lg flex-1" style={{ background: `${currentPass.color}10`, border: `1px solid ${currentPass.color}20` }}>
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Local</p>
                  <p className="text-sm font-bold truncate" style={{ color: currentPass.color }}>{venue}</p>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-auto flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">{edition}</p>
                  <p className="text-xl font-bold" style={{ color: currentPass.color }}>{price}</p>
                </div>

                {/* QR */}
                <div className="w-14 h-14 rounded-lg p-1" style={{ background: 'white', boxShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>
                  <div className="w-full h-full rounded" style={{
                    background: `repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                                 repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)`,
                    backgroundBlendMode: 'difference',
                  }} />
                </div>
              </div>
            </div>
          </div>

          {/* Neon border */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              padding: '2px',
              background: `linear-gradient(${mouseX * 3.6}deg, ${currentPass.color}, transparent 40%, transparent 60%, ${currentPass.color})`,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: isHovered ? 1 : 0.5,
            }}
          />
        </div>

        {/* BACK */}
        <div
          className="absolute inset-0 rounded-2xl overflow-hidden backface-hidden"
          style={{
            background: 'linear-gradient(135deg, #0a0a15 0%, #151525 100%)',
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
          }}
        >
          <div className="h-full flex flex-col p-6">
            <div className="text-center mb-4">
              <div className="inline-block px-4 py-1 rounded" style={{ background: currentPass.gradient }}>
                <span className="text-xs font-bold tracking-widest text-white">CERTIFICADO</span>
              </div>
            </div>
            
            <div className="flex-1 grid grid-cols-4 gap-3">
              {[
                { label: 'Token ID', value: certificate.tokenId || '#00001' },
                { label: 'Edição', value: edition },
                { label: 'Rede', value: 'Ethereum' },
                { label: 'Data', value: eventDate },
              ].map((item, i) => (
                <div key={i} className="p-2 rounded-lg text-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <p className="text-[10px] text-gray-500 uppercase">{item.label}</p>
                  <p className="text-sm font-mono text-white">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="text-center pt-2">
              <p className="text-[10px] text-gray-500">Clique para voltar</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
      `}</style>
    </div>
  );
};

export default PassTicketHorizontal;