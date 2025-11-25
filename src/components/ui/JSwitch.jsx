import React from 'react';
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

const JSwitch = ({ 
  checked, 
  onCheckedChange, 
  label,
  description,
  disabled,
  className,
  ...props 
}) => {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      {(label || description) && (
        <div className="space-y-0.5">
          {label && (
            <label className="text-sm font-medium text-textPrimary">
              {label}
            </label>
          )}
          {description && (
            <p className="text-xs text-textSecondary">{description}</p>
          )}
        </div>
      )}
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          "data-[state=checked]:bg-primary",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        {...props}
      />
    </div>
  );
};

export default JSwitch;