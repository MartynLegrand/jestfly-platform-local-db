import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Radio, ChevronUp, ChevronDown, Music, Disc3, X, List
} from "lucide-react";
import { useRadio } from "./RadioContext";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function GlobalRadioPlayer() {
  const {
    tracks,
    currentTrack,
    currentIndex,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    volume,
    isMuted,
    isExpanded,
    togglePlay,
    playNext,
    playPrevious,
    playTrack,
    seek,
    setVolume,
    toggleMute,
    setIsExpanded,
  } = useRadio();

  const [showPlaylist, setShowPlaylist] = useState(false);

  // Always show the player - even without tracks (shows "No tracks" state)
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const hasContent = tracks.length > 0;

  return (
    <>
      {/* Floating Player Button / Mini Player */}
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={cn(
          "fixed z-50 transition-all duration-300",
          isExpanded 
            ? "bottom-0 left-0 right-0" 
            : "bottom-6 right-6"
        )}
      >
        <AnimatePresence mode="wait">
          {!isExpanded ? (
            // Mini Player / Button - Glassmorphism Premium
            <motion.div
              key="mini"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onMouseEnter={() => setIsExpanded(true)}
              onClick={() => setIsExpanded(true)}
              className="group cursor-pointer"
            >
              <div className={cn(
                "relative flex items-center gap-3",
                // Glassmorphism premium with color
                "bg-gradient-to-r from-[#0c0c18]/95 via-[#080810]/95 to-[#0c0c18]/95",
                "backdrop-blur-2xl",
                "border border-primary/20 rounded-2xl p-3 pr-5",
                // Shadow e glow colorido
                "shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_40px_-10px_rgba(79,70,229,0.4),inset_0_1px_0_rgba(255,255,255,0.08)]",
                "hover:border-primary/40 transition-all duration-300",
                "hover:shadow-[0_8px_40px_rgba(79,70,229,0.4),0_0_60px_-10px_rgba(79,70,229,0.5),inset_0_1px_0_rgba(255,255,255,0.1)]"
              )}>
                {/* Album Art */}
                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-primary/10 flex-shrink-0">
                  {currentTrack?.cover_url ? (
                    <img 
                      src={currentTrack.cover_url} 
                      alt="" 
                      className={cn(
                        "w-full h-full object-cover",
                        isPlaying && "animate-pulse"
                      )}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-purple-500/20">
                      <Radio className={cn(
                        "h-6 w-6 text-primary",
                        isPlaying && "animate-pulse"
                      )} />
                    </div>
                  )}
                  
                  {/* Live indicator */}
                  {hasContent && (
                    <div className="absolute top-1 right-1 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-500/90 backdrop-blur">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      <span className="text-[8px] font-bold text-white">LIVE</span>
                    </div>
                  )}
                </div>

                {/* Track Info */}
                <div className="flex-1 min-w-0 hidden sm:block">
                  <p className="text-sm font-medium text-textPrimary truncate">
                    {hasContent ? (currentTrack?.title || 'Jestfly Radio') : 'Jestfly Radio'}
                  </p>
                  <p className="text-xs text-textSecondary truncate">
                    {hasContent ? (currentTrack?.artist || 'Jestfly Records') : 'Em breve...'}
                  </p>
                </div>

                {/* Play/Pause Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (hasContent) togglePlay();
                  }}
                  disabled={!hasContent}
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center",
                    "bg-primary text-white transition-colors",
                    "shadow-lg shadow-primary/30",
                    hasContent ? "hover:bg-primary/90" : "opacity-50 cursor-not-allowed"
                  )}
                >
                  {isLoading && hasContent ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 ml-0.5" />
                  )}
                </button>

                {/* Radio waves animation */}
                {isPlaying && (
                  <div className="absolute -left-1 -right-1 -top-1 -bottom-1 rounded-2xl overflow-hidden pointer-events-none">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-purple-500/5 animate-pulse" />
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            // Expanded Player - Glassmorphism Premium with glow
            <motion.div
              key="expanded"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className={cn(
                "relative bg-gradient-to-r from-[#0a0a14]/98 via-[#080810]/98 to-[#0a0a14]/98",
                "backdrop-blur-2xl",
                "border-t border-primary/15",
                "shadow-[0_-8px_40px_rgba(0,0,0,0.6),0_-4px_30px_-10px_rgba(79,70,229,0.3),inset_0_1px_0_rgba(255,255,255,0.05)]"
              )}
            >
              {/* Ambient top glow */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
              {/* Progress bar at top */}
              <div 
                className="h-1.5 bg-black/50 cursor-pointer group"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const percent = (e.clientX - rect.left) / rect.width;
                  seek(percent * duration);
                }}
              >
                <motion.div 
                  className="h-full bg-gradient-to-r from-primary via-purple-500 to-primary relative shadow-[0_0_15px_rgba(79,70,229,0.6)]"
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)] opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.div>
              </div>

              <div className="px-4 md:px-6 py-3">
                <div className="max-w-7xl mx-auto flex items-center gap-4">
                  {/* Close / Minimize */}
                  <button
                    onClick={() => setIsExpanded(false)}
                    className="p-2 rounded-lg hover:bg-surfaceAlt text-textSecondary hover:text-textPrimary transition-colors"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>

                  {/* Album Art */}
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-primary/10 flex-shrink-0">
                    {currentTrack?.cover_url ? (
                      <img src={currentTrack.cover_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-purple-500/20">
                        <Radio className="h-6 w-6 text-primary" />
                      </div>
                    )}
                  </div>

                  {/* Track Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 text-[10px] font-bold uppercase flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                        On Air
                      </span>
                      <span className="text-xs text-textSecondary">Jestfly Records</span>
                    </div>
                    <h4 className="font-semibold text-textPrimary truncate mt-0.5">
                      {currentTrack?.title || 'Jestfly Radio'}
                    </h4>
                    <p className="text-sm text-textSecondary truncate">
                      {currentTrack?.artist || 'Live Mix'}
                    </p>
                  </div>

                  {/* Time */}
                  <div className="hidden md:flex items-center gap-2 text-xs text-textSecondary">
                    <span>{formatTime(currentTime)}</span>
                    <span>/</span>
                    <span>{formatTime(duration)}</span>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={playPrevious}
                      disabled={!hasContent}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        hasContent 
                          ? "hover:bg-surfaceAlt text-textSecondary hover:text-textPrimary" 
                          : "text-textSecondary/30 cursor-not-allowed"
                      )}
                    >
                      <SkipBack className="h-5 w-5" />
                    </button>

                    <button
                      onClick={togglePlay}
                      disabled={!hasContent}
                      className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center",
                        "bg-primary text-white transition-colors",
                        "shadow-lg shadow-primary/30",
                        hasContent ? "hover:bg-primary/90" : "opacity-50 cursor-not-allowed"
                      )}
                    >
                      {isLoading && hasContent ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5 ml-0.5" />
                      )}
                    </button>

                    <button
                      onClick={playNext}
                      disabled={!hasContent}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        hasContent 
                          ? "hover:bg-surfaceAlt text-textSecondary hover:text-textPrimary" 
                          : "text-textSecondary/30 cursor-not-allowed"
                      )}
                    >
                      <SkipForward className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Volume */}
                  <div className="hidden md:flex items-center gap-2 w-32">
                    <button
                      onClick={toggleMute}
                      className="p-2 rounded-lg hover:bg-surfaceAlt text-textSecondary hover:text-textPrimary transition-colors"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-5 w-5" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </button>
                    <Slider
                      value={[isMuted ? 0 : volume * 100]}
                      onValueChange={([val]) => setVolume(val / 100)}
                      max={100}
                      step={1}
                      className="flex-1"
                    />
                  </div>

                  {/* Playlist toggle */}
                  <button
                    onClick={() => setShowPlaylist(!showPlaylist)}
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      showPlaylist 
                        ? "bg-primary/10 text-primary" 
                        : "hover:bg-surfaceAlt text-textSecondary hover:text-textPrimary"
                    )}
                  >
                    <List className="h-5 w-5" />
                  </button>
                </div>

                {/* Playlist Panel */}
                <AnimatePresence>
                  {showPlaylist && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="max-w-7xl mx-auto pt-4 mt-4 border-t border-borderSubtle">
                        <div className="flex items-center justify-between mb-3">
                          <h5 className="font-medium text-textPrimary">Playlist</h5>
                          <span className="text-xs text-textSecondary">{tracks.length} faixas</span>
                        </div>
                        {hasContent ? (
                          <div className="grid gap-2 max-h-48 overflow-y-auto scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                            {tracks.map((track, idx) => (
                              <button
                                key={track.id}
                                onClick={() => playTrack(idx)}
                                className={cn(
                                  "flex items-center gap-3 p-2 rounded-lg text-left transition-all",
                                  idx === currentIndex 
                                    ? "bg-primary/10 border border-primary/30" 
                                    : "hover:bg-surfaceAlt"
                                )}
                              >
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface flex-shrink-0">
                                  {track.cover_url ? (
                                    <img src={track.cover_url} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <Music className="h-4 w-4 text-textSecondary" />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={cn(
                                    "text-sm font-medium truncate",
                                    idx === currentIndex ? "text-primary" : "text-textPrimary"
                                  )}>
                                    {track.title}
                                  </p>
                                  <p className="text-xs text-textSecondary truncate">{track.artist}</p>
                                </div>
                                {idx === currentIndex && isPlaying && (
                                  <div className="flex items-end gap-0.5 h-4">
                                    <span className="w-1 bg-primary rounded-full animate-pulse" style={{ height: '60%', animationDelay: '0ms' }} />
                                    <span className="w-1 bg-primary rounded-full animate-pulse" style={{ height: '100%', animationDelay: '150ms' }} />
                                    <span className="w-1 bg-primary rounded-full animate-pulse" style={{ height: '40%', animationDelay: '300ms' }} />
                                  </div>
                                )}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <Radio className="h-10 w-10 mx-auto mb-3 text-textSecondary/30" />
                            <p className="text-textSecondary text-sm">Nenhuma faixa na rádio ainda</p>
                            <p className="text-textSecondary/60 text-xs mt-1">Adicione faixas no painel Admin &gt; Jestfly Radio</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}