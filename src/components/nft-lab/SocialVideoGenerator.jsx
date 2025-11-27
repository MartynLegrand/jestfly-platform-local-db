import React, { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from "sonner";
import html2canvas from 'html2canvas';
import {
  Video, Download, Play, Pause, Square, 
  Loader2, Check, Smartphone, Monitor, Instagram,
  Diamond, Plus, Trash2, RotateCcw, Settings, Palette,
  Clock, Layers, Move3D, ZoomIn, ZoomOut, SkipBack, SkipForward, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
  { id: 'twitter', name: 'Twitter/X', width: 1200, height: 675, icon: Monitor },
  { id: 'tiktok', name: 'TikTok', width: 1080, height: 1920, icon: Smartphone },
  { id: 'landscape', name: '16:9 HD', width: 1920, height: 1080, icon: Monitor },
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
  elastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
};

// Property categories for timeline
const PROPERTY_CATEGORIES = [
  {
    id: 'transform',
    label: 'Transformação',
    color: '#8B5CF6',
    properties: [
      { id: 'rotateY', label: 'Rotação Y', min: -45, max: 45, unit: '°' },
      { id: 'rotateX', label: 'Rotação X', min: -30, max: 30, unit: '°' },
      { id: 'rotateZ', label: 'Inclinação', min: -15, max: 15, unit: '°' },
      { id: 'scale', label: 'Escala', min: 0.5, max: 1.5, step: 0.05, unit: 'x' },
      { id: 'translateX', label: 'Posição X', min: -150, max: 150, unit: 'px' },
      { id: 'translateY', label: 'Posição Y', min: -150, max: 150, unit: 'px' },
    ]
  },
  {
    id: 'effects',
    label: 'Efeitos Visuais',
    color: '#3B82F6',
    properties: [
      { id: 'glassIntensity', label: 'Glassmorphism', min: 0, max: 100, unit: '%' },
      { id: 'glassDepth', label: 'Profundidade', min: 0, max: 100, unit: '%' },
      { id: 'borderGlow', label: 'Brilho Borda', min: 0, max: 100, unit: '%' },
      { id: 'parallaxIntensity', label: 'Parallax', min: 0, max: 100, unit: '%' },
    ]
  },
  {
    id: 'holographic',
    label: 'Holográfico',
    color: '#10B981',
    properties: [
      { id: 'holoIntensity', label: 'Intensidade', min: 0, max: 100, unit: '%' },
      { id: 'sparkleAmount', label: 'Brilhos', min: 0, max: 100, unit: '%' },
      { id: 'primaryHue', label: 'Matiz', min: 0, max: 360, unit: '°' },
    ]
  },
  {
    id: 'lighting',
    label: 'Iluminação',
    color: '#F59E0B',
    properties: [
      { id: 'lightX', label: 'Luz X', min: 0, max: 100, unit: '%' },
      { id: 'lightY', label: 'Luz Y', min: 0, max: 100, unit: '%' },
    ]
  },
];

const lerp = (start, end, t) => start + (end - start) * t;

const SocialVideoGenerator = ({ cardData, activeStyle = 'basic' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [timelineZoom, setTimelineZoom] = useState(1);
  
  const canvasRef = useRef(null);
  const cardContainerRef = useRef(null);
  const animationRef = useRef(null);
  const previewIntervalRef = useRef(null);
  const timelineRef = useRef(null);

  // Config
  const [config, setConfig] = useState({
    preset: 'instagram-post',
    duration: 4,
    fps: 30,
    easing: 'easeInOut',
    backgroundType: 'gradient',
    gradientStart: '#0a0a0f',
    gradientEnd: '#1a1a2e',
    gradientAngle: 135,
  });

  // Keyframes: array of { time, property, value }
  const [keyframes, setKeyframes] = useState([
    // Default animation keyframes
    { time: 0, property: 'rotateY', value: -20 },
    { time: 1, property: 'rotateY', value: 20 },
    { time: 0, property: 'lightX', value: 20 },
    { time: 1, property: 'lightX', value: 80 },
    { time: 0, property: 'lightY', value: 30 },
    { time: 1, property: 'lightY', value: 70 },
  ]);

  const [selectedKeyframe, setSelectedKeyframe] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState(['transform', 'lighting']);

  const currentPreset = PRESETS.find(p => p.id === config.preset) || PRESETS[0];
  const CardComponent = CARD_COMPONENTS[activeStyle] || BasicCard;

  // Get keyframes for a property
  const getPropertyKeyframes = (propertyId) => {
    return keyframes.filter(kf => kf.property === propertyId).sort((a, b) => a.time - b.time);
  };

  // Get interpolated value at time t (normalized 0-1)
  const getValueAtTime = useCallback((propertyId, t) => {
    const propKfs = getPropertyKeyframes(propertyId);
    if (propKfs.length === 0) {
      // Return default from cardData or 0
      return cardData[propertyId] ?? 0;
    }
    if (propKfs.length === 1) return propKfs[0].value;

    // Find surrounding keyframes
    let before = propKfs[0];
    let after = propKfs[propKfs.length - 1];

    for (let i = 0; i < propKfs.length - 1; i++) {
      if (propKfs[i].time <= t && propKfs[i + 1].time >= t) {
        before = propKfs[i];
        after = propKfs[i + 1];
        break;
      }
    }

    if (t <= before.time) return before.value;
    if (t >= after.time) return after.value;

    const localT = (t - before.time) / (after.time - before.time);
    const ease = EASING_FUNCTIONS[config.easing] || EASING_FUNCTIONS.easeInOut;
    return lerp(before.value, after.value, ease(localT));
  }, [keyframes, cardData, config.easing]);

  // Add keyframe at current time with current value
  const addKeyframe = (propertyId) => {
    const propDef = PROPERTY_CATEGORIES.flatMap(c => c.properties).find(p => p.id === propertyId);
    const currentValue = getValueAtTime(propertyId, currentTime);
    
    // Check if keyframe exists at this time
    const existingIdx = keyframes.findIndex(kf => kf.property === propertyId && Math.abs(kf.time - currentTime) < 0.01);
    
    if (existingIdx >= 0) {
      // Update existing
      const updated = [...keyframes];
      updated[existingIdx] = { ...updated[existingIdx], value: currentValue };
      setKeyframes(updated);
    } else {
      setKeyframes(prev => [...prev, { time: currentTime, property: propertyId, value: currentValue }]);
    }
    toast.success(`Keyframe adicionado em ${(currentTime * config.duration).toFixed(1)}s`);
  };

  // Remove keyframe
  const removeKeyframe = (propertyId, time) => {
    setKeyframes(prev => prev.filter(kf => !(kf.property === propertyId && Math.abs(kf.time - time) < 0.01)));
    setSelectedKeyframe(null);
  };

  // Update keyframe value
  const updateKeyframeValue = (propertyId, time, newValue) => {
    setKeyframes(prev => prev.map(kf => 
      kf.property === propertyId && Math.abs(kf.time - time) < 0.01 
        ? { ...kf, value: newValue }
        : kf
    ));
  };

  // Get animated card props at time t
  const getAnimatedProps = useCallback((t) => {
    const animated = { ...cardData };
    
    // Apply all animated properties
    PROPERTY_CATEGORIES.forEach(cat => {
      cat.properties.forEach(prop => {
        animated[prop.id] = getValueAtTime(prop.id, t);
      });
    });

    return animated;
  }, [cardData, getValueAtTime]);

  // Get transform at time t
  const getTransformAtTime = useCallback((t) => ({
    rotateX: getValueAtTime('rotateX', t),
    rotateY: getValueAtTime('rotateY', t),
    rotateZ: getValueAtTime('rotateZ', t),
    scale: getValueAtTime('scale', t) || 1,
    translateX: getValueAtTime('translateX', t),
    translateY: getValueAtTime('translateY', t),
  }), [getValueAtTime]);

  // Preview animation loop
  useEffect(() => {
    if (isPreviewPlaying && !isGenerating) {
      const startTime = Date.now();
      const startT = currentTime;
      
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        let newT = startT + elapsed / config.duration;
        
        if (newT >= 1) {
          newT = 0; // Loop
        }
        
        setCurrentTime(newT);
        previewIntervalRef.current = requestAnimationFrame(animate);
      };
      
      previewIntervalRef.current = requestAnimationFrame(animate);
    }
    
    return () => {
      if (previewIntervalRef.current) {
        cancelAnimationFrame(previewIntervalRef.current);
      }
    };
  }, [isPreviewPlaying, isGenerating, config.duration]);

  const transform = getTransformAtTime(currentTime);
  const animatedProps = getAnimatedProps(currentTime);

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
      const url = URL.createObjectURL(blob);
      setGeneratedVideoUrl(url);
      setIsGenerating(false);
      setProgress(100);
      toast.success("Vídeo gerado!");
    };

    mediaRecorder.start();

    for (let frame = 0; frame < totalFrames; frame++) {
      const t = frame / totalFrames;
      setCurrentTime(t);
      setProgress((frame / totalFrames) * 100);

      // Draw background
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, config.gradientStart);
      gradient.addColorStop(1, config.gradientEnd);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Capture card
      try {
        const cardElement = cardContainerRef.current.querySelector('.card-capture');
        if (cardElement) {
          const cardCanvas = await html2canvas(cardElement, {
            backgroundColor: null,
            scale: 2,
            logging: false,
            useCORS: true,
          });

          const trans = getTransformAtTime(t);
          const scale = Math.min(canvas.width * 0.7 / cardCanvas.width, canvas.height * 0.7 / cardCanvas.height) * (trans.scale || 1);

          ctx.save();
          ctx.translate(canvas.width / 2 + (trans.translateX || 0), canvas.height / 2 + (trans.translateY || 0));
          
          const rotateYRad = (trans.rotateY || 0) * Math.PI / 180;
          const scaleX = Math.cos(rotateYRad);
          
          ctx.transform(scaleX * scale, 0, 0, scale, 0, 0);
          ctx.rotate((trans.rotateZ || 0) * Math.PI / 180);

          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 50;
          ctx.shadowOffsetY = 30;

          ctx.drawImage(cardCanvas, -cardCanvas.width / 2, -cardCanvas.height / 2);
          ctx.restore();
        }
      } catch (err) {
        console.error('Frame error:', err);
      }

      await new Promise(r => setTimeout(r, 1000 / config.fps));
    }

    mediaRecorder.stop();
  };

  const stopGeneration = () => {
    setIsGenerating(false);
  };

  const downloadVideo = () => {
    if (!generatedVideoUrl) return;
    const a = document.createElement('a');
    a.href = generatedVideoUrl;
    a.download = `${cardData.name || 'nft-video'}-${Date.now()}.webm`;
    a.click();
    toast.success("Download iniciado!");
  };

  const toggleCategory = (catId) => {
    setExpandedCategories(prev => 
      prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]
    );
  };

  // Timeline click handler
  const handleTimelineClick = (e) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const newTime = Math.max(0, Math.min(1, x / rect.width));
    setCurrentTime(newTime);
    setIsPreviewPlaying(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0">
          <Video className="w-4 h-4" />
          Criar Vídeo Animado
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-hidden bg-[#0a0a0f] border-gray-800 p-0">
        <div className="flex flex-col h-[90vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gradient-to-r from-purple-900/20 to-blue-900/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <Video className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Studio de Animação</h2>
                <p className="text-xs text-gray-400">Crie vídeos animados do seu NFT Card</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Preset selector */}
              <Select value={config.preset} onValueChange={(v) => setConfig(prev => ({ ...prev, preset: v }))}>
                <SelectTrigger className="w-36 bg-gray-900 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRESETS.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      <div className="flex items-center gap-2">
                        <p.icon className="w-4 h-4" />
                        {p.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Duration */}
              <div className="flex items-center gap-2 bg-gray-900 rounded-lg px-3 py-1.5 border border-gray-700">
                <Clock className="w-4 h-4 text-gray-400" />
                <Input
                  type="number"
                  value={config.duration}
                  onChange={(e) => setConfig(prev => ({ ...prev, duration: Math.max(1, Math.min(10, parseInt(e.target.value) || 4)) }))}
                  className="w-12 h-6 bg-transparent border-0 p-0 text-center text-white"
                />
                <span className="text-xs text-gray-400">seg</span>
              </div>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Left: Preview */}
            <div className="w-[450px] flex-shrink-0 border-r border-gray-800 flex flex-col">
              {/* Preview area */}
              <div 
                ref={cardContainerRef}
                className="flex-1 relative bg-gradient-to-b from-gray-900/50 to-black flex items-center justify-center overflow-hidden"
                style={{
                  background: `linear-gradient(${config.gradientAngle}deg, ${config.gradientStart}, ${config.gradientEnd})`,
                }}
              >
                {/* Ambient glow */}
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at ${getValueAtTime('lightX', currentTime)}% ${getValueAtTime('lightY', currentTime)}%, ${cardData.primaryColor || '#8B5CF6'}40 0%, transparent 60%)`,
                  }}
                />

                {/* Card with transforms */}
                <div
                  className="card-capture transition-none"
                  style={{
                    transform: `
                      perspective(1200px)
                      rotateX(${transform.rotateX}deg)
                      rotateY(${transform.rotateY}deg)
                      rotateZ(${transform.rotateZ}deg)
                      scale(${transform.scale * 0.65})
                      translateX(${transform.translateX}px)
                      translateY(${transform.translateY}px)
                    `,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <CardComponent {...animatedProps} />
                </div>

                {/* Progress overlay */}
                {isGenerating && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center">
                    <Loader2 className="w-12 h-12 text-purple-500 animate-spin mb-4" />
                    <p className="text-white font-medium mb-2">Renderizando...</p>
                    <div className="w-48">
                      <Progress value={progress} className="h-2" />
                    </div>
                    <p className="text-gray-400 text-sm mt-2">{Math.round(progress)}%</p>
                  </div>
                )}
              </div>

              {/* Hidden canvas */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Generated video */}
              {generatedVideoUrl && (
                <div className="p-4 border-t border-gray-800 bg-gray-900/50">
                  <video src={generatedVideoUrl} className="w-full h-32 rounded-lg object-cover" controls loop autoPlay muted />
                  <Button onClick={downloadVideo} className="w-full mt-3 gap-2 bg-green-600 hover:bg-green-700">
                    <Download className="w-4 h-4" />
                    Baixar Vídeo
                  </Button>
                </div>
              )}
            </div>

            {/* Right: Timeline and controls */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Transport controls */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-900/30">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentTime(0)}>
                    <SkipBack className="w-4 h-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => setIsPreviewPlaying(!isPreviewPlaying)}
                    disabled={isGenerating}
                    className={isPreviewPlaying ? "bg-purple-600" : ""}
                  >
                    {isPreviewPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setCurrentTime(1)}>
                    <SkipForward className="w-4 h-4" />
                  </Button>

                  <div className="ml-4 px-3 py-1 bg-gray-800 rounded-lg font-mono text-sm text-white">
                    {(currentTime * config.duration).toFixed(2)}s / {config.duration}s
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Select value={config.easing} onValueChange={(v) => setConfig(prev => ({ ...prev, easing: v }))}>
                    <SelectTrigger className="w-28 h-8 bg-gray-800 border-gray-700 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(EASING_FUNCTIONS).map(e => (
                        <SelectItem key={e} value={e}>{e}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="flex items-center gap-1 border-l border-gray-700 pl-3">
                    <Button variant="ghost" size="sm" onClick={() => setTimelineZoom(z => Math.max(0.5, z - 0.25))}>
                      <ZoomOut className="w-4 h-4" />
                    </Button>
                    <span className="text-xs text-gray-400 w-10 text-center">{(timelineZoom * 100).toFixed(0)}%</span>
                    <Button variant="ghost" size="sm" onClick={() => setTimelineZoom(z => Math.min(3, z + 0.25))}>
                      <ZoomIn className="w-4 h-4" />
                    </Button>
                  </div>

                  {!isGenerating ? (
                    <Button onClick={generateVideo} className="gap-2 bg-gradient-to-r from-purple-600 to-blue-600">
                      <Video className="w-4 h-4" />
                      Renderizar
                    </Button>
                  ) : (
                    <Button onClick={stopGeneration} variant="destructive" className="gap-2">
                      <Square className="w-4 h-4" />
                      Parar
                    </Button>
                  )}
                </div>
              </div>

              {/* Timeline */}
              <div className="flex-1 overflow-hidden flex">
                {/* Property list */}
                <div className="w-56 flex-shrink-0 border-r border-gray-800 overflow-y-auto">
                  {PROPERTY_CATEGORIES.map(category => (
                    <div key={category.id}>
                      <button
                        onClick={() => toggleCategory(category.id)}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-gray-800/50 transition-colors border-b border-gray-800/50"
                      >
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: category.color }} />
                        <span className="text-sm font-medium text-gray-200 flex-1">{category.label}</span>
                        <span className={cn("text-xs text-gray-500 transition-transform", expandedCategories.includes(category.id) && "rotate-90")}>▶</span>
                      </button>

                      {expandedCategories.includes(category.id) && (
                        <div className="bg-gray-900/30">
                          {category.properties.map(prop => {
                            const propKfs = getPropertyKeyframes(prop.id);
                            return (
                              <div key={prop.id} className="flex items-center gap-2 px-3 py-2 border-b border-gray-800/30 hover:bg-gray-800/30">
                                <button
                                  onClick={() => addKeyframe(prop.id)}
                                  className="w-5 h-5 flex items-center justify-center rounded hover:bg-gray-700 transition-colors"
                                  title="Adicionar keyframe"
                                >
                                  <Diamond className="w-3 h-3 text-gray-400" />
                                </button>
                                <span className="text-xs text-gray-400 flex-1">{prop.label}</span>
                                <span className="text-[10px] font-mono text-gray-500">
                                  {getValueAtTime(prop.id, currentTime).toFixed(1)}{prop.unit}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Timeline tracks */}
                <div className="flex-1 overflow-x-auto overflow-y-auto">
                  <div style={{ width: `${100 * timelineZoom}%`, minWidth: '100%' }}>
                    {/* Time ruler */}
                    <div 
                      ref={timelineRef}
                      className="h-8 border-b border-gray-800 relative cursor-pointer bg-gray-900/50"
                      onClick={handleTimelineClick}
                    >
                      {Array.from({ length: Math.ceil(config.duration) + 1 }).map((_, i) => (
                        <div
                          key={i}
                          className="absolute top-0 h-full flex flex-col items-center"
                          style={{ left: `${(i / config.duration) * 100}%` }}
                        >
                          <div className="w-px h-3 bg-gray-600" />
                          <span className="text-[10px] text-gray-500 mt-0.5">{i}s</span>
                        </div>
                      ))}
                      
                      {/* Playhead */}
                      <div 
                        className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-10"
                        style={{ left: `${currentTime * 100}%` }}
                      >
                        <div className="absolute -top-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full" />
                      </div>
                    </div>

                    {/* Tracks */}
                    {PROPERTY_CATEGORIES.map(category => (
                      <div key={category.id}>
                        {/* Category header track */}
                        <div className="h-10 border-b border-gray-800/50 bg-gray-900/20" />

                        {/* Property tracks */}
                        {expandedCategories.includes(category.id) && category.properties.map(prop => {
                          const propKfs = getPropertyKeyframes(prop.id);
                          return (
                            <div 
                              key={prop.id}
                              className="h-8 border-b border-gray-800/30 relative group cursor-pointer"
                              onClick={(e) => {
                                // Add keyframe on double click
                                if (e.detail === 2) {
                                  addKeyframe(prop.id);
                                }
                              }}
                            >
                              {/* Keyframe diamonds */}
                              {propKfs.map((kf, i) => {
                                const isSelected = selectedKeyframe?.property === prop.id && Math.abs(selectedKeyframe.time - kf.time) < 0.01;
                                return (
                                  <div
                                    key={i}
                                    className={cn(
                                      "absolute top-1/2 -translate-y-1/2 w-3 h-3 cursor-pointer transform rotate-45 transition-all hover:scale-125",
                                      isSelected ? "ring-2 ring-white scale-125" : ""
                                    )}
                                    style={{ 
                                      left: `${kf.time * 100}%`, 
                                      transform: 'translateX(-50%) translateY(-50%) rotate(45deg)',
                                      backgroundColor: category.color,
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedKeyframe({ property: prop.id, time: kf.time, value: kf.value, ...prop });
                                    }}
                                  />
                                );
                              })}

                              {/* Hover indicator */}
                              <div 
                                className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-gray-500 rounded-full opacity-0 group-hover:opacity-50 pointer-events-none"
                                style={{ left: `${currentTime * 100}%`, transform: 'translateX(-50%) translateY(-50%)' }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Keyframe editor panel */}
              {selectedKeyframe && (
                <div className="h-32 border-t border-gray-800 bg-gray-900/50 p-4 flex gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <Diamond className="w-4 h-4" style={{ color: PROPERTY_CATEGORIES.find(c => c.properties.some(p => p.id === selectedKeyframe.property))?.color }} />
                      <span className="font-medium text-white">{selectedKeyframe.label}</span>
                      <span className="text-xs text-gray-500">@ {(selectedKeyframe.time * config.duration).toFixed(2)}s</span>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <Slider
                          value={[selectedKeyframe.value]}
                          onValueChange={([v]) => {
                            updateKeyframeValue(selectedKeyframe.property, selectedKeyframe.time, v);
                            setSelectedKeyframe(prev => ({ ...prev, value: v }));
                          }}
                          min={selectedKeyframe.min}
                          max={selectedKeyframe.max}
                          step={selectedKeyframe.step || 1}
                        />
                      </div>
                      <Input
                        type="number"
                        value={selectedKeyframe.value}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          updateKeyframeValue(selectedKeyframe.property, selectedKeyframe.time, v);
                          setSelectedKeyframe(prev => ({ ...prev, value: v }));
                        }}
                        className="w-20 h-8 bg-gray-800 border-gray-700 text-center"
                      />
                      <span className="text-xs text-gray-500 w-8">{selectedKeyframe.unit}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => removeKeyframe(selectedKeyframe.property, selectedKeyframe.time)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Remover
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedKeyframe(null)}
                    >
                      Fechar
                    </Button>
                  </div>
                </div>
              )}

              {/* Background settings */}
              <div className="h-14 border-t border-gray-800 bg-gray-900/30 px-4 flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-gray-400" />
                  <Label className="text-xs text-gray-400">Fundo:</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.gradientStart}
                    onChange={(e) => setConfig(prev => ({ ...prev, gradientStart: e.target.value }))}
                    className="w-8 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs text-gray-500">→</span>
                  <input
                    type="color"
                    value={config.gradientEnd}
                    onChange={(e) => setConfig(prev => ({ ...prev, gradientEnd: e.target.value }))}
                    className="w-8 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Label className="text-xs text-gray-400">Ângulo:</Label>
                  <Slider
                    value={[config.gradientAngle]}
                    onValueChange={([v]) => setConfig(prev => ({ ...prev, gradientAngle: v }))}
                    max={360}
                    className="w-24"
                  />
                  <span className="text-xs text-gray-500 w-8">{config.gradientAngle}°</span>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <Label className="text-xs text-gray-400">FPS:</Label>
                  <Select value={String(config.fps)} onValueChange={(v) => setConfig(prev => ({ ...prev, fps: parseInt(v) }))}>
                    <SelectTrigger className="w-16 h-7 bg-gray-800 border-gray-700 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="24">24</SelectItem>
                      <SelectItem value="30">30</SelectItem>
                      <SelectItem value="60">60</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="text-xs text-gray-500">
                  {currentPreset.width}x{currentPreset.height}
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