import React from 'react';
import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";
import JButton from "./JButton";

const EmptyState = ({ 
  icon: Icon = Inbox,
  title = "No data yet",
  description = "Get started by creating your first item.",
  action,
  actionLabel = "Create",
  className,
  ...props 
}) => {
  return (
    <div 
      className={cn(
        "flex flex-col items-center justify-center py-16 px-4 text-center",
        className
      )}
      {...props}
    >
      <div className="p-4 bg-primary/10 rounded-2xl mb-4">
        <Icon className="h-8 w-8 text-primary" />
      </div>
      <h3 className="text-lg font-semibold text-textPrimary mb-2">{title}</h3>
      <p className="text-sm text-textSecondary max-w-sm mb-6">{description}</p>
      {action && (
        <JButton onClick={action} glow>
          {actionLabel}
        </JButton>
      )}
    </div>
  );
};

export default EmptyState;