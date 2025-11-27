import React from 'react';
import { cn } from "@/lib/utils";

/**
 * ResponsiveGrid - Responsive grid that works on mobile to desktop
 */
const ResponsiveGrid = ({
  children,
  cols = { default: 1, sm: 2, md: 2, lg: 3, xl: 4 },
  gap = 4,
  className,
}) => {
  const colClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
    6: 'grid-cols-6',
  };

  return (
    <div
      className={cn(
        "grid",
        `gap-${gap}`,
        colClasses[cols.default] || 'grid-cols-1',
        cols.sm && `sm:${colClasses[cols.sm]}`,
        cols.md && `md:${colClasses[cols.md]}`,
        cols.lg && `lg:${colClasses[cols.lg]}`,
        cols.xl && `xl:${colClasses[cols.xl]}`,
        className
      )}
    >
      {children}
    </div>
  );
};

export default ResponsiveGrid;