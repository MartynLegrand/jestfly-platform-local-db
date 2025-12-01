import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { 
  Sun, Contrast, Palette, Sparkles, Zap, RotateCcw, Check, X,
  Droplets, Flame, Snowflake, Moon, Eye, Wand2, Download
} from 'lucide-react';

/**
 * ImageEditor - Editor interno para estilização de imagens de NFT
 * Permite ajustes de cor, brilho, efeitos 3D, neon, etc.
 */

const PRESETS = [
  { id: 'original', name: 'Original', icon: Eye, filters: {} },
  { id: 'cyberpunk', name: 'Cyberpunk', icon: Zap, filters: { brightness: 110, contrast: 130, saturate: 140, hueRotate: 280 } },
  { id: 'neon', name: 'Neon Glow', icon: Sparkles, filters: { brightness: 120, contrast: 150, saturate: 180, hueRotate: 0 } },
  { id: 'golden', name: 'Golden', icon: Sun, filters: { brightness: 105, contrast: 110, saturate: 80, sepia: 40, hueRotate: 30 } },
  { id: 'frost', name: 'Frost', icon: Snowflake, filters: { brightness: 115, contrast: 95, saturate: 60, hueRotate: 200 } },
  { id: 'fire', name: 'Fire', icon: Flame, filters: { brightness: 110, contrast: 130, saturate: 150, hueRotate: 350 } },
  { id: 'midnight', name: 'Midnight', icon: Moon, filters: { brightness: 85, contrast: 120, saturate: 70, hueRotate: 240 } },
  { id: 'chrome', name: 'Chrome', icon: Droplets, filters: { brightness: 120, contrast: 140, saturate: 0, grayscale: 0 } },
];

const FX_OVERLAYS = [
  { id: 'none', name: 'None' },
  { id: 'holographic', name: 'Holographic' },
  { id: 'scanlines', name: 'Scanlines' },
  { id: 'grain', name: 'Film Grain' },
  { id: 'vignette', name: 'Vignette' },
  { id: 'glow', name: 'Outer Glow' },
  { id: 'neon-border', name: 'Neon Border' },
];

