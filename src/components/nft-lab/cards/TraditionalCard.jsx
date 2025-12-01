import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

/**
 * TraditionalCard - Ultra-realistic premium playing card NFT
 * Clean design with proper suit symbols and holographic effects
 */
const TraditionalCard = ({
  name = "As de Espadas",
  collection = "Royal Deck",
  rarity = "Rare",
  price = "750 JC",
  imageUrl = "",
  videoUrl = "",
  edition = "1/52",
  suit = "spades",
  number = "A",
  // Visual controls
  holoLetters = true,
  holoIcons = true,
  holoSticker = true,
  metalType = "black",
  glassDepth = 50,
  parallaxIntensity = 30,
  borderWidth = 10,
  // Certificate
  certificate = {},
  onFlip,
}) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [holoAngle, setHoloAngle] = useState(0);

  // Animate holo
  useEffect(() => {
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Suit configurations with proper Unicode symbols
  const suits = {
    spades: { symbol: '\u2660', name: 'Spades' },   // ♠
    hearts: { symbol: '\u2665', name: 'Hearts' },    // ♥
    diamonds: { symbol: '\u2666', name: 'Diamonds' }, // ♦
    clubs: { symbol: '\u2663', name: 'Clubs' },      // ♣
  };

  // Metal configurations
  const metals = {
    black: {
      frame: '#1a1a1f',
      surface: '#0d0d10',
      highlight: '#4a4a55',
      edge: '#2a2a30',
      shadow: '#000000',
      text: '#e0e0e5',
    },
    gold: {
      frame: '#B8963A',
      surface: '#1a1508',
      highlight: '#FFE5A0',
      edge: '#D4A846',
      shadow: '#3D2F0E',
      text: '#FFE5A0',
    },
    silver: {
      frame: '#a8a8b8',
      surface: '#151518',
      highlight: '#ffffff',
      edge: '#c0c0d0',
      shadow: '#3a3a4a',
      text: '#ffffff',
    },
  };

  const metal = metals[metalType] || metals.black;
  const currentSuit = suits[suit] || suits.spades;

  // Mouse handlers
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

  // Parallax
  const parallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1.5;
  const parallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1.5;

  // Holographic gradient
  const holoGradient = `linear-gradient(${holoAngle}deg, 
    #ff0080, #ff8c00, #40e0d0, #8a2be2, #00ff88, #ff0080)`;

  // Render text/symbol with optional holo
  const HoloText = ({ children, isHolo, size = 24, className = "" }) => {
    if (isHolo) {
      return (
        <span
          className={className}
          style={{
            fontSize: size,
            fontWeight: 900,
            fontFamily: 'Georgia, serif',
            background: holoGradient,
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.6))',
            display: 'inline-block',
          }}
        >
          {children}
        </span>
      );
    }
    return (
      <span
        className={className}
        style={{
          fontSize: size,
          fontWeight: 900,
          fontFamily: 'Georgia, serif',
          color: metal.text,
          textShadow: `0 2px 4px ${metal.shadow}`,
          display: 'inline-block',
        }}
      >
        {children}
      </span>
    );
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={() => { setIsFlipped(!isFlipped); onFlip?.(!isFlipped); }}
      className="relative w-[320px] h-[460px] cursor-pointer"
      style={{ perspective: '1500px' }}
    >
      {/* Ambient glow */}
      <motion.div
        className="absolute -inset-8 rounded-3xl pointer-events-none"
        animate={{ opacity: isHovered ? 0.7 : 0.25 }}
        style={{
          background: `radial-gradient(ellipse 70% 50% at ${mouseX}% ${mouseY}%, 
            rgba(255,255,255,0.15) 0%, transparent 60%)`,
          filter: 'blur(25px)',
        }}
      />

      {/* Holo aura on hover */}
      {isHovered && (
        <motion.div
          className="absolute -inset-3 rounded-2xl pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          style={{
            background: `conic-gradient(from ${holoAngle}deg at 50% 50%,
              rgba(255,0,128,0.4), rgba(0,255,255,0.4), 
              rgba(255,255,0,0.4), rgba(128,0,255,0.4), rgba(255,0,128,0.4))`,
            filter: 'blur(15px)',
          }}
        />
      )}

      {/* Flip container */}
      <motion.div
        className="relative w-full h-full"
        animate={{
          rotateX: rotateX,
          rotateY: rotateY + (isFlipped ? 180 : 0),
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* ===== FRONT ===== */}
        <div
          className="absolute inset-0 rounded-xl overflow-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          {/* Card edge depth */}
          <div
            className="absolute inset-0 rounded-xl"
            style={{
              background: metal.edge,
              boxShadow: `
                0 6px 0 ${metal.shadow},
                0 8px 25px rgba(0,0,0,0.5)
              `,
            }}
          />

          {/* Metallic frame */}
          <div
            className="absolute rounded-xl"
            style={{
              inset: 2,
              background: `linear-gradient(165deg, 
                ${metal.highlight}40 0%, 
                ${metal.frame} 20%, 
                ${metal.frame} 80%, 
                ${metal.highlight}30 100%)`,
            }}
          >
            {/* Specular shine */}
            <div
              className="absolute inset-0 rounded-xl pointer-events-none"
              style={{
                background: `linear-gradient(${140 + (mouseX - 50) * 0.5}deg, 
                  transparent 40%, 
                  ${metal.highlight}50 49%, 
                  ${metal.highlight}80 50%, 
                  ${metal.highlight}50 51%, 
                  transparent 60%)`,
                opacity: isHovered ? 0.6 : 0.15,
              }}
            />
          </div>

          {/* Inner card surface */}
          <div
            className="absolute rounded-lg"
            style={{
              inset: borderWidth,
              background: metal.surface,
              boxShadow: `inset 0 3px 15px rgba(0,0,0,0.8)`,
            }}
          >
            {/* Holo sweep overlay */}
            <motion.div
              className="absolute inset-0 rounded-lg pointer-events-none"
              style={{
                background: `linear-gradient(${holoAngle + 60}deg,
                  transparent 30%,
                  rgba(255,0,128,0.08) 40%,
                  rgba(0,255,255,0.12) 50%,
                  rgba(255,255,0,0.08) 60%,
                  transparent 70%)`,
                opacity: isHovered ? 1 : 0.4,
                mixBlendMode: 'screen',
              }}
            />

            {/* Top-left corner */}
            <div className="absolute top-4 left-4 flex flex-col items-center">
              <HoloText isHolo={holoLetters} size={28}>{number}</HoloText>
              <HoloText isHolo={holoIcons} size={22}>{currentSuit.symbol}</HoloText>
            </div>

            {/* Bottom-right corner (rotated) */}
            <div 
              className="absolute bottom-4 right-4 flex flex-col items-center"
              style={{ transform: 'rotate(180deg)' }}
            >
              <HoloText isHolo={holoLetters} size={28}>{number}</HoloText>
              <HoloText isHolo={holoIcons} size={22}>{currentSuit.symbol}</HoloText>
            </div>

            {/* Center image area */}
            <div 
              className="absolute overflow-hidden rounded-lg"
              style={{
                top: 70,
                left: 45,
                right: 45,
                bottom: 100,
                border: `1px solid ${metal.highlight}20`,
                boxShadow: `inset 0 0 ${glassDepth}px rgba(0,0,0,0.6)`,
              }}
            >
              {/* Image with parallax */}
              <motion.div
                className="absolute inset-0"
                style={{ transform: `translate(${parallaxX}px, ${parallaxY}px) scale(1.15)` }}
              >
                {videoUrl ? (
                  <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                ) : imageUrl ? (
                  <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-transparent to-black/30">
                    <HoloText isHolo={true} size={100}>{currentSuit.symbol}</HoloText>
                  </div>
                )}
              </motion.div>

              {/* Glass reflection */}
              <div 
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `
                    linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 30%),
                    radial-gradient(ellipse at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.08) 0%, transparent 50%)
                  `,
                }}
              />

              {/* Vignette */}
              <div className="absolute inset-0 pointer-events-none" 
                style={{ background: 'radial-gradient(circle, transparent 50%, rgba(0,0,0,0.5) 100%)' }} 
              />
            </div>

            {/* Bottom info */}
            <div className="absolute bottom-3 left-0 right-0 text-center px-4">
              <h3 
                className="text-base font-bold mb-0.5"
                style={{
                  background: holoLetters ? holoGradient : metal.text,
                  backgroundClip: holoLetters ? 'text' : 'unset',
                  WebkitBackgroundClip: holoLetters ? 'text' : 'unset',
                  WebkitTextFillColor: holoLetters ? 'transparent' : metal.text,
                  color: holoLetters ? 'transparent' : metal.text,
                }}
              >
                {name}
              </h3>
              <p 
                className="text-lg font-black"
                style={{
                  background: holoGradient,
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {price}
              </p>
            </div>

            {/* NFT sticker */}
            {holoSticker && (
              <div className="absolute top-3 right-3 w-10 h-10">
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(from ${holoAngle}deg,
                      #ff6b6b, #feca57, #48dbfb, #ff9ff3, #54a0ff, #5f27cd, #ff6b6b)`,
                    boxShadow: '0 0 15px rgba(255,255,255,0.4)',
                  }}
                />
                <div 
                  className="absolute inset-1 rounded-full flex items-center justify-center"
                  style={{ background: metal.frame }}
                >
                  <span className="text-[8px] font-black text-white">NFT</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ===== BACK - Certificate ===== */}
        <div
          className="absolute inset-0 rounded-xl overflow-hidden"
          style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}
        >
          {/* Back edge */}
          <div
            className="absolute inset-0 rounded-xl"
            style={{
              background: metal.edge,
              boxShadow: `0 6px 0 ${metal.shadow}, 0 8px 25px rgba(0,0,0,0.5)`,
            }}
          />

          {/* Back frame */}
          <div
            className="absolute rounded-xl"
            style={{
              inset: 2,
              background: `linear-gradient(180deg, ${metal.highlight}30 0%, ${metal.frame} 50%, ${metal.frame} 100%)`,
            }}
          />

          {/* Back surface with pattern */}
          <div
            className="absolute rounded-lg overflow-hidden"
            style={{ inset: borderWidth }}
          >
            <div 
              className="absolute inset-0"
              style={{
                background: `
                  repeating-linear-gradient(45deg, 
                    transparent 0px, transparent 8px, 
                    ${metal.highlight}08 8px, ${metal.highlight}08 9px),
                  repeating-linear-gradient(-45deg, 
                    transparent 0px, transparent 8px, 
                    ${metal.highlight}06 8px, ${metal.highlight}06 9px),
                  ${metal.surface}
                `,
              }}
            />

            <div className="relative h-full flex flex-col p-5">
              {/* Certificate header */}
              <div className="text-center mb-4">
                <div 
                  className="inline-block px-4 py-1.5 rounded-md mb-2"
                  style={{ background: holoGradient }}
                >
                  <span className="text-[10px] font-bold tracking-widest text-white">CERTIFICADO DE AUTENTICIDADE</span>
                </div>
                <h3 
                  className="text-lg font-bold"
                  style={{
                    background: holoGradient,
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {name}
                </h3>
                <p className="text-xs text-gray-500">{collection}</p>
              </div>

              {/* Info grid */}
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Token ID', value: certificate.tokenId || '#00001' },
                    { label: 'Edicao', value: edition },
                    { label: 'Rede', value: certificate.blockchain || 'Ethereum' },
                    { label: 'Criacao', value: certificate.createdAt || '2025' },
                  ].map((item, i) => (
                    <div 
                      key={i} 
                      className="p-2 rounded"
                      style={{ background: `${metal.highlight}10`, border: `1px solid ${metal.highlight}15` }}
                    >
                      <p className="text-[9px] uppercase text-gray-500">{item.label}</p>
                      <p className="text-xs font-mono text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-center text-[10px] text-gray-600 pt-3">Toque para voltar</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default TraditionalCard;