import React from 'react';
import { motion } from "framer-motion";

const FadeIn = ({ 
  children, 
  delay = 0, 
  duration = 0.5,
  className,
  ...props 
}) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration, delay, ease: "easeOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const SlideUp = ({ 
  children, 
  delay = 0, 
  duration = 0.5,
  distance = 20,
  className,
  ...props 
}) => (
  <motion.div
    initial={{ opacity: 0, y: distance }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration, delay, ease: "easeOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const SlideInLeft = ({ 
  children, 
  delay = 0, 
  duration = 0.5,
  distance = 30,
  className,
  ...props 
}) => (
  <motion.div
    initial={{ opacity: 0, x: -distance }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration, delay, ease: "easeOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const SlideInRight = ({ 
  children, 
  delay = 0, 
  duration = 0.5,
  distance = 30,
  className,
  ...props 
}) => (
  <motion.div
    initial={{ opacity: 0, x: distance }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration, delay, ease: "easeOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const FloatLoop = ({ 
  children, 
  distance = 10,
  duration = 3,
  className,
  ...props 
}) => (
  <motion.div
    animate={{ y: [-distance/2, distance/2, -distance/2] }}
    transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export const GlowPulse = ({ 
  children, 
  color = "rgba(79, 70, 229, 0.4)",
  className,
  ...props 
}) => (
  <motion.div
    animate={{ 
      boxShadow: [
        `0 0 20px ${color}`,
        `0 0 40px ${color}`,
        `0 0 20px ${color}`
      ]
    }}
    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
    className={className}
    {...props}
  >
    {children}
  </motion.div>
);

export default FadeIn;