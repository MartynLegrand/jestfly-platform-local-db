import React from 'react';
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const JInput = React.forwardRef(({ 
  className, 
  label,
  error,
  icon: Icon,
  ...props 
}, ref) => {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-sm font-medium text-textSecondary">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-textSecondary" />
        )}
        <Input
          ref={ref}
          className={cn(
            "h-10 bg-surface border-borderSubtle text-textPrimary placeholder:text-textSecondary/50",
            "focus:border-primary focus:ring-1 focus:ring-primary/30",
            "rounded-lg transition-all duration-200",
            Icon && "pl-10",
            error && "border-red-500/50 focus:border-red-500 focus:ring-red-500/30",
            className
          )}
          {...props}
        />
      </div>
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
    </div>
  );
});

JInput.displayName = "JInput";

export default JInput;