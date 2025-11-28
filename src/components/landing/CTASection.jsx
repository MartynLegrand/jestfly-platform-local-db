import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import JButton from '@/components/ui/JButton';

export default function CTASection({
  title = "Ready to Join the Movement?",
  subtitle = "Join thousands of artists and fans already connecting on Jestfly.",
  ctaText = "Get Started Free",
  ctaSecondaryText = "Learn More",
  onCta,
  onSecondary,
  variant = "default", // default, gradient, glass
}) {
  const containerRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const opacity = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0, 1, 1, 0]);

  return (
    <motion.section 
      ref={containerRef}
      style={{ opacity }}
      className="relative py-32 overflow-hidden"
    >
      {/* Background */}
      <div className="absolute inset-0">
        {variant === 'gradient' && (
          <>
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-[#030306] to-blue-600/20" />
            <motion.div
              animate={{
                rotate: [0, 360],
                scale: [1, 1.1, 1],
              }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px]"
            >
              <div className="absolute inset-0 bg-gradient-conic from-purple-500/20 via-transparent to-purple-500/20 rounded-full blur-3xl" />
            </motion.div>
          </>
        )}

        {variant === 'glass' && (
          <div className="absolute inset-0">
            <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[100px]" />
            <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-[80px]" />
          </div>
        )}

        {/* Animated particles */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{
              left: `${10 + Math.random() * 80}%`,
              top: `${10 + Math.random() * 80}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.2, 0.5, 0.2],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          >
            <Sparkles className="h-4 w-4 text-purple-400/30" />
          </motion.div>
        ))}
      </div>

      {/* Content */}
      <motion.div 
        style={{ y }}
        className="relative z-10 max-w-4xl mx-auto px-6 text-center"
      >
        {variant === 'glass' && (
          <div className="absolute inset-0 -mx-8 -my-12 bg-white/[0.02] backdrop-blur-sm rounded-3xl border border-white/5" />
        )}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative z-10"
        >
          <motion.h2 
            className="text-3xl md:text-6xl font-bold text-white mb-6"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            {title}
          </motion.h2>

          <motion.p 
            className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            viewport={{ once: true }}
          >
            {subtitle}
          </motion.p>

          <motion.div 
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            viewport={{ once: true }}
          >
            <JButton size="lg" glow onClick={onCta}>
              {ctaText}
              <ArrowRight className="ml-2 h-5 w-5" />
            </JButton>
            {ctaSecondaryText && (
              <JButton size="lg" variant="ghost" onClick={onSecondary}>
                {ctaSecondaryText}
              </JButton>
            )}
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#030306] to-transparent" />
    </motion.section>
  );
}