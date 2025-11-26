import React from 'react';
import { cn } from "@/lib/utils";
import { Code2, User, Layers } from "lucide-react";
import { VIEW_MODES } from "./types";

export default function ViewModeToggle({ viewMode, onChange }) {
  const options = [
    { value: VIEW_MODES.DEV, label: "DEV", icon: Code2 },
    { value: VIEW_MODES.USER, label: "USER", icon: User },
    { value: VIEW_MODES.BOTH, label: "Both", icon: Layers },
  ];

  return (
    <div className="inline-flex rounded-full bg-surface border border-borderSubtle p-1">
      {options.map((opt) => {
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all text-xs font-medium",
              viewMode === opt.value
                ? "bg-primary text-white shadow-sm"
                : "text-textSecondary hover:text-textPrimary hover:bg-backgroundAlt"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}