import React, { useState, useRef, useEffect } from 'react';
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
  suit = "spades",
  number = "A",
  // Advanced controls
  cardStock = "metallic", // metallic, linen, plastic, vintage
  cornerStyle = "classic",
  suitSize = 60,
  borderWidth = 12,
  patternDensity = 50,
  edgeWear = 0,
  // New controls - Black Iron style
  holoLetters = true,
  holoIcons = true,
  glassDepth = 50,
  parallaxIntensity = 30,
  metalType = "blackiron", // blackiron, silver, gold
  stickerType = "holo",
  showBorderGlow = false, // Removido luz de borda por padrão
  showReflection = false, // Removido reflexo por padrão
  // Certificate
  certificate = {},
  hasPhysicalProduct = false,
  productImages = [],
  onFlip,
}) => {
  const cardRef = useRef(null);
  const canvasRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const [isHovered, setIsHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [processedImage, setProcessedImage] = useState(null);

  const suitConfig = {
    spades: { symbol: '♠', unicode: '♠' },
    hearts: { symbol: '♥', unicode: '♥' },
    diamonds: { symbol: '♦', unicode: '♦' },
    clubs: { symbol: '♣', unicode: '♣' },
  };

  const metalColors = {
    blackiron: {
      primary: '#0d0d0f',
      secondary: '#050507',
      highlight: '#1a1a1e',
      shine: 'rgba(255,255,255,0.08)',
      texture: 'linear-gradient(180deg, #0d0d0f 0%, #050507 50%, #0a0a0c 100%)',
    },
    black: {
      primary: '#1a1a1a',
      secondary: '#0a0a0a',
      highlight: '#3a3a3a',
      shine: 'rgba(255,255,255,0.15)',
      texture: 'linear-gradient(180deg, #1a1a1a 0%, #0a0a0a 50%, #1a1a1a 100%)',
    },
    silver: {
      primary: '#2a2a3a',
      secondary: '#1a1a2a',
      highlight: '#4a4a5a',
      shine: 'rgba(200,200,220,0.2)',
      texture: 'linear-gradient(180deg, #2a2a3a 0%, #1a1a2a 50%, #2a2a3a 100%)',
    },
    gold: {
      primary: '#2a2518',
      secondary: '#1a1810',
      highlight: '#4a4530',
      shine: 'rgba(255,215,0,0.15)',
      texture: 'linear-gradient(180deg, #2a2518 0%, #1a1810 50%, #2a2518 100%)',
    },
  };

  const currentMetal = metalColors[metalType];
  const currentSuit = suitConfig[suit];

  // Process image to look like a card drawing
  useEffect(() => {
    if (!imageUrl || !canvasRef.current) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = img.width;
      canvas.height = img.height;

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Get image data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      // Apply edge detection / posterize effect for card-like look
      for (let i = 0; i < data.length; i += 4) {
        // Convert to grayscale
        const gray = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
        
        // Posterize (reduce colors)
        const posterized = Math.round(gray / 51) * 51;
        
        // Increase contrast
        const contrast = ((posterized / 255 - 0.5) * 1.5 + 0.5) * 255;
        
        data[i] = contrast;
        data[i + 1] = contrast;
        data[i + 2] = contrast;
      }

      ctx.putImageData(imageData, 0, 0);

      // Apply edge enhancement
      ctx.globalCompositeOperation = 'multiply';
      ctx.filter = 'contrast(1.3) brightness(1.1)';
      ctx.drawImage(canvas, 0, 0);

      setProcessedImage(canvas.toDataURL());
    };
    img.src = imageUrl;
  }, [imageUrl]);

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

  // Inverse parallax
  const imageParallaxX = (mouseX - 50) * (parallaxIntensity / 100) * -1;
  const imageParallaxY = (mouseY - 50) * (parallaxIntensity / 100) * -1;

  const holoGradient = `linear-gradient(${mouseX * 3.6}deg, 
    rgba(255,0,128,0.6), 
    rgba(255,140,0,0.6), 
    rgba(64,224,208,0.6), 
    rgba(138,43,226,0.6), 
    rgba(255,0,128,0.6))`;

  const renderSuitSymbol = (isHolo = false) => (
    <span
      style={{
        fontSize: `${suitSize}px`,
        background: isHolo && holoIcons ? holoGradient : currentMetal.highlight,
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        filter: isHolo && holoIcons ? 'drop-shadow(0 0 10px rgba(255,255,255,0.5))' : 'none',
      }}
    >
      {currentSuit.symbol}
    </span>
  );

  const renderNumber = (isHolo = false) => (
    <span
      className="font-bold"
      style={{
        fontSize: '28px',
        background: isHolo && holoLetters ? holoGradient : currentMetal.highlight,
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        filter: isHolo && holoLetters ? 'drop-shadow(0 0 8px rgba(255,255,255,0.5))' : 'none',
      }}
    >
      {number}
    </span>
  );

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
      {/* Hidden canvas for image processing */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Metallic shadow */}
      <div
        className="absolute inset-4 rounded-2xl blur-2xl transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.2), rgba(0,0,0,0.4) 70%)`,
          opacity: isHovered ? 0.8 : 0.4,
          transform: `translateY(${isHovered ? 15 : 10}px)`,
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
        {/* FRONT - Black Iron Style */}
        <div
          className="absolute inset-0 overflow-hidden backface-hidden rounded-2xl"
          style={{
            background: currentMetal.texture || `linear-gradient(135deg, ${currentMetal.primary} 0%, ${currentMetal.secondary} 50%, ${currentMetal.primary} 100%)`,
            boxShadow: showBorderGlow 
              ? `0 0 0 1px ${currentMetal.highlight}50, 0 2px 4px rgba(0,0,0,0.3), 0 8px 16px rgba(0,0,0,0.3), inset 0 1px 0 ${currentMetal.shine}`
              : `0 2px 4px rgba(0,0,0,0.4), 0 8px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.03)`,
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Subtle metallic shine - only if enabled */}
          {showReflection && (
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `linear-gradient(${mouseX * 1.8 + 90}deg, 
                transparent 0%, 
                ${currentMetal.shine} 45%, 
                rgba(255,255,255,0.2) 50%, 
                ${currentMetal.shine} 55%, 
                transparent 100%)`,
              opacity: isHovered ? 0.6 : 0.2,
            }}
          />
          )}

          {/* Subtle texture */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Border frame */}
          <div
            className="absolute rounded-2xl pointer-events-none"
            style={{
              inset: `${borderWidth}px`,
              border: `1px solid ${currentMetal.highlight}60`,
              boxShadow: `inset 0 0 0 1px rgba(0,0,0,0.3)`,
            }}
          />

          {/* Top left corner */}
          <div className="absolute top-4 left-4 flex flex-col items-center">
            {renderNumber(true)}
            {renderSuitSymbol(true)}
          </div>

          {/* Bottom right corner (inverted) */}
          <div className="absolute bottom-4 right-4 flex flex-col items-center rotate-180">
            {renderNumber(true)}
            {renderSuitSymbol(true)}
          </div>

          {/* Center content - Image with glass effect */}
          <div 
            className="absolute rounded-xl overflow-hidden"
            style={{
              top: '80px',
              left: '50px',
              right: '50px',
              bottom: '120px',
              boxShadow: `
                inset 0 0 ${glassDepth}px rgba(0,0,0,0.6),
                0 0 0 1px rgba(255,255,255,0.1),
                inset 0 2px 0 rgba(255,255,255,0.1)
              `,
            }}
          >
            {/* Image with inverse parallax */}
            <div
              className="absolute inset-0 transition-transform duration-100 ease-out"
              style={{
                transform: `translate(${imageParallaxX}px, ${imageParallaxY}px) scale(1.15)`,
              }}
            >
              {videoUrl ? (
                <video src={videoUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
              ) : processedImage ? (
                <img src={processedImage} alt={name} className="w-full h-full object-cover" style={{ filter: 'sepia(20%) contrast(1.1)' }} />
              ) : (
                <div 
                  className="w-full h-full flex items-center justify-center"
                  style={{ background: currentMetal.secondary }}
                >
                  <span
                    style={{
                      fontSize: '120px',
                      background: holoGradient,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: 'drop-shadow(0 0 20px rgba(255,255,255,0.3))',
                    }}
                  >
                    {currentSuit.symbol}
                  </span>
                </div>
              )}
            </div>

            {/* Glass overlay */}
            <div 
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `
                  linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 30%),
                  linear-gradient(0deg, rgba(0,0,0,0.4) 0%, transparent 30%),
                  radial-gradient(ellipse 100% 60% at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.15) 0%, transparent 50%)
                `,
              }}
            />

            {/* Glass edge */}
            <div 
              className="absolute inset-0 pointer-events-none rounded-xl"
              style={{
                border: '1px solid rgba(255,255,255,0.15)',
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2)`,
              }}
            />
          </div>

          {/* Center info overlay */}
          <div 
            className="absolute left-0 right-0 bottom-4 text-center px-6"
          >
            <h3 
              className="text-lg font-bold mb-1"
              style={{
                background: holoLetters ? holoGradient : 'white',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: holoLetters ? 'drop-shadow(0 0 5px rgba(255,255,255,0.5))' : 'none',
              }}
            >
              {name}
            </h3>
            <p 
              className="text-xl font-bold"
              style={{
                background: holoGradient,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.4))',
              }}
            >
              {price}
            </p>
          </div>

          {/* Holo sticker */}
          {holoSticker && (
            <div 
              className="absolute top-4 right-4"
              style={{
                width: '36px',
                height: '36px',
                background: `conic-gradient(from ${mouseX * 3.6}deg, 
                  #ff6b6b, #feca57, #48dbfb, #ff9ff3, #54a0ff, #ff6b6b)`,
                borderRadius: '50%',
                boxShadow: '0 2px 10px rgba(255,255,255,0.3)',
              }}
            >
              <div 
                className="absolute inset-1 rounded-full flex items-center justify-center"
                style={{ background: currentMetal.primary }}
              >
                <span className="text-[8px] font-bold text-white">NFT</span>
              </div>
            </div>
          )}
        </div>

        {/* BACK - Certificate */}
        <div
          className="absolute inset-0 overflow-hidden backface-hidden rounded-2xl"
          style={{
            background: `linear-gradient(135deg, ${currentMetal.primary} 0%, ${currentMetal.secondary} 100%)`,
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            boxShadow: `0 0 20px rgba(255,255,255,0.1)`,
          }}
        >
          {/* Pattern background */}
          <div 
            className="absolute inset-0 pointer-events-none opacity-10"
            style={{
              background: `repeating-linear-gradient(
                45deg,
                transparent 0px,
                transparent 10px,
                ${currentMetal.highlight} 10px,
                ${currentMetal.highlight} 11px
              )`,
            }}
          />

          <div className="relative h-full flex flex-col p-6">
            <div className="text-center mb-4">
              <div 
                className="inline-block px-4 py-2 rounded-lg mb-2"
                style={{
                  background: holoGradient,
                  boxShadow: '0 0 20px rgba(255,255,255,0.2)',
                }}
              >
                <span className="text-xs font-bold tracking-widest text-white">
                  CERTIFICADO
                </span>
              </div>
              <h3 
                className="text-xl font-bold"
                style={{
                  background: holoGradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {name}
              </h3>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Token ID', value: certificate.tokenId || '#00001' },
                  { label: 'Edição', value: edition },
                  { label: 'Rede', value: certificate.blockchain || 'Ethereum' },
                  { label: 'Criado', value: certificate.createdAt || '2025' },
                ].map((item, i) => (
                  <div key={i} className="p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <p className="text-[10px] text-gray-500 uppercase">{item.label}</p>
                    <p className="text-sm font-mono text-white">{item.value}</p>
                  </div>
                ))}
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

export default TraditionalCard;