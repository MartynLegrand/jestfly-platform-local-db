/**
 * StatsCounter - Componente de estatísticas animadas
 * Conta de 0 até o valor final com animação
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useSpring, useTransform } from 'framer-motion';
import GlassCard from '@/components/ui/GlassCard';

function AnimatedNumber({ value, duration = 2 }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const spring = useSpring(0, { 
    duration: duration * 1000,
    bounce: 0,
  });
  const display = useTransform(spring, (current) => 
    Math.floor(current).toLocaleString()
  );

  useEffect(() => {
    if (isInView) {
      spring.set(value);
    }
  }, [isInView, spring, value]);

  return <motion.span ref={ref}>{display}</motion.span>;
}

export default function StatsCounter({ stats, className = '' }) {
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.1 }}
          >
            <GlassCard hover glow glowColor={stat.color || 'purple'} className="text-center py-6">
              {Icon && (
                <div 
                  className="w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${stat.iconColor || '#4F46E5'}20` }}
                >
                  <Icon 
                    className="h-6 w-6" 
                    style={{ color: stat.iconColor || '#4F46E5' }}
                  />
                </div>
              )}
              
              <div className="text-3xl lg:text-4xl font-bold text-white mb-1">
                {stat.prefix}
                <AnimatedNumber value={stat.value} duration={stat.duration || 2} />
                {stat.suffix}
              </div>
              
              <p className="text-sm text-gray-400">{stat.label}</p>
              
              {stat.change && (
                <p className={`text-xs mt-1 ${stat.change > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {stat.change > 0 ? '+' : ''}{stat.change}% este mês
                </p>
              )}
            </GlassCard>
          </motion.div>
        );
      })}
    </div>
  );
}