import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";

const StatCard = ({ 
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  className,
  ...props 
}) => {
  const changeColors = {
    positive: "text-emerald-400",
    negative: "text-red-400",
    neutral: "text-textSecondary",
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className={cn(
        "bg-surface border border-borderSubtle rounded-xl p-4 md:p-5 transition-all duration-300",
        "hover:border-primary/20 hover:shadow-soft",
        className
      )}
      {...props}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1 md:space-y-2 min-w-0 flex-1">
          <p className="text-xs md:text-sm text-textSecondary truncate">{title}</p>
          <p className="text-lg md:text-2xl font-semibold text-textPrimary tracking-tight truncate">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="p-2 md:p-2.5 bg-primary/10 rounded-lg flex-shrink-0">
            <Icon className="h-4 w-4 md:h-5 md:w-5 text-primary" />
          </div>
        )}
      </div>
      
      {change !== undefined && (
        <div className={cn("flex items-center gap-1 mt-2 md:mt-3 text-xs md:text-sm", changeColors[changeType])}>
          {changeType === "positive" && <TrendingUp className="h-4 w-4" />}
          {changeType === "negative" && <TrendingDown className="h-4 w-4" />}
          <span>{change}</span>
        </div>
      )}
    </motion.div>
  );
};

export default StatCard;