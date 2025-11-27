import React from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { cn } from "@/lib/utils";

/**
 * CardLayer - Camada individual do card com efeito de profundidade parallax
 */
const CardLayer = ({
  children,
  depth = 0,
  className,
  style,
  mouseX = 0,
  mouseY = 0,
  ...props
}) => {
  // Quanto maior o depth, mais o layer se move
  const translateX = useTransform(
    useMotionValue(mouseX),
    [-0.5, 0.5],
    [depth * -20, depth * 20]
  );
  const translateY = useTransform(
    useMotionValue(mouseY),
    [-0.5, 0.5],
    [depth * -20, depth * 20]
  );

  return (
    <motion.div
      className={cn("absolute inset-0", className)}
      style={{
        transform: `translate3d(${mouseX * depth * 30}px, ${mouseY * depth * 30}px, ${depth * 50}px)`,
        ...style,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export default CardLayer;