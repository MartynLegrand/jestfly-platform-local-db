import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, ChevronRight, ChevronDown, MousePointer, 
  CheckCircle2, Lightbulb, Play, HelpCircle, Sparkles
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import JButton from "@/components/ui/JButton";
import { SlideUp } from "@/components/ui/FadeIn";
import { cn } from "@/lib/utils";
import moment from 'moment';

const StepCard = ({ step, index, isLast, assistantOn }) => {
  const [completed, setCompleted] = useState(false);

  return (
    <div className="relative">
      {/* Connector Line */}
      {!isLast && (
        <div className="absolute left-6 top-14 w-0.5 h-full bg-borderSubtle" />
      )}
      
      <div className={cn(
        "relative bg-surface rounded-xl p-4 border transition-all",
        completed ? "border-emerald-500/30 bg-emerald-500/5" : "border-borderSubtle"
      )}>
        {/* Step Number */}
        <div className={cn(
          "absolute -left-3 top-4 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
          completed ? "bg-emerald-500 text-white" : "bg-primary text-white"
        )}>
          {completed ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
        </div>

        <div className="ml-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-textPrimary">{step.title}</h4>
            {assistantOn && (
              <div className="relative group">
                <HelpCircle className="h-4 w-4 text-primary cursor-help" />
                <div className="absolute right-0 top-full mt-2 w-48 p-2 bg-surface border border-borderSubtle rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                  <p className="text-xs text-textSecondary">
                    Passo {index + 1} do tutorial
                  </p>
                </div>
              </div>
            )}
          </div>
          
          <p className="text-sm text-textSecondary mb-3">{step.description}</p>

          {/* Action Button Simulation */}
          {step.action && (
            <div className="flex items-center gap-2 mb-3">
              <MousePointer className="h-4 w-4 text-primary" />
              <span className="text-sm text-primary font-medium">{step.action}</span>
            </div>
          )}

          {/* UI Element Reference */}
          {step.ui_element && (
            <div className="bg-surfaceAlt rounded-lg p-3 mb-3 border border-borderSubtle">
              <div className="flex items-center gap-2 text-xs text-textSecondary mb-1">
                <Sparkles className="h-3 w-3" />
                Elemento da Interface
              </div>
              <p className="text-sm text-textPrimary">{step.ui_element}</p>
            </div>
          )}

          {/* Expected Result */}
          {step.expected_result && (
            <div className="bg-emerald-500/10 rounded-lg p-3 border border-emerald-500/20">
              <div className="flex items-center gap-2 text-xs text-emerald-400 mb-1">
                <CheckCircle2 className="h-3 w-3" />
                Resultado Esperado
              </div>
              <p className="text-sm text-emerald-300">{step.expected_result}</p>
            </div>
          )}

          {/* Complete Step Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setCompleted(!completed)}
            className={cn(
              "mt-3 w-full py-2 rounded-lg text-sm font-medium transition-all",
              completed 
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20"
            )}
          >
            {completed ? "✓ Passo Concluído" : "Marcar como Concluído"}
          </motion.button>
        </div>
      </div>
    </div>
  );
};

const TutorialEntry = ({ entry, assistantOn }) => {
  const [expanded, setExpanded] = useState(false);
  const steps = entry.user_content?.steps || [];
  const tips = entry.user_content?.tips || [];

  return (
    <JCard className="overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-start gap-4 text-left hover:bg-surface/50 transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Play className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <JBadge variant="info" size="sm">Tutorial</JBadge>
            {entry.version && <JBadge variant="success" size="sm">v{entry.version}</JBadge>}
          </div>
          <h3 className="font-semibold text-textPrimary">{entry.title}</h3>
          {entry.description && (
            <p className="text-sm text-textSecondary mt-1 line-clamp-2">
              {entry.description}
            </p>
          )}
          <div className="flex items-center gap-4 mt-2 text-xs text-textSecondary">
            <span>{steps.length} passos</span>
            {tips.length > 0 && <span>{tips.length} dicas</span>}
          </div>
        </div>
        {expanded ? (
          <ChevronDown className="h-5 w-5 text-textSecondary flex-shrink-0" />
        ) : (
          <ChevronRight className="h-5 w-5 text-textSecondary flex-shrink-0" />
        )}
      </button>

      {/* Expanded Steps */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 border-t border-borderSubtle pt-4">
              {/* Steps */}
              <div className="space-y-4 pl-4">
                {steps.map((step, idx) => (
                  <StepCard 
                    key={idx}
                    step={step}
                    index={idx}
                    isLast={idx === steps.length - 1}
                    assistantOn={assistantOn}
                  />
                ))}
              </div>

              {/* Tips */}
              {tips.length > 0 && (
                <div className="mt-6 bg-amber-500/10 rounded-xl p-4 border border-amber-500/20">
                  <h4 className="flex items-center gap-2 font-medium text-amber-400 mb-3">
                    <Lightbulb className="h-5 w-5" />
                    Dicas Úteis
                  </h4>
                  <ul className="space-y-2">
                    {tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-amber-200">
                        <span className="text-amber-400">💡</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </JCard>
  );
};

const ChangelogUserSection = ({ entries, assistantOn }) => {
  // Filter entries that have user content
  const entriesWithTutorials = entries.filter(e => e.user_content?.steps?.length > 0);

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-xl p-6 border border-emerald-500/20">
        <div className="flex items-center gap-3 mb-2">
          <Users className="h-6 w-6 text-emerald-400" />
          <h2 className="text-xl font-bold text-textPrimary">Tutoriais de Uso</h2>
          {assistantOn && (
            <div className="relative group">
              <HelpCircle className="h-5 w-5 text-emerald-400 cursor-help" />
              <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-surface border border-borderSubtle rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                <p className="text-xs text-textSecondary">
                  Esta seção contém tutoriais passo a passo para usar cada funcionalidade 
                  do sistema. Siga os passos e marque-os como concluídos!
                </p>
              </div>
            </div>
          )}
        </div>
        <p className="text-textSecondary">
          Aprenda a usar cada funcionalidade com tutoriais interativos passo a passo. 
          Simples, didático e visual!
        </p>
      </div>

      {/* How to Use This Section */}
      <JCard hover={false} className="p-4 bg-surface/50">
        <h3 className="font-medium text-textPrimary mb-2">📚 Como usar esta seção:</h3>
        <ul className="space-y-1 text-sm text-textSecondary">
          <li>1️⃣ Clique em um tutorial para expandi-lo</li>
          <li>2️⃣ Siga cada passo na ordem indicada</li>
          <li>3️⃣ Marque os passos como "Concluído" conforme avança</li>
          <li>4️⃣ Leia as dicas úteis no final de cada tutorial</li>
        </ul>
      </JCard>

      {/* Tutorial Entries */}
      <div className="space-y-4">
        {entriesWithTutorials.map((entry, idx) => (
          <SlideUp key={entry.id} delay={idx * 0.03}>
            <TutorialEntry entry={entry} assistantOn={assistantOn} />
          </SlideUp>
        ))}
      </div>

      {entriesWithTutorials.length === 0 && (
        <JCard hover={false} className="p-12 text-center">
          <Users className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-textPrimary mb-2">Nenhum tutorial disponível</h3>
          <p className="text-textSecondary">
            Os tutoriais de uso aparecerão aqui conforme as funcionalidades forem documentadas.
          </p>
        </JCard>
      )}
    </div>
  );
};

export default ChangelogUserSection;