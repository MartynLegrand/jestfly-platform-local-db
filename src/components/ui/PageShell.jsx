import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const PageShell = ({ 
  title,
  subtitle,
  actions,
  className,
  children,
  maxWidth = "6xl",
  ...props 
}) => {
  const maxWidths = {
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
    "6xl": "max-w-6xl",
    "7xl": "max-w-7xl",
    full: "max-w-full",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn("px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 overflow-x-hidden", maxWidths[maxWidth], className)}
      {...props}
    >
      {(title || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            {title && (
              <h1 className="text-xl md:text-2xl font-semibold text-textPrimary tracking-tight">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="text-sm md:text-base text-textSecondary mt-1">{subtitle}</p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-3 flex-shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}
      {children}
    </motion.div>
  );
};

export const SectionBlock = ({ 
  title, 
  description, 
  actions, 
  children, 
  className,
  ...props 
}) => (
  <div className={cn("mb-4 sm:mb-6 lg:mb-8", className)} {...props}>
    {(title || actions) && (
      <div className="flex items-center justify-between mb-4">
        <div>
          {title && (
            <h2 className="text-lg font-semibold text-textPrimary">{title}</h2>
          )}
          {description && (
            <p className="text-sm text-textSecondary mt-0.5">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    )}
    {children}
  </div>
);

export default PageShell;