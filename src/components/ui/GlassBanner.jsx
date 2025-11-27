import React from 'react';
import { cn } from "@/lib/utils";

/**
 * GlassBanner - A reusable banner component with glassmorphism effect
 * Use this for section headers, intro banners, feature highlights
 */
const GlassBanner = ({
  icon: Icon,
  title,
  subtitle,
  gradient = 'from-purple-500/20 via-blue-500/10 to-transparent',
  iconColor = 'text-purple-400',
  iconBg = 'bg-purple-500/20',
  action,
  children,
  compact = false,
  className,
}) => {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/[0.08]",
        "bg-gradient-to-br from-white/[0.05] to-white/[0.02]",
        "backdrop-blur-xl",
        compact ? "p-4" : "p-6",
        className
      )}
    >
      {/* Gradient overlay */}
      <div className={cn("absolute inset-0 bg-gradient-to-r opacity-60 pointer-events-none", gradient)} />
      
      {/* Dot pattern texture */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex items-start gap-4">
        {Icon && (
          <div className={cn(
            "shrink-0 rounded-xl flex items-center justify-center",
            iconBg,
            compact ? "w-10 h-10" : "w-12 h-12"
          )}>
            <Icon className={cn(iconColor, compact ? "w-5 h-5" : "w-6 h-6")} />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          {title && (
            <h3 className={cn(
              "font-semibold text-white",
              compact ? "text-sm" : "text-base"
            )}>
              {title}
            </h3>
          )}
          {subtitle && (
            <p className={cn(
              "text-gray-400 mt-0.5",
              compact ? "text-xs" : "text-sm"
            )}>
              {subtitle}
            </p>
          )}
          {children}
        </div>

        {action && (
          <div className="shrink-0">
            {action}
          </div>
        )}
      </div>

      {/* Glass edge highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </div>
  );
};

export default GlassBanner;