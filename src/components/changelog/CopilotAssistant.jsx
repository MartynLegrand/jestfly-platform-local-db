import React, { useState, useEffect } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  HelpCircle, X, MessageCircle, Send, Loader2, 
  Lightbulb, Sparkles, ChevronUp
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

// Tooltip wrapper component
export const CopilotTooltip = ({ children, content, enabled = true }) => {
  if (!enabled || !content) return children;

  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <div className="relative inline-flex">
            {children}
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
              <HelpCircle className="h-3 w-3 text-white" />
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[300px] bg-surface border-borderSubtle">
          <p className="text-sm">{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Floating help button
export const CopilotHelpButton = ({ onClick, position = "bottom-right" }) => {
  const positions = {
    "bottom-right": "bottom-24 right-6",
    "bottom-left": "bottom-24 left-6",
    "top-right": "top-6 right-6",
  };

  return (
    <motion.button
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className={cn(
        "fixed z-50 p-4 rounded-full bg-primary shadow-lg shadow-primary/30",
        "hover:bg-primary/90 transition-colors",
        positions[position]
      )}
    >
      <MessageCircle className="h-6 w-6 text-white" />
    </motion.button>
  );
};

// Ask Copilot Modal
export const AskCopilotModal = ({ open, onOpenChange, context = "" }) => {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const handleAsk = async () => {
    if (!question.trim()) return;
    
    setLoading(true);
    setHistory(prev => [...prev, { role: 'user', content: question }]);

    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é o Copilot da plataforma Jestfly. Responda de forma clara e útil.

Contexto: ${context}

Pergunta do usuário: ${question}

Responda de forma amigável, técnica quando necessário, e sempre incentive o usuário a explorar mais a plataforma.`,
      });
      
      setHistory(prev => [...prev, { role: 'assistant', content: result }]);
      setResponse(result);
    } catch (err) {
      toast.error("Erro ao consultar o Copilot");
      setHistory(prev => [...prev, { role: 'assistant', content: "Desculpe, houve um erro. Tente novamente." }]);
    }
    
    setQuestion("");
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-textPrimary">
            <Sparkles className="h-5 w-5 text-primary" />
            Ask Copilot
          </DialogTitle>
          <DialogDescription className="text-textSecondary">
            Pergunte qualquer coisa sobre o sistema, changelog ou roadmap.
          </DialogDescription>
        </DialogHeader>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto space-y-3 py-4 min-h-[200px] max-h-[400px]">
          {history.length === 0 ? (
            <div className="text-center py-8">
              <Lightbulb className="h-12 w-12 mx-auto mb-3 text-textSecondary opacity-50" />
              <p className="text-textSecondary">
                O que você gostaria de saber?
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-4">
                {["O que é JestCoin?", "Como criar NFTs?", "Qual o roadmap?"].map(q => (
                  <button
                    key={q}
                    onClick={() => setQuestion(q)}
                    className="px-3 py-1.5 text-sm rounded-full bg-backgroundAlt text-textSecondary hover:text-textPrimary hover:bg-surface transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            history.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  "p-3 rounded-xl max-w-[85%]",
                  msg.role === 'user'
                    ? "bg-primary text-white ml-auto"
                    : "bg-backgroundAlt text-textPrimary"
                )}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
            ))
          )}
          {loading && (
            <div className="flex items-center gap-2 text-textSecondary">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Pensando...</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="flex gap-2 pt-4 border-t border-borderSubtle">
          <Textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Digite sua pergunta..."
            className="flex-1 min-h-[60px] max-h-[120px]"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleAsk();
              }
            }}
          />
          <JButton 
            onClick={handleAsk} 
            disabled={loading || !question.trim()}
            className="self-end"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </JButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Main Copilot Control Panel
export default function CopilotAssistant({ enabled, onToggle, config }) {
  const [showAskModal, setShowAskModal] = useState(false);
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <>
        <CopilotHelpButton onClick={() => setMinimized(false)} />
        <AskCopilotModal open={showAskModal} onOpenChange={setShowAskModal} />
      </>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed bottom-24 right-6 z-50"
      >
        <JCard className="w-72 p-4 shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="font-semibold text-textPrimary">Copilot</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setMinimized(true)}
                className="p-1 hover:bg-surface rounded transition-colors"
              >
                <ChevronUp className="h-4 w-4 text-textSecondary" />
              </button>
            </div>
          </div>

          {/* Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt mb-4">
            <div>
              <p className="text-sm font-medium text-textPrimary">Assistente</p>
              <p className="text-xs text-textSecondary">
                {enabled ? "Tooltips ativos" : "Desativado"}
              </p>
            </div>
            <Switch checked={enabled} onCheckedChange={onToggle} />
          </div>

          {/* Status */}
          {enabled && (
            <p className="text-xs text-textSecondary mb-4">
              {config?.welcome_message || "Clique em qualquer ? para obter ajuda."}
            </p>
          )}

          {/* Ask Button */}
          <JButton 
            className="w-full" 
            onClick={() => setShowAskModal(true)}
            glow
          >
            <MessageCircle className="h-4 w-4 mr-2" />
            Ask Copilot
          </JButton>
        </JCard>
      </motion.div>

      <AskCopilotModal open={showAskModal} onOpenChange={setShowAskModal} />
    </>
  );
}