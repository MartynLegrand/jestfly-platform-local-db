import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Check, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const PersonaCard = ({ persona, isSelected, onSelect, index }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.15 }}
      viewport={{ once: true }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect(persona.id)}
      className={cn(
        "relative cursor-pointer group h-full",
        isSelected && "z-10"
      )}
    >
      {/* Glow effect for selected/popular */}
      {(isSelected || persona.isPopular) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={cn(
            "absolute -inset-px rounded-2xl blur-md",
            isSelected ? "bg-purple-500/50" : "bg-purple-500/20"
          )}
        />
      )}

      {/* Card */}
      <motion.div
        animate={{ 
          scale: isHovered ? 1.02 : 1,
          y: isHovered ? -4 : 0,
        }}
        className={cn(
          "relative h-full rounded-2xl border overflow-hidden transition-colors",
          isSelected 
            ? "bg-[#0f0f18] border-purple-500/50" 
            : "bg-[#0a0a12] border-white/5 hover:border-white/10"
        )}
      >
        {/* Popular badge */}
        {persona.isPopular && (
          <div className="absolute top-4 right-4">
            <JBadge variant="default" size="sm">
              <Sparkles className="h-3 w-3 mr-1" />
              Most Popular
            </JBadge>
          </div>
        )}

        {/* Selection indicator */}
        {isSelected && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute top-4 left-4 w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center"
          >
            <Check className="h-4 w-4 text-white" />
          </motion.div>
        )}

        <div className="p-6">
          {/* Icon */}
          <div 
            className={cn(
              "w-16 h-16 rounded-2xl flex items-center justify-center mb-5 transition-all",
              isSelected ? "scale-110" : ""
            )}
            style={{ background: `${persona.color}20` }}
          >
            <persona.icon className="h-8 w-8" style={{ color: persona.color }} />
          </div>

          {/* Title */}
          <h3 className="text-2xl font-bold text-white mb-2">{persona.title}</h3>
          <p className="text-gray-400 mb-6">{persona.subtitle}</p>

          {/* Features */}
          <ul className="space-y-3 mb-6">
            {persona.features.map((feature, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 + i * 0.05 }}
                viewport={{ once: true }}
                className="flex items-center gap-3 text-sm text-gray-300"
              >
                <ChevronRight 
                  className="h-4 w-4 shrink-0" 
                  style={{ color: persona.color }} 
                />
                {feature}
              </motion.li>
            ))}
          </ul>

          {/* CTA */}
          <JButton
            glow={persona.isPopular}
            variant={persona.isPopular ? 'default' : 'outline'}
            className="w-full"
            onClick={(e) => {
              e.stopPropagation();
              persona.onAction?.();
            }}
          >
            {persona.ctaText}
          </JButton>
        </div>

        {/* Bottom gradient line */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ 
            background: isSelected 
              ? `linear-gradient(90deg, ${persona.color}, transparent)` 
              : 'transparent'
          }}
        />
      </motion.div>
    </motion.div>
  );
};

export default function PersonaSelector({
  title = "Built for Everyone",
  subtitle = "Whether you're an artist looking to grow or a fan seeking connection, Jestfly has the tools you need.",
  personas = [],
  onSelect,
}) {
  const [selectedId, setSelectedId] = useState(null);

  const handleSelect = (id) => {
    setSelectedId(id);
    onSelect?.(id);
  };

  return (
    <section className="relative py-24 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050509] to-[#0a0a12]" />
      
      {/* Decorative elements */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-purple-500/5 rounded-full blur-[100px] -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-80 h-80 bg-blue-500/5 rounded-full blur-[80px] -translate-y-1/2" />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
            {title}
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg">
            {subtitle}
          </p>
        </motion.div>

        {/* Personas Grid */}
        <div className={cn(
          "grid gap-6",
          personas.length === 2 && "md:grid-cols-2",
          personas.length === 3 && "md:grid-cols-3",
          personas.length === 4 && "md:grid-cols-2 lg:grid-cols-4",
        )}>
          {personas.map((persona, idx) => (
            <PersonaCard
              key={persona.id}
              persona={persona}
              isSelected={selectedId === persona.id}
              onSelect={handleSelect}
              index={idx}
            />
          ))}
        </div>
      </div>
    </section>
  );
}