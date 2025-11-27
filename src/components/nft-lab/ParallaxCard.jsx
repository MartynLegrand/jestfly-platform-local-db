import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { cn } from "@/lib/utils";

/**
 * ParallaxCard - Componente base para cards com efeito 3D/parallax
 * Inspirado em Atropos e react-parallax-tilt
 */
const ParallaxCard = ({
  children,
  className,
  intensity = 15,
  glareEnabled = true,
  glareMaxOpacity = 0.35,
  glareColor = "white",
  perspective = 1000,
  scale = 1.02,
  flipEnabled = true,
  frontContent,
  backContent,
  onFlip,
  style,
  ...props
}) => {
  const cardRef = useRef(null);
  const [isFlipped, setIsFlipped] = useState(false);

  // Motion values para rotação
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Springs para suavizar o movimento
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [intensity, -intensity]), {
    stiffness: 300,
    damping: 30
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-intensity, intensity]), {
    stiffness: 300,
    damping: 30
  });

  // Glare position
  const glareX = useTransform(x, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(y, [-0.5, 0.5], [0, 100]);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const mouseX = (e.clientX - centerX) / rect.width;
    const mouseY = (e.clientY - centerY) / rect.height;
    x.set(mouseX);
    y.set(mouseY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const handleClick = () => {
    if (flipEnabled && backContent) {
      setIsFlipped(!isFlipped);
      onFlip?.(!isFlipped);
    }
  };

  return (
    <div 
      className={cn("relative", className)}
      style={{ perspective: `${perspective}px`, ...style }}
      {...props}
    >
      <motion.div
        ref={cardRef}
        className="relative w-full h-full cursor-pointer"
        style={{
          rotateX: isFlipped ? 180 : rotateX,
          rotateY: isFlipped ? 0 : rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ scale }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {/* Front Side */}
        <motion.div
          className="absolute inset-0 backface-hidden"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {frontContent || children}
          
          {/* Glare Effect */}
          {glareEnabled && (
            <motion.div
              className="absolute inset-0 pointer-events-none rounded-inherit overflow-hidden"
              style={{
                background: useTransform(
                  [glareX, glareY],
                  ([gx, gy]) => `radial-gradient(circle at ${gx}% ${gy}%, ${glareColor} 0%, transparent 60%)`
                ),
                opacity: glareMaxOpacity,
                mixBlendMode: 'overlay',
              }}
            />
          )}
        </motion.div>

        {/* Back Side */}
        {backContent && (
          <motion.div
            className="absolute inset-0 backface-hidden"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              rotateY: 180,
              transform: 'rotateY(180deg)',
            }}
          >
            {backContent}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default ParallaxCard;