import React from 'react';
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

export default function ConfigurableTextBlock({ id, config = {}, globalStyles = {} }) {
  const {
    title,
    subtitle,
    content,
    alignment = 'center',
    max_width = 'lg',
    background = 'transparent',
    padding = 'lg',
    text_color,
    title_size = '3xl',
    animate = true
  } = config;

  const alignmentClass = {
    left: 'text-left',
    center: 'text-center mx-auto',
    right: 'text-right ml-auto'
  }[alignment];

  const maxWidthClass = {
    sm: 'max-w-xl',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-full'
  }[max_width];

  const paddingClass = {
    none: 'py-0',
    sm: 'py-8',
    md: 'py-12',
    lg: 'py-16',
    xl: 'py-24'
  }[padding];

  const bgClass = {
    transparent: 'bg-transparent',
    dark: 'bg-black/30',
    glass: 'bg-white/5 backdrop-blur-sm',
    gradient: 'bg-gradient-to-br from-purple-500/10 to-blue-500/10'
  }[background];

  const titleSizeClass = {
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl md:text-4xl',
    '4xl': 'text-4xl md:text-5xl',
    '5xl': 'text-5xl md:text-6xl'
  }[title_size];

  const Wrapper = animate ? motion.div : 'div';
  const animationProps = animate ? {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6 }
  } : {};

  return (
    <section id={id} className={cn(paddingClass, bgClass, "px-4")}>
      <Wrapper 
        className={cn(alignmentClass, maxWidthClass)}
        {...animationProps}
      >
        {title && (
          <h2 
            className={cn("font-bold text-white mb-4", titleSizeClass)}
            style={{ color: text_color }}
          >
            {title}
          </h2>
        )}
        
        {subtitle && (
          <p className="text-lg text-gray-400 mb-6">{subtitle}</p>
        )}

        {content && (
          <div className="prose prose-invert prose-lg max-w-none">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
      </Wrapper>
    </section>
  );
}