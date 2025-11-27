import React from 'react';
import { cn } from "@/lib/utils";
import { Eye, Home, Music, Users, Shield } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

const viewModes = [
  { id: "admin", label: "Admin View", icon: Shield, description: "Painel administrativo" },
  { id: "artist", label: "Artist View", icon: Music, description: "Simular visão do artista" },
  { id: "fan", label: "Fan View", icon: Users, description: "Simular visão do fan" },
];

const ViewModeSelector = ({ currentMode, onModeChange }) => {
  const current = viewModes.find(m => m.id === currentMode) || viewModes[0];
  const Icon = current.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors",
          "bg-primary/10 hover:bg-primary/20 border border-primary/20"
        )}>
          <Eye className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium text-primary">{current.label}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-surface border-borderSubtle">
        <DropdownMenuLabel className="text-textSecondary text-xs">
          Simular Visão
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-borderSubtle" />
        {viewModes.map((mode) => {
          const ModeIcon = mode.icon;
          return (
            <DropdownMenuItem
              key={mode.id}
              onClick={() => onModeChange(mode.id)}
              className={cn(
                "flex items-center gap-3 cursor-pointer",
                currentMode === mode.id && "bg-primary/10"
              )}
            >
              <ModeIcon className={cn(
                "h-4 w-4",
                currentMode === mode.id ? "text-primary" : "text-textSecondary"
              )} />
              <div>
                <p className={cn(
                  "text-sm font-medium",
                  currentMode === mode.id ? "text-primary" : "text-textPrimary"
                )}>
                  {mode.label}
                </p>
                <p className="text-xs text-textSecondary">{mode.description}</p>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ViewModeSelector;