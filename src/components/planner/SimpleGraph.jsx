import React, { useState, useEffect, useRef } from 'react';
import { motion } from "framer-motion";
import { 
  Layers, FileText, Sparkles, Gift, Calendar,
  ZoomIn, ZoomOut, Maximize2
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import { cn } from "@/lib/utils";

// Mock data for graph nodes
const mockGraphData = {
  nodes: [
    { id: 'flow-1', type: 'flow', label: 'Album Release', x: 200, y: 150 },
    { id: 'flow-2', type: 'flow', label: 'NFT Collection', x: 400, y: 100 },
    { id: 'note-1', type: 'note', label: 'Marketing Ideas', x: 150, y: 300 },
    { id: 'note-2', type: 'note', label: 'Song Concepts', x: 350, y: 280 },
    { id: 'token-1', type: 'token', label: 'Genesis Token', x: 500, y: 200 },
    { id: 'airdrop-1', type: 'airdrop', label: 'Fan Rewards', x: 300, y: 380 },
    { id: 'event-1', type: 'event', label: 'Live Stream', x: 550, y: 350 },
  ],
  edges: [
    { source: 'flow-1', target: 'note-1' },
    { source: 'flow-1', target: 'note-2' },
    { source: 'flow-2', target: 'token-1' },
    { source: 'note-2', target: 'flow-2' },
    { source: 'token-1', target: 'airdrop-1' },
    { source: 'airdrop-1', target: 'event-1' },
    { source: 'flow-1', target: 'event-1' },
  ]
};

const nodeConfig = {
  flow: { icon: Layers, color: 'emerald', bgColor: 'bg-emerald-500/20', borderColor: 'border-emerald-500/50', textColor: 'text-emerald-400' },
  note: { icon: FileText, color: 'blue', bgColor: 'bg-blue-500/20', borderColor: 'border-blue-500/50', textColor: 'text-blue-400' },
  token: { icon: Sparkles, color: 'purple', bgColor: 'bg-purple-500/20', borderColor: 'border-purple-500/50', textColor: 'text-purple-400' },
  airdrop: { icon: Gift, color: 'amber', bgColor: 'bg-amber-500/20', borderColor: 'border-amber-500/50', textColor: 'text-amber-400' },
  event: { icon: Calendar, color: 'pink', bgColor: 'bg-pink-500/20', borderColor: 'border-pink-500/50', textColor: 'text-pink-400' },
};

export default function SimpleGraph({ data = mockGraphData }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Simple parallax effect
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
    setMousePos({ x: x * 20, y: y * 20 });
  };

  const handleZoom = (direction) => {
    setScale(prev => Math.max(0.5, Math.min(2, prev + direction * 0.2)));
  };

  const handleReset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div className="relative h-[500px] bg-gray-950 rounded-xl overflow-hidden border border-borderSubtle">
      {/* Controls */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <JButton variant="secondary" size="sm" onClick={() => handleZoom(1)}>
          <ZoomIn className="w-4 h-4" />
        </JButton>
        <JButton variant="secondary" size="sm" onClick={() => handleZoom(-1)}>
          <ZoomOut className="w-4 h-4" />
        </JButton>
        <JButton variant="secondary" size="sm" onClick={handleReset}>
          <Maximize2 className="w-4 h-4" />
        </JButton>
      </div>

      {/* Graph Container */}
      <div 
        ref={containerRef}
        className="w-full h-full"
        onMouseMove={handleMouseMove}
      >
        <svg 
          className="w-full h-full"
          style={{ 
            transform: `scale(${scale}) translate(${offset.x}px, ${offset.y}px)`,
            transformOrigin: 'center'
          }}
        >
          {/* Grid Pattern */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Edges */}
          <g>
            {data.edges.map((edge, idx) => {
              const sourceNode = data.nodes.find(n => n.id === edge.source);
              const targetNode = data.nodes.find(n => n.id === edge.target);
              if (!sourceNode || !targetNode) return null;

              const sourceConfig = nodeConfig[sourceNode.type];
              
              return (
                <motion.line
                  key={`edge-${idx}`}
                  x1={sourceNode.x + mousePos.x * 0.5}
                  y1={sourceNode.y + mousePos.y * 0.5}
                  x2={targetNode.x + mousePos.x * 0.5}
                  y2={targetNode.y + mousePos.y * 0.5}
                  stroke={`var(--${sourceConfig.color}-500)`}
                  strokeOpacity={0.3}
                  strokeWidth={2}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, delay: idx * 0.1 }}
                />
              );
            })}
          </g>

          {/* Nodes */}
          <g>
            {data.nodes.map((node, idx) => {
              const config = nodeConfig[node.type];
              const IconComponent = config.icon;
              
              return (
                <motion.g
                  key={node.id}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedNode(node)}
                >
                  {/* Glow effect */}
                  <circle
                    cx={node.x + mousePos.x * 0.5}
                    cy={node.y + mousePos.y * 0.5}
                    r={selectedNode?.id === node.id ? 45 : 35}
                    fill={`var(--${config.color}-500)`}
                    fillOpacity={selectedNode?.id === node.id ? 0.2 : 0.1}
                    className="transition-all duration-300"
                  />
                  
                  {/* Node circle */}
                  <circle
                    cx={node.x + mousePos.x * 0.5}
                    cy={node.y + mousePos.y * 0.5}
                    r={30}
                    fill="rgba(20,20,30,0.9)"
                    stroke={`var(--${config.color}-500)`}
                    strokeWidth={selectedNode?.id === node.id ? 3 : 2}
                    strokeOpacity={selectedNode?.id === node.id ? 1 : 0.5}
                    className="transition-all duration-300"
                  />

                  {/* Label */}
                  <text
                    x={node.x + mousePos.x * 0.5}
                    y={node.y + 50 + mousePos.y * 0.5}
                    textAnchor="middle"
                    fill="white"
                    fontSize="12"
                    fontWeight="500"
                    opacity={0.8}
                  >
                    {node.label}
                  </text>
                </motion.g>
              );
            })}
          </g>
        </svg>

        {/* Node Icons (rendered with React for proper icons) */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{ 
            transform: `scale(${scale}) translate(${offset.x}px, ${offset.y}px)`,
            transformOrigin: 'center'
          }}
        >
          {data.nodes.map((node) => {
            const config = nodeConfig[node.type];
            const IconComponent = config.icon;
            
            return (
              <div
                key={`icon-${node.id}`}
                className="absolute"
                style={{
                  left: node.x + mousePos.x * 0.5 - 12,
                  top: node.y + mousePos.y * 0.5 - 12,
                }}
              >
                <IconComponent className={cn("w-6 h-6", config.textColor)} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Node Info */}
      {selectedNode && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-4 left-4 p-4 bg-surface/90 backdrop-blur-sm rounded-xl border border-borderSubtle"
        >
          <div className="flex items-center gap-3">
            {(() => {
              const config = nodeConfig[selectedNode.type];
              const IconComponent = config.icon;
              return (
                <div className={cn("p-2 rounded-lg", config.bgColor)}>
                  <IconComponent className={cn("w-5 h-5", config.textColor)} />
                </div>
              );
            })()}
            <div>
              <p className="font-semibold text-textPrimary">{selectedNode.label}</p>
              <p className="text-xs text-textSecondary capitalize">{selectedNode.type}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 right-4 p-3 bg-surface/80 backdrop-blur-sm rounded-lg border border-borderSubtle">
        <p className="text-xs text-textSecondary mb-2">Legend</p>
        <div className="flex flex-wrap gap-3">
          {Object.entries(nodeConfig).map(([type, config]) => {
            const IconComponent = config.icon;
            return (
              <div key={type} className="flex items-center gap-1.5">
                <IconComponent className={cn("w-3 h-3", config.textColor)} />
                <span className="text-xs text-textSecondary capitalize">{type}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}