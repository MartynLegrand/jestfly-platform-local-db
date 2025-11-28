import React, { useState, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Sparkles, ArrowRight, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const NFTCard3D = ({ nft, index, isActive, onHover }) => {
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setRotation({
      x: (y - 0.5) * -20,
      y: (x - 0.5) * 20,
    });
  };

  const handleMouseLeave = () => {
    setRotation({ x: 0, y: 0 });
  };

  const rarityColors = {
    common: 'from-gray-400 to-gray-600',
    rare: 'from-blue-400 to-blue-600',
    epic: 'from-purple-400 to-purple-600',
    legendary: 'from-amber-400 to-orange-500',
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={() => onHover(index)}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      style={{
        perspective: 1000,
        transformStyle: 'preserve-3d',
      }}
      className="group cursor-pointer"
    >
      <motion.div
        animate={{
          rotateX: rotation.x,
          rotateY: rotation.y,
          scale: isActive ? 1.05 : 1,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="relative"
      >
        {/* Glow effect */}
        <div 
          className={cn(
            "absolute -inset-2 rounded-2xl blur-xl opacity-0 group-hover:opacity-50 transition-opacity",
            `bg-gradient-to-br ${rarityColors[nft.rarity] || rarityColors.common}`
          )}
        />

        {/* Card */}
        <div className="relative bg-[#0a0a15] border border-white/10 rounded-xl overflow-hidden">
          {/* Image */}
          <div className="relative aspect-square overflow-hidden">
            <img 
              src={nft.image}
              alt={nft.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            
            {/* Holographic overlay */}
            <motion.div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(${rotation.y * 10 + 135}deg, 
                  transparent 20%, 
                  rgba(255,255,255,0.1) 40%, 
                  rgba(255,255,255,0.2) 50%, 
                  rgba(255,255,255,0.1) 60%, 
                  transparent 80%)`,
              }}
            />

            {/* Rarity badge */}
            <div className="absolute top-3 left-3">
              <JBadge 
                variant="outline" 
                className={cn(
                  "backdrop-blur-sm border-0",
                  nft.rarity === 'legendary' && "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400",
                  nft.rarity === 'epic' && "bg-purple-500/20 text-purple-400",
                  nft.rarity === 'rare' && "bg-blue-500/20 text-blue-400",
                )}
              >
                {nft.rarity}
              </JBadge>
            </div>

            {/* Favorite */}
            <button className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Star className="h-4 w-4 text-white" />
            </button>
          </div>

          {/* Info */}
          <div className="p-4">
            <h4 className="font-semibold text-white truncate">{nft.name}</h4>
            <p className="text-sm text-gray-500 truncate">{nft.artist}</p>
            <div className="flex items-center justify-between mt-3">
              <div>
                <p className="text-xs text-gray-500">Price</p>
                <p className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                  {nft.price} JC
                </p>
              </div>
              <JButton size="sm" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="h-4 w-4" />
              </JButton>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default function NFTShowcase3D({
  title = "Collect Unique Digital Art",
  subtitle = "JestTokens are more than collectibles—they're keys to exclusive experiences.",
  nfts = [],
  ctaText = "Browse Collection",
  onCta,
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const containerRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], [100, -100]);

  // Default NFTs if none provided
  const displayNfts = nfts.length > 0 ? nfts : [
    { id: 1, name: "Cosmic Dreams", artist: "Luna Star", price: "250", rarity: "legendary", image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80" },
    { id: 2, name: "Neon Nights", artist: "DJ Blaze", price: "180", rarity: "epic", image: "https://images.unsplash.com/photo-1634017839464-5c339bbe3c35?w=400&q=80" },
    { id: 3, name: "Sound Wave", artist: "Echo", price: "320", rarity: "rare", image: "https://images.unsplash.com/photo-1633218388467-539651dcf81a?w=400&q=80" },
    { id: 4, name: "Digital Soul", artist: "Aria", price: "420", rarity: "legendary", image: "https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?w=400&q=80" },
  ];

  return (
    <section ref={containerRef} className="relative py-24 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-500/5 to-transparent" />
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <JBadge variant="info" className="mb-4">
              <Sparkles className="h-3 w-3 mr-1" />
              JestTokens
            </JBadge>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              {title}
            </h2>
            <p className="text-gray-400 text-lg mb-8 max-w-lg">
              {subtitle}
            </p>
            <JButton glow onClick={onCta}>
              {ctaText}
              <ArrowRight className="ml-2 h-4 w-4" />
            </JButton>
          </motion.div>

          {/* NFT Grid */}
          <motion.div style={{ y }} className="grid grid-cols-2 gap-4">
            {displayNfts.map((nft, idx) => (
              <NFTCard3D
                key={nft.id}
                nft={nft}
                index={idx}
                isActive={activeIndex === idx}
                onHover={setActiveIndex}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}