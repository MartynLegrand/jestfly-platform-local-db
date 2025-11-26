import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronRight, CheckCircle, Circle, MousePointer, 
  Lightbulb, ArrowRight, Play, RotateCcw
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import JButton from "@/components/ui/JButton";

const UIElementBadge = ({ element }) => {
  const elementTypes = {
    button: { label: "Botão", color: "bg-blue-500/10 text-blue-400" },
    card: { label: "Card", color: "bg-purple-500/10 text-purple-400" },
    modal: { label: "Modal", color: "bg-amber-500/10 text-amber-400" },
    menu: { label: "Menu", color: "bg-emerald-500/10 text-emerald-400" },
    input: { label: "Campo", color: "bg-pink-500/10 text-pink-400" },
    tab: { label: "Aba", color: "bg-cyan-500/10 text-cyan-400" },
    sidebar: { label: "Sidebar", color: "bg-indigo-500/10 text-indigo-400" },
    header: { label: "Header", color: "bg-orange-500/10 text-orange-400" },
  };

  const type = elementTypes[element?.toLowerCase()] || { label: element, color: "bg-surface text-textSecondary" };

  return (
    <span className={cn("px-2 py-0.5 rounded text-xs font-medium", type.color)}>
      {type.label}
    </span>
  );
};

const StepCard = ({ step, index, isActive, isCompleted, onActivate }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn(
        "relative p-4 rounded-xl border transition-all cursor-pointer",
        isActive 
          ? "border-primary bg-primary/5 shadow-lg shadow-primary/10" 
          : isCompleted
            ? "border-emerald-500/30 bg-emerald-500/5"
            : "border-borderSubtle bg-surface hover:border-primary/30"
      )}
      onClick={onActivate}
    >
      {/* Linha conectora */}
      {index > 0 && (
        <div className={cn(
          "absolute -top-4 left-6 w-0.5 h-4",
          isCompleted ? "bg-emerald-500" : "bg-borderSubtle"
        )} />
      )}

      <div className="flex items-start gap-4">
        {/* Step number */}
        <div className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
          isActive 
            ? "bg-primary text-white" 
            : isCompleted
              ? "bg-emerald-500 text-white"
              : "bg-surface border border-borderSubtle text-textSecondary"
        )}>
          {isCompleted ? <CheckCircle className="h-4 w-4" /> : index + 1}
        </div>

        {/* Content */}
        <div className="flex-1">
          <h4 className="font-semibold text-textPrimary mb-1">{step.title}</h4>
          <p className="text-sm text-textSecondary mb-3">{step.description}</p>

          {/* Action indicator */}
          {step.action && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-backgroundAlt mb-3">
              <MousePointer className="h-4 w-4 text-primary" />
              <span className="text-sm text-textPrimary">{step.action}</span>
            </div>
          )}

          {/* UI Element tag */}
          {step.ui_element && (
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs text-textSecondary">Elemento:</span>
              <UIElementBadge element={step.ui_element} />
            </div>
          )}

          {/* Expected result */}
          {step.expected_result && isActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20"
            >
              <div className="flex items-center gap-2 text-emerald-400 text-sm">
                <ArrowRight className="h-4 w-4" />
                <span>Resultado: {step.expected_result}</span>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default function ChangelogUserSection({ entry, showCopilotHelp }) {
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);
  const user = entry.user_content || {};
  const steps = user.steps || [];

  const handleStepClick = (index) => {
    setActiveStep(index);
    if (!completedSteps.includes(index)) {
      setCompletedSteps([...completedSteps, index]);
    }
  };

  const handleReset = () => {
    setActiveStep(0);
    setCompletedSteps([]);
  };

  const handlePlayAll = () => {
    let current = 0;
    const interval = setInterval(() => {
      if (current < steps.length) {
        setActiveStep(current);
        setCompletedSteps(prev => [...prev, current]);
        current++;
      } else {
        clearInterval(interval);
      }
    }, 1500);
  };

  if (!steps.length) {
    return (
      <div className="text-center py-12 text-textSecondary">
        <Lightbulb className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p>Nenhum tutorial disponível para esta atualização.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <JBadge variant="success">
            {completedSteps.length}/{steps.length} passos
          </JBadge>
        </div>
        <div className="flex gap-2">
          <JButton variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4 mr-1" />
            Reiniciar
          </JButton>
          <JButton variant="secondary" size="sm" onClick={handlePlayAll}>
            <Play className="h-4 w-4 mr-1" />
            Assistir
          </JButton>
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-4">
        {steps.map((step, index) => (
          <StepCard
            key={index}
            step={step}
            index={index}
            isActive={activeStep === index}
            isCompleted={completedSteps.includes(index)}
            onActivate={() => handleStepClick(index)}
          />
        ))}
      </div>

      {/* Tips */}
      {user.tips?.length > 0 && (
        <JCard className="p-4 bg-amber-500/5 border-amber-500/20">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-5 w-5 text-amber-400" />
            <h4 className="font-medium text-amber-400">Dicas</h4>
          </div>
          <ul className="space-y-2">
            {user.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-textSecondary">
                <ChevronRight className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                {tip}
              </li>
            ))}
          </ul>
        </JCard>
      )}
    </div>
  );
}