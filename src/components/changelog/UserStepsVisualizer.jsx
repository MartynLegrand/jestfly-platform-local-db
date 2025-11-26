import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { HelpCircle, ChevronRight, MousePointer2 } from "lucide-react";
import { 
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";

const REGION_LABELS = {
  HEADER: "Header",
  SIDEBAR: "Sidebar",
  MAIN: "Main Content",
  MODAL: "Modal/Dialog",
};

function UISimulation({ step, assistantOn }) {
  return (
    <motion.div
      key={step.index}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="relative overflow-hidden rounded-xl border border-borderSubtle bg-backgroundAlt p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-[0.7rem] font-medium text-textSecondary">
          UI Simulation – {REGION_LABELS[step.region] || step.region}
        </p>
        {assistantOn && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="p-1 rounded-full bg-primary/10 text-primary">
                <HelpCircle className="h-3 w-3" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs text-xs">
                Esta área simula a interface em cada passo do tutorial.
              </p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="grid h-44 grid-rows-[auto,1fr] gap-2 text-[0.7rem]">
        {/* Simulated Header */}
        <div
          className={cn(
            "flex items-center justify-between rounded-lg border px-3 py-2 transition-all",
            step.region === "HEADER" 
              ? "border-primary bg-primary/5 shadow-sm" 
              : "border-borderSubtle bg-surface"
          )}
        >
          <span className="font-medium text-textPrimary">Admin Header</span>
          <div className="flex items-center gap-1">
            <span className="rounded-full bg-backgroundAlt px-2 py-0.5 text-[0.6rem] text-textSecondary">
              Changelog
            </span>
            <span className="rounded-full bg-backgroundAlt px-2 py-0.5 text-[0.6rem] text-textSecondary">
              Roadmap
            </span>
          </div>
        </div>

        <div className="grid grid-cols-[0.5fr,1.5fr] gap-2">
          {/* Simulated Sidebar */}
          <div
            className={cn(
              "flex flex-col gap-2 rounded-lg border p-2 transition-all",
              step.region === "SIDEBAR" 
                ? "border-primary bg-primary/5 shadow-sm" 
                : "border-borderSubtle bg-surface"
            )}
          >
            <span className="text-[0.65rem] font-medium text-textSecondary">Sidebar</span>
            <div className="space-y-1.5">
              <div className="h-3 w-16 rounded bg-backgroundAlt" />
              <div className="h-3 w-20 rounded bg-backgroundAlt" />
              <div className="h-3 w-14 rounded bg-backgroundAlt" />
            </div>
          </div>

          {/* Simulated Main / Modal */}
          <div className="relative rounded-lg border border-borderSubtle bg-surface p-2">
            <span className="text-[0.65rem] font-medium text-textSecondary">Main Content</span>
            <div
              className={cn(
                "mt-2 h-20 rounded-lg border border-dashed p-2 transition-all",
                step.region === "MAIN" 
                  ? "border-primary bg-primary/5" 
                  : "border-borderSubtle bg-backgroundAlt"
              )}
            >
              <p className="font-medium text-textPrimary text-[0.65rem]">Changelog cards</p>
              <p className="text-[0.6rem] text-textSecondary mt-1">
                Área principal onde o conteúdo aparece.
              </p>
            </div>

            {/* Modal overlay */}
            {step.region === "MODAL" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-3 z-10 flex flex-col rounded-lg border border-primary bg-surface p-3 shadow-lg"
              >
                <p className="text-[0.65rem] font-medium text-textPrimary">Modal</p>
                <p className="text-[0.6rem] text-textSecondary mt-1">
                  Dialog aberto para esta ação.
                </p>
              </motion.div>
            )}

            {/* Action button */}
            {step.primaryActionLabel && (
              <Button
                size="sm"
                className="mt-2 h-7 text-[0.65rem] gap-1"
              >
                <MousePointer2 className="h-3 w-3" />
                {step.primaryActionLabel}
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function UserStepsVisualizer({ steps = [], assistantOn }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = steps[activeIndex];

  if (steps.length === 0) {
    return (
      <p className="text-sm text-textSecondary italic">
        Nenhum passo de tutorial disponível.
      </p>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[1fr,1.5fr]">
      {/* Steps List */}
      <div className="space-y-2">
        {steps.map((step, idx) => (
          <button
            key={step.index || idx}
            onClick={() => setActiveIndex(idx)}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all",
              activeIndex === idx
                ? "border-primary/50 bg-primary/5 shadow-sm"
                : "border-borderSubtle bg-surface hover:bg-backgroundAlt hover:border-primary/20"
            )}
          >
            <span className={cn(
              "mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
              activeIndex === idx
                ? "bg-primary text-white"
                : "bg-backgroundAlt text-textSecondary"
            )}>
              {step.index || idx + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-textPrimary">{step.title}</p>
              <p className="text-xs text-textSecondary mt-0.5 line-clamp-2">
                {step.description}
              </p>
            </div>
            <ChevronRight className={cn(
              "h-4 w-4 mt-1 transition-colors",
              activeIndex === idx ? "text-primary" : "text-textSecondary"
            )} />
          </button>
        ))}
      </div>

      {/* UI Simulation */}
      {activeStep && (
        <UISimulation step={activeStep} assistantOn={assistantOn} />
      )}
    </div>
  );
}