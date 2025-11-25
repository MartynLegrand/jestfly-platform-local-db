import React from 'react';
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import JButton from "./JButton";

const JDialog = ({ 
  open, 
  onOpenChange, 
  trigger,
  title,
  description,
  children,
  footer,
  size = "default",
  className,
  ...props 
}) => {
  const sizes = {
    sm: "max-w-sm",
    default: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
    full: "max-w-[90vw]",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} {...props}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent 
        className={cn(
          "bg-surface border-borderSubtle text-textPrimary",
          sizes[size],
          className
        )}
      >
        {title && (
          <DialogHeader>
            <DialogTitle className="text-textPrimary">{title}</DialogTitle>
            {description && (
              <DialogDescription className="text-textSecondary">
                {description}
              </DialogDescription>
            )}
          </DialogHeader>
        )}
        <div className="py-4">{children}</div>
        {footer && (
          <DialogFooter className="gap-2">
            {footer}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export const JDialogClose = DialogClose;

export default JDialog;