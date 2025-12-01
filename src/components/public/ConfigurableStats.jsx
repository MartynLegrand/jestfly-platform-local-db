import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import { Users, Sparkles, Music, Gift, Zap, Shield, Globe, Star, Heart, Trophy, Rocket, TrendingUp } from "lucide-react";

const ICON_MAP = {
  Users, Sparkles, Music, Gift, Zap, Shield, Globe, Star, Heart, Trophy, Rocket, TrendingUp
};

export default function ConfigurableStats({ id, config = {}, globalStyles = {} }) {
  const {
    title,
    subtitle,
    stats = [],
    layout = 'grid', // grid, row, cards
    animate_numbers = true,
    background = 'transparent'
  } = config;

  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  const bgClass = {
    transparent: '',
    dark: 'bg-black/30',
    glass: 'bg-white/5 backdrop-blur-sm',
    gradient: 'bg-gradient-to-br from-purple-500/10 to-blue-500/5'
  }[background];

  const layoutClass = {
    grid: 'grid grid-cols-2 md:grid-cols-4 gap-6',
    row: 'flex flex-wrap justify-center gap-8 md:gap-16',
    cards: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'
  }[layout];

  // Default stats if none provided
  const displayStats = stats.length > 0 ? stats : [
    { icon: 'Users', label: 'Usuários', value: 10000, suffix: '+', color: 'purple' },
    { icon: 'Music', label: 'Artistas', value: 500, suffix: '+', color: 'green' },
    { icon: 'Sparkles', label: 'NFTs', value: 25000, suffix: '+', color: 'blue' },
    { icon: 'Gift', label: 'Airdrops', value: 100, suffix: '+', color: 'amber' }
  ];

  return (
    <section id={id} ref={ref} className={cn("py-16 px-4", bgClass)}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        {(title || subtitle) && (
          <div className="text-center mb-12">
            {title && (
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">{title}</h2>
            )}
            {subtitle && (
              <p className="text-gray-400 max-w-2xl mx-auto">{subtitle}</p>
            )}
          </div>
        )}

        {/* Stats */}
        <div className={layoutClass}>
          {displayStats.map((stat, idx) => (
            <StatItem 
              key={idx}
              stat={stat}
              index={idx}
              isInView={isInView}
              animate={animate_numbers}
              layout={layout}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function StatItem({ stat, index, isInView, animate, layout }) {
  const [count, setCount] = useState(0);
  const IconComponent = ICON_MAP[stat.icon] || Users;

  const colorClasses = {
    purple: { text: 'text-purple-400', bg: 'bg-purple-500/20' },
    green: { text: 'text-emerald-400', bg: 'bg-emerald-500/20' },
    blue: { text: 'text-blue-400', bg: 'bg-blue-500/20' },
    amber: { text: 'text-amber-400', bg: 'bg-amber-500/20' },
    pink: { text: 'text-pink-400', bg: 'bg-pink-500/20' },
    red: { text: 'text-red-400', bg: 'bg-red-500/20' }
  }[stat.color || 'purple'] || { text: 'text-purple-400', bg: 'bg-purple-500/20' };

  useEffect(() => {
    if (!isInView || !animate) {
      setCount(stat.value);
      return;
    }

    const duration = 2000;
    const steps = 60;
    const increment = stat.value / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= stat.value) {
        setCount(stat.value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [isInView, stat.value, animate]);

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  if (layout === 'cards') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: index * 0.1 }}
      >
        <GlassCard className="p-6 text-center">
          <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3", colorClasses.bg)}>
            <IconComponent className={cn("h-6 w-6", colorClasses.text)} />
          </div>
          <div className="text-3xl font-bold text-white mb-1">
            {stat.prefix}{formatNumber(count)}{stat.suffix}
          </div>
          <div className="text-sm text-gray-400">{stat.label}</div>
        </GlassCard>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: index * 0.1 }}
      className="text-center"
    >
      <div className={cn("w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-3", colorClasses.bg)}>
        <IconComponent className={cn("h-7 w-7", colorClasses.text)} />
      </div>
      <div className="text-4xl font-bold text-white mb-1">
        {stat.prefix}{formatNumber(count)}{stat.suffix}
      </div>
      <div className="text-sm text-gray-500">{stat.label}</div>
      {stat.change && (
        <div className="text-xs text-emerald-400 mt-1">+{stat.change}% este mês</div>
      )}
    </motion.div>
  );
}