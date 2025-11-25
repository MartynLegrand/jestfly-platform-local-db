import React from 'react';
import { cn } from "@/lib/utils";
import { Award, Star } from "lucide-react";

export default function ArtistBadge({ 
  isOfficial = false, 
  size = "default",
  showLabel = true,
  className 
}) {
  const sizes = {
    small: "w-4 h-4",
    default: "w-5 h-5",
    large: "w-6 h-6"
  };

  const labelSizes = {
    small: "text-[10px]",
    default: "text-xs",
    large: "text-sm"
  };

  if (isOfficial) {
    return (
      <div className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full",
        "bg-gradient-to-r from-amber-500/20 to-yellow-500/20",
        "border border-amber-500/30",
        className
      )}>
        <Award className={cn(sizes[size], "text-amber-400")} />
        {showLabel && (
          <span className={cn(labelSizes[size], "font-medium text-amber-400")}>
            Official
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={cn(
      "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full",
      "bg-gradient-to-r from-purple-500/20 to-violet-500/20",
      "border border-purple-500/30",
      className
    )}>
      <Star className={cn(sizes[size], "text-purple-400")} />
      {showLabel && (
        <span className={cn(labelSizes[size], "font-medium text-purple-400")}>
          Artist
        </span>
      )}
    </div>
  );
}