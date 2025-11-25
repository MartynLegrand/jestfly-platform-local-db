import React from 'react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const JButton = React.forwardRef(({ 
  className, 
  variant = "default", 
  size = "default",
  glow = false,
  children,
  ...props 
}, ref) => {
  const variants = {
    default: "bg-primary hover:bg-primary/90 text-white",
    secondary: "bg-surface hover:bg-surfaceAlt text-textPrimary border border-borderSubtle",
    ghost: "hover:bg-surface/50 text-textSecondary hover:text-textPrimary",
    outline: "border border-primary/30 bg-transparent hover:bg-primary/10 text-primary",
    danger: "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20",
    success: "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20",
  };

  const sizes = {
    sm: "h-8 px-3 text-xs",
    default: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base",
    icon: "h-10 w-10",
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="inline-block"
    >
      <Button
        ref={ref}
        className={cn(
          "relative font-medium rounded-lg transition-all duration-200",
          variants[variant],
          sizes[size],
          glow && "shadow-[0_0_20px_rgba(79,70,229,0.3)]",
          className
        )}
        {...props}
      >
        {glow && (
          <span className="absolute inset-0 rounded-lg bg-primary/20 blur-xl -z-10" />
        )}
        {children}
      </Button>
    </motion.div>
  );
});

JButton.displayName = "JButton";

export default JButton;