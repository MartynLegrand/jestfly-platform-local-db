import React, { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from "sonner";
import html2canvas from 'html2canvas';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Video, Download, Play, Pause, Square, 
  Loader2, Smartphone, Monitor, Instagram,
  Diamond, Trash2, Palette,
  Clock, Move3D, ZoomIn, ZoomOut, SkipBack, SkipForward,
  Sparkles, ChevronDown, ChevronRight,
  Lightbulb, Save, FolderOpen, Image, Upload, X, Sliders
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import UnifiedCardControls, { CARD_PROPERTIES } from "@/components/nft-lab/UnifiedCardControls";
import Card3DWrapper from "@/components/nft-lab/cards/Card3DWrapper";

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

// Animatable transform properties
const TRANSFORM_PROPS = {
  rotateX: { label: 'Rotação X', min: -45, max: 45, default: 0 },
  rotateY: { label: 'Rotação Y', min: -45, max: 45, default: 0 },
  rotateZ: { label: 'Rotação Z', min: -30, max: 30, default: 0 },
  scale: { label: 'Escala', min: 0.5, max: 1.5, step: 0.05, default: 1 },
  translateX: { label: 'Posição X', min: -200, max: 200, default: 0 },
  translateY: { label: 'Posição Y', min: -200, max: 200, default: 0 },
  lightX: { label: 'Luz X', min: 0, max: 100, default: 50 },
  lightY: { label: 'Luz Y', min: 0, max: 100, default: 50 },
};

const lerp = (a, b, t) => a + (b - a) * t;

const SocialVideoGenerator = ({ cardData: initialCardData, activeStyle: initialStyle = 'basic' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [activeTab, setActiveTab] = useState('transform');
  const [expandedSections, setExpandedSections] = useState(['common', 'colors']);
  const [showGallery, setShowGallery] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);

  const canvasRef = useRef(null);
  const cardContainerRef = useRef(null);
  const playIntervalRef = useRef(null);
  const timelineRef = useRef(null);
  const queryClient = useQueryClient();

  // Card and style state
  const [activeStyle, setActiveStyle] = useState(initialStyle);
  const [cardData, setCardData] = useState({ ...initialCardData, cardThickness: 8 });

  // Config
  const [config, setConfig] = useState({
    preset: 'instagram-post',
    duration: 4,
    fps: 30,
    easing: 'easeInOut',
  });

  // Background
  const [background, setBackground] = useState({
    type: 'gradient',
    gradientStart: '#0a0a0f',
    gradientEnd: '#1a1a2e',
    gradientAngle: 135,
    mediaUrl: '',
    blur: 0,
  });

  // Transform state for animation
  const [liveTransform, setLiveTransform] = useState(() => {
    const state = {};
    Object.keys(TRANSFORM_PROPS).forEach(key => {
      state[key] = TRANSFORM_PROPS[key].default;
    });
    return state;
  });

  // Keyframes: { [time]: { ...transformState, ...cardData } }
  const [keyframes, setKeyframes] = useState({
    0: { rotateY: -20, lightX: 20, lightY: 30 },
    1: { rotateY: 20, lightX: 80, lightY: 70 },
  });

  // Saved videos
  const [savedVideos, setSavedVideos] = useState([]);

  // Load saved cards from gallery
  const { data: savedCards = [] } = useQuery({
    queryKey: ['animation-saved-cards'],
    queryFn: () => base44.entities.CardDesign.filter({ status: 'draft' }, '-created_date', 50),
    enabled: isOpen,
  });

  // Load saved projects
  const { data: savedProjects = [] } = useQuery({
    queryKey: ['animation-projects'],
    queryFn: () => base44.entities.AnimationProject.filter({}, '-created_date', 20),
    enabled: isOpen,
  });

  const currentPreset = PRESETS.find(p => p.id === config.preset) || PRESETS[0];
  const CardComponent = CARD_COMPONENTS[activeStyle] || BasicCard;
  const keyframeTimes = Object.keys(keyframes).map(Number).sort((a, b) => a - b);
  const hasKeyframeAtCurrentTime = keyframeTimes.some(t => Math.abs(t - currentTime) < 0.02);

  // Get interpolated transform at time t
  const getTransformAt = useCallback((t) => {
    const state = {};
    Object.keys(TRANSFORM_PROPS).forEach(prop => {
      const relevantTimes = keyframeTimes.filter(time => keyframes[time]?.[prop] !== undefined);
      if (relevantTimes.length === 0) {
        state[prop] = liveTransform[prop] ?? TRANSFORM_PROPS[prop].default;
        return;
      }
      if (relevantTimes.length === 1) {
        state[prop] = keyframes[relevantTimes[0]][prop];
        return;
      }

      let beforeTime = relevantTimes[0];
      let afterTime = relevantTimes[relevantTimes.length - 1];
      for (let i = 0; i < relevantTimes.length - 1; i++) {
        if (relevantTimes[i] <= t && relevantTimes[i + 1] >= t) {
          beforeTime = relevantTimes[i];
          afterTime = relevantTimes[i + 1];
          break;
        }
      }

      if (t <= beforeTime) { state[prop] = keyframes[beforeTime][prop]; return; }
      if (t >= afterTime) { state[prop] = keyframes[afterTime][prop]; return; }

      const localT = (t - beforeTime) / (afterTime - beforeTime);
      const ease = EASING_FUNCTIONS[config.easing] || EASING_FUNCTIONS.easeInOut;
      state[prop] = lerp(keyframes[beforeTime][prop], keyframes[afterTime][prop], ease(localT));
    });
    return state;
  }, [keyframes, keyframeTimes, liveTransform, config.easing]);

  // Update transform when time changes
  useEffect(() => {
    if (!isPlaying) {
      setLiveTransform(getTransformAt(currentTime));
    }
  }, [currentTime, isPlaying]);

  // Save keyframe
  const saveKeyframe = () => {
    const roundedTime = Math.round(currentTime * 100) / 100;
    setKeyframes(prev => ({
      ...prev,
      [roundedTime]: { ...liveTransform }
    }));
    toast.success(`Keyframe salvo em ${(roundedTime * config.duration).toFixed(1)}s`);
  };

  // Remove keyframe
  const removeKeyframe = (time) => {
    if (keyframeTimes.length <= 1) return;
    setKeyframes(prev => {
      const updated = { ...prev };
      delete updated[time];
      return updated;
    });
  };

  // Update transform
  const updateTransform = (prop, value) => {
    setLiveTransform(prev => ({ ...prev, [prop]: value }));
    if (hasKeyframeAtCurrentTime) {
      const kfTime = keyframeTimes.find(t => Math.abs(t - currentTime) < 0.02);
      if (kfTime !== undefined) {
        setKeyframes(prev => ({
          ...prev,
          [kfTime]: { ...prev[kfTime], [prop]: value }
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
        setLiveTransform(getTransformAt(newT));
        playIntervalRef.current = requestAnimationFrame(animate);
      };
      playIntervalRef.current = requestAnimationFrame(animate);
    }
    return () => { if (playIntervalRef.current) cancelAnimationFrame(playIntervalRef.current); };
  }, [isPlaying, isGenerating, config.duration]);

  // 3D drag
  const handleMouseDown = (e) => {
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('[data-no-drag]')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    updateTransform('rotateY', Math.max(-45, Math.min(45, liveTransform.rotateY + dx * 0.5)));
    updateTransform('rotateX', Math.max(-45, Math.min(45, liveTransform.rotateX - dy * 0.5)));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Timeline click
  const handleTimelineClick = (e) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setCurrentTime(Math.max(0, Math.min(1, x / rect.width)));
    setIsPlaying(false);
  };

  // Upload background
  const handleBgUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBg(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      setBackground(prev => ({ ...prev, type, mediaUrl: file_url }));
      toast.success('Background enviado!');
    } catch (err) {
      toast.error('Erro ao enviar');
    }
    setUploadingBg(false);
  };

  // Load card from gallery
  const loadCard = (design) => {
    setCardData(design.card_data || {});
    setActiveStyle(design.template_id || 'basic');
    setShowGallery(false);
    toast.success('Card carregado!');
  };

  // Save project
  const saveProjectMutation = useMutation({
    mutationFn: async () => {
      const project = {
        name: cardData.name || 'Projeto sem nome',
        card_style: activeStyle,
        card_data: cardData,
        keyframes,
        config,
        background,
      };
      return base44.entities.AnimationProject.create(project);
    },
    onSuccess: () => {
      toast.success('Projeto salvo!');
      queryClient.invalidateQueries(['animation-projects']);
    },
  });

  // Load project
  const loadProject = (project) => {
    setActiveStyle(project.card_style || 'basic');
    setCardData(project.card_data || {});
    setKeyframes(project.keyframes || { 0: {}, 1: {} });
    setConfig(project.config || config);
    setBackground(project.background || background);
    toast.success('Projeto carregado!');
  };

  // Generate video
  const generateVideo = async () => {
    if (!cardContainerRef.current || !canvasRef.current) return;
    setIsGenerating(true);
    setProgress(0);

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
      setSavedVideos(prev => [...prev, { url, createdAt: new Date().toISOString() }]);
      setIsGenerating(false);
      setProgress(100);
      toast.success("Vídeo gerado!");
    };

    mediaRecorder.start();

    for (let frame = 0; frame < totalFrames; frame++) {
      const t = frame / totalFrames;
      const transform = getTransformAt(t);
      setCurrentTime(t);
      setLiveTransform(transform);
      setProgress((frame / totalFrames) * 100);

      // Draw background
      ctx.save();
      if (background.type === 'gradient') {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, background.gradientStart);
        gradient.addColorStop(1, background.gradientEnd);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = '#0a0a0f';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.restore();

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

          const scale = Math.min(canvas.width * 0.7 / cardCanvas.width, canvas.height * 0.7 / cardCanvas.height) * (transform.scale || 1);
          ctx.save();
          ctx.translate(canvas.width / 2 + (transform.translateX || 0), canvas.height / 2 + (transform.translateY || 0));
          const scaleX = Math.cos((transform.rotateY || 0) * Math.PI / 180);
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

  const deleteVideo = (idx) => {
    setSavedVideos(prev => prev.filter((_, i) => i !== idx));
  };

  const downloadVideo = (url) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `nft-video-${Date.now()}.webm`;
    a.click();
  };

  // Background style
  const bgStyle = background.type === 'gradient'
    ? { background: `linear-gradient(${background.gradientAngle}deg, ${background.gradientStart}, ${background.gradientEnd})` }
    : { backgroundColor: '#0a0a0f' };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
          <Video className="w-4 h-4" />
          Criar Vídeo
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-[100vw] max-h-[100vh] w-full h-full overflow-hidden bg-[#08080c] border-0 p-0 rounded-none md:max-w-[98vw] md:max-h-[98vh] md:rounded-xl md:border md:border-gray-800">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800 bg-gradient-to-r from-purple-900/20 to-blue-900/20">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <Video className="w-4 h-4 text-white" />
              </div>
              <div className="hidden sm:block">
                <h2 className="text-sm font-bold text-white">Studio de Animação</h2>
                <p className="text-[10px] text-gray-400">Arraste • Configure • Anime</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setShowGallery(true)}>
                <FolderOpen className="w-3 h-3" />
                <span className="hidden sm:inline">Galeria</span>
              </Button>

              <Select value={config.preset} onValueChange={(v) => setConfig(p => ({ ...p, preset: v }))}>
                <SelectTrigger className="w-20 sm:w-24 h-7 bg-gray-900 border-gray-700 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRESETS.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-1 bg-gray-900 rounded px-2 py-1 border border-gray-700">
                <Clock className="w-3 h-3 text-gray-400" />
                <Input
                  type="number"
                  value={config.duration}
                  onChange={(e) => setConfig(p => ({ ...p, duration: Math.max(1, Math.min(10, parseInt(e.target.value) || 4)) }))}
                  className="w-6 h-5 bg-transparent border-0 p-0 text-center text-xs text-white"
                />
                <span className="text-[10px] text-gray-500">s</span>
              </div>

              <Select value={config.easing} onValueChange={(v) => setConfig(p => ({ ...p, easing: v }))}>
                <SelectTrigger className="w-20 h-7 bg-gray-900 border-gray-700 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(EASING_FUNCTIONS).map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>

              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => saveProjectMutation.mutate()}>
                <Save className="w-3 h-3" />
              </Button>
            </div>
          </div>

          {/* Main */}
          <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
            {/* Preview */}
            <div className="flex-1 lg:w-1/2 flex flex-col min-h-[300px] lg:min-h-0">
              <div
                ref={cardContainerRef}
                className="flex-1 relative cursor-grab active:cursor-grabbing overflow-hidden"
                style={bgStyle}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={(e) => {
                  setIsDragging(true);
                  setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
                }}
                onTouchMove={(e) => {
                  if (!isDragging) return;
                  const dx = e.touches[0].clientX - dragStart.x;
                  const dy = e.touches[0].clientY - dragStart.y;
                  updateTransform('rotateY', Math.max(-45, Math.min(45, liveTransform.rotateY + dx * 0.3)));
                  updateTransform('rotateX', Math.max(-45, Math.min(45, liveTransform.rotateX - dy * 0.3)));
                  setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
                }}
                onTouchEnd={() => setIsDragging(false)}
              >
                {/* Background media */}
                {background.type !== 'gradient' && background.mediaUrl && (
                  <div className="absolute inset-0" style={{ filter: `blur(${background.blur}px)` }}>
                    {background.type === 'video' ? (
                      <video src={background.mediaUrl} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                    ) : (
                      <img src={background.mediaUrl} className="w-full h-full object-cover" alt="" />
                    )}
                  </div>
                )}

                {/* Light indicator */}
                <div
                  className="absolute w-8 h-8 rounded-full pointer-events-none opacity-50 blur-md"
                  style={{
                    left: `${liveTransform.lightX}%`,
                    top: `${liveTransform.lightY}%`,
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(white, transparent)',
                  }}
                />

                {/* Card */}
                <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: '1200px' }}>
                  <Card3DWrapper
                    thickness={cardData.cardThickness || 8}
                    rotateX={liveTransform.rotateX}
                    rotateY={liveTransform.rotateY}
                  >
                    <div
                      className="card-capture transition-none"
                      style={{
                        transform: `
                          rotateX(${liveTransform.rotateX}deg)
                          rotateY(${liveTransform.rotateY}deg)
                          rotateZ(${liveTransform.rotateZ}deg)
                          scale(${(liveTransform.scale || 1) * 0.55})
                          translateX(${liveTransform.translateX}px)
                          translateY(${liveTransform.translateY}px)
                        `,
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      <CardComponent {...cardData} _simulatedMouseX={liveTransform.lightX} _simulatedMouseY={liveTransform.lightY} />
                    </div>
                  </Card3DWrapper>
                </div>

                {/* Progress */}
                {isGenerating && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20">
                    <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-3" />
                    <Progress value={progress} className="w-40 h-1.5" />
                    <p className="text-gray-400 text-xs mt-2">{Math.round(progress)}%</p>
                  </div>
                )}
              </div>

              <canvas ref={canvasRef} className="hidden" />

              {/* Videos */}
              {savedVideos.length > 0 && (
                <div className="p-2 border-t border-gray-800 bg-gray-900/50 overflow-x-auto">
                  <div className="flex gap-2">
                    {savedVideos.map((vid, i) => (
                      <div key={i} className="relative flex-shrink-0 w-32 group">
                        <video src={vid.url} className="w-full h-20 rounded object-cover" controls />
                        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => downloadVideo(vid.url)} className="p-1 bg-green-600 rounded text-white">
                            <Download className="w-3 h-3" />
                          </button>
                          <button onClick={() => deleteVideo(i)} className="p-1 bg-red-600 rounded text-white">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Background controls */}
              <div className="px-3 py-2 border-t border-gray-800 bg-gray-900/30 flex items-center gap-2 flex-wrap">
                <Palette className="w-3 h-3 text-gray-400" />
                
                <Select value={background.type} onValueChange={(v) => setBackground(p => ({ ...p, type: v }))}>
                  <SelectTrigger className="w-20 h-6 bg-gray-800 border-gray-700 text-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gradient">Gradiente</SelectItem>
                    <SelectItem value="image">Imagem</SelectItem>
                    <SelectItem value="video">Vídeo</SelectItem>
                  </SelectContent>
                </Select>

                {background.type === 'gradient' ? (
                  <>
                    <input type="color" value={background.gradientStart} onChange={(e) => setBackground(p => ({ ...p, gradientStart: e.target.value }))} className="w-6 h-5 rounded border border-gray-700 bg-transparent cursor-pointer" />
                    <input type="color" value={background.gradientEnd} onChange={(e) => setBackground(p => ({ ...p, gradientEnd: e.target.value }))} className="w-6 h-5 rounded border border-gray-700 bg-transparent cursor-pointer" />
                    <Slider value={[background.gradientAngle]} onValueChange={([v]) => setBackground(p => ({ ...p, gradientAngle: v }))} max={360} className="w-16" />
                  </>
                ) : (
                  <>
                    <label className="flex items-center gap-1 px-2 py-1 bg-gray-800 rounded text-xs text-gray-400 cursor-pointer hover:bg-gray-700">
                      <Upload className="w-3 h-3" />
                      {uploadingBg ? 'Enviando...' : 'Upload'}
                      <input type="file" accept={background.type === 'video' ? 'video/*' : 'image/*'} className="hidden" onChange={handleBgUpload} />
                    </label>
                    {background.mediaUrl && (
                      <>
                        <Slider value={[background.blur]} onValueChange={([v]) => setBackground(p => ({ ...p, blur: v }))} max={20} className="w-16" />
                        <span className="text-[10px] text-gray-500">blur: {background.blur}</span>
                        <button onClick={() => setBackground(p => ({ ...p, mediaUrl: '' }))} className="text-red-400">
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </>
                )}

                <span className="text-[10px] text-gray-500 ml-auto hidden sm:block">{currentPreset.width}x{currentPreset.height}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="lg:w-[360px] flex flex-col border-t lg:border-t-0 lg:border-l border-gray-800 overflow-hidden">
              {/* Tabs */}
              <div className="flex border-b border-gray-800">
                {[
                  { id: 'transform', label: 'Transformar', icon: Move3D },
                  { id: 'design', label: 'Design', icon: Sliders },
                  { id: 'style', label: 'Estilo', icon: Sparkles },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1 py-2 text-xs font-medium transition-colors",
                      activeTab === tab.id ? "text-purple-400 border-b-2 border-purple-500" : "text-gray-400 hover:text-gray-300"
                    )}
                  >
                    <tab.icon className="w-3 h-3" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {activeTab === 'transform' && (
                  <>
                    {Object.entries(TRANSFORM_PROPS).map(([prop, def]) => (
                      <div key={prop} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-[11px] text-gray-400">{def.label}</Label>
                          <span className="text-[10px] font-mono text-gray-500">{(liveTransform[prop] ?? def.default).toFixed(def.step ? 2 : 0)}</span>
                        </div>
                        <Slider
                          value={[liveTransform[prop] ?? def.default]}
                          onValueChange={([v]) => updateTransform(prop, v)}
                          min={def.min}
                          max={def.max}
                          step={def.step || 1}
                          className="h-1.5"
                        />
                      </div>
                    ))}

                    <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setLiveTransform(Object.fromEntries(Object.entries(TRANSFORM_PROPS).map(([k, v]) => [k, v.default])))}>
                      Reset Transformações
                    </Button>
                  </>
                )}

                {activeTab === 'design' && (
                  <UnifiedCardControls
                    cardData={cardData}
                    onChange={setCardData}
                    activeStyle={activeStyle}
                    expandedSections={expandedSections}
                    onToggleSection={(id) => setExpandedSections(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id])}
                    compact
                  />
                )}

                {activeTab === 'style' && (
                  <div className="space-y-3">
                    <Label className="text-xs text-gray-400">Estilo do Card</Label>
                    <div className="grid grid-cols-5 gap-2">
                      {Object.keys(CARD_COMPONENTS).map(style => (
                        <button
                          key={style}
                          onClick={() => setActiveStyle(style)}
                          className={cn(
                            "py-2 rounded-lg text-[10px] font-medium capitalize transition-all",
                            activeStyle === style ? "bg-purple-600 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                          )}
                        >
                          {style}
                        </button>
                      ))}
                    </div>

                    {/* Saved projects */}
                    {savedProjects.length > 0 && (
                      <div className="pt-3 border-t border-gray-800">
                        <Label className="text-xs text-gray-400 mb-2 block">Projetos Salvos</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {savedProjects.map(proj => (
                            <button
                              key={proj.id}
                              onClick={() => loadProject(proj)}
                              className="w-full p-2 bg-gray-800 rounded-lg text-left hover:bg-gray-700 transition-colors"
                            >
                              <p className="text-xs text-white truncate">{proj.name}</p>
                              <p className="text-[10px] text-gray-500">{proj.card_style}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Timeline */}
              <div className="border-t border-gray-800 bg-gray-900/30 p-2">
                {/* Transport */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { setCurrentTime(0); setIsPlaying(false); }}>
                      <SkipBack className="w-3 h-3" />
                    </Button>
                    <Button size="sm" className={cn("h-6 w-6 p-0", isPlaying && "bg-purple-600")} onClick={() => setIsPlaying(!isPlaying)} disabled={isGenerating}>
                      {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    </Button>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { setCurrentTime(1); setIsPlaying(false); }}>
                      <SkipForward className="w-3 h-3" />
                    </Button>
                    <span className="text-[10px] font-mono text-white ml-2">{(currentTime * config.duration).toFixed(2)}s</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button variant={hasKeyframeAtCurrentTime ? "default" : "outline"} size="sm" className="h-6 gap-1 text-[10px] px-2" onClick={saveKeyframe}>
                      <Diamond className="w-2.5 h-2.5" />
                      {hasKeyframeAtCurrentTime ? 'Atualizar' : 'Keyframe'}
                    </Button>
                    {!isGenerating ? (
                      <Button onClick={generateVideo} size="sm" className="h-6 gap-1 text-[10px] px-2 bg-gradient-to-r from-purple-600 to-blue-600">
                        <Video className="w-2.5 h-2.5" />
                        Render
                      </Button>
                    ) : (
                      <Button onClick={() => setIsGenerating(false)} variant="destructive" size="sm" className="h-6 px-2">
                        <Square className="w-2.5 h-2.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Timeline track */}
                <div ref={timelineRef} className="h-10 relative cursor-pointer bg-gray-800/50 rounded-lg overflow-hidden" onClick={handleTimelineClick}>
                  {Array.from({ length: config.duration + 1 }).map((_, i) => (
                    <div key={i} className="absolute top-0 h-2 flex flex-col" style={{ left: `${(i / config.duration) * 100}%` }}>
                      <div className="w-px h-full bg-gray-600" />
                    </div>
                  ))}

                  {keyframeTimes.map(time => (
                    <div key={time} className="absolute top-1/2 -translate-y-1/2 z-10 group" style={{ left: `${time * 100}%` }}>
                      <button
                        className="w-3 h-3 rounded-sm bg-purple-500 rotate-45 transform -translate-x-1/2 hover:scale-125 transition-transform shadow-lg"
                        onClick={(e) => { e.stopPropagation(); setCurrentTime(time); setIsPlaying(false); }}
                      />
                      {keyframeTimes.length > 1 && (
                        <button
                          className="absolute -top-5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-red-400"
                          onClick={(e) => { e.stopPropagation(); removeKeyframe(time); }}
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20" style={{ left: `${currentTime * 100}%` }}>
                    <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-2 h-2 bg-red-500 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Gallery modal */}
          {showGallery && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setShowGallery(false)}>
              <div className="bg-gray-900 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-800 flex items-center justify-between">
                  <h3 className="font-bold text-white">Carregar Card da Galeria</h3>
                  <button onClick={() => setShowGallery(false)} className="text-gray-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto">
                  {savedCards.map(card => (
                    <button
                      key={card.id}
                      onClick={() => loadCard(card)}
                      className="p-3 bg-gray-800 rounded-lg text-left hover:bg-gray-700 transition-colors"
                    >
                      {card.thumbnail_url && <img src={card.thumbnail_url} className="w-full h-24 object-cover rounded mb-2" alt="" />}
                      <p className="text-sm text-white truncate">{card.name}</p>
                      <p className="text-xs text-gray-500">{card.template_id}</p>
                    </button>
                  ))}
                  {savedCards.length === 0 && (
                    <p className="col-span-full text-center text-gray-500 py-8">Nenhum card salvo</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SocialVideoGenerator;