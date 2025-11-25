import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const JAvatar = ({ 
  className, 
  src,
  fallback,
  size = "default",
  status,
  ...props 
}) => {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    default: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
    xl: "h-16 w-16 text-lg",
  };

  const statusColors = {
    online: "bg-emerald-500",
    offline: "bg-gray-500",
    busy: "bg-red-500",
    away: "bg-amber-500",
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <div className="relative inline-block">
      <Avatar
        className={cn(
          "border-2 border-borderSubtle bg-surface",
          sizes[size],
          className
        )}
        {...props}
      >
        <AvatarImage src={src} className="object-cover" />
        <AvatarFallback className="bg-primary/20 text-primary font-medium">
          {getInitials(fallback)}
        </AvatarFallback>
      </Avatar>
      {status && (
        <span 
          className={cn(
            "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background",
            statusColors[status]
          )} 
        />
      )}
    </div>
  );
};

export default JAvatar;