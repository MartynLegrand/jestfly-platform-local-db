import React from 'react';
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const JBadge = ({ 
  className, 
  variant = "default",
  size = "default",
  children,
  ...props 
}) => {
  const variants = {
    default: "bg-primary/20 text-primary border-primary/30",
    secondary: "bg-surface text-textSecondary border-borderSubtle",
    success: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    warning: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    danger: "bg-red-500/20 text-red-400 border-red-500/30",
    info: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    outline: "bg-transparent text-textSecondary border-borderSubtle",
  };

  const sizes = {
    sm: "text-[10px] px-1.5 py-0.5",
    default: "text-xs px-2 py-0.5",
    lg: "text-sm px-3 py-1",
  };

  return (
    <Badge
      className={cn(
        "font-medium border rounded-full",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </Badge>
  );
};

export default JBadge;