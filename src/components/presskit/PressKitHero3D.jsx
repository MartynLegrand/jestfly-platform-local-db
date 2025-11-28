import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Download, Play, Calendar, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

export default function PressKitHero3D({
  artist,
  onDownload,
  onBook,
}) {
  const containerRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isHovered, setIsHovered] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95]);

  const springConfig = { stiffness: 100, damping: 20 };
  const rotateX = useSpring(isHovered ? (mousePos.y - 0.5) * -15 : 0, springConfig);
  const rotateY = useSpring(isHovered ? (mousePos.x - 0.5) * 15 : 0, springConfig);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setMousePos({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  };

  return (
    <motion.section
      ref={containerRef}
      style={{ opacity }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative min-h-[90vh] flex items-center overflow-hidden"
    >
      {/* Layered Background */}
      <div className="absolute inset-0">
        {/* Base gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#030306] via-[#080810] to-[#030306]" />

        {/* Artist image background with parallax */}
        {artist?.photos?.[0] && (
          <motion.div 
            style={{ y }}
            className="absolute inset-0"
          >
            <div 
              className="absolute inset-0 bg-cover bg-center opacity-30"
              style={{ backgroundImage: `url(${artist.photos[0]})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#030306] via-[#030306]/70 to-[#030306]/50" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#030306] via-transparent to-[#030306]" />
          </motion.div>
        )}

        {/* Animated gradient orbs */}
        <motion.div
          animate={{
            x: [0, 50, 0],
            y: [0, -30, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{ duration: 20, repeat: Infinity }}
          className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px]"
        />
        <motion.div
          animate={{
            x: [0, -40, 0],
            y: [0, 50, 0],
          }}
          transition={{ duration: 15, repeat: Infinity }}
          className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-blue-500/15 rounded-full blur-[100px]"
        />

        {/* Noise texture */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Grid lines */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
                             linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`,
            backgroundSize: '80px 80px',
          }}
        />
      </div>

      {/* Content */}
      <motion.div 
        style={{ scale }}
        className="relative z-10 w-full max-w-6xl mx-auto px-6 py-24"
      >
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <JBadge variant="outline" className="mb-6 backdrop-blur-sm">
                <Sparkles className="h-3 w-3 mr-1 animate-pulse" />
                Official Press Kit
              </JBadge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-4xl sm:text-6xl md:text-7xl font-bold text-white mb-4 tracking-tight"
            >
              {artist?.name || 'Artist'}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-xl md:text-2xl text-purple-400 mb-6 font-light"
            >
              {artist?.tagline}
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-gray-400 mb-8 max-w-lg leading-relaxed"
            >
              {artist?.bioShort}
            </motion.p>

            {/* Genres */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex flex-wrap gap-2 mb-8"
            >
              {artist?.genres?.map((genre, i) => (
                <motion.div
                  key={genre}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.1 }}
                >
                  <JBadge variant="secondary">{genre}</JBadge>
                </motion.div>
              ))}
            </motion.div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <JButton glow size="lg" onClick={onDownload}>
                <Download className="h-5 w-5 mr-2" />
                Download Press Kit
              </JButton>
              <JButton variant="outline" size="lg" onClick={onBook}>
                <Calendar className="h-5 w-5 mr-2" />
                Book Now
              </JButton>
            </motion.div>
          </motion.div>

          {/* 3D Image Card */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            style={{
              perspective: 1000,
            }}
            className="relative"
          >
            <motion.div
              style={{
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }}
              className="relative"
            >
              {/* Glow effect */}
              <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/30 to-blue-600/30 rounded-3xl blur-2xl opacity-60" />

              {/* Main image */}
              <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <img
                  src={artist?.photos?.[0]}
                  alt={artist?.name}
                  className="w-full aspect-[4/5] object-cover"
                />

                {/* Holographic overlay */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(${rotateY.get() * 10 + 135}deg, 
                      transparent 20%, 
                      rgba(255,255,255,0.05) 40%, 
                      rgba(255,255,255,0.1) 50%, 
                      rgba(255,255,255,0.05) 60%, 
                      transparent 80%)`,
                  }}
                />

                {/* Bottom gradient */}
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 to-transparent" />

                {/* Play button overlay */}
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center cursor-pointer group"
                >
                  <Play className="h-6 w-6 text-white ml-1 group-hover:text-purple-400 transition-colors" />
                </motion.div>
              </div>

              {/* Floating stats cards */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1 }}
                style={{ transform: 'translateZ(40px)' }}
                className="absolute -left-8 top-1/4 bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl p-4 shadow-xl"
              >
                <p className="text-2xl font-bold text-white">{artist?.stats?.followers}</p>
                <p className="text-xs text-gray-400">Followers</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.2 }}
                style={{ transform: 'translateZ(60px)' }}
                className="absolute -right-8 bottom-1/3 bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl p-4 shadow-xl"
              >
                <p className="text-2xl font-bold text-white">{artist?.stats?.monthlyListeners}</p>
                <p className="text-xs text-gray-400">Monthly Listeners</p>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-6 h-10 rounded-full border-2 border-white/20 flex justify-center pt-2"
        >
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5], y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-1.5 h-1.5 bg-white/50 rounded-full"
          />
        </motion.div>
      </motion.div>
    </motion.section>
  );
}