/**
 * LivePlayer - Player de live streaming
 * Suporta HLS, viewers count, qualidade
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Users, Settings, Loader2, Radio, Signal, Eye
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import JBadge from "@/components/ui/JBadge";
import liveService from './LiveService';

const QUALITY_OPTIONS = [
  { label: 'Auto', value: 'auto' },
  { label: '1080p', value: '1080' },
  { label: '720p', value: '720' },
  { label: '480p', value: '480' },
  { label: '360p', value: '360' },
];

export default function LivePlayer({
  stream,
  autoPlay = true,
  showControls = true,
  onViewerJoin,
  className = '',
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControlsOverlay, setShowControlsOverlay] = useState(true);
  const [quality, setQuality] = useState('auto');
  const [viewerCount, setViewerCount] = useState(stream?.viewer_count || 0);
  const [error, setError] = useState(null);
  const hideControlsTimeoutRef = useRef(null);

  const isLive = stream?.status === 'live';

  // Initialize HLS player
  useEffect(() => {
    if (!stream?.stream_url || !videoRef.current) return;

    const video = videoRef.current;
    
    // For HLS streams, we need to handle differently
    // Using native HLS support or fallback
    if (stream.stream_url.includes('.m3u8')) {
      // Check for native HLS support (Safari)
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = stream.stream_url;
      } else {
        // For other browsers, we'd need HLS.js
        // For now, fallback to direct URL
        video.src = stream.stream_url;
      }
    } else {
      video.src = stream.stream_url;
    }

    video.volume = volume;

    if (autoPlay) {
      video.play().catch(e => {
        console.warn('Autoplay blocked:', e);
        setIsPlaying(false);
      });
    }

    // Update viewer count
    if (isLive) {
      liveService.updateViewerCount(stream.id, (stream.viewer_count || 0) + 1);
      onViewerJoin?.();
    }

    return () => {
      video.pause();
    };
  }, [stream?.stream_url]);

  // Handle video events
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsLoading(true);
    const onPlaying = () => setIsLoading(false);
    const onCanPlay = () => setIsLoading(false);
    const onError = (e) => {
      setError('Erro ao carregar o stream');
      setIsLoading(false);
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('error', onError);

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('error', onError);
    };
  }, []);

  // Poll viewer count
  useEffect(() => {
    if (!isLive || !stream?.id) return;

    const interval = setInterval(async () => {
      try {
        const updatedStream = await liveService.getLiveStreams();
        const current = updatedStream.find(s => s.id === stream.id);
        if (current) {
          setViewerCount(current.viewer_count || 0);
        }
      } catch (e) {
        // Ignore polling errors
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isLive, stream?.id]);

  // Auto-hide controls
  const resetControlsTimeout = () => {
    setShowControlsOverlay(true);
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
    hideControlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControlsOverlay(false);
    }, 3000);
  };

  // Toggle play/pause
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
  };

  // Toggle mute
  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  // Change volume
  const handleVolumeChange = (value) => {
    const video = videoRef.current;
    if (!video) return;

    const newVolume = value[0];
    video.volume = newVolume;
    setVolume(newVolume);
    if (newVolume === 0) {
      setIsMuted(true);
    } else if (isMuted) {
      setIsMuted(false);
    }
  };

  // Toggle fullscreen
  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) {
      console.error('Fullscreen error:', e);
    }
  };

  if (!stream) {
    return (
      <div className={cn("aspect-video bg-surface rounded-xl flex items-center justify-center", className)}>
        <p className="text-gray-500">Nenhuma live disponível</p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className={cn(
        "relative aspect-video bg-black rounded-xl overflow-hidden group",
        className
      )}
      onMouseMove={resetControlsTimeout}
      onMouseEnter={() => setShowControlsOverlay(true)}
    >
      {/* Video */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        playsInline
        onClick={togglePlay}
      />

      {/* Loading overlay */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 flex items-center justify-center"
          >
            <Loader2 className="h-12 w-12 text-white animate-spin" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
          <div className="text-center">
            <Signal className="h-12 w-12 text-red-500 mx-auto mb-3" />
            <p className="text-white">{error}</p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => {
                setError(null);
                videoRef.current?.load();
              }}
            >
              Tentar novamente
            </Button>
          </div>
        </div>
      )}

      {/* Live badge + viewer count */}
      <div className="absolute top-4 left-4 flex items-center gap-2">
        {isLive && (
          <JBadge variant="danger" className="animate-pulse">
            <Radio className="h-3 w-3 mr-1" />
            AO VIVO
          </JBadge>
        )}
        
        <JBadge variant="secondary" className="gap-1">
          <Eye className="h-3 w-3" />
          {viewerCount.toLocaleString()}
        </JBadge>
      </div>

      {/* Controls overlay */}
      <AnimatePresence>
        {showControls && showControlsOverlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4"
          >
            <div className="flex items-center gap-4">
              {/* Play/Pause */}
              <Button
                variant="ghost"
                size="icon"
                onClick={togglePlay}
                className="text-white hover:bg-white/20"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </Button>

              {/* Volume */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleMute}
                  className="text-white hover:bg-white/20"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-5 w-5" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </Button>
                <Slider
                  value={[isMuted ? 0 : volume]}
                  max={1}
                  step={0.1}
                  onValueChange={handleVolumeChange}
                  className="w-24"
                />
              </div>

              <div className="flex-1" />

              {/* Quality */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-white hover:bg-white/20"
                  >
                    <Settings className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {QUALITY_OPTIONS.map(opt => (
                    <DropdownMenuItem
                      key={opt.value}
                      onClick={() => setQuality(opt.value)}
                      className={quality === opt.value ? 'bg-primary/20' : ''}
                    >
                      {opt.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Fullscreen */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleFullscreen}
                className="text-white hover:bg-white/20"
              >
                {isFullscreen ? (
                  <Minimize className="h-5 w-5" />
                ) : (
                  <Maximize className="h-5 w-5" />
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stream info overlay (when paused) */}
      {!isPlaying && !isLoading && !error && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer" onClick={togglePlay}>
          <div className="text-center">
            {stream.thumbnail_url && (
              <img 
                src={stream.thumbnail_url} 
                alt={stream.title}
                className="w-full h-full object-cover absolute inset-0 opacity-30"
              />
            )}
            <div className="relative z-10">
              <Play className="h-16 w-16 text-white mx-auto mb-4 opacity-80" />
              <h3 className="text-xl font-bold text-white">{stream.title}</h3>
              <p className="text-gray-300">{stream.artist_name}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}