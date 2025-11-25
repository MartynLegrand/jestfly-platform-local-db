import React from 'react';
import { cn } from "@/lib/utils";

const DottedGlowBackground = ({ 
  className,
  glowColor = "rgba(79, 70, 229, 0.15)",
  dotColor = "rgba(255, 255, 255, 0.03)",
  children 
}) => {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* Dotted pattern */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />
      
      {/* Glow effects */}
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-[120px] pointer-events-none"
        style={{ backgroundColor: glowColor }}
      />
      <div 
        className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full blur-[100px] pointer-events-none"
        style={{ backgroundColor: glowColor }}
      />
      
      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

export default DottedGlowBackground;