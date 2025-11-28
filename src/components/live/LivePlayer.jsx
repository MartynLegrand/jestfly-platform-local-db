import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Heart, Share2, Users, MessageSquare, Settings, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';

export default function LivePlayer({ 
  stream, 
  onClose,
  onLike,
  onShare,
  className 
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [viewerCount, setViewerCount] = useState(stream?.viewer_count || 0);
  const [showChat, setShowChat] = useState(true);
  const containerRef = useRef(null);
  const controlsTimeout = useRef(null);

  const isLive = stream?.status === 'live';

  // Simulate viewer count changes for live streams
  useEffect(() => {
    if (!isLive) return;
    
    const interval = setInterval(() => {
      setViewerCount(prev => {
        const change = Math.floor(Math.random() * 5) - 2;
        return Math.max(1, prev + change);
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [isLive]);

  // Auto-hide controls
  useEffect(() => {
    const hideControls = () => {
      if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
      controlsTimeout.current = setTimeout(() => {
        if (isPlaying) setShowControls(false);
      }, 3000);
    };

    hideControls();
    return () => {
      if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    };
  }, [isPlaying, showControls]);

  const handleMouseMove = () => {
    setShowControls(true);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  if (!stream) return null;

  return (
    <div 
      ref={containerRef}
      className={cn(
        "relative bg-black rounded-2xl overflow-hidden",
        isFullscreen ? "fixed inset-0 z-50 rounded-none" : "",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      {/* Video/Stream placeholder */}
      <div className="relative aspect-video w-full bg-gradient-to-br from-purple-900/50 to-black">
        <img
          src={stream.thumbnail_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${stream.id}`}
          alt={stream.title}
          className="w-full h-full object-cover"
        />

        {/* Live indicator */}
        {isLive && (
          <div className="absolute top-4 left-4 z-10">
            <JBadge className="bg-red-500 text-white gap-1.5 px-3 py-1">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              AO VIVO
            </JBadge>
          </div>
        )}

        {/* Viewer count */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-sm">
            <Users className="h-4 w-4 text-red-400" />
            {viewerCount.toLocaleString()}
          </div>
        </div>

        {/* Controls overlay */}
        <AnimatePresence>
          {showControls && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40"
            >
              {/* Top bar */}
              <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
                {/* Already have live badge and viewer count above */}
              </div>

              {/* Center play/pause */}
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                {isPlaying ? (
                  <Pause className="h-10 w-10 text-white" />
                ) : (
                  <Play className="h-10 w-10 text-white fill-white ml-1" />
                )}
              </button>

              {/* Bottom controls */}
              <div className="absolute bottom-0 left-0 right-0 p-4">
                {/* Stream info */}
                <div className="flex items-center gap-3 mb-4">
                  <JAvatar 
                    src={stream.artist_avatar} 
                    fallback={stream.artist_name} 
                    size="default"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-white">{stream.title}</h3>
                    <p className="text-sm text-gray-400">{stream.artist_name}</p>
                  </div>
                </div>

                {/* Control buttons */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5 text-white" />
                      ) : (
                        <Play className="h-5 w-5 text-white" />
                      )}
                    </button>

                    <button
                      onClick={() => setIsMuted(!isMuted)}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      {isMuted ? (
                        <VolumeX className="h-5 w-5 text-white" />
                      ) : (
                        <Volume2 className="h-5 w-5 text-white" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onLike?.(stream)}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      <Heart className="h-5 w-5 text-white" />
                    </button>

                    <button
                      onClick={() => onShare?.(stream)}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      <Share2 className="h-5 w-5 text-white" />
                    </button>

                    <button
                      onClick={() => setShowChat(!showChat)}
                      className={cn(
                        "p-2 rounded-full transition-colors",
                        showChat ? "bg-purple-500" : "bg-white/10 hover:bg-white/20"
                      )}
                    >
                      <MessageSquare className="h-5 w-5 text-white" />
                    </button>

                    <button
                      onClick={toggleFullscreen}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      {isFullscreen ? (
                        <Minimize className="h-5 w-5 text-white" />
                      ) : (
                        <Maximize className="h-5 w-5 text-white" />
                      )}
                    </button>

                    {onClose && (
                      <button
                        onClick={onClose}
                        className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        <X className="h-5 w-5 text-white" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}