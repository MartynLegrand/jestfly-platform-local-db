import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, SkipBack, SkipForward, 
  Volume2, VolumeX, X, Maximize2, Music,
  Radio, ChevronUp
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRadio } from './RadioContext';
import { Slider } from '@/components/ui/slider';

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function GlobalRadioPlayer() {
  const {
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    currentTime,
    duration,
    isLoading,
    isMinimized,
    toggle,
    next,
    previous,
    seekPercent,
    adjustVolume,
    toggleMute,
    stop,
    setIsMinimized,
  } = useRadio();

  if (!currentTrack) return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;

  // Minimized player
  if (isMinimized) {
    return (
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-4 right-4 z-50"
      >
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsMinimized(false)}
          className="relative group"
        >
          {/* Glow */}
          <div className="absolute -inset-1 bg-purple-500/30 rounded-full blur-lg opacity-60 group-hover:opacity-100 transition-opacity" />
          
          {/* Button */}
          <div className="relative w-14 h-14 rounded-full bg-[#0a0a12] border border-white/10 flex items-center justify-center overflow-hidden">
            {currentTrack.cover_url ? (
              <img 
                src={currentTrack.cover_url}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <Radio className="h-6 w-6 text-purple-400" />
            )}

            {/* Playing indicator */}
            {isPlaying && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="flex items-end gap-0.5 h-4">
                  {[1, 2, 3].map(i => (
                    <motion.div
                      key={i}
                      animate={{ height: ['30%', '100%', '30%'] }}
                      transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                      className="w-1 bg-purple-400 rounded-full"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Expand icon */}
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
            <ChevronUp className="h-3 w-3 text-white" />
          </div>
        </motion.button>
      </motion.div>
    );
  }

  // Full player
  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-0 inset-x-0 z-50"
    >
      {/* Background blur */}
      <div className="absolute inset-0 bg-[#0a0a12]/95 backdrop-blur-xl border-t border-white/5" />

      {/* Progress bar */}
      <div 
        className="absolute top-0 left-0 h-0.5 bg-purple-500 transition-all duration-200"
        style={{ width: `${progress}%` }}
      />

      {/* Content */}
      <div className="relative px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-4">
          {/* Track Info */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
              {currentTrack.cover_url ? (
                <img 
                  src={currentTrack.cover_url}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                  <Music className="h-5 w-5 text-white/50" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-white truncate">{currentTrack.title}</p>
              <p className="text-sm text-gray-400 truncate">{currentTrack.artist_name}</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={previous}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              <SkipBack className="h-5 w-5 text-gray-400" />
            </button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggle}
              disabled={isLoading}
              className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center"
            >
              {isLoading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : isPlaying ? (
                <Pause className="h-5 w-5 text-white" />
              ) : (
                <Play className="h-5 w-5 text-white ml-0.5" />
              )}
            </motion.button>

            <button
              onClick={next}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              <SkipForward className="h-5 w-5 text-gray-400" />
            </button>
          </div>

          {/* Time & Progress */}
          <div className="hidden sm:flex items-center gap-2 w-48">
            <span className="text-xs text-gray-500 w-10 text-right">
              {formatTime(currentTime)}
            </span>
            <Slider
              value={[progress]}
              max={100}
              step={0.1}
              onValueChange={([val]) => seekPercent(val)}
              className="flex-1"
            />
            <span className="text-xs text-gray-500 w-10">
              {formatTime(duration)}
            </span>
          </div>

          {/* Volume */}
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-gray-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-gray-400" />
              )}
            </button>
            <Slider
              value={[isMuted ? 0 : volume * 100]}
              max={100}
              onValueChange={([val]) => adjustVolume(val / 100)}
              className="w-20"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              <Maximize2 className="h-4 w-4 text-gray-400" />
            </button>
            <button
              onClick={stop}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
            >
              <X className="h-4 w-4 text-gray-400" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}