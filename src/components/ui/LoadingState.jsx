import React from 'react';
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

/**
 * Consistent loading states across the app
 */

// Full page loading
export const PageLoading = ({ message = "Loading..." }) => (
  <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
    <p className="text-sm text-textSecondary">{message}</p>
  </div>
);

// Card skeleton
export const CardSkeleton = ({ className }) => (
  <div className={cn("bg-surface border border-borderSubtle rounded-xl p-6 animate-pulse", className)}>
    <div className="h-4 bg-surfaceAlt rounded w-3/4 mb-4" />
    <div className="h-3 bg-surfaceAlt rounded w-1/2 mb-2" />
    <div className="h-3 bg-surfaceAlt rounded w-2/3" />
  </div>
);

// Stat card skeleton
export const StatCardSkeleton = () => (
  <div className="bg-surface border border-borderSubtle rounded-xl p-6 animate-pulse">
    <div className="flex items-center justify-between mb-4">
      <div className="h-3 bg-surfaceAlt rounded w-20" />
      <div className="h-8 w-8 bg-surfaceAlt rounded-lg" />
    </div>
    <div className="h-8 bg-surfaceAlt rounded w-24 mb-2" />
    <div className="h-3 bg-surfaceAlt rounded w-16" />
  </div>
);

// Table row skeleton
export const TableRowSkeleton = ({ cols = 4 }) => (
  <div className="flex items-center gap-4 p-4 border-b border-borderSubtle animate-pulse">
    {Array.from({ length: cols }).map((_, i) => (
      <div key={i} className="h-4 bg-surfaceAlt rounded flex-1" />
    ))}
  </div>
);

// Grid skeleton
export const GridSkeleton = ({ count = 6, cols = 3 }) => (
  <div className={cn(`grid gap-4`, `md:grid-cols-${cols}`)}>
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

// Image skeleton
export const ImageSkeleton = ({ className, aspectRatio = "square" }) => {
  const aspectClasses = {
    square: "aspect-square",
    video: "aspect-video",
    portrait: "aspect-[3/4]",
  };
  return (
    <div className={cn(
      "bg-surfaceAlt rounded-lg animate-pulse",
      aspectClasses[aspectRatio],
      className
    )} />
  );
};

// Inline loading spinner
export const InlineLoader = ({ size = "sm", className }) => {
  const sizes = {
    xs: "h-3 w-3",
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };
  return <Loader2 className={cn("animate-spin text-primary", sizes[size], className)} />;
};

// Shimmer effect component
export const Shimmer = ({ className }) => (
  <motion.div
    className={cn("bg-gradient-to-r from-surfaceAlt via-surface to-surfaceAlt bg-[length:200%_100%]", className)}
    animate={{ backgroundPosition: ["200% 0", "-200% 0"] }}
    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
  />
);

export default PageLoading;