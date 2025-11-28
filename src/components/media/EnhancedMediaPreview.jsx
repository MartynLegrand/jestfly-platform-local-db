import React, { useState, useRef, useEffect } from 'react';
import { 
  X, ZoomIn, ZoomOut, RotateCw, Download, Maximize2, Minimize2,
  Play, Pause, Volume2, VolumeX, SkipBack, SkipForward,
  ChevronLeft, ChevronRight, FileText, Loader2
} from 'lucide-react';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import { NFTMediaRenderer } from "@/components/media";

/**
 * EnhancedMediaPreview - Preview interativo para todos os tipos de mídia
 */
export default function EnhancedMediaPreview({
  open,
  onOpenChange,
  file,
  files = [], // Para navegação entre arquivos
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Video/Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const mediaRef = useRef(null);
  const containerRef = useRef(null);

  // Reset state when file changes
  useEffect(() => {
    setZoom(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
    setIsPlaying(false);
    setCurrentTime(0);
  }, [file?.id]);

  const isImage = file?.type === 'image';
  const isVideo = file?.type === 'video';
  const isAudio = file?.type === 'audio';
  const isNft = file?.type === 'nft_card' || file?.linked_nft_id;
  const isDocument = file?.type === 'document';

  // Navigation
  const currentIndex = files.findIndex(f => f.id === file?.id);
  const canGoNext = currentIndex < files.length - 1;
  const canGoPrev = currentIndex > 0;

  const goToFile = (index) => {
    if (files[index]) {
      onOpenChange?.(files[index]);
    }
  };

  // Image controls
  const handleZoomIn = () => setZoom(z => Math.min(z * 1.25, 5));
  const handleZoomOut = () => setZoom(z => Math.max(z / 1.25, 0.25));
  const handleRotate = () => setRotation(r => (r + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
  };

  // Pan/Drag for images
  const handleMouseDown = (e) => {
    if (!isImage && !isNft) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Video/Audio controls
  const togglePlay = () => {
    if (mediaRef.current) {
      if (isPlaying) {
        mediaRef.current.pause();
      } else {
        mediaRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (mediaRef.current) {
      setCurrentTime(mediaRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (mediaRef.current) {
      setDuration(mediaRef.current.duration);
    }
  };

  const handleSeek = (value) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const handleVolumeChange = (value) => {
    const vol = value[0];
    setVolume(vol);
    if (mediaRef.current) {
      mediaRef.current.volume = vol;
    }
    setIsMuted(vol === 0);
  };

  const toggleMute = () => {
    if (mediaRef.current) {
      mediaRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const skip = (seconds) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime += seconds;
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const formatTime = (time) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDownload = () => {
    if (file?.url) {
      const a = document.createElement('a');
      a.href = file.url;
      a.download = file.name || 'download';
      a.click();
    }
  };

  if (!file) return null;

  return (
    <Dialog open={open} onOpenChange={() => onOpenChange?.(null)}>
      <DialogContent 
        ref={containerRef}
        className="max-w-6xl w-[95vw] h-[90vh] bg-black/95 border-gray-800 p-0 overflow-hidden"
      >
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center gap-3">
            <h3 className="text-white font-medium truncate max-w-[300px]">{file.name}</h3>
            {file.size && <span className="text-gray-500 text-sm">{file.size}</span>}
          </div>
          
          <div className="flex items-center gap-2">
            {(isImage || isNft) && (
              <>
                <JButton variant="ghost" size="sm" onClick={handleZoomOut}>
                  <ZoomOut className="w-4 h-4" />
                </JButton>
                <span className="text-gray-400 text-sm min-w-[50px] text-center">{Math.round(zoom * 100)}%</span>
                <JButton variant="ghost" size="sm" onClick={handleZoomIn}>
                  <ZoomIn className="w-4 h-4" />
                </JButton>
                <JButton variant="ghost" size="sm" onClick={handleRotate}>
                  <RotateCw className="w-4 h-4" />
                </JButton>
              </>
            )}
            <JButton variant="ghost" size="sm" onClick={handleDownload}>
              <Download className="w-4 h-4" />
            </JButton>
            {(isVideo || isAudio) && (
              <JButton variant="ghost" size="sm" onClick={toggleFullscreen}>
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </JButton>
            )}
          </div>
        </div>

        {/* Navigation arrows */}
        {files.length > 1 && (
          <>
            {canGoPrev && (
              <button
                onClick={() => goToFile(currentIndex - 1)}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/60 rounded-full hover:bg-black/80 transition-colors"
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>
            )}
            {canGoNext && (
              <button
                onClick={() => goToFile(currentIndex + 1)}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/60 rounded-full hover:bg-black/80 transition-colors"
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            )}
          </>
        )}

        {/* Content */}
        <div 
          className="w-full h-full flex items-center justify-center overflow-hidden pt-16 pb-4"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Image */}
          {isImage && (
            <img
              src={file.url}
              alt={file.name}
              className={cn(
                "max-w-full max-h-full object-contain transition-transform",
                isDragging ? "cursor-grabbing" : "cursor-grab"
              )}
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
              }}
              draggable={false}
            />
          )}

          {/* NFT */}
          {isNft && (
            <div
              className="transition-transform"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
              }}
            >
              <NFTMediaRenderer
                mediaFileId={file.id}
                nftId={file.linked_nft_id}
                size="xl"
                interactive={true}
                showEffects={true}
                showPrice={true}
                showCertificate={true}
              />
            </div>
          )}

          {/* Video */}
          {isVideo && (
            <div className="w-full h-full flex flex-col">
              <div className="flex-1 flex items-center justify-center">
                <video
                  ref={mediaRef}
                  src={file.url}
                  className="max-w-full max-h-full"
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={() => setIsPlaying(false)}
                />
              </div>
              
              {/* Video Controls */}
              <div className="p-4 bg-black/80">
                <div className="flex items-center gap-4">
                  <JButton variant="ghost" size="sm" onClick={() => skip(-10)}>
                    <SkipBack className="w-4 h-4" />
                  </JButton>
                  <JButton variant="ghost" onClick={togglePlay}>
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </JButton>
                  <JButton variant="ghost" size="sm" onClick={() => skip(10)}>
                    <SkipForward className="w-4 h-4" />
                  </JButton>
                  
                  <span className="text-gray-400 text-sm min-w-[80px]">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                  
                  <div className="flex-1">
                    <Slider
                      value={[currentTime]}
                      max={duration || 100}
                      step={0.1}
                      onValueChange={handleSeek}
                      className="cursor-pointer"
                    />
                  </div>
                  
                  <JButton variant="ghost" size="sm" onClick={toggleMute}>
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </JButton>
                  
                  <div className="w-24">
                    <Slider
                      value={[isMuted ? 0 : volume]}
                      max={1}
                      step={0.01}
                      onValueChange={handleVolumeChange}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Audio */}
          {isAudio && (
            <div className="w-full max-w-xl p-8">
              <div className="bg-white/5 rounded-2xl p-8 space-y-6">
                <div className="flex items-center justify-center">
                  <div className={cn(
                    "w-32 h-32 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center",
                    isPlaying && "animate-pulse"
                  )}>
                    <Volume2 className="w-12 h-12 text-white" />
                  </div>
                </div>
                
                <div className="text-center">
                  <h4 className="text-xl font-semibold text-white">{file.name}</h4>
                  <p className="text-gray-400">{file.size}</p>
                </div>

                <audio
                  ref={mediaRef}
                  src={file.url}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={() => setIsPlaying(false)}
                />

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Slider
                      value={[currentTime]}
                      max={duration || 100}
                      step={0.1}
                      onValueChange={handleSeek}
                    />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-4">
                    <JButton variant="ghost" onClick={() => skip(-10)}>
                      <SkipBack className="w-5 h-5" />
                    </JButton>
                    <JButton 
                      onClick={togglePlay}
                      className="w-14 h-14 rounded-full bg-purple-500 hover:bg-purple-600"
                    >
                      {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                    </JButton>
                    <JButton variant="ghost" onClick={() => skip(10)}>
                      <SkipForward className="w-5 h-5" />
                    </JButton>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <JButton variant="ghost" size="sm" onClick={toggleMute}>
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </JButton>
                    <div className="w-32">
                      <Slider
                        value={[isMuted ? 0 : volume]}
                        max={1}
                        step={0.01}
                        onValueChange={handleVolumeChange}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Document */}
          {isDocument && (
            <div className="w-full h-full flex flex-col items-center justify-center">
              {file.url?.endsWith('.pdf') ? (
                <iframe
                  src={file.url}
                  className="w-full h-full bg-white"
                  title={file.name}
                />
              ) : (
                <div className="text-center p-8">
                  <FileText className="w-24 h-24 text-gray-500 mx-auto mb-4" />
                  <h4 className="text-xl text-white mb-2">{file.name}</h4>
                  <p className="text-gray-400 mb-4">{file.size}</p>
                  <JButton onClick={handleDownload} glow>
                    <Download className="w-4 h-4 mr-2" />
                    Baixar Documento
                  </JButton>
                </div>
              )}
            </div>
          )}
        </div>

        {/* File counter */}
        {files.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/60 rounded-full">
            <span className="text-gray-400 text-sm">
              {currentIndex + 1} / {files.length}
            </span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}