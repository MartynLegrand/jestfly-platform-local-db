import React from 'react';
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";

const JTextarea = React.forwardRef(({ 
  label,
  error,
  className,
  rows = 4,
  ...props 
}, ref) => {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-sm font-medium text-textPrimary">
          {label}
        </label>
      )}
      <Textarea
        ref={ref}
        rows={rows}
        className={cn(
          "bg-surface border-borderSubtle text-textPrimary placeholder:text-textSecondary/50",
          "focus:border-primary focus:ring-1 focus:ring-primary/30",
          "hover:border-primary/30 transition-colors resize-none",
          error && "border-red-500 focus:border-red-500 focus:ring-red-500/30",
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
    </div>
  );
});

JTextarea.displayName = "JTextarea";

export default JTextarea;