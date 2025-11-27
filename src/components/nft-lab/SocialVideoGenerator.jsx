import React, { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from "sonner";
import html2canvas from 'html2canvas';
import {
  Video, Download, Play, Pause, Square, 
  Loader2, Check, Smartphone, Monitor, Instagram,
  KeyRound, Sparkles, RotateCcw, Eye, Copy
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

import AnimationTimeline from "@/components/nft-lab/AnimationTimeline";

// Cards
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

const PRESETS = [
  { id: 'instagram-post', name: 'Instagram Post', width: 1080, height: 1080, icon: Instagram },
  { id: 'instagram-story', name: 'Instagram Story', width: 1080, height: 1920, icon: Smartphone },
  { id: 'twitter', name: 'Twitter/X', width: 1200, height: 675, icon: Monitor },
  { id: 'tiktok', name: 'TikTok', width: 1080, height: 1920, icon: Smartphone },
  { id: 'youtube-short', name: 'YouTube Short', width: 1080, height: 1920, icon: Smartphone },
  { id: 'landscape', name: 'Landscape HD', width: 1920, height: 1080, icon: Monitor },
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
  easeIn: t => t * t,
  easeOut: t => 1 - (1 - t) * (1 - t),
  bounce: t => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
  elastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
};

// Interpolate between two values
const lerp = (start, end, t) => start + (end - start) * t;

const SocialVideoGenerator = ({ cardData, activeStyle = 'basic' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState(null);
  const [previewFrame, setPreviewFrame] = useState(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  
  const canvasRef = useRef(null);
  const cardContainerRef = useRef(null);
  const animationRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const previewIntervalRef = useRef(null);

  // Video config
  const [config, setConfig] = useState({
    preset: 'instagram-post',
    duration: 4,
    fps: 30,
    loop: true,
    easing: 'easeInOut',
    backgroundType: 'gradient',
    backgroundColor: '#0a0a0f',
    gradientStart: '#0a0a0f',
    gradientEnd: '#1a1a2e',
  });

  // Keyframe animation controls - mirrors the card customization panel
  const [keyframes, setKeyframes] = useState({
    // Transform keyframes
    rotateX: { start: 0, end: 0 },
    rotateY: { start: -20, end: 20 },
    rotateZ: { start: 0, end: 0 },
    scale: { start: 1, end: 1 },
    translateX: { start: 0, end: 0 },
    translateY: { start: 0, end: 0 },
    
    // Card effect keyframes (mirrors customization)
    glassIntensity: { start: cardData.glassIntensity || 60, end: cardData.glassIntensity || 60 },
    borderGlow: { start: cardData.borderGlow || 80, end: 100 },
    glassDepth: { start: cardData.glassDepth || 50, end: cardData.glassDepth || 50 },
    parallaxIntensity: { start: 0, end: cardData.parallaxIntensity || 30 },
    
    // Holographic keyframes
    holoIntensity: { start: cardData.holoIntensity || 80, end: 100 },
    rainbowSpeed: { start: cardData.rainbowSpeed || 4, end: cardData.rainbowSpeed || 4 },
    sparkleAmount: { start: 30, end: cardData.sparkleAmount || 60 },
    primaryHue: { start: cardData.primaryHue || 280, end: (cardData.primaryHue || 280) + 60 },
    
    // Premium keyframes
    luxuryLevel: { start: cardData.luxuryLevel || 80, end: 100 },
    innerGlow: { start: 40, end: cardData.innerGlow || 60 },
    
    // Lighting simulation
    lightX: { start: 20, end: 80 },
    lightY: { start: 30, end: 70 },
    
    // Flip animation
    flipProgress: { start: 0, end: 0 }, // 0 = front, 1 = back
  });

  const currentPreset = PRESETS.find(p => p.id === config.preset) || PRESETS[0];
  const CardComponent = CARD_COMPONENTS[activeStyle] || BasicCard;

  const updateConfig = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const updateKeyframe = (key, type, value) => {
    setKeyframes(prev => ({
      ...prev,
      [key]: { ...prev[key], [type]: value }
    }));
  };

  const copyStartToEnd = (key) => {
    setKeyframes(prev => ({
      ...prev,
      [key]: { ...prev[key], end: prev[key].start }
    }));
  };

  const copyEndToStart = (key) => {
    setKeyframes(prev => ({
      ...prev,
      [key]: { ...prev[key], start: prev[key].end }
    }));
  };

  const swapKeyframes = (key) => {
    setKeyframes(prev => ({
      ...prev,
      [key]: { start: prev[key].end, end: prev[key].start }
    }));
  };

  // Get interpolated card props at a given time (0-1)
  const getAnimatedCardProps = useCallback((t) => {
    const ease = EASING_FUNCTIONS[config.easing] || EASING_FUNCTIONS.easeInOut;
    const et = ease(t);

    return {
      ...cardData,
      // Interpolated values
      glassIntensity: lerp(keyframes.glassIntensity.start, keyframes.glassIntensity.end, et),
      borderGlow: lerp(keyframes.borderGlow.start, keyframes.borderGlow.end, et),
      glassDepth: lerp(keyframes.glassDepth.start, keyframes.glassDepth.end, et),
      parallaxIntensity: lerp(keyframes.parallaxIntensity.start, keyframes.parallaxIntensity.end, et),
      holoIntensity: lerp(keyframes.holoIntensity.start, keyframes.holoIntensity.end, et),
      sparkleAmount: lerp(keyframes.sparkleAmount.start, keyframes.sparkleAmount.end, et),
      primaryHue: lerp(keyframes.primaryHue.start, keyframes.primaryHue.end, et),
      luxuryLevel: lerp(keyframes.luxuryLevel.start, keyframes.luxuryLevel.end, et),
      innerGlow: lerp(keyframes.innerGlow.start, keyframes.innerGlow.end, et),
      // Simulated mouse position for lighting
      _simulatedMouseX: lerp(keyframes.lightX.start, keyframes.lightX.end, et),
      _simulatedMouseY: lerp(keyframes.lightY.start, keyframes.lightY.end, et),
    };
  }, [cardData, keyframes, config.easing]);

  // Get transform at a given time
  const getAnimatedTransform = useCallback((t) => {
    const ease = EASING_FUNCTIONS[config.easing] || EASING_FUNCTIONS.easeInOut;
    // Use sine wave for smooth oscillation on rotation
    const oscillate = Math.sin(t * Math.PI * 2);
    const et = ease(t);

    return {
      rotateX: lerp(keyframes.rotateX.start, keyframes.rotateX.end, oscillate * 0.5 + 0.5),
      rotateY: lerp(keyframes.rotateY.start, keyframes.rotateY.end, oscillate * 0.5 + 0.5),
      rotateZ: lerp(keyframes.rotateZ.start, keyframes.rotateZ.end, et),
      scale: lerp(keyframes.scale.start, keyframes.scale.end, et),
      translateX: lerp(keyframes.translateX.start, keyframes.translateX.end, et),
      translateY: lerp(keyframes.translateY.start, keyframes.translateY.end, et),
      flipProgress: lerp(keyframes.flipProgress.start, keyframes.flipProgress.end, et),
    };
  }, [keyframes, config.easing]);

  // Preview animation
  useEffect(() => {
    if (isPreviewPlaying && !isGenerating) {
      previewIntervalRef.current = setInterval(() => {
        setPreviewFrame(prev => (prev + 1) % (config.duration * 30));
      }, 1000 / 30);
    } else {
      if (previewIntervalRef.current) {
        clearInterval(previewIntervalRef.current);
      }
    }
    return () => {
      if (previewIntervalRef.current) {
        clearInterval(previewIntervalRef.current);
      }
    };
  }, [isPreviewPlaying, isGenerating, config.duration]);

  const currentTime = previewFrame / (config.duration * 30);
  const previewTransform = getAnimatedTransform(currentTime);
  const previewCardProps = getAnimatedCardProps(currentTime);

  // Generate video by capturing real card frames
  const generateVideo = async () => {
    if (!cardContainerRef.current || !canvasRef.current) return;

    setIsGenerating(true);
    setProgress(0);
    setGeneratedVideoUrl(null);
    chunksRef.current = [];

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    canvas.width = currentPreset.width;
    canvas.height = currentPreset.height;

    const totalFrames = config.duration * config.fps;
    const frameDelay = 1000 / config.fps;

    // Create MediaRecorder
    const stream = canvas.captureStream(config.fps);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 12000000, // High quality
    });

    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setGeneratedVideoUrl(url);
      setIsGenerating(false);
      setProgress(100);
      toast.success("Vídeo gerado com sucesso!");
    };

    mediaRecorder.start();
    setIsRecording(true);

    let currentFrame = 0;

    const renderFrame = async () => {
      if (currentFrame >= totalFrames) {
        mediaRecorder.stop();
        setIsRecording(false);
        return;
      }

      const t = currentFrame / totalFrames;
      setPreviewFrame(Math.floor(t * config.duration * 30));

      // Clear and draw background
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      if (config.backgroundType === 'gradient') {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, config.gradientStart);
        gradient.addColorStop(1, config.gradientEnd);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = config.backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Add ambient glow
      const transform = getAnimatedTransform(t);
      const glowIntensity = 0.3 + Math.sin(t * Math.PI * 4) * 0.15;
      const primaryColor = cardData.primaryColor || '#8B5CF6';
      
      const glowGradient = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, canvas.width * 0.5
      );
      glowGradient.addColorStop(0, `${primaryColor}${Math.floor(glowIntensity * 80).toString(16).padStart(2, '0')}`);
      glowGradient.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Capture the card element
      try {
        const cardElement = cardContainerRef.current.querySelector('.card-capture');
        if (cardElement) {
          const cardCanvas = await html2canvas(cardElement, {
            backgroundColor: null,
            scale: 2,
            logging: false,
            useCORS: true,
          });

          // Calculate positioning and apply transforms
          const cardWidth = cardCanvas.width;
          const cardHeight = cardCanvas.height;
          
          const maxWidth = canvas.width * 0.75;
          const maxHeight = canvas.height * 0.75;
          const scale = Math.min(maxWidth / cardWidth, maxHeight / cardHeight) * transform.scale;

          const centerX = canvas.width / 2;
          const centerY = canvas.height / 2;

          ctx.save();
          ctx.translate(centerX + transform.translateX, centerY + transform.translateY);
          
          // Apply 3D-like perspective transform
          const perspective = 1000;
          const rotateYRad = (transform.rotateY + transform.flipProgress * 180) * Math.PI / 180;
          const rotateXRad = transform.rotateX * Math.PI / 180;
          
          const scaleX = Math.cos(rotateYRad);
          const skewY = Math.sin(rotateXRad) * 0.3;
          
          ctx.transform(scaleX * scale, skewY * scale, 0, scale, 0, 0);
          ctx.rotate(transform.rotateZ * Math.PI / 180);

          // Shadow
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 50;
          ctx.shadowOffsetX = transform.rotateY * 2;
          ctx.shadowOffsetY = 30;

          // Draw card
          ctx.drawImage(cardCanvas, -cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);

          ctx.restore();
        }
      } catch (err) {
        console.error('Frame capture error:', err);
      }

      // Add overlay effects
      // Vignette
      const vignette = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, canvas.height * 0.3,
        canvas.width / 2, canvas.height / 2, canvas.height * 0.9
      );
      vignette.addColorStop(0, 'transparent');
      vignette.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      currentFrame++;
      setProgress((currentFrame / totalFrames) * 100);

      animationRef.current = setTimeout(renderFrame, frameDelay);
    };

    renderFrame();
  };

  const stopGeneration = () => {
    if (animationRef.current) clearTimeout(animationRef.current);
    if (mediaRecorderRef.current && isRecording) mediaRecorderRef.current.stop();
    setIsRecording(false);
    setIsGenerating(false);
  };

  const downloadVideo = () => {
    if (!generatedVideoUrl) return;
    const a = document.createElement('a');
    a.href = generatedVideoUrl;
    a.download = `${cardData.name || 'nft-card'}-${config.preset}-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success("Download iniciado!");
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (animationRef.current) clearTimeout(animationRef.current);
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
    };
  }, []);

  // Keyframe control component
  const KeyframeControl = ({ label, keyName, min = 0, max = 100, step = 1, unit = '' }) => (
    <div className="space-y-2 p-3 bg-[#0a0a0f] rounded-lg border border-gray-800">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-medium text-gray-300">{label}</Label>
        <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => swapKeyframes(keyName)}>
          <RotateCcw className="w-3 h-3" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-green-400 flex items-center gap-1">
              <KeyRound className="w-3 h-3" /> INÍCIO
            </span>
            <span className="text-[10px] text-gray-500">{keyframes[keyName].start}{unit}</span>
          </div>
          <Slider
            value={[keyframes[keyName].start]}
            onValueChange={([v]) => updateKeyframe(keyName, 'start', v)}
            min={min}
            max={max}
            step={step}
            className="[&_[role=slider]]:bg-green-500"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-red-400 flex items-center gap-1">
              <KeyRound className="w-3 h-3" /> FIM
            </span>
            <span className="text-[10px] text-gray-500">{keyframes[keyName].end}{unit}</span>
          </div>
          <Slider
            value={[keyframes[keyName].end]}
            onValueChange={([v]) => updateKeyframe(keyName, 'end', v)}
            min={min}
            max={max}
            step={step}
            className="[&_[role=slider]]:bg-red-500"
          />
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 flex-1">
          <Video className="w-4 h-4" />
          Gerar Vídeo Social
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto bg-[#111118] border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-purple-500" />
            Gerador de Vídeo para Redes Sociais
          </DialogTitle>
        </DialogHeader>

        <div className="grid lg:grid-cols-[400px_1fr] gap-6 mt-4">
          {/* Preview */}
          <div className="space-y-4">
            {/* Card container for capture */}
            <div 
              ref={cardContainerRef}
              className="relative bg-gradient-to-b from-[#0a0a0f] to-[#1a1a2e] rounded-xl p-6 flex items-center justify-center overflow-hidden"
              style={{ minHeight: '420px' }}
            >
              <div
                className="card-capture transition-transform duration-100"
                style={{
                  transform: `
                    perspective(1000px)
                    rotateX(${previewTransform.rotateX}deg)
                    rotateY(${previewTransform.rotateY}deg)
                    rotateZ(${previewTransform.rotateZ}deg)
                    scale(${previewTransform.scale * 0.7})
                    translateX(${previewTransform.translateX}px)
                    translateY(${previewTransform.translateY}px)
                  `,
                  transformStyle: 'preserve-3d',
                }}
              >
                <CardComponent {...previewCardProps} />
              </div>

              {/* Progress overlay */}
              {isGenerating && (
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-xl">
                  <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-4" />
                  <p className="text-white font-medium mb-2">Gerando vídeo...</p>
                  <div className="w-48">
                    <Progress value={progress} className="h-2" />
                  </div>
                  <p className="text-gray-400 text-sm mt-2">{Math.round(progress)}%</p>
                </div>
              )}
            </div>

            {/* Hidden canvas */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Timeline */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Timeline</span>
                <span className="text-xs text-purple-400">{(currentTime * config.duration).toFixed(1)}s / {config.duration}s</span>
              </div>
              <Slider
                value={[previewFrame]}
                onValueChange={([v]) => { setIsPreviewPlaying(false); setPreviewFrame(v); }}
                max={config.duration * 30 - 1}
                step={1}
              />
            </div>

            {/* Controls */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsPreviewPlaying(!isPreviewPlaying)}
                disabled={isGenerating}
                className="flex-1"
              >
                {isPreviewPlaying ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                {isPreviewPlaying ? 'Pausar' : 'Preview'}
              </Button>

              {!isGenerating ? (
                <Button onClick={generateVideo} className="flex-1 bg-purple-600 hover:bg-purple-700">
                  <Video className="w-4 h-4 mr-2" />
                  Gerar Vídeo
                </Button>
              ) : (
                <Button onClick={stopGeneration} variant="destructive" className="flex-1">
                  <Square className="w-4 h-4 mr-2" />
                  Parar
                </Button>
              )}
            </div>

            {generatedVideoUrl && (
              <div className="space-y-3">
                <video src={generatedVideoUrl} className="w-full rounded-lg" controls loop autoPlay muted />
                <Button onClick={downloadVideo} variant="outline" className="w-full gap-2">
                  <Download className="w-4 h-4" />
                  Baixar Vídeo
                </Button>
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="space-y-4">
            <Tabs defaultValue="transform" className="w-full">
              <TabsList className="w-full grid grid-cols-4 bg-[#0a0a0f]">
                <TabsTrigger value="transform">Transformação</TabsTrigger>
                <TabsTrigger value="effects">Efeitos</TabsTrigger>
                <TabsTrigger value="lighting">Iluminação</TabsTrigger>
                <TabsTrigger value="output">Saída</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                </TabsList>

              {/* Transform Tab */}
              <TabsContent value="transform" className="mt-4 space-y-3 max-h-[500px] overflow-y-auto pr-2">
                <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <p className="text-xs text-purple-400 flex items-center gap-2">
                    <KeyRound className="w-4 h-4" />
                    Configure os valores de <span className="text-green-400">INÍCIO</span> e <span className="text-red-400">FIM</span> para animar
                  </p>
                </div>

                <KeyframeControl label="Rotação Y (Horizontal)" keyName="rotateY" min={-45} max={45} unit="°" />
                <KeyframeControl label="Rotação X (Vertical)" keyName="rotateX" min={-30} max={30} unit="°" />
                <KeyframeControl label="Rotação Z (Inclinação)" keyName="rotateZ" min={-15} max={15} unit="°" />
                <KeyframeControl label="Escala" keyName="scale" min={0.5} max={1.5} step={0.05} unit="x" />
                <KeyframeControl label="Posição X" keyName="translateX" min={-100} max={100} unit="px" />
                <KeyframeControl label="Posição Y" keyName="translateY" min={-100} max={100} unit="px" />
                
                <div className="pt-2 border-t border-gray-800">
                  <KeyframeControl label="Flip (Virar Card)" keyName="flipProgress" min={0} max={1} step={0.1} />
                </div>
              </TabsContent>

              {/* Effects Tab */}
              <TabsContent value="effects" className="mt-4 space-y-3 max-h-[500px] overflow-y-auto pr-2">
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                  <p className="text-xs text-cyan-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Controles espelhados do painel de customização
                  </p>
                </div>

                <KeyframeControl label="Intensidade Vidro" keyName="glassIntensity" />
                <KeyframeControl label="Profundidade Vidro" keyName="glassDepth" />
                <KeyframeControl label="Brilho da Borda" keyName="borderGlow" />
                <KeyframeControl label="Parallax" keyName="parallaxIntensity" />
                
                {(activeStyle === 'holographic' || activeStyle === 'basic') && (
                  <>
                    <div className="pt-2 border-t border-gray-800">
                      <p className="text-xs text-gray-400 mb-3">Efeitos Holográficos</p>
                    </div>
                    <KeyframeControl label="Intensidade Holo" keyName="holoIntensity" />
                    <KeyframeControl label="Brilhos/Sparkles" keyName="sparkleAmount" />
                    <KeyframeControl label="Matiz (Hue)" keyName="primaryHue" max={360} unit="°" />
                  </>
                )}

                {activeStyle === 'premium' && (
                  <>
                    <div className="pt-2 border-t border-gray-800">
                      <p className="text-xs text-gray-400 mb-3">Efeitos Premium</p>
                    </div>
                    <KeyframeControl label="Nível de Luxo" keyName="luxuryLevel" />
                    <KeyframeControl label="Brilho Interno" keyName="innerGlow" />
                  </>
                )}
              </TabsContent>

              {/* Lighting Tab */}
              <TabsContent value="lighting" className="mt-4 space-y-3">
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-xs text-yellow-400 flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    Simula movimento do mouse/luz sobre o card
                  </p>
                </div>

                <KeyframeControl label="Posição Luz X" keyName="lightX" unit="%" />
                <KeyframeControl label="Posição Luz Y" keyName="lightY" unit="%" />
              </TabsContent>

              {/* Timeline Tab */}
              <TabsContent value="timeline" className="mt-4">
                <AnimationTimeline
                  duration={config.duration}
                  fps={config.fps}
                  keyframes={keyframes}
                  onKeyframesChange={setKeyframes}
                  currentTime={previewFrame / (config.duration * 30) * config.duration}
                  onTimeChange={(t) => setPreviewFrame(Math.floor((t / config.duration) * config.duration * 30))}
                  isPlaying={isPreviewPlaying}
                  onPlaybackChange={setIsPreviewPlaying}
                />
              </TabsContent>

              {/* Output Tab */}
              <TabsContent value="output" className="mt-4 space-y-4">
                <div>
                  <Label className="text-sm text-gray-400 mb-3 block">Preset de Rede Social</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {PRESETS.map(preset => {
                      const Icon = preset.icon;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => updateConfig('preset', preset.id)}
                          className={cn(
                            "p-3 rounded-lg border text-left transition-all",
                            config.preset === preset.id
                              ? "bg-purple-500/20 border-purple-500"
                              : "bg-[#0a0a0f] border-gray-700 hover:border-gray-600"
                          )}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Icon className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-medium text-white">{preset.name}</span>
                          </div>
                          <p className="text-xs text-gray-500">{preset.width}x{preset.height}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <Label className="text-sm">Duração</Label>
                      <span className="text-sm text-purple-400">{config.duration}s</span>
                    </div>
                    <Slider value={[config.duration]} onValueChange={([v]) => updateConfig('duration', v)} min={2} max={10} step={1} />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <Label className="text-sm">FPS</Label>
                      <span className="text-sm text-purple-400">{config.fps}</span>
                    </div>
                    <Slider value={[config.fps]} onValueChange={([v]) => updateConfig('fps', v)} min={15} max={60} step={5} />
                  </div>
                </div>

                <div>
                  <Label className="text-sm mb-2 block">Easing (Curva de Animação)</Label>
                  <Select value={config.easing} onValueChange={(v) => updateConfig('easing', v)}>
                    <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="linear">Linear</SelectItem>
                      <SelectItem value="easeInOut">Ease In/Out</SelectItem>
                      <SelectItem value="easeIn">Ease In</SelectItem>
                      <SelectItem value="easeOut">Ease Out</SelectItem>
                      <SelectItem value="bounce">Bounce</SelectItem>
                      <SelectItem value="elastic">Elastic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm mb-2 block">Fundo</Label>
                  <Select value={config.backgroundType} onValueChange={(v) => updateConfig('backgroundType', v)}>
                    <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gradient">Gradiente</SelectItem>
                      <SelectItem value="solid">Cor Sólida</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {config.backgroundType === 'gradient' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs mb-1 block">Cor Início</Label>
                      <input type="color" value={config.gradientStart} onChange={(e) => updateConfig('gradientStart', e.target.value)} className="w-full h-8 rounded border border-gray-700 bg-transparent" />
                    </div>
                    <div>
                      <Label className="text-xs mb-1 block">Cor Fim</Label>
                      <input type="color" value={config.gradientEnd} onChange={(e) => updateConfig('gradientEnd', e.target.value)} className="w-full h-8 rounded border border-gray-700 bg-transparent" />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                  <Label className="text-sm">Loop Infinito</Label>
                  <Switch checked={config.loop} onCheckedChange={(v) => updateConfig('loop', v)} />
                </div>

                <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <h4 className="font-medium text-purple-400 mb-2 flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    Resumo
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1">
                    <li>• Formato: WebM (VP9)</li>
                    <li>• Resolução: {currentPreset.width}x{currentPreset.height}</li>
                    <li>• Duração: {config.duration}s</li>
                    <li>• FPS: {config.fps}</li>
                    <li>• Easing: {config.easing}</li>
                  </ul>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SocialVideoGenerator;