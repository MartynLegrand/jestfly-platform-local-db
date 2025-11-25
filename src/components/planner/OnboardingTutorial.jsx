import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Lightbulb, ChevronRight, ChevronLeft, X, Sparkles, 
  MousePointer, Layers, Play, Keyboard, Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TUTORIAL_STEPS = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao Planner!',
    description: 'O Planner é seu construtor visual de fluxos. Crie automações, geração de conteúdo, distribuição de NFTs e muito mais.',
    icon: Sparkles,
    position: 'center',
    tip: 'Este tutorial vai te guiar pelos recursos principais.'
  },
  {
    id: 'sidebar',
    title: 'Sidebar de Nós',
    description: 'Aqui você encontra todos os tipos de nós disponíveis organizados por categoria. Arraste um nó para o canvas para adicioná-lo.',
    icon: Layers,
    position: 'left',
    highlight: 'sidebar',
    tip: 'Use a busca para encontrar nós rapidamente.'
  },
  {
    id: 'canvas',
    title: 'Canvas Principal',
    description: 'Esta é sua área de trabalho. Arraste nós da sidebar, mova-os livremente e conecte-os para criar fluxos.',
    icon: MousePointer,
    position: 'center',
    highlight: 'canvas',
    tip: 'Use scroll + Ctrl para zoom. Segure espaço para mover o canvas.'
  },
  {
    id: 'connect',
    title: 'Conectando Nós',
    description: 'Clique na bolinha de saída (direita) de um nó e arraste até a entrada (esquerda) de outro para conectá-los.',
    icon: Layers,
    position: 'center',
    tip: 'As conexões definem o fluxo de dados entre os nós.'
  },
  {
    id: 'editor',
    title: 'Editando Nós',
    description: 'Clique em qualquer nó para abrir o editor à direita. Configure campos, prompts, condições e mais.',
    icon: Lightbulb,
    position: 'right',
    highlight: 'editor',
    tip: 'Cada tipo de nó tem campos específicos para configurar.'
  },
  {
    id: 'execute',
    title: 'Executar Fluxo',
    description: 'Quando seu fluxo estiver pronto, clique em "Executar" na toolbar. Você verá o progresso em tempo real.',
    icon: Play,
    position: 'top',
    highlight: 'toolbar',
    tip: 'Use Ctrl+Enter para executar rapidamente.'
  },
  {
    id: 'shortcuts',
    title: 'Atalhos do Teclado',
    description: 'Pressione ? a qualquer momento para ver todos os atalhos disponíveis. Eles tornam seu trabalho muito mais rápido!',
    icon: Keyboard,
    position: 'center',
    tip: 'V = Seleção, H = Mão, Ctrl+S = Salvar, Ctrl+Z = Desfazer'
  },
  {
    id: 'done',
    title: 'Você está pronto!',
    description: 'Agora você conhece os recursos básicos do Planner. Experimente criar seu primeiro fluxo!',
    icon: Check,
    position: 'center',
    tip: 'Use Templates para começar com fluxos pré-prontos.'
  }
];

export default function OnboardingTutorial({ isOpen, onClose, onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const step = TUTORIAL_STEPS[currentStep];
  const progress = ((currentStep + 1) / TUTORIAL_STEPS.length) * 100;

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem('planner-tutorial-completed', 'true');
    onComplete?.();
    onClose();
  };

  const handleSkip = () => {
    localStorage.setItem('planner-tutorial-completed', 'true');
    onClose();
  };

  if (!isOpen) return null;

  const Icon = step.icon;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/70 z-[100]" />
      
      {/* Highlight areas based on step */}
      {step.highlight === 'sidebar' && (
        <div className="fixed left-0 top-0 w-72 h-full border-4 border-primary z-[101] pointer-events-none" />
      )}
      {step.highlight === 'toolbar' && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 w-[600px] h-14 border-4 border-primary rounded-2xl z-[101] pointer-events-none" />
      )}
      {step.highlight === 'editor' && (
        <div className="fixed right-0 top-0 w-80 h-full border-4 border-primary z-[101] pointer-events-none" />
      )}

      {/* Tutorial Modal */}
      <motion.div
        key={step.id}
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        className={cn(
          "fixed z-[102] w-[440px] bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl",
          step.position === 'center' && "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
          step.position === 'left' && "left-80 top-1/2 -translate-y-1/2",
          step.position === 'right' && "right-96 top-1/2 -translate-y-1/2",
          step.position === 'top' && "left-1/2 top-36 -translate-x-1/2"
        )}
      >
        {/* Progress bar */}
        <div className="h-1 bg-gray-800 rounded-t-2xl overflow-hidden">
          <motion.div 
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
          />
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex items-start gap-4 mb-4">
            <div className="p-3 rounded-xl bg-primary/20 border border-primary/30">
              <Icon className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">{step.title}</h2>
                <span className="text-xs text-gray-500">{currentStep + 1}/{TUTORIAL_STEPS.length}</span>
              </div>
              <p className="text-sm text-gray-400 mt-2">{step.description}</p>
            </div>
          </div>

          {/* Tip */}
          {step.tip && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <Lightbulb className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-300">{step.tip}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-800">
          <button 
            onClick={handleSkip}
            className="text-sm text-gray-500 hover:text-gray-300"
          >
            Pular tutorial
          </button>
          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button variant="outline" size="sm" onClick={handlePrev}>
                <ChevronLeft className="w-4 h-4 mr-1" />
                Anterior
              </Button>
            )}
            <Button size="sm" onClick={handleNext} className="bg-primary hover:bg-primary/90">
              {currentStep === TUTORIAL_STEPS.length - 1 ? (
                <>
                  Começar!
                  <Check className="w-4 h-4 ml-1" />
                </>
              ) : (
                <>
                  Próximo
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

// Hook to check if should show tutorial
export function useTutorial() {
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem('planner-tutorial-completed');
    if (!completed) {
      // Show after a short delay
      const timer = setTimeout(() => setShowTutorial(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const resetTutorial = () => {
    localStorage.removeItem('planner-tutorial-completed');
    setShowTutorial(true);
  };

  return { showTutorial, setShowTutorial, resetTutorial };
}