import React, { useState, useRef } from 'react';
import { cn } from "@/lib/utils";
import { Upload, X, Image as ImageIcon, Package, Key, Crown, Star } from 'lucide-react';

/**
 * MansionAccessCard - Card Premium de Acesso à Mansion
 * Design inspirado em cards de caixa de vidro com item interno intercambiável
 * Referências: cards premium com objeto 3D dentro de cubo transparente
 */

const MansionAccessCard = ({
  name = "Mansion Access Pass",
  collection = "Jestfly Premium",
  rarity = "Legendary",
  accessLevel = "VIP", // VIP, VVIP, Platinum, Diamond
  edition = "1/100",
  // Item interno (pode ser trocado)
  innerItem = {
    type: 'key', // key, crown, gem, star, custom
    imageUrl: '',
    rotation: true,
  },
  // Cores
  primaryColor = "#F59E0B",
  secondaryColor = "#D97706",
  accentColor = "#FBBF24",
  glassColor = "rgba(255,255,255,0.08)",
  // Controles
  glassOpacity = 60,
  glowIntensity = 80,
  cubeRotation = true,
  cubeSize = 60, // % do container
  parallaxIntensity = 40,
  showReflection = true,
  // Configurações
  certificate = {},
  onItemChange,
  editable = false,
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cubeAngle, setCubeAngle] = useState(0);

  // Access level configs
  const accessLevels = {
    VIP: { color: '#F59E0B', icon: '⭐', label: 'VIP Access' },
    VVIP: { color: '#8B5CF6', icon: '👑', label: 'VVIP Access' },
    Platinum: { color: '#E5E4E2', icon: '💎', label: 'Platinum Access' },
    Diamond: { color: '#38BDF8', icon: '💠', label: 'Diamond Access' },
  };

  const currentAccess = accessLevels[accessLevel] || accessLevels.VIP;

  // Inner item icons
  const innerItemIcons = {
    key: <Key className="w-full h-full" />,
    crown: <Crown className="w-full h-full" />,
    star: <Star className="w-full h-full" />,
    gem: <span className="text-5xl">💎</span>,
  };

  // Cube animation
  React.useEffect(() => {
    if (!cubeRotation || !isHovered) return;
    const interval = setInterval(() => {
      setCubeAngle(prev => prev + 1);
    }, 30);
    return () => clearInterval(interval);
  }, [cubeRotation, isHovered]);

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return;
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

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
    onFlip?.(!isFlipped);
  };

  // Inverse parallax for depth
  const itemParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1.2;
  const itemParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1.2;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={handleFlip}
      className="relative w-[340px] h-[480px] cursor-pointer group"
      style={{ perspective: '1500px' }}
    >
      {/* Ambient glow */}
      <div
        className="absolute -inset-8 rounded-3xl blur-3xl transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, ${primaryColor}60, ${secondaryColor}30, transparent 70%)`,
          opacity: isHovered ? glowIntensity / 100 : 0.3,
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
          className="absolute inset-0 rounded-2xl backface-hidden overflow-hidden"
          style={{
            background: `linear-gradient(150deg, #0a0a12 0%, #0f0f1a 50%, #0a0a12 100%)`,
            border: `2px solid ${primaryColor}40`,
            boxShadow: `
              0 0 0 1px rgba(0,0,0,0.5),
              0 0 30px ${primaryColor}30,
              inset 0 1px 0 rgba(255,255,255,0.1),
              0 25px 50px -12px rgba(0,0,0,0.5)
            `,
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Top decorative bar */}
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{
              background: `linear-gradient(90deg, transparent, ${primaryColor}, transparent)`,
            }}
          />

          {/* Header */}
          <div className="relative z-10 p-5 flex items-center justify-between">
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
              style={{
                background: `linear-gradient(135deg, ${currentAccess.color}30, transparent)`,
                border: `1px solid ${currentAccess.color}50`,
              }}
            >
              <span className="text-lg">{currentAccess.icon}</span>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: currentAccess.color }}>
                {currentAccess.label}
              </span>
            </div>
            <span className="text-sm font-mono text-gray-400">{edition}</span>
          </div>

          {/* Glass Cube Container */}
          <div className="relative flex-1 flex items-center justify-center px-8 py-4">
            {/* Glass cube effect */}
            <div
              className="relative"
              style={{
                width: `${cubeSize}%`,
                aspectRatio: '1',
                perspective: '800px',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Cube faces */}
              <div
                className="absolute inset-0 rounded-2xl"
                style={{
                  background: glassColor,
                  backdropFilter: `blur(${glassOpacity / 10}px)`,
                  border: '1px solid rgba(255,255,255,0.15)',
                  boxShadow: `
                    inset 0 0 40px rgba(255,255,255,0.05),
                    inset 0 2px 0 rgba(255,255,255,0.1),
                    0 8px 32px rgba(0,0,0,0.3)
                  `,
                  transform: `rotateY(${cubeAngle}deg) translateZ(10px)`,
                  transition: 'transform 0.1s linear',
                }}
              >
                {/* Glass edges */}
                <div className="absolute inset-2 rounded-xl border border-white/10" />
                
                {/* Inner item with parallax */}
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    transform: `translate(${itemParallaxX}px, ${itemParallaxY}px)`,
                    transition: 'transform 0.1s ease-out',
                  }}
                >
                  {innerItem.imageUrl ? (
                    <img
                      src={innerItem.imageUrl}
                      alt="Inner item"
                      className="w-3/4 h-3/4 object-contain drop-shadow-2xl"
                      style={{
                        filter: `drop-shadow(0 0 20px ${primaryColor}80)`,
                      }}
                    />
                  ) : (
                    <div
                      className="w-16 h-16"
                      style={{ color: primaryColor, filter: `drop-shadow(0 0 15px ${primaryColor}80)` }}
                    >
                      {innerItemIcons[innerItem.type] || innerItemIcons.key}
                    </div>
                  )}
                </div>

                {/* Glass reflection */}
                {showReflection && (
                  <div
                    className="absolute inset-0 rounded-2xl pointer-events-none"
                    style={{
                      background: `linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 50%)`,
                    }}
                  />
                )}
              </div>

              {/* Shadow under cube */}
              <div
                className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-3/4 h-4 rounded-full blur-xl"
                style={{
                  background: `radial-gradient(ellipse, ${primaryColor}40, transparent 70%)`,
                }}
              />
            </div>

            {/* Edit overlay for editable mode */}
            {editable && (
              <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition-opacity cursor-pointer rounded-xl mx-8 my-4">
                <div className="flex flex-col items-center gap-2 text-white">
                  <Upload className="w-8 h-8" />
                  <span className="text-sm">Trocar Item</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onItemChange?.({ ...innerItem, imageUrl: URL.createObjectURL(file) });
                    }
                  }}
                />
              </label>
            )}
          </div>

          {/* Info Section */}
          <div className="relative z-10 p-5 space-y-3">
            <div>
              <h3
                className="text-xl font-bold"
                style={{
                  background: `linear-gradient(90deg, ${accentColor}, ${primaryColor})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {name}
              </h3>
              <p className="text-sm text-gray-400">{collection}</p>
            </div>

            {/* Access Features */}
            <div
              className="p-4 rounded-xl"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}15, transparent)`,
                border: `1px solid ${primaryColor}30`,
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5" style={{ color: primaryColor }} />
                  <span className="text-sm text-gray-300">Acesso Exclusivo</span>
                </div>
                <span className="text-lg font-bold" style={{ color: primaryColor }}>
                  MANSION
                </span>
              </div>
            </div>
          </div>

          {/* Bottom metallic bar */}
          <div
            className="absolute bottom-0 left-0 right-0 h-1"
            style={{
              background: `linear-gradient(90deg, transparent, ${primaryColor}60, transparent)`,
            }}
          />

          {/* Corner accents */}
          {['top-0 left-0', 'top-0 right-0', 'bottom-0 left-0', 'bottom-0 right-0'].map((pos, i) => (
            <div
              key={i}
              className={`absolute ${pos} w-6 h-6 pointer-events-none`}
              style={{
                borderTop: i < 2 ? `2px solid ${primaryColor}60` : 'none',
                borderBottom: i >= 2 ? `2px solid ${primaryColor}60` : 'none',
                borderLeft: i % 2 === 0 ? `2px solid ${primaryColor}60` : 'none',
                borderRight: i % 2 === 1 ? `2px solid ${primaryColor}60` : 'none',
              }}
            />
          ))}

          {/* Hover glow overlay */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(ellipse 80% 50% at ${mouseX}% ${mouseY}%, ${primaryColor}15 0%, transparent 60%)`,
              opacity: isHovered ? 1 : 0,
            }}
          />
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 rounded-2xl backface-hidden overflow-hidden"
          style={{
            background: `linear-gradient(150deg, #0a0a12 0%, #0f0f1a 100%)`,
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            border: `2px solid ${primaryColor}40`,
          }}
        >
          <div className="relative h-full flex flex-col p-6">
            {/* Certificate header */}
            <div className="text-center mb-6">
              <div
                className="inline-block px-4 py-2 rounded-lg mb-3"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor}30, transparent)`,
                  border: `1px solid ${primaryColor}50`,
                }}
              >
                <span className="text-xs font-bold tracking-widest" style={{ color: primaryColor }}>
                  CERTIFICADO DE ACESSO
                </span>
              </div>
              <h3
                className="text-xl font-bold"
                style={{
                  background: `linear-gradient(90deg, ${accentColor}, ${primaryColor})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {name}
              </h3>
            </div>

            {/* Certificate details */}
            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Token ID', value: certificate.tokenId || '#MC001' },
                  { label: 'Nível', value: accessLevel },
                  { label: 'Edição', value: edition },
                  { label: 'Blockchain', value: certificate.blockchain || 'Ethereum' },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg"
                    style={{ background: `${primaryColor}10`, border: `1px solid ${primaryColor}20` }}
                  >
                    <p className="text-[10px] uppercase" style={{ color: primaryColor }}>{item.label}</p>
                    <p className="text-sm font-mono text-white">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Benefits */}
              <div className="p-3 rounded-lg" style={{ background: `${primaryColor}08` }}>
                <p className="text-xs font-bold mb-2" style={{ color: primaryColor }}>BENEFÍCIOS</p>
                <ul className="text-xs text-gray-400 space-y-1">
                  <li>• Acesso ilimitado à Mansion</li>
                  <li>• Eventos exclusivos</li>
                  <li>• NFTs e airdrops especiais</li>
                  <li>• Comunidade VIP</li>
                </ul>
              </div>

              {/* QR Code */}
              <div className="flex justify-center pt-2">
                <div
                  className="w-20 h-20 rounded-lg p-2"
                  style={{ background: 'white', boxShadow: '0 4px 15px rgba(0,0,0,0.3)' }}
                >
                  <div
                    className="w-full h-full"
                    style={{
                      background: `repeating-linear-gradient(0deg, #000 0px, #000 2px, #fff 2px, #fff 4px),
                                   repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)`,
                      backgroundBlendMode: 'difference',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="text-center pt-4">
              <p className="text-[10px] text-gray-500">Clique para voltar</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .backface-hidden {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
      `}</style>
    </div>
  );
};

export default MansionAccessCard;