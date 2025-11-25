import React from 'react';
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const BackgroundRippleEffect = ({ 
  className,
  color = "rgba(79, 70, 229, 0.1)",
  count = 3 
}) => {
  return (
    <div className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: '50%',
            top: '50%',
            backgroundColor: color,
          }}
          initial={{ 
            width: 100, 
            height: 100, 
            x: '-50%', 
            y: '-50%',
            opacity: 0.6 
          }}
          animate={{ 
            width: [100, 800], 
            height: [100, 800],
            opacity: [0.6, 0]
          }}
          transition={{
            duration: 4,
            delay: i * 1.3,
            repeat: Infinity,
            ease: "easeOut"
          }}
        />
      ))}
    </div>
  );
};

export default BackgroundRippleEffect;