import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

const FeatureCard = ({ feature, index }) => {
  const cardRef = useRef(null);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true, margin: "-100px" }}
      whileHover={{ y: -8, scale: 1.02 }}
      className="group relative"
    >
      {/* Glow */}
      <div 
        className="absolute -inset-1 rounded-2xl opacity-0 group-hover:opacity-100 transition-all duration-500 blur-xl"
        style={{ background: `linear-gradient(135deg, ${feature.color}40, transparent)` }}
      />

      {/* Card */}
      <div className="relative h-full bg-[#0a0a12] border border-white/5 rounded-2xl p-6 overflow-hidden">
        {/* Icon glow background */}
        <div 
          className="absolute top-0 right-0 w-40 h-40 opacity-10 group-hover:opacity-20 transition-opacity"
          style={{ 
            background: `radial-gradient(circle at top right, ${feature.color}, transparent 70%)` 
          }}
        />

        {/* Icon */}
        <div 
          className="relative w-14 h-14 rounded-2xl flex items-center justify-center mb-5 transition-transform group-hover:scale-110"
          style={{ background: `${feature.color}20` }}
        >
          <feature.icon className="h-7 w-7" style={{ color: feature.color }} />
        </div>

        {/* Content */}
        <h3 className="text-xl font-bold text-white mb-3 relative z-10">
          {feature.title}
        </h3>
        <p className="text-gray-400 text-sm leading-relaxed relative z-10">
          {feature.description}
        </p>

        {/* Features list */}
        {feature.items && (
          <ul className="mt-4 space-y-2 relative z-10">
            {feature.items.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-gray-500">
                <div 
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: feature.color }}
                />
                {item}
              </li>
            ))}
          </ul>
        )}

        {/* Hover line */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-1 origin-left scale-x-0 group-hover:scale-x-100 transition-transform"
          style={{ background: `linear-gradient(90deg, ${feature.color}, transparent)` }}
        />
      </div>
    </motion.div>
  );
};

export default function FeatureCards3D({
  badge = "How It Works",
  title = "A New Era of Fan Engagement",
  subtitle = "Jestfly bridges the gap between artists and their community.",
  features = [],
  columns = 3,
}) {
  const containerRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);

  return (
    <motion.section 
      ref={containerRef}
      style={{ opacity }}
      className="relative py-24"
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#030306] via-[#050509] to-[#030306]" />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          {badge && (
            <span className="inline-block px-4 py-1.5 rounded-full bg-purple-500/10 text-purple-400 text-sm font-medium mb-4">
              {badge}
            </span>
          )}
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
            {title}
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg">
            {subtitle}
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className={cn(
          "grid gap-6",
          columns === 2 && "md:grid-cols-2",
          columns === 3 && "md:grid-cols-2 lg:grid-cols-3",
          columns === 4 && "md:grid-cols-2 lg:grid-cols-4",
        )}>
          {features.map((feature, idx) => (
            <FeatureCard key={idx} feature={feature} index={idx} />
          ))}
        </div>
      </div>
    </motion.section>
  );
}