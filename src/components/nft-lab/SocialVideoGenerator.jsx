import React, { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from "sonner";
import html2canvas from 'html2canvas';
import {
  Video, Download, Play, Pause, Square, 
  Loader2, Smartphone, Monitor, Instagram,
  Diamond, Plus, Trash2, RotateCcw, Palette,
  Clock, Layers, Move3D, ZoomIn, ZoomOut, SkipBack, SkipForward,
  Sparkles, Sun, Eye, Settings, ChevronDown, ChevronRight,
  Lightbulb, Box, Wand2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// Cards
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

const PRESETS = [
  { id: 'instagram-post', name: 'Instagram', width: 1080, height: 1080, icon: Instagram },
  { id: 'instagram-story', name: 'Story', width: 1080, height: 1920, icon: Smartphone },
  { id: 'twitter', name: 'Twitter', width: 1200, height: 675, icon: Monitor },
  { id: 'landscape', name: '16:9', width: 1920, height: 1080, icon: Monitor },
];

const CARD_COMPONENTS = {
  basic: BasicCard,
  holographic: HolographicCard,
  premium: PremiumCard,
  traditional: TraditionalCard,
  pass: PassTicket,
};

const EASING_FUNCTIONS = {
  linear: t => t,
  easeInOut: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  easeIn: t => t * t * t,
  easeOut: t => 1 - Math.pow(1 - t, 3),
  bounce: t => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

// All animatable properties
const ANIMATABLE_PROPS = {
  // Transform
  rotateX: { label: 'Rotação X', min: -45, max: 45, default: 0, category: 'transform', color: '#8B5CF6' },
  rotateY: { label: 'Rotação Y', min: -45, max: 45, default: 0, category: 'transform', color: '#8B5CF6' },
  rotateZ: { label: 'Rotação Z', min: -30, max: 30, default: 0, category: 'transform', color: '#8B5CF6' },
  scale: { label: 'Escala', min: 0.5, max: 1.5, step: 0.05, default: 1, category: 'transform', color: '#8B5CF6' },
  translateX: { label: 'Posição X', min: -200, max: 200, default: 0, category: 'transform', color: '#8B5CF6' },
  translateY: { label: 'Posição Y', min: -200, max: 200, default: 0, category: 'transform', color: '#8B5CF6' },
  // Effects
  glassIntensity: { label: 'Glassmorphism', min: 0, max: 100, default: 60, category: 'effects', color: '#3B82F6' },
  glassDepth: { label: 'Profundidade', min: 0, max: 100, default: 50, category: 'effects', color: '#3B82F6' },
  borderGlow: { label: 'Brilho Borda', min: 0, max: 100, default: 80, category: 'effects', color: '#3B82F6' },
  parallaxIntensity: { label: 'Parallax', min: 0, max: 100, default: 30, category: 'effects', color: '#3B82F6' },
  // Holographic
  holoIntensity: { label: 'Intensidade Holo', min: 0, max: 100, default: 80, category: 'holo', color: '#10B981' },
  sparkleAmount: { label: 'Brilhos', min: 0, max: 100, default: 60, category: 'holo', color: '#10B981' },
  primaryHue: { label: 'Matiz', min: 0, max: 360, default: 280, category: 'holo', color: '#10B981' },
  // Premium
  luxuryLevel: { label: 'Nível Luxo', min: 0, max: 100, default: 80, category: 'premium', color: '#F59E0B' },
  innerGlow: { label: 'Brilho Interno', min: 0, max: 100, default: 60, category: 'premium', color: '#F59E0B' },
  // Lighting
  lightX: { label: 'Luz X', min: 0, max: 100, default: 50, category: 'lighting', color: '#EF4444' },
  lightY: { label: 'Luz Y', min: 0, max: 100, default: 50, category: 'lighting', color: '#EF4444' },
};

const lerp = (a, b, t) => a + (b - a) * t;

const SocialVideoGenerator = ({ cardData: initialCardData, activeStyle = 'basic' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0); // 0-1
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [selectedProp, setSelectedProp] = useState(null);
  const [expandedCats, setExpandedCats] = useState(['transform', 'lighting']);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const canvasRef = useRef(null);
  const cardContainerRef = useRef(null);
  const playIntervalRef = useRef(null);
  const timelineRef = useRef(null);

  // Config
  const [config, setConfig] = useState({
    preset: 'instagram-post',
    duration: 4,
    fps: 30,
    easing: 'easeInOut',
    gradientStart: '#0a0a0f',
    gradientEnd: '#1a1a2e',
    gradientAngle: 135,
  });

  // Live card state (what's being edited)
  const [liveState, setLiveState] = useState(() => {
    const state = {};
    Object.keys(ANIMATABLE_PROPS).forEach(key => {
      state[key] = initialCardData[key] ?? ANIMATABLE_PROPS[key].default;
    });
    return state;
  });

  // Keyframes: { [time]: { prop1: val, prop2: val, ... } }
  const [keyframes, setKeyframes] = useState({
    0: { rotateY: -20, lightX: 20, lightY: 30 },
    1: { rotateY: 20, lightX: 80, lightY: 70 },
  });

  const currentPreset = PRESETS.find(p => p.id === config.preset) || PRESETS[0];
  const CardComponent = CARD_COMPONENTS[activeStyle] || BasicCard;

  // Get sorted keyframe times
  const keyframeTimes = Object.keys(keyframes).map(Number).sort((a, b) => a - b);

  // Check if current time has a keyframe
  const hasKeyframeAtCurrentTime = keyframeTimes.some(t => Math.abs(t - currentTime) < 0.01);

  // Get interpolated value at time t
  const getValueAt = useCallback((prop, t) => {
    const propDef = ANIMATABLE_PROPS[prop];
    const defaultVal = propDef?.default ?? 0;

    // Find keyframes that have this property
    const relevantTimes = keyframeTimes.filter(time => keyframes[time]?.[prop] !== undefined);
    if (relevantTimes.length === 0) return liveState[prop] ?? defaultVal;
    if (relevantTimes.length === 1) return keyframes[relevantTimes[0]][prop];

    // Find surrounding keyframes
    let beforeTime = relevantTimes[0];
    let afterTime = relevantTimes[relevantTimes.length - 1];

    for (let i = 0; i < relevantTimes.length - 1; i++) {
      if (relevantTimes[i] <= t && relevantTimes[i + 1] >= t) {
        beforeTime = relevantTimes[i];
        afterTime = relevantTimes[i + 1];
        break;
      }
    }

    if (t <= beforeTime) return keyframes[beforeTime][prop];
    if (t >= afterTime) return keyframes[afterTime][prop];

    const localT = (t - beforeTime) / (afterTime - beforeTime);
    const ease = EASING_FUNCTIONS[config.easing] || EASING_FUNCTIONS.easeInOut;
    return lerp(keyframes[beforeTime][prop], keyframes[afterTime][prop], ease(localT));
  }, [keyframes, keyframeTimes, liveState, config.easing]);

  // Get full state at time t
  const getStateAt = useCallback((t) => {
    const state = {};
    Object.keys(ANIMATABLE_PROPS).forEach(prop => {
      state[prop] = getValueAt(prop, t);
    });
    return state;
  }, [getValueAt]);

  // Update live state when time changes (load from keyframes)
  useEffect(() => {
    if (!isPlaying) {
      const state = getStateAt(currentTime);
      setLiveState(state);
    }
  }, [currentTime, isPlaying]);

  // Add/Update keyframe at current time with current live state
  const saveKeyframe = () => {
    const roundedTime = Math.round(currentTime * 100) / 100;
    setKeyframes(prev => ({
      ...prev,
      [roundedTime]: { ...liveState }
    }));
    toast.success(`Keyframe salvo em ${(roundedTime * config.duration).toFixed(1)}s`);
  };

  // Remove keyframe at time
  const removeKeyframe = (time) => {
    setKeyframes(prev => {
      const updated = { ...prev };
      delete updated[time];
      return updated;
    });
    toast.success('Keyframe removido');
  };

  // Update a single property in live state
  const updateLiveProp = (prop, value) => {
    setLiveState(prev => ({ ...prev, [prop]: value }));
    
    // Auto-save to keyframe if one exists at current time
    if (hasKeyframeAtCurrentTime) {
      const roundedTime = keyframeTimes.find(t => Math.abs(t - currentTime) < 0.01);
      if (roundedTime !== undefined) {
        setKeyframes(prev => ({
          ...prev,
          [roundedTime]: { ...prev[roundedTime], [prop]: value }
        }));
      }
    }
  };

  // Play animation
  useEffect(() => {
    if (isPlaying && !isGenerating) {
      const startTime = Date.now();
      const startT = currentTime;
      
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        let newT = startT + elapsed / config.duration;
        if (newT >= 1) newT = 0;
        
        setCurrentTime(newT);
        setLiveState(getStateAt(newT));
        playIntervalRef.current = requestAnimationFrame(animate);
      };
      
      playIntervalRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (playIntervalRef.current) cancelAnimationFrame(playIntervalRef.current);
    };
  }, [isPlaying, isGenerating, config.duration]);

  // 3D drag handlers
  const handleMouseDown = (e) => {
    if (e.target.closest('button') || e.target.closest('input')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    
    updateLiveProp('rotateY', Math.max(-45, Math.min(45, liveState.rotateY + dx * 0.5)));
    updateLiveProp('rotateX', Math.max(-45, Math.min(45, liveState.rotateX - dy * 0.5)));
    
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Timeline click
  const handleTimelineClick = (e) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const newTime = Math.max(0, Math.min(1, x / rect.width));
    setCurrentTime(newTime);
    setIsPlaying(false);
  };

  // Generate video
  const generateVideo = async () => {
    if (!cardContainerRef.current || !canvasRef.current) return;
    setIsGenerating(true);
    setProgress(0);
    setGeneratedVideoUrl(null);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = currentPreset.width;
    canvas.height = currentPreset.height;

    const totalFrames = config.duration * config.fps;
    const chunks = [];

    const stream = canvas.captureStream(config.fps);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 12000000,
    });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      setGeneratedVideoUrl(URL.createObjectURL(blob));
      setIsGenerating(false);
      setProgress(100);
      toast.success("Vídeo gerado!");
    };

    mediaRecorder.start();

    for (let frame = 0; frame < totalFrames; frame++) {
      const t = frame / totalFrames;
      const state = getStateAt(t);
      setCurrentTime(t);
      setLiveState(state);
      setProgress((frame / totalFrames) * 100);

      // Draw background
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, config.gradientStart);
      gradient.addColorStop(1, config.gradientEnd);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      try {
        const cardElement = cardContainerRef.current.querySelector('.card-capture');
        if (cardElement) {
          const cardCanvas = await html2canvas(cardElement, {
            backgroundColor: null,
            scale: 2,
            logging: false,
            useCORS: true,
          });

          const scale = Math.min(canvas.width * 0.7 / cardCanvas.width, canvas.height * 0.7 / cardCanvas.height) * (state.scale || 1);
          ctx.save();
          ctx.translate(canvas.width / 2 + (state.translateX || 0), canvas.height / 2 + (state.translateY || 0));
          const scaleX = Math.cos((state.rotateY || 0) * Math.PI / 180);
          ctx.transform(scaleX * scale, 0, 0, scale, 0, 0);
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 50;
          ctx.shadowOffsetY = 30;
          ctx.drawImage(cardCanvas, -cardCanvas.width / 2, -cardCanvas.height / 2);
          ctx.restore();
        }
      } catch (err) {
        console.error(err);
      }

      await new Promise(r => setTimeout(r, 1000 / config.fps));
    }

    mediaRecorder.stop();
  };

  // Build card props
  const cardProps = {
    ...initialCardData,
    ...liveState,
    _simulatedMouseX: liveState.lightX,
    _simulatedMouseY: liveState.lightY,
  };

  const categories = [
    { id: 'transform', label: 'Transformação', icon: Move3D, color: '#8B5CF6' },
    { id: 'effects', label: 'Efeitos', icon: Sparkles, color: '#3B82F6' },
    { id: 'holo', label: 'Holográfico', icon: Wand2, color: '#10B981' },
    { id: 'premium', label: 'Premium', icon: Box, color: '#F59E0B' },
    { id: 'lighting', label: 'Iluminação', icon: Lightbulb, color: '#EF4444' },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
          <Video className="w-4 h-4" />
          Criar Vídeo Animado
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-[98vw] max-h-[98vh] w-[1400px] overflow-hidden bg-[#08080c] border-gray-800 p-0">
        <div className="flex flex-col h-[92vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gradient-to-r from-purple-900/30 to-blue-900/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <Video className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Studio de Animação</h2>
                <p className="text-[10px] text-gray-400">Arraste o card • Ajuste controles • Salve keyframes</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Select value={config.preset} onValueChange={(v) => setConfig(p => ({ ...p, preset: v }))}>
                <SelectTrigger className="w-28 h-8 bg-gray-900 border-gray-700 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRESETS.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-1 bg-gray-900 rounded px-2 py-1 border border-gray-700">
                <Clock className="w-3 h-3 text-gray-400" />
                <Input
                  type="number"
                  value={config.duration}
                  onChange={(e) => setConfig(p => ({ ...p, duration: Math.max(1, Math.min(10, parseInt(e.target.value) || 4)) }))}
                  className="w-8 h-5 bg-transparent border-0 p-0 text-center text-xs text-white"
                />
                <span className="text-[10px] text-gray-500">s</span>
              </div>

              <Select value={config.easing} onValueChange={(v) => setConfig(p => ({ ...p, easing: v }))}>
                <SelectTrigger className="w-24 h-8 bg-gray-900 border-gray-700 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(EASING_FUNCTIONS).map(e => (
                    <SelectItem key={e} value={e}>{e}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Main content */}
          <div className="flex flex-1 overflow-hidden">
            {/* Left: 3D Preview */}
            <div className="w-[420px] flex-shrink-0 border-r border-gray-800 flex flex-col">
              <div 
                ref={cardContainerRef}
                className="flex-1 relative cursor-grab active:cursor-grabbing overflow-hidden"
                style={{
                  background: `linear-gradient(${config.gradientAngle}deg, ${config.gradientStart}, ${config.gradientEnd})`,
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                {/* Light indicator */}
                <div
                  className="absolute w-6 h-6 rounded-full pointer-events-none opacity-60 blur-sm"
                  style={{
                    left: `${liveState.lightX}%`,
                    top: `${liveState.lightY}%`,
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(white, transparent)',
                    boxShadow: '0 0 30px white',
                  }}
                />

                {/* Card */}
                <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: '1200px' }}>
                  <div
                    className="card-capture transition-none"
                    style={{
                      transform: `
                        rotateX(${liveState.rotateX}deg)
                        rotateY(${liveState.rotateY}deg)
                        rotateZ(${liveState.rotateZ}deg)
                        scale(${(liveState.scale || 1) * 0.6})
                        translateX(${liveState.translateX}px)
                        translateY(${liveState.translateY}px)
                      `,
                      transformStyle: 'preserve-3d',
                    }}
                  >
                    <CardComponent {...cardProps} />
                  </div>
                </div>

                {/* Progress overlay */}
                {isGenerating && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center">
                    <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-3" />
                    <p className="text-white text-sm mb-2">Renderizando...</p>
                    <Progress value={progress} className="w-40 h-1.5" />
                    <p className="text-gray-400 text-xs mt-1">{Math.round(progress)}%</p>
                  </div>
                )}

                {/* Drag hint */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] text-gray-500 bg-black/50 px-2 py-1 rounded-full">
                  Arraste para rotacionar
                </div>
              </div>

              <canvas ref={canvasRef} className="hidden" />

              {/* Generated video */}
              {generatedVideoUrl && (
                <div className="p-3 border-t border-gray-800 bg-gray-900/50">
                  <video src={generatedVideoUrl} className="w-full h-24 rounded object-cover" controls loop autoPlay muted />
                  <Button onClick={() => {
                    const a = document.createElement('a');
                    a.href = generatedVideoUrl;
                    a.download = `nft-${Date.now()}.webm`;
                    a.click();
                  }} size="sm" className="w-full mt-2 gap-1 bg-green-600 hover:bg-green-700 h-8 text-xs">
                    <Download className="w-3 h-3" />
                    Download
                  </Button>
                </div>
              )}

              {/* Background controls */}
              <div className="px-3 py-2 border-t border-gray-800 bg-gray-900/30 flex items-center gap-3">
                <Palette className="w-3 h-3 text-gray-400" />
                <input type="color" value={config.gradientStart} onChange={(e) => setConfig(p => ({ ...p, gradientStart: e.target.value }))} className="w-6 h-5 rounded border border-gray-700 bg-transparent cursor-pointer" />
                <span className="text-[10px] text-gray-500">→</span>
                <input type="color" value={config.gradientEnd} onChange={(e) => setConfig(p => ({ ...p, gradientEnd: e.target.value }))} className="w-6 h-5 rounded border border-gray-700 bg-transparent cursor-pointer" />
                <Slider value={[config.gradientAngle]} onValueChange={([v]) => setConfig(p => ({ ...p, gradientAngle: v }))} max={360} className="w-16" />
                <span className="text-[10px] text-gray-500">{config.gradientAngle}°</span>
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Controls panel */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="grid grid-cols-2 gap-3">
                  {categories.map(cat => {
                    const props = Object.entries(ANIMATABLE_PROPS).filter(([_, def]) => def.category === cat.id);
                    if (props.length === 0) return null;
                    const isExpanded = expandedCats.includes(cat.id);
                    const Icon = cat.icon;

                    return (
                      <div key={cat.id} className="bg-gray-900/50 rounded-xl border border-gray-800 overflow-hidden">
                        <button
                          onClick={() => setExpandedCats(prev => isExpanded ? prev.filter(c => c !== cat.id) : [...prev, cat.id])}
                          className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-gray-800/50 transition-colors"
                        >
                          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: cat.color + '20' }}>
                            <Icon className="w-3 h-3" style={{ color: cat.color }} />
                          </div>
                          <span className="text-sm font-medium text-gray-200 flex-1 text-left">{cat.label}</span>
                          {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
                        </button>

                        {isExpanded && (
                          <div className="px-3 pb-3 space-y-3">
                            {props.map(([propId, propDef]) => {
                              const hasKf = keyframeTimes.some(t => keyframes[t]?.[propId] !== undefined);
                              return (
                                <div key={propId} className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-[11px] text-gray-400">{propDef.label}</Label>
                                    <div className="flex items-center gap-1">
                                      {hasKf && <Diamond className="w-2.5 h-2.5" style={{ color: cat.color }} />}
                                      <span className="text-[10px] font-mono text-gray-500 w-10 text-right">
                                        {(liveState[propId] ?? propDef.default).toFixed(propDef.step ? 2 : 0)}
                                      </span>
                                    </div>
                                  </div>
                                  <Slider
                                    value={[liveState[propId] ?? propDef.default]}
                                    onValueChange={([v]) => updateLiveProp(propId, v)}
                                    min={propDef.min}
                                    max={propDef.max}
                                    step={propDef.step || 1}
                                    className="h-1.5"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Timeline */}
              <div className="border-t border-gray-800 bg-gray-900/30">
                {/* Transport */}
                <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800/50">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => { setCurrentTime(0); setIsPlaying(false); }}>
                      <SkipBack className="w-3 h-3" />
                    </Button>
                    <Button 
                      size="sm" 
                      className={cn("h-7 w-7 p-0", isPlaying && "bg-purple-600")}
                      onClick={() => setIsPlaying(!isPlaying)}
                      disabled={isGenerating}
                    >
                      {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => { setCurrentTime(1); setIsPlaying(false); }}>
                      <SkipForward className="w-3 h-3" />
                    </Button>

                    <div className="ml-2 px-2 py-0.5 bg-gray-800 rounded text-xs font-mono text-white">
                      {(currentTime * config.duration).toFixed(2)}s
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={hasKeyframeAtCurrentTime ? "default" : "outline"}
                      className="h-7 gap-1 text-xs"
                      onClick={saveKeyframe}
                    >
                      <Diamond className="w-3 h-3" />
                      {hasKeyframeAtCurrentTime ? 'Atualizar' : 'Salvar'} Keyframe
                    </Button>

                    {!isGenerating ? (
                      <Button onClick={generateVideo} size="sm" className="h-7 gap-1 text-xs bg-gradient-to-r from-purple-600 to-blue-600">
                        <Video className="w-3 h-3" />
                        Renderizar
                      </Button>
                    ) : (
                      <Button onClick={() => setIsGenerating(false)} variant="destructive" size="sm" className="h-7">
                        <Square className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Timeline track */}
                <div 
                  ref={timelineRef}
                  className="h-16 relative cursor-pointer mx-4 my-2 bg-gray-800/30 rounded-lg overflow-hidden"
                  onClick={handleTimelineClick}
                  style={{ width: `calc(100% - 2rem)` }}
                >
                  {/* Time markers */}
                  {Array.from({ length: config.duration + 1 }).map((_, i) => (
                    <div
                      key={i}
                      className="absolute top-0 h-full flex flex-col"
                      style={{ left: `${(i / config.duration) * 100}%` }}
                    >
                      <div className="w-px h-2 bg-gray-600" />
                      <span className="text-[9px] text-gray-500 ml-0.5">{i}s</span>
                    </div>
                  ))}

                  {/* Keyframe diamonds */}
                  {keyframeTimes.map(time => (
                    <div
                      key={time}
                      className="absolute top-1/2 -translate-y-1/2 z-10 group"
                      style={{ left: `${time * 100}%` }}
                    >
                      <button
                        className="w-4 h-4 rounded-sm bg-purple-500 rotate-45 transform -translate-x-1/2 hover:scale-125 transition-transform shadow-lg shadow-purple-500/50"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentTime(time);
                          setIsPlaying(false);
                        }}
                      />
                      <button
                        className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (keyframeTimes.length > 1) removeKeyframe(time);
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {/* Playhead */}
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20"
                    style={{ left: `${currentTime * 100}%` }}
                  >
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-red-500 rounded-full shadow-lg shadow-red-500/50" />
                  </div>

                  {/* Gradient track visualization */}
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-600 via-blue-500 to-purple-600 opacity-30 rounded-b" />
                </div>

                {/* Keyframe info */}
                <div className="px-4 pb-2 flex items-center justify-between text-[10px] text-gray-500">
                  <span>{keyframeTimes.length} keyframes</span>
                  <span>Clique na timeline para navegar • Ajuste controles • Salve keyframe</span>
                  <span>{currentPreset.width}x{currentPreset.height} @ {config.fps}fps</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SocialVideoGenerator;