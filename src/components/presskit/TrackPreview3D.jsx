import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Music, Headphones, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';

const TrackCard = ({ track, index, isPlaying, onPlay }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: -50 }}
      whileInView={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative"
    >
      <motion.div
        animate={{
          scale: isHovered ? 1.02 : 1,
          x: isHovered ? 10 : 0,
        }}
        className="relative"
      >
        {/* Glow */}
        <div 
          className={cn(
            "absolute -inset-2 rounded-2xl bg-gradient-to-r from-purple-500/30 to-blue-500/30 blur-xl transition-opacity duration-300",
            isHovered || isPlaying ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Card */}
        <div className={cn(
          "relative flex items-center gap-4 p-4 rounded-xl border transition-all",
          isPlaying 
            ? "bg-purple-500/10 border-purple-500/30" 
            : "bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10"
        )}>
          {/* Play Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onPlay(track)}
            className={cn(
              "w-14 h-14 rounded-full flex items-center justify-center shrink-0 transition-colors",
              isPlaying 
                ? "bg-purple-500 text-white" 
                : "bg-white/10 text-white hover:bg-purple-500/50"
            )}
          >
            {isPlaying ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6 ml-1" />
            )}
          </motion.button>

          {/* Track Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-white truncate">{track.title}</h4>
            <p className="text-sm text-gray-400">{track.duration}</p>
          </div>

          {/* Stats */}
          <div className="hidden sm:flex items-center gap-6">
            <div className="text-right">
              <p className="text-lg font-bold text-white">{track.plays}</p>
              <p className="text-xs text-gray-500">plays</p>
            </div>
          </div>

          {/* Waveform visualization */}
          <div className="hidden md:flex items-center gap-0.5 h-10">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  height: isPlaying 
                    ? `${20 + Math.sin(Date.now() / 200 + i) * 15}px`
                    : `${10 + Math.sin(i * 0.5) * 8}px`,
                }}
                transition={{ duration: 0.1 }}
                className={cn(
                  "w-1 rounded-full",
                  isPlaying ? "bg-purple-400" : "bg-white/20"
                )}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default function TrackPreview3D({
  tracks = [],
  title = "Top Tracks",
}) {
  const [playingTrack, setPlayingTrack] = useState(null);

  const handlePlay = (track) => {
    if (playingTrack?.title === track.title) {
      setPlayingTrack(null);
    } else {
      setPlayingTrack(track);
    }
  };

  return (
    <section className="relative py-24">
      {/* Background */}
      <div className="absolute inset-0">
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)',
            backgroundSize: '30px 30px',
          }}
        />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex items-center gap-4 mb-12"
        >
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
            <Headphones className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">{title}</h2>
            <p className="text-gray-400">Preview the latest releases</p>
          </div>
        </motion.div>

        {/* Tracks List */}
        <div className="space-y-4">
          {tracks.map((track, index) => (
            <TrackCard
              key={track.title}
              track={track}
              index={index}
              isPlaying={playingTrack?.title === track.title}
              onPlay={handlePlay}
            />
          ))}
        </div>

        {/* Stats Summary */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 grid grid-cols-3 gap-4"
        >
          {[
            { label: 'Total Plays', value: '5.5M+', icon: BarChart3 },
            { label: 'Tracks', value: tracks.length, icon: Music },
            { label: 'Avg Duration', value: '5:15', icon: Headphones },
          ].map((stat, i) => (
            <div 
              key={stat.label}
              className="text-center p-4 rounded-xl bg-white/[0.02] border border-white/5"
            >
              <stat.icon className="h-5 w-5 text-purple-400 mx-auto mb-2" />
              <p className="text-xl font-bold text-white">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}