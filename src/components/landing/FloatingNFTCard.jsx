/**
 * FloatingNFTCard - Card 3D flutuante para showcase de NFT
 * Efeito de rotação com mouse e animação de hover
 */

import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Sparkles, Heart, Eye } from 'lucide-react';
import JBadge from '@/components/ui/JBadge';

const RARITY_COLORS = {
  common: 'from-gray-500/20 to-gray-600/20',
  uncommon: 'from-green-500/20 to-emerald-600/20',
  rare: 'from-blue-500/20 to-cyan-600/20',
  epic: 'from-purple-500/20 to-violet-600/20',
  legendary: 'from-amber-500/20 to-orange-600/20',
  mythic: 'from-pink-500/20 to-rose-600/20',
};

const RARITY_BORDER = {
  common: 'border-gray-500/30',
  uncommon: 'border-green-500/30',
  rare: 'border-blue-500/30',
  epic: 'border-purple-500/30',
  legendary: 'border-amber-500/30',
  mythic: 'border-pink-500/30',
};

export default function FloatingNFTCard({
  image,
  title,
  artist,
  price,
  rarity = 'rare',
  likes = 0,
  views = 0,
  edition,
  totalEditions,
  onClick,
  className = '',
}) {
  const cardRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ['12deg', '-12deg']);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ['-12deg', '12deg']);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    x.set((e.clientX - centerX) / rect.width);
    y.set((e.clientY - centerY) / rect.height);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    setIsHovered(false);
  };

  return (
    <motion.div
      ref={cardRef}
      className={`relative cursor-pointer ${className}`}
      style={{
        perspective: '1000px',
        transformStyle: 'preserve-3d',
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
    >
      <motion.div
        className={`
          relative overflow-hidden rounded-2xl 
          bg-gradient-to-br ${RARITY_COLORS[rarity]}
          border ${RARITY_BORDER[rarity]}
          backdrop-blur-sm
        `}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Shine effect */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent pointer-events-none"
          style={{
            opacity: isHovered ? 0.5 : 0,
            transition: 'opacity 0.3s',
          }}
        />

        {/* Image */}
        <div className="relative aspect-square overflow-hidden">
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500"
            style={{
              transform: isHovered ? 'scale(1.1)' : 'scale(1)',
            }}
          />

          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Top badges */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
            <JBadge variant={rarity === 'legendary' || rarity === 'mythic' ? 'warning' : 'secondary'}>
              <Sparkles className="h-3 w-3 mr-1" />
              {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
            </JBadge>

            {edition && (
              <JBadge variant="secondary">
                #{edition}/{totalEditions}
              </JBadge>
            )}
          </div>

          {/* Stats overlay */}
          <motion.div
            className="absolute bottom-3 left-3 right-3 flex gap-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
          >
            <span className="flex items-center gap-1 text-xs text-white/80">
              <Heart className="h-3 w-3" />
              {likes}
            </span>
            <span className="flex items-center gap-1 text-xs text-white/80">
              <Eye className="h-3 w-3" />
              {views}
            </span>
          </motion.div>
        </div>

        {/* Content */}
        <div className="p-4" style={{ transform: 'translateZ(20px)' }}>
          <h3 className="font-semibold text-white truncate">{title}</h3>
          <p className="text-sm text-gray-400 truncate">{artist}</p>

          <div className="mt-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Preço</p>
              <p className="font-bold text-white">{price} JC</p>
            </div>

            <motion.button
              className="px-4 py-2 rounded-lg bg-primary/20 text-primary text-sm font-medium border border-primary/30 hover:bg-primary/30 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Comprar
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Glow effect */}
      <motion.div
        className={`absolute -inset-2 rounded-3xl bg-gradient-to-br ${RARITY_COLORS[rarity]} blur-xl -z-10`}
        animate={{
          opacity: isHovered ? 0.6 : 0.3,
        }}
      />
    </motion.div>
  );
}