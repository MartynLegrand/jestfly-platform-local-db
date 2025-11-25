import React from 'react';
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const JSelect = ({ 
  value, 
  onValueChange, 
  options = [], 
  placeholder = "Select...",
  icon: Icon,
  className,
  disabled,
  ...props 
}) => {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger 
        className={cn(
          "bg-surface border-borderSubtle text-textPrimary",
          "focus:border-primary focus:ring-1 focus:ring-primary/30",
          "hover:border-primary/30 transition-colors",
          disabled && "opacity-50 cursor-not-allowed",
          className
        )}
        {...props}
      >
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-textSecondary" />}
          <SelectValue placeholder={placeholder} />
        </div>
      </SelectTrigger>
      <SelectContent className="bg-surface border-borderSubtle">
        {options.map((option) => (
          <SelectItem 
            key={option.value} 
            value={option.value}
            className="text-textPrimary hover:bg-surfaceAlt focus:bg-surfaceAlt"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default JSelect;