export default function ImageEditor({
  imageUrl,
  onSave,
  onCancel,
  aspectRatio = '4/5',
}) {
  const canvasRef = useRef(null);
  const [originalImage, setOriginalImage] = useState(null);
  
  // Filter states
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [hueRotate, setHueRotate] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blur, setBlur] = useState(0);
  const [grayscale, setGrayscale] = useState(0);
  
  // Effects
  const [glowColor, setGlowColor] = useState('#8B5CF6');
  const [glowIntensity, setGlowIntensity] = useState(0);
  const [neonBorder, setNeonBorder] = useState(false);
  const [neonColor, setNeonColor] = useState('#00FFFF');
  const [overlayFx, setOverlayFx] = useState('none');
  const [holoAngle, setHoloAngle] = useState(0);
  
  const [activePreset, setActivePreset] = useState('original');
  const [isProcessing, setIsProcessing] = useState(false);

  // Load original image
  useEffect(() => {
    if (!imageUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setOriginalImage(img);
    img.src = imageUrl;
  }, [imageUrl]);

  // Animate holo effect
  useEffect(() => {
    if (overlayFx !== 'holographic') return;
    const interval = setInterval(() => {
      setHoloAngle(prev => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [overlayFx]);

  // Build CSS filter string
  const filterString = `
    brightness(${brightness}%)
    contrast(${contrast}%)
    saturate(${saturate}%)
    hue-rotate(${hueRotate}deg)
    sepia(${sepia}%)
    blur(${blur}px)
    grayscale(${grayscale}%)
  `.trim();

  // Apply preset
  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setBrightness(preset.filters.brightness || 100);
    setContrast(preset.filters.contrast || 100);
    setSaturate(preset.filters.saturate || 100);
    setHueRotate(preset.filters.hueRotate || 0);
    setSepia(preset.filters.sepia || 0);
    setGrayscale(preset.filters.grayscale || 0);
  };

  // Reset all
  const resetAll = () => {
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setHueRotate(0);
    setSepia(0);
    setBlur(0);
    setGrayscale(0);
    setGlowIntensity(0);
    setNeonBorder(false);
    setOverlayFx('none');
    setActivePreset('original');
  };

  // Export processed image
  const exportImage = useCallback(() => {
    if (!originalImage || !canvasRef.current) return null;
    
    setIsProcessing(true);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    canvas.width = originalImage.width;
    canvas.height = originalImage.height;
    
    // Apply filters
    ctx.filter = filterString;
    ctx.drawImage(originalImage, 0, 0);
    
    // Reset filter for overlays
    ctx.filter = 'none';
    
    // Apply glow
    if (glowIntensity > 0) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = glowIntensity;
      ctx.globalCompositeOperation = 'source-over';
    }
    
    const dataUrl = canvas.toDataURL('image/png');
    setIsProcessing(false);
    return dataUrl;
  }, [originalImage, filterString, glowColor, glowIntensity]);

  const handleSave = () => {
    const processedUrl = exportImage();
    if (processedUrl) {
      onSave?.(processedUrl);
    }
  };

  // Render overlay effects
  const renderOverlay = () => {
    switch (overlayFx) {
      case 'holographic':
        return (
          <div
            className="absolute inset-0 pointer-events-none mix-blend-overlay"
            style={{
              background: `linear-gradient(${holoAngle}deg, 
                rgba(255,0,128,0.3) 0%,
                rgba(0,255,255,0.3) 25%,
                rgba(255,255,0,0.3) 50%,
                rgba(128,0,255,0.3) 75%,
                rgba(255,0,128,0.3) 100%
              )`,
            }}
          />
        );
      case 'scanlines':
        return (
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              background: `repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)`,
            }}
          />
        );
      case 'grain':
        return (
          <div
            className="absolute inset-0 pointer-events-none opacity-30 mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />
        );
      case 'vignette':
        return (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(0,0,0,0.6) 100%)',
            }}
          />
        );
      case 'glow':
        return (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              boxShadow: `inset 0 0 60px ${glowColor}60`,
            }}
          />
        );
      case 'neon-border':
        return (
          <div
            className="absolute inset-0 pointer-events-none rounded-xl"
            style={{
              border: `3px solid ${neonColor}`,
              boxShadow: `0 0 20px ${neonColor}, 0 0 40px ${neonColor}60, inset 0 0 20px ${neonColor}40`,
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-6 bg-surface/80 backdrop-blur-xl rounded-2xl border border-white/10">
      {/* Preview */}
      <div className="flex-1 flex flex-col items-center gap-4">
        <div
          className="relative rounded-xl overflow-hidden bg-black/50"
          style={{ aspectRatio, maxWidth: 400, width: '100%' }}
        >
          {imageUrl ? (
            <>
              <img
                src={imageUrl}
                alt="Preview"
                className="w-full h-full object-cover"
                style={{ filter: filterString }}
              />
              {renderOverlay()}
              
              {/* Glow effect layer */}
              {glowIntensity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    boxShadow: `0 0 ${glowIntensity}px ${glowColor}, 0 0 ${glowIntensity * 2}px ${glowColor}40`,
                  }}
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-500">
              <Wand2 className="w-12 h-12" />
            </div>
          )}
        </div>
        
        {/* Hidden canvas for export */}
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Action buttons */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={onCancel} className="gap-2">
            <X className="w-4 h-4" /> Cancelar
          </Button>
          <Button variant="outline" onClick={resetAll} className="gap-2">
            <RotateCcw className="w-4 h-4" /> Reset
          </Button>
          <Button onClick={handleSave} disabled={isProcessing} className="gap-2 bg-primary hover:bg-primary/90">
            <Check className="w-4 h-4" /> Aplicar
          </Button>
        </div>
      </div>

      {/* Controls */}
      <div className="w-full lg:w-80 space-y-6">
        {/* Presets */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Wand2 className="w-4 h-4" /> Presets
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map(preset => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
                    activePreset === preset.id
                      ? "bg-primary/20 border border-primary/50"
                      : "bg-white/5 border border-transparent hover:bg-white/10"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px]">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Adjustments */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Contrast className="w-4 h-4" /> Ajustes
          </h3>
          
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Brilho</span>
                <span>{brightness}%</span>
              </div>
              <Slider value={[brightness]} onValueChange={([v]) => setBrightness(v)} min={0} max={200} step={1} />
            </div>
            
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Contraste</span>
                <span>{contrast}%</span>
              </div>
              <Slider value={[contrast]} onValueChange={([v]) => setContrast(v)} min={0} max={200} step={1} />
            </div>
            
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Saturação</span>
                <span>{saturate}%</span>
              </div>
              <Slider value={[saturate]} onValueChange={([v]) => setSaturate(v)} min={0} max={200} step={1} />
            </div>
            
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Matiz</span>
                <span>{hueRotate}°</span>
              </div>
              <Slider value={[hueRotate]} onValueChange={([v]) => setHueRotate(v)} min={0} max={360} step={1} />
            </div>
            
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Sépia</span>
                <span>{sepia}%</span>
              </div>
              <Slider value={[sepia]} onValueChange={([v]) => setSepia(v)} min={0} max={100} step={1} />
            </div>
          </div>
        </div>

        {/* Effects */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Efeitos FX
          </h3>
          
          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Glow Externo</span>
              <span>{glowIntensity}px</span>
            </div>
            <Slider value={[glowIntensity]} onValueChange={([v]) => setGlowIntensity(v)} min={0} max={60} step={1} />
          </div>
          
          <div>
            <div className="text-xs text-gray-400 mb-2">Cor do Glow</div>
            <div className="flex gap-2">
              {['#8B5CF6', '#00FFFF', '#FF00FF', '#FFFF00', '#FF6B6B', '#00FF88'].map(color => (
                <button
                  key={color}
                  onClick={() => setGlowColor(color)}
                  className={cn(
                    "w-8 h-8 rounded-full transition-all",
                    glowColor === color ? "ring-2 ring-white ring-offset-2 ring-offset-surface" : ""
                  )}
                  style={{ background: color, boxShadow: `0 0 10px ${color}` }}
                />
              ))}
            </div>
          </div>
          
          <div>
            <div className="text-xs text-gray-400 mb-2">Overlay FX</div>
            <div className="grid grid-cols-2 gap-2">
              {FX_OVERLAYS.map(fx => (
                <button
                  key={fx.id}
                  onClick={() => setOverlayFx(fx.id)}
                  className={cn(
                    "px-3 py-2 rounded-lg text-xs transition-all",
                    overlayFx === fx.id
                      ? "bg-primary/20 border border-primary/50 text-white"
                      : "bg-white/5 border border-transparent text-gray-400 hover:bg-white/10"
                  )}
                >
                  {fx.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}