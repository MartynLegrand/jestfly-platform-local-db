import React, { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from "@/lib/utils";
import { 
  RotateCcw, ZoomIn, ZoomOut, Sun, Moon, Play, Pause, 
  Maximize2, Move3D, Lightbulb, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

// Cards
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import ExperienceCard from "@/components/nft-lab/cards/ExperienceCard";
import MansionAccessCard from "@/components/nft-lab/cards/MansionAccessCard";

const CARD_COMPONENTS = {
  basic: BasicCard,
  holographic: HolographicCard,
  premium: PremiumCard,
  traditional: TraditionalCard,
  experience: ExperienceCard,
  mansion: MansionAccessCard,
};

const Interactive3DPreview = ({ 
  cardData, 
  activeStyle = 'basic',
  showControls = true,
  onTransformChange,
  className,
}) => {
  const containerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState('orbit'); // orbit, pan
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  
  // 3D Transform state
  const [transform, setTransform] = useState({
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    scale: 1,
    translateX: 0,
    translateY: 0,
    perspective: 1200,
  });

  // Lighting state
  const [lighting, setLighting] = useState({
    enabled: true,
    followMouse: true,
    posX: 50,
    posY: 50,
    intensity: 100,
    ambient: 30,
    color: '#ffffff',
  });

  // Presentation mode
  const [presentationMode, setPresentationMode] = useState(false);
  const [presentationType, setPresentationType] = useState('spin'); // spin, wobble, flip, float
  const [presentationSpeed, setPresentationSpeed] = useState(3);
  const animationRef = useRef(null);

  const CardComponent = CARD_COMPONENTS[activeStyle] || BasicCard;

  // Mouse/Touch handlers for orbit and pan
  const handleMouseDown = (e) => {
    if (e.button === 2) return; // Ignore right click
    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = useCallback((e) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    // Update lighting if following mouse
    if (lighting.followMouse && lighting.enabled) {
      setLighting(prev => ({ ...prev, posX: x, posY: y }));
    }

    // Handle dragging for orbit/pan
    if (isDragging) {
      const deltaX = e.clientX - lastMousePos.x;
      const deltaY = e.clientY - lastMousePos.y;

      if (dragMode === 'orbit') {
        setTransform(prev => ({
          ...prev,
          rotateY: prev.rotateY + deltaX * 0.5,
          rotateX: Math.max(-60, Math.min(60, prev.rotateX - deltaY * 0.5)),
        }));
      } else {
        setTransform(prev => ({
          ...prev,
          translateX: prev.translateX + deltaX,
          translateY: prev.translateY + deltaY,
        }));
      }

      setLastMousePos({ x: e.clientX, y: e.clientY });
    }
  }, [isDragging, lastMousePos, dragMode, lighting.followMouse, lighting.enabled]);

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    setTransform(prev => ({
      ...prev,
      scale: Math.max(0.5, Math.min(2, prev.scale + delta)),
    }));
  };

  // Touch handlers
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setLastMousePos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 1 && isDragging) {
      const deltaX = e.touches[0].clientX - lastMousePos.x;
      const deltaY = e.touches[0].clientY - lastMousePos.y;

      setTransform(prev => ({
        ...prev,
        rotateY: prev.rotateY + deltaX * 0.5,
        rotateX: Math.max(-60, Math.min(60, prev.rotateX - deltaY * 0.5)),
      }));

      setLastMousePos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Presentation mode animation
  useEffect(() => {
    if (!presentationMode) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    let startTime = null;
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = (timestamp - startTime) / 1000;
      const speed = presentationSpeed;

      switch (presentationType) {
        case 'spin':
          setTransform(prev => ({
            ...prev,
            rotateY: (elapsed * 30 * speed) % 360,
          }));
          break;
        case 'wobble':
          setTransform(prev => ({
            ...prev,
            rotateX: Math.sin(elapsed * speed) * 15,
            rotateY: Math.cos(elapsed * speed * 0.7) * 20,
          }));
          break;
        case 'flip':
          const flipCycle = (elapsed * speed * 0.5) % 2;
          setTransform(prev => ({
            ...prev,
            rotateY: flipCycle < 1 ? flipCycle * 180 : (2 - flipCycle) * 180,
          }));
          break;
        case 'float':
          setTransform(prev => ({
            ...prev,
            translateY: Math.sin(elapsed * speed) * 20,
            rotateX: Math.sin(elapsed * speed * 0.5) * 5,
            rotateY: Math.cos(elapsed * speed * 0.3) * 8,
          }));
          break;
      }

      // Animate lighting position
      if (lighting.enabled && !lighting.followMouse) {
        setLighting(prev => ({
          ...prev,
          posX: 50 + Math.sin(elapsed * speed * 0.5) * 40,
          posY: 50 + Math.cos(elapsed * speed * 0.3) * 30,
        }));
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [presentationMode, presentationType, presentationSpeed, lighting.enabled, lighting.followMouse]);

  // Reset transform
  const resetTransform = () => {
    setTransform({
      rotateX: 0,
      rotateY: 0,
      rotateZ: 0,
      scale: 1,
      translateX: 0,
      translateY: 0,
      perspective: 1200,
    });
  };

  // Notify parent of transform changes
  useEffect(() => {
    onTransformChange?.(transform);
  }, [transform, onTransformChange]);

  // Create enhanced card props with simulated lighting
  const enhancedCardProps = {
    ...cardData,
    _simulatedMouseX: lighting.posX,
    _simulatedMouseY: lighting.posY,
    _lightIntensity: lighting.intensity,
  };

  return (
    <div className={cn("relative", className)}>
      {/* 3D Preview Container */}
      <div
        ref={containerRef}
        className="relative bg-gradient-to-b from-[#0a0a0f] via-[#12121a] to-[#0a0a0f] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing"
        style={{ 
          minHeight: '500px',
          perspective: `${transform.perspective}px`,
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Dynamic lighting overlay */}
        {lighting.enabled && (
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-100"
            style={{
              background: `
                radial-gradient(ellipse 80% 60% at ${lighting.posX}% ${lighting.posY}%, 
                  ${lighting.color}${Math.floor(lighting.intensity * 0.2).toString(16).padStart(2, '0')} 0%, 
                  transparent 60%
                )
              `,
            }}
          />
        )}

        {/* Ambient light */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,${lighting.ambient / 500}) 0%, transparent 70%)`,
          }}
        />

        {/* Card container with 3D transforms */}
        <div className="absolute inset-0 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
          <div
            className="transition-transform duration-75"
            style={{
              transform: `
                translateX(${transform.translateX}px)
                translateY(${transform.translateY}px)
                rotateX(${transform.rotateX}deg)
                rotateY(${transform.rotateY}deg)
                rotateZ(${transform.rotateZ}deg)
                scale(${transform.scale})
              `,
              transformStyle: 'preserve-3d',
            }}
          >
            <CardComponent {...enhancedCardProps} />
          </div>
        </div>

        {/* Light source indicator */}
        {lighting.enabled && showControls && (
          <div
            className="absolute w-4 h-4 rounded-full pointer-events-none transition-all duration-100"
            style={{
              left: `${lighting.posX}%`,
              top: `${lighting.posY}%`,
              transform: 'translate(-50%, -50%)',
              background: `radial-gradient(circle, ${lighting.color} 0%, transparent 70%)`,
              boxShadow: `0 0 20px ${lighting.color}`,
            }}
          />
        )}

        {/* Interaction hint */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 text-xs text-gray-500 bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm">
          <Move3D className="w-3 h-3" />
          Arraste para rotacionar • Scroll para zoom
        </div>
      </div>

      {/* Controls Panel */}
      {showControls && (
        <div className="mt-4 space-y-4">
          {/* Quick actions */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={resetTransform}>
              <RotateCcw className="w-4 h-4 mr-1" />
              Reset
            </Button>
            <Button
              variant={dragMode === 'orbit' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDragMode('orbit')}
            >
              <Move3D className="w-4 h-4 mr-1" />
              Orbitar
            </Button>
            <Button
              variant={dragMode === 'pan' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDragMode('pan')}
            >
              <Maximize2 className="w-4 h-4 mr-1" />
              Mover
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTransform(prev => ({ ...prev, scale: Math.min(2, prev.scale + 0.1) }))}>
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTransform(prev => ({ ...prev, scale: Math.max(0.5, prev.scale - 0.1) }))}>
              <ZoomOut className="w-4 h-4" />
            </Button>
          </div>

          {/* Presentation Mode */}
          <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-purple-500" />
                <Label className="text-sm font-medium">Modo Apresentação</Label>
              </div>
              <Switch checked={presentationMode} onCheckedChange={setPresentationMode} />
            </div>

            {presentationMode && (
              <div className="space-y-3 pt-3 border-t border-gray-800">
                <div className="grid grid-cols-4 gap-2">
                  {['spin', 'wobble', 'flip', 'float'].map(type => (
                    <button
                      key={type}
                      onClick={() => setPresentationType(type)}
                      className={cn(
                        "px-3 py-2 rounded-lg text-xs font-medium transition-all capitalize",
                        presentationType === type
                          ? "bg-purple-500 text-white"
                          : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                      )}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <Label className="text-xs">Velocidade</Label>
                    <span className="text-xs text-purple-400">{presentationSpeed}x</span>
                  </div>
                  <Slider
                    value={[presentationSpeed]}
                    onValueChange={([v]) => setPresentationSpeed(v)}
                    min={0.5}
                    max={5}
                    step={0.5}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Lighting Controls */}
          <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-yellow-500" />
                <Label className="text-sm font-medium">Iluminação</Label>
              </div>
              <Switch checked={lighting.enabled} onCheckedChange={(v) => setLighting(prev => ({ ...prev, enabled: v }))} />
            </div>

            {lighting.enabled && (
              <div className="space-y-3 pt-3 border-t border-gray-800">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Seguir Mouse</Label>
                  <Switch
                    checked={lighting.followMouse}
                    onCheckedChange={(v) => setLighting(prev => ({ ...prev, followMouse: v }))}
                  />
                </div>

                {!lighting.followMouse && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <Label className="text-xs">Posição X</Label>
                        <span className="text-xs text-gray-500">{Math.round(lighting.posX)}%</span>
                      </div>
                      <Slider
                        value={[lighting.posX]}
                        onValueChange={([v]) => setLighting(prev => ({ ...prev, posX: v }))}
                        max={100}
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <Label className="text-xs">Posição Y</Label>
                        <span className="text-xs text-gray-500">{Math.round(lighting.posY)}%</span>
                      </div>
                      <Slider
                        value={[lighting.posY]}
                        onValueChange={([v]) => setLighting(prev => ({ ...prev, posY: v }))}
                        max={100}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <Label className="text-xs">Intensidade</Label>
                      <span className="text-xs text-gray-500">{lighting.intensity}%</span>
                    </div>
                    <Slider
                      value={[lighting.intensity]}
                      onValueChange={([v]) => setLighting(prev => ({ ...prev, intensity: v }))}
                      max={100}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <Label className="text-xs">Ambiente</Label>
                      <span className="text-xs text-gray-500">{lighting.ambient}%</span>
                    </div>
                    <Slider
                      value={[lighting.ambient]}
                      onValueChange={([v]) => setLighting(prev => ({ ...prev, ambient: v }))}
                      max={100}
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs mb-1 block">Cor da Luz</Label>
                  <input
                    type="color"
                    value={lighting.color}
                    onChange={(e) => setLighting(prev => ({ ...prev, color: e.target.value }))}
                    className="w-full h-8 rounded border border-gray-700 bg-transparent cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Transform info */}
          <div className="grid grid-cols-3 gap-2 text-xs text-gray-500">
            <div className="bg-[#0a0a0f] rounded p-2 text-center">
              <p className="text-gray-400">Rotação X</p>
              <p className="text-white font-mono">{transform.rotateX.toFixed(1)}°</p>
            </div>
            <div className="bg-[#0a0a0f] rounded p-2 text-center">
              <p className="text-gray-400">Rotação Y</p>
              <p className="text-white font-mono">{transform.rotateY.toFixed(1)}°</p>
            </div>
            <div className="bg-[#0a0a0f] rounded p-2 text-center">
              <p className="text-gray-400">Zoom</p>
              <p className="text-white font-mono">{(transform.scale * 100).toFixed(0)}%</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Interactive3DPreview;