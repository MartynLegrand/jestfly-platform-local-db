import React, { useRef, useState } from 'react';
import { cn } from "@/lib/utils";
import { Crown, Shield } from "lucide-react";

export default function PremiumCard({
  name = "Premium NFT",
  collection = "Elite Collection",
  rarity = "legendary",
  price = "1000",
  currency = "JC",
  edition = "1",
  totalEditions = "50",
  imageUrl,
  artistName,
  attributes = [],
  primaryColor = "#FFD700",
  secondaryColor = "#000000",
  holoSticker = true,
  className
}) {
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
    setRotateX(((centerY - y) / centerY) * 12);
    setRotateY(((x - centerX) / centerX) * 12);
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
      className={cn("relative w-[340px] h-[480px] cursor-pointer", className)}
      style={{ perspective: "1000px" }}
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(40px)`,
          transformStyle: "preserve-3d"
        }}
      >
        {/* Depth layer */}
        <div
          className="absolute inset-0 rounded-2xl"
          style={{
            background: `linear-gradient(135deg, ${primaryColor}dd, ${primaryColor}99)`,
            transform: "translateZ(-30px)",
            boxShadow: `0 35px 90px ${primaryColor}50`
          }}
        />

        {/* Golden frame */}
        <div
          className="absolute inset-0 rounded-2xl p-[5px]"
          style={{
            background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}dd, ${primaryColor}bb)`,
            boxShadow: `0 0 50px ${primaryColor}60`
          }}
        >
          {/* Frame shine */}
          <div
            className="absolute inset-0 rounded-2xl opacity-50"
            style={{
              background: `linear-gradient(${shineX * 3.6}deg, transparent 30%, rgba(255,255,255,0.9) 50%, transparent 70%)`
            }}
          />

          {/* Inner black background */}
          <div
            className="relative w-full h-full rounded-xl overflow-hidden"
            style={{ background: `linear-gradient(135deg, ${secondaryColor}, ${secondaryColor}ee)` }}
          >
            {/* Glass layer */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />

            {/* Premium badge */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
              <div
                className="px-5 py-2 rounded-full border-2 shadow-lg flex items-center gap-2"
                style={{
                  background: `linear-gradient(90deg, ${primaryColor}, ${primaryColor}ee)`,
                  borderColor: secondaryColor,
                  boxShadow: `0 4px 25px ${primaryColor}80`
                }}
              >
                <Crown className="h-4 w-4" style={{ color: secondaryColor }} />
                <span className="text-xs font-black tracking-wider" style={{ color: secondaryColor }}>PREMIUM</span>
              </div>
            </div>

            {/* Holo sticker */}
            {holoSticker && (
              <div className="absolute top-4 right-4 z-10">
                <div className="relative w-14 h-14">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `conic-gradient(from ${shineX * 3.6}deg,
                        #ff0080, #ff8c00, #40e0d0, #00ff00, #ff1493,
                        #00bfff, #ffd700, #ff69b4, #ff0080)`,
                      animation: "spin 4s linear infinite"
                    }}
                  />
                  <div
                    className="absolute inset-[2px] rounded-full backdrop-blur-sm flex items-center justify-center border border-white/30"
                    style={{ backgroundColor: `${secondaryColor}cc` }}
                  >
                    <Shield className="h-7 w-7" style={{ color: primaryColor, filter: `drop-shadow(0 0 8px ${primaryColor}80)` }} />
                  </div>
                </div>
              </div>
            )}

            {/* Content */}
            <div className="absolute inset-0 p-5 pt-8 flex flex-col">
              
              {/* Header */}
              <div className="mb-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 pr-16">
                    <h3
                      className="text-2xl font-black leading-tight"
                      style={{
                        color: "transparent",
                        backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}dd)`,
                        backgroundClip: "text",
                        WebkitBackgroundClip: "text",
                        filter: `drop-shadow(0 2px 10px ${primaryColor}99)`
                      }}
                    >
                      {name}
                    </h3>
                    <p className="text-sm text-gray-300 mt-1">{collection}</p>
                    {artistName && <p className="text-xs mt-1" style={{ color: primaryColor }}>by {artistName}</p>}
                  </div>
                </div>
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 backdrop-blur-md rounded-full border"
                  style={{
                    background: `${primaryColor}20`,
                    borderColor: `${primaryColor}50`
                  }}
                >
                  <span className="text-xs font-mono font-bold" style={{ color: primaryColor }}>
                    #{edition}/{totalEditions}
                  </span>
                </div>
              </div>

              {/* Image area */}
              <div
                className="flex-1 rounded-xl overflow-hidden relative"
                style={{ border: `3px solid ${primaryColor}99` }}
              >
                {imageUrl ? (
                  <img src={imageUrl} alt={name} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{ background: `linear-gradient(135deg, ${primaryColor}30, ${secondaryColor})` }}
                  />
                )}

                <div className="absolute inset-0 flex items-center justify-center">
                  {!imageUrl && (
                    <div className="w-4/5 h-4/5 backdrop-blur-md bg-white/10 border border-white/20 rounded-lg flex items-center justify-center">
                      <Crown className="h-20 w-20 opacity-30" style={{ color: primaryColor }} />
                    </div>
                  )}
                </div>

                {/* Shine overlay */}
                <div
                  className="absolute inset-0 opacity-40 mix-blend-overlay pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at ${shineX}% ${shineY}%, ${primaryColor} 0%, transparent 60%)`
                  }}
                />
              </div>

              {/* Footer */}
              <div className="mt-4">
                <div
                  className="flex items-center justify-between px-4 py-3 backdrop-blur-xl rounded-xl border"
                  style={{
                    background: `${primaryColor}15`,
                    borderColor: `${primaryColor}60`
                  }}
                >
                  <span className="text-sm text-gray-300">Value</span>
                  <span
                    className="text-xl font-black"
                    style={{
                      color: "transparent",
                      backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}dd)`,
                      backgroundClip: "text",
                      WebkitBackgroundClip: "text"
                    }}
                  >
                    {price} {currency}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}