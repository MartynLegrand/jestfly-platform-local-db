import React, { useMemo } from 'react';
import { cn } from "@/lib/utils";

export default function MiniMap({ 
  nodes, 
  edges, 
  viewportBounds, 
  scale, 
  offset,
  canvasSize = { width: 2000, height: 2000 },
  onNavigate 
}) {
  const MINIMAP_WIDTH = 160;
  const MINIMAP_HEIGHT = 100;

  // Calculate bounds of all nodes
  const bounds = useMemo(() => {
    if (nodes.length === 0) {
      return { minX: 0, minY: 0, maxX: canvasSize.width, maxY: canvasSize.height };
    }
    
    const xs = nodes.map(n => n.x);
    const ys = nodes.map(n => n.y);
    
    return {
      minX: Math.min(...xs, 0) - 100,
      minY: Math.min(...ys, 0) - 100,
      maxX: Math.max(...xs.map((x, i) => x + 220)) + 100,
      maxY: Math.max(...ys.map((y, i) => y + 100)) + 100
    };
  }, [nodes, canvasSize]);

  const contentWidth = bounds.maxX - bounds.minX;
  const contentHeight = bounds.maxY - bounds.minY;
  
  // Scale to fit minimap
  const scaleX = MINIMAP_WIDTH / contentWidth;
  const scaleY = MINIMAP_HEIGHT / contentHeight;
  const miniScale = Math.min(scaleX, scaleY, 1);

  // Transform position to minimap coordinates
  const toMinimap = (x, y) => ({
    x: (x - bounds.minX) * miniScale,
    y: (y - bounds.minY) * miniScale
  });

  // Viewport rectangle
  const viewportWidth = (viewportBounds?.width || 800) / scale;
  const viewportHeight = (viewportBounds?.height || 600) / scale;
  const viewportX = -offset.x / scale;
  const viewportY = -offset.y / scale;
  
  const miniViewport = toMinimap(viewportX, viewportY);
  const miniViewportSize = {
    width: viewportWidth * miniScale,
    height: viewportHeight * miniScale
  };

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    
    // Convert back to canvas coordinates
    const canvasX = (clickX / miniScale) + bounds.minX;
    const canvasY = (clickY / miniScale) + bounds.minY;
    
    onNavigate?.({ 
      x: -(canvasX - viewportWidth / 2) * scale, 
      y: -(canvasY - viewportHeight / 2) * scale 
    });
  };

  return (
    <div 
      className="bg-surface/90 backdrop-blur-sm border border-borderSubtle rounded-lg overflow-hidden cursor-pointer"
      style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
      onClick={handleClick}
    >
      <svg width={MINIMAP_WIDTH} height={MINIMAP_HEIGHT}>
        {/* Background grid */}
        <defs>
          <pattern id="miniGrid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#miniGrid)" />

        {/* Edges */}
        {edges.map(edge => {
          const sourceNode = nodes.find(n => n.id === edge.source);
          const targetNode = nodes.find(n => n.id === edge.target);
          if (!sourceNode || !targetNode) return null;
          
          const from = toMinimap(sourceNode.x + 110, sourceNode.y + 40);
          const to = toMinimap(targetNode.x, targetNode.y + 40);
          
          return (
            <line
              key={edge.id}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="rgba(79, 70, 229, 0.5)"
              strokeWidth="1"
            />
          );
        })}

        {/* Nodes */}
        {nodes.map(node => {
          const pos = toMinimap(node.x, node.y);
          return (
            <rect
              key={node.id}
              x={pos.x}
              y={pos.y}
              width={Math.max(220 * miniScale, 4)}
              height={Math.max(60 * miniScale, 3)}
              rx="2"
              fill="rgba(79, 70, 229, 0.6)"
              stroke="rgba(79, 70, 229, 0.8)"
              strokeWidth="0.5"
            />
          );
        })}

        {/* Viewport rectangle */}
        <rect
          x={Math.max(0, miniViewport.x)}
          y={Math.max(0, miniViewport.y)}
          width={Math.min(miniViewportSize.width, MINIMAP_WIDTH - miniViewport.x)}
          height={Math.min(miniViewportSize.height, MINIMAP_HEIGHT - miniViewport.y)}
          fill="rgba(255,255,255,0.1)"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1"
          rx="2"
        />
      </svg>
    </div>
  );
}