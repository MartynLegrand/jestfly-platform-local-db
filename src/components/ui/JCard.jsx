import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const JCard = React.forwardRef(({ 
  className, 
  variant = "default",
  hover = true,
  glow = false,
  children,
  ...props 
}, ref) => {
  const variants = {
    default: "bg-surface border border-borderSubtle",
    elevated: "bg-surface border border-borderSubtle shadow-card",
    glass: "bg-surface/60 backdrop-blur-xl border border-white/5",
    outline: "bg-transparent border border-borderSubtle",
  };

  return (
    <motion.div
      ref={ref}
      whileHover={hover ? { y: -2, scale: 1.005 } : {}}
      transition={{ duration: 0.2 }}
      className={cn(
        "rounded-xl p-6 transition-all duration-300",
        variants[variant],
        hover && "hover:border-primary/20 hover:shadow-soft",
        glow && "shadow-[0_0_30px_rgba(79,70,229,0.15)]",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
});

JCard.displayName = "JCard";

export const JCardHeader = ({ className, children, ...props }) => (
  <div className={cn("mb-4", className)} {...props}>
    {children}
  </div>
);

export const JCardTitle = ({ className, children, ...props }) => (
  <h3 className={cn("text-lg font-semibold text-textPrimary", className)} {...props}>
    {children}
  </h3>
);

export const JCardDescription = ({ className, children, ...props }) => (
  <p className={cn("text-sm text-textSecondary mt-1", className)} {...props}>
    {children}
  </p>
);

export const JCardContent = ({ className, children, ...props }) => (
  <div className={cn("", className)} {...props}>
    {children}
  </div>
);

export const JCardFooter = ({ className, children, ...props }) => (
  <div className={cn("mt-4 pt-4 border-t border-borderSubtle flex items-center gap-3", className)} {...props}>
    {children}
  </div>
);

export default JCard;