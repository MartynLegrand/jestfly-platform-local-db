import React, { useState } from 'react';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import JButton from "@/components/ui/JButton";
import { Sparkles, Send, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function CopilotDialogV2({ open, onOpenChange }) {
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState("both");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");

  const handleSend = async () => {
    if (!question.trim()) {
      toast.error("Digite uma pergunta");
      return;
    }

    setLoading(true);
    setResponse("");

    try {
      const contextPrompt = context === 'changelog' 
        ? "Responda sobre o Changelog do sistema (mudanças, versões, releases)."
        : context === 'roadmap'
        ? "Responda sobre o Roadmap do sistema (planejamento, features futuras, status)."
        : "Responda sobre o Changelog e Roadmap do sistema.";

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `${contextPrompt}\n\nPergunta do usuário: ${question}`,
        add_context_from_internet: false,
      });

      setResponse(result);
    } catch (error) {
      toast.error("Erro ao consultar o Copilot");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setQuestion("");
    setResponse("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg bg-surface border-borderSubtle">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-textPrimary">
            <Sparkles className="h-5 w-5 text-primary" />
            Ask Copilot
          </DialogTitle>
          <DialogDescription className="text-textSecondary">
            Faça uma pergunta sobre o Changelog ou o Roadmap. A resposta será gerada pelo AI.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Context Selector */}
          <div>
            <label className="text-xs font-medium text-textSecondary mb-1.5 block">
              Contexto
            </label>
            <Select value={context} onValueChange={setContext}>
              <SelectTrigger className="bg-backgroundAlt">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="changelog">Changelog</SelectItem>
                <SelectItem value="roadmap">Roadmap</SelectItem>
                <SelectItem value="both">Ambos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Question Input */}
          <div>
            <label className="text-xs font-medium text-textSecondary mb-1.5 block">
              Sua pergunta
            </label>
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex.: Quais foram as mudanças de banco da versão 0.1.0?"
              className="min-h-[100px] bg-backgroundAlt"
            />
            <p className="text-[0.65rem] text-textSecondary mt-1.5">
              Dica: cite a versão, feature ou rota (ex.: <code className="bg-surface px-1 rounded">/admin/changelog</code>).
            </p>
          </div>

          {/* Response */}
          {response && (
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
              <p className="text-xs font-medium text-primary mb-2 flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Resposta do Copilot
              </p>
              <p className="text-sm text-textPrimary whitespace-pre-wrap">{response}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <JButton
            variant="outline"
            onClick={handleClose}
          >
            Fechar
          </JButton>
          <JButton
            onClick={handleSend}
            disabled={loading || !question.trim()}
            className="gap-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Enviar
          </JButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}