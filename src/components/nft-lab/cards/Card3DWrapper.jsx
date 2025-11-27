import React from 'react';

/**
 * Wrapper that adds 3D thickness/depth effect to any card
 * Creates the illusion of a physical card with edges
 */
const Card3DWrapper = ({ 
  children, 
  thickness = 8, 
  edgeColor = '#1a1a2e',
  highlightColor = 'rgba(255,255,255,0.1)',
  shadowColor = 'rgba(0,0,0,0.5)',
  rotateX = 0,
  rotateY = 0,
  className = '',
}) => {
  // Calculate edge visibility based on rotation
  const showRightEdge = rotateY < 0;
  const showLeftEdge = rotateY > 0;
  const showBottomEdge = rotateX < 0;
  const showTopEdge = rotateX > 0;

  const edgeIntensity = Math.min(Math.abs(rotateY) / 45, 1);
  const verticalEdgeIntensity = Math.min(Math.abs(rotateX) / 45, 1);

  return (
    <div 
      className={`relative ${className}`}
      style={{ 
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Main card face */}
      <div style={{ transformStyle: 'preserve-3d' }}>
        {children}
      </div>

      {/* Right edge */}
      {showRightEdge && (
        <div
          className="absolute top-0 right-0 h-full pointer-events-none"
          style={{
            width: `${thickness}px`,
            background: `linear-gradient(90deg, ${edgeColor}, ${highlightColor})`,
            transform: `translateX(100%) rotateY(90deg)`,
            transformOrigin: 'left center',
            opacity: edgeIntensity,
            boxShadow: `inset -2px 0 ${thickness}px ${shadowColor}`,
          }}
        />
      )}

      {/* Left edge */}
      {showLeftEdge && (
        <div
          className="absolute top-0 left-0 h-full pointer-events-none"
          style={{
            width: `${thickness}px`,
            background: `linear-gradient(270deg, ${edgeColor}, ${highlightColor})`,
            transform: `translateX(-100%) rotateY(-90deg)`,
            transformOrigin: 'right center',
            opacity: edgeIntensity,
            boxShadow: `inset 2px 0 ${thickness}px ${shadowColor}`,
          }}
        />
      )}

      {/* Bottom edge */}
      {showBottomEdge && (
        <div
          className="absolute bottom-0 left-0 w-full pointer-events-none"
          style={{
            height: `${thickness}px`,
            background: `linear-gradient(180deg, ${edgeColor}, ${shadowColor})`,
            transform: `translateY(100%) rotateX(-90deg)`,
            transformOrigin: 'top center',
            opacity: verticalEdgeIntensity,
          }}
        />
      )}

      {/* Top edge */}
      {showTopEdge && (
        <div
          className="absolute top-0 left-0 w-full pointer-events-none"
          style={{
            height: `${thickness}px`,
            background: `linear-gradient(0deg, ${edgeColor}, ${highlightColor})`,
            transform: `translateY(-100%) rotateX(90deg)`,
            transformOrigin: 'bottom center',
            opacity: verticalEdgeIntensity,
          }}
        />
      )}
    </div>
  );
};

export default Card3DWrapper;