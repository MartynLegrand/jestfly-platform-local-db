import React from "react";
import { cn } from "@/lib/utils";

/**
 * Spotlight - Aceternity-inspired spotlight effect component
 * Creates a radial gradient spotlight that animates into view
 */
export const Spotlight = ({ className, fill = "white" }) => {
  return (
    <svg
      className={cn(
        "animate-spotlight pointer-events-none absolute z-[1] h-[169%] w-[138%] lg:w-[84%] opacity-0",
        className
      )}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 3787 2842"
      fill="none"
    >
      <g filter="url(#filter)">
        <ellipse
          cx="1924.71"
          cy="273.501"
          rx="1924.71"
          ry="273.501"
          transform="matrix(-0.822377 -0.568943 -0.568943 0.822377 3631.88 2291.09)"
          fill={fill}
          fillOpacity="0.21"
        />
      </g>
      <defs>
        <filter
          id="filter"
          x="0.860352"
          y="0.838989"
          width="3785.16"
          height="2840.26"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend
            mode="normal"
            in="SourceGraphic"
            in2="BackgroundImageFix"
            result="shape"
          />
          <feGaussianBlur
            stdDeviation="151"
            result="effect1_foregroundBlur_1065_8"
          />
        </filter>
      </defs>
    </svg>
  );
};

/**
 * SpotlightCard - A card wrapper with spotlight effect
 */
export const SpotlightCard = ({ 
  children, 
  className,
  spotlightColor = "rgba(79, 70, 229, 0.35)",
  spotlightSize = 400,
}) => {
  const [position, setPosition] = React.useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = React.useState(false);
  const cardRef = React.useRef(null);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative overflow-hidden rounded-2xl",
        "bg-surface/80 backdrop-blur-xl",
        "border border-white/[0.08]",
        "transition-all duration-500",
        isHovered && "border-white/[0.15] shadow-2xl",
        className
      )}
    >
      {/* Spotlight gradient that follows cursor */}
      <div
        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-500"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(${spotlightSize}px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 40%)`,
        }}
      />
      
      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

/**
 * SpotlightBorder - Card with animated gradient border on hover
 */
export const SpotlightBorder = ({
  children,
  className,
  borderColor = "rgba(79, 70, 229, 0.5)",
}) => {
  const [position, setPosition] = React.useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = React.useState(false);
  const cardRef = React.useRef(null);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative p-[1px] rounded-2xl overflow-hidden",
        "transition-all duration-300",
        className
      )}
      style={{
        background: isHovered 
          ? `radial-gradient(300px circle at ${position.x}px ${position.y}px, ${borderColor}, transparent 40%)`
          : 'transparent',
      }}
    >
      <div className="relative rounded-2xl bg-surface/95 backdrop-blur-xl h-full">
        {children}
      </div>
    </div>
  );
};

export default Spotlight;