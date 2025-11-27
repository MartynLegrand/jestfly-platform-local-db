import React, { useState, useRef, useEffect } from 'react';
import { toast } from "sonner";
import {
  Video, Download, Play, Pause, Square, 
  Loader2, Check, Settings2, Smartphone, Monitor, Instagram
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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

const SocialVideoGenerator = ({ cardData, activeStyle = 'basic' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const canvasRef = useRef(null);
  const previewRef = useRef(null);
  const animationRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [config, setConfig] = useState({
    preset: 'instagram-post',
    duration: 4,
    fps: 30,
    quality: 0.92,
    loop: true,
    showFlip: true,
    rotationIntensity: 15,
    glowPulse: true,
    backgroundType: 'gradient', // gradient, solid, transparent
    backgroundColor: '#0a0a0f',
    gradientColors: ['#0a0a0f', '#1a1a2e', '#0a0a0f'],
  });

  const currentPreset = PRESETS.find(p => p.id === config.preset) || PRESETS[0];

  const updateConfig = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // Generate animation frames
  const generateVideo = async () => {
    if (!canvasRef.current) return;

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

    // Create MediaRecorder for canvas
    const stream = canvas.captureStream(config.fps);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 8000000,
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

    // Animate frames
    let currentFrame = 0;

    const renderFrame = () => {
      if (currentFrame >= totalFrames) {
        mediaRecorder.stop();
        setIsRecording(false);
        return;
      }

      const t = currentFrame / totalFrames;
      const phase = t * Math.PI * 2 * (config.showFlip ? 1 : 2);

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background
      if (config.backgroundType === 'gradient') {
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, config.gradientColors[0]);
        gradient.addColorStop(0.5, config.gradientColors[1]);
        gradient.addColorStop(1, config.gradientColors[2]);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (config.backgroundType === 'solid') {
        ctx.fillStyle = config.backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Add ambient glow effect
      if (config.glowPulse) {
        const glowIntensity = 0.3 + Math.sin(phase * 2) * 0.2;
        const primaryColor = cardData.primaryColor || '#8B5CF6';
        
        const glowGradient = ctx.createRadialGradient(
          canvas.width / 2, canvas.height / 2, 0,
          canvas.width / 2, canvas.height / 2, canvas.width * 0.6
        );
        glowGradient.addColorStop(0, `${primaryColor}${Math.floor(glowIntensity * 60).toString(16).padStart(2, '0')}`);
        glowGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Calculate card position and rotation
      const cardWidth = 340;
      const cardHeight = activeStyle === 'pass' && cardData.orientation === 'horizontal' ? 240 : 480;
      
      const scale = Math.min(
        (canvas.width * 0.7) / cardWidth,
        (canvas.height * 0.7) / cardHeight
      );

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      // Rotation animation
      const rotateY = Math.sin(phase) * config.rotationIntensity;
      const rotateX = Math.cos(phase * 0.5) * (config.rotationIntensity * 0.3);

      // Flip animation
      let flipAngle = 0;
      if (config.showFlip && t > 0.4 && t < 0.6) {
        const flipT = (t - 0.4) / 0.2;
        flipAngle = flipT * 180;
      } else if (config.showFlip && t >= 0.6) {
        flipAngle = 180;
      }

      // Save context for transformations
      ctx.save();
      ctx.translate(centerX, centerY);

      // Apply 3D-like transformation
      const scaleX = Math.cos((rotateY + flipAngle) * Math.PI / 180);
      const skewY = Math.sin(rotateX * Math.PI / 180) * 0.2;

      ctx.transform(
        scaleX * scale, 
        skewY * scale, 
        0, 
        scale, 
        0, 
        0
      );

      // Draw card shadow
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 40 * scale;
      ctx.shadowOffsetX = rotateY * 2;
      ctx.shadowOffsetY = 20;

      // Create card image from DOM
      if (previewRef.current) {
        // Capture the preview element
        const cardElement = previewRef.current.querySelector('[data-card]');
        if (cardElement) {
          // Use drawImage with the card's computed style
          ctx.fillStyle = '#1a1a2e';
          ctx.beginPath();
          ctx.roundRect(-cardWidth/2, -cardHeight/2, cardWidth, cardHeight, 20);
          ctx.fill();

          // Draw card content representation
          drawCardRepresentation(ctx, cardWidth, cardHeight, cardData, activeStyle, t, phase);
        }
      } else {
        // Fallback: draw simplified card
        drawCardRepresentation(ctx, cardWidth, cardHeight, cardData, activeStyle, t, phase);
      }

      ctx.restore();

      // Add frame overlay effects
      addOverlayEffects(ctx, canvas.width, canvas.height, t, phase);

      currentFrame++;
      setProgress((currentFrame / totalFrames) * 100);

      animationRef.current = setTimeout(renderFrame, frameDelay);
    };

    renderFrame();
  };

  const drawCardRepresentation = (ctx, width, height, data, style, t, phase) => {
    const hw = width / 2;
    const hh = height / 2;

    // Card base
    const gradient = ctx.createLinearGradient(-hw, -hh, hw, hh);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(0.5, '#252540');
    gradient.addColorStop(1, '#1a1a2e');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, width, height, 20);
    ctx.fill();

    // Holographic effect
    const holoGradient = ctx.createLinearGradient(
      -hw + Math.sin(phase * 2) * 100,
      -hh,
      hw + Math.cos(phase * 2) * 100,
      hh
    );
    holoGradient.addColorStop(0, `${data.primaryColor || '#8B5CF6'}40`);
    holoGradient.addColorStop(0.25, `#ff008040`);
    holoGradient.addColorStop(0.5, `#40e0d040`);
    holoGradient.addColorStop(0.75, `#ffd70040`);
    holoGradient.addColorStop(1, `${data.secondaryColor || '#3B82F6'}40`);

    ctx.fillStyle = holoGradient;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, width, height, 20);
    ctx.fill();

    // Light reflection
    const reflectionX = Math.sin(phase) * 50;
    const reflectionY = Math.cos(phase) * 30;
    const reflection = ctx.createRadialGradient(
      reflectionX, reflectionY - hh * 0.3, 0,
      reflectionX, reflectionY - hh * 0.3, width * 0.8
    );
    reflection.addColorStop(0, 'rgba(255,255,255,0.3)');
    reflection.addColorStop(0.5, 'rgba(255,255,255,0.1)');
    reflection.addColorStop(1, 'transparent');

    ctx.fillStyle = reflection;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, width, height, 20);
    ctx.fill();

    // Card border
    ctx.strokeStyle = `${data.primaryColor || '#8B5CF6'}80`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, width, height, 20);
    ctx.stroke();

    // Image area
    const imgPadding = 20;
    const imgHeight = height * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.roundRect(-hw + imgPadding, -hh + 60, width - imgPadding * 2, imgHeight, 12);
    ctx.fill();

    // If we have an image, try to draw it
    if (data.imageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = data.imageUrl;
      if (img.complete) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-hw + imgPadding, -hh + 60, width - imgPadding * 2, imgHeight, 12);
        ctx.clip();
        ctx.drawImage(img, -hw + imgPadding, -hh + 60, width - imgPadding * 2, imgHeight);
        ctx.restore();
      }
    }

    // Rarity badge
    const rarityColors = {
      Common: '#6B7280',
      Uncommon: '#10B981',
      Rare: '#3B82F6',
      Epic: '#8B5CF6',
      Legendary: '#F59E0B',
    };
    const rarityColor = rarityColors[data.rarity] || rarityColors.Common;

    ctx.fillStyle = `${rarityColor}40`;
    ctx.beginPath();
    ctx.roundRect(-hw + 20, -hh + 20, 80, 28, 14);
    ctx.fill();

    ctx.fillStyle = rarityColor;
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(data.rarity || 'Rare', -hw + 60, -hh + 39);

    // Name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(data.name || 'NFT Card', -hw + 20, hh - 80);

    // Collection
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(data.collection || 'Collection', -hw + 20, hh - 60);

    // Price
    ctx.fillStyle = data.primaryColor || '#8B5CF6';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(data.price || '0 ETH', hw - 20, hh - 25);

    // Sticker
    if (data.holoSticker) {
      const stickerX = hw - 50;
      const stickerY = -hh + 90;
      const stickerGradient = ctx.createConicGradient(phase * 2, stickerX, stickerY);
      stickerGradient.addColorStop(0, '#ff0080');
      stickerGradient.addColorStop(0.25, '#ff8c00');
      stickerGradient.addColorStop(0.5, '#40e0d0');
      stickerGradient.addColorStop(0.75, '#8a2be2');
      stickerGradient.addColorStop(1, '#ff0080');

      ctx.fillStyle = stickerGradient;
      ctx.beginPath();
      ctx.arc(stickerX, stickerY, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.arc(stickerX, stickerY, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NFT', stickerX, stickerY + 3);
    }
  };

  const addOverlayEffects = (ctx, width, height, t, phase) => {
    // Vignette
    const vignette = ctx.createRadialGradient(
      width / 2, height / 2, height * 0.3,
      width / 2, height / 2, height * 0.8
    );
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Subtle noise/grain
    if (Math.random() > 0.95) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.02})`;
      for (let i = 0; i < 50; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  const stopGeneration = () => {
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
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
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
      if (generatedVideoUrl) {
        URL.revokeObjectURL(generatedVideoUrl);
      }
    };
  }, []);

  const CardComponent = CARD_COMPONENTS[activeStyle] || BasicCard;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 flex-1">
          <Video className="w-4 h-4" />
          Gerar Vídeo Social
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-[#111118] border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-purple-500" />
            Gerador de Vídeo para Redes Sociais
          </DialogTitle>
        </DialogHeader>

        <div className="grid lg:grid-cols-2 gap-6 mt-4">
          {/* Preview & Canvas */}
          <div className="space-y-4">
            {/* Hidden card for reference */}
            <div ref={previewRef} className="hidden">
              <div data-card>
                <CardComponent {...cardData} />
              </div>
            </div>

            {/* Canvas for recording */}
            <div className="relative bg-black rounded-xl overflow-hidden flex items-center justify-center" style={{ 
              aspectRatio: `${currentPreset.width}/${currentPreset.height}`,
              maxHeight: '400px'
            }}>
              <canvas 
                ref={canvasRef}
                className="max-w-full max-h-full"
                style={{ 
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain'
                }}
              />

              {!isGenerating && !generatedVideoUrl && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#0a0a0f] to-[#1a1a2e]">
                  <div className="transform scale-50 pointer-events-none">
                    <CardComponent {...cardData} />
                  </div>
                  <p className="text-gray-400 text-sm mt-4">Clique em "Gerar Vídeo" para criar animação</p>
                </div>
              )}

              {isGenerating && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
                  <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-4" />
                  <p className="text-white font-medium mb-2">Gerando vídeo...</p>
                  <div className="w-48">
                    <Progress value={progress} className="h-2" />
                  </div>
                  <p className="text-gray-400 text-sm mt-2">{Math.round(progress)}%</p>
                </div>
              )}
            </div>

            {/* Generated video preview */}
            {generatedVideoUrl && (
              <div className="relative bg-black rounded-xl overflow-hidden">
                <video 
                  src={generatedVideoUrl} 
                  className="w-full"
                  controls
                  loop={config.loop}
                  autoPlay
                  muted
                />
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              {!isGenerating ? (
                <Button 
                  onClick={generateVideo}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  disabled={isGenerating}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Gerar Vídeo
                </Button>
              ) : (
                <Button 
                  onClick={stopGeneration}
                  variant="destructive"
                  className="flex-1"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Parar
                </Button>
              )}

              {generatedVideoUrl && (
                <Button onClick={downloadVideo} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Baixar
                </Button>
              )}
            </div>
          </div>

          {/* Settings */}
          <div className="space-y-4">
            <Tabs defaultValue="format" className="w-full">
              <TabsList className="w-full grid grid-cols-3 bg-[#0a0a0f]">
                <TabsTrigger value="format">Formato</TabsTrigger>
                <TabsTrigger value="animation">Animação</TabsTrigger>
                <TabsTrigger value="style">Estilo</TabsTrigger>
              </TabsList>

              {/* Format Tab */}
              <TabsContent value="format" className="mt-4 space-y-4">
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

                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-sm">Duração</Label>
                    <span className="text-sm text-purple-400">{config.duration}s</span>
                  </div>
                  <Slider 
                    value={[config.duration]} 
                    onValueChange={([v]) => updateConfig('duration', v)} 
                    min={2} 
                    max={10} 
                    step={1}
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-sm">FPS</Label>
                    <span className="text-sm text-purple-400">{config.fps}</span>
                  </div>
                  <Slider 
                    value={[config.fps]} 
                    onValueChange={([v]) => updateConfig('fps', v)} 
                    min={15} 
                    max={60} 
                    step={5}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                  <Label className="text-sm">Loop Infinito</Label>
                  <Switch checked={config.loop} onCheckedChange={(v) => updateConfig('loop', v)} />
                </div>
              </TabsContent>

              {/* Animation Tab */}
              <TabsContent value="animation" className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="text-sm">Intensidade da Rotação</Label>
                    <span className="text-sm text-purple-400">{config.rotationIntensity}°</span>
                  </div>
                  <Slider 
                    value={[config.rotationIntensity]} 
                    onValueChange={([v]) => updateConfig('rotationIntensity', v)} 
                    min={5} 
                    max={45} 
                    step={5}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                  <div>
                    <Label className="text-sm">Mostrar Flip (Virar Card)</Label>
                    <p className="text-xs text-gray-500">Mostra o certificado no verso</p>
                  </div>
                  <Switch checked={config.showFlip} onCheckedChange={(v) => updateConfig('showFlip', v)} />
                </div>

                <div className="flex items-center justify-between p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                  <div>
                    <Label className="text-sm">Pulso de Brilho</Label>
                    <p className="text-xs text-gray-500">Efeito de glow pulsante</p>
                  </div>
                  <Switch checked={config.glowPulse} onCheckedChange={(v) => updateConfig('glowPulse', v)} />
                </div>
              </TabsContent>

              {/* Style Tab */}
              <TabsContent value="style" className="mt-4 space-y-4">
                <div>
                  <Label className="text-sm text-gray-400 mb-2 block">Tipo de Fundo</Label>
                  <Select value={config.backgroundType} onValueChange={(v) => updateConfig('backgroundType', v)}>
                    <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gradient">Gradiente</SelectItem>
                      <SelectItem value="solid">Cor Sólida</SelectItem>
                      <SelectItem value="transparent">Transparente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {config.backgroundType === 'solid' && (
                  <div>
                    <Label className="text-sm text-gray-400 mb-2 block">Cor de Fundo</Label>
                    <input
                      type="color"
                      value={config.backgroundColor}
                      onChange={(e) => updateConfig('backgroundColor', e.target.value)}
                      className="w-full h-10 rounded-lg border border-gray-700 bg-transparent cursor-pointer"
                    />
                  </div>
                )}

                <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <h4 className="font-medium text-purple-400 mb-2 flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    Formato de Saída
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1">
                    <li>• Formato: WebM (VP9)</li>
                    <li>• Resolução: {currentPreset.width}x{currentPreset.height}</li>
                    <li>• Duração: {config.duration} segundos</li>
                    <li>• FPS: {config.fps}</li>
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