import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, Send, Sparkles, Bot, User, Loader2, 
  Lightbulb, Code, Map, FileText
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";

const suggestedQuestions = [
  { icon: Code, text: "O que mudou na última versão?", category: "changelog" },
  { icon: Map, text: "Quais são as próximas features?", category: "roadmap" },
  { icon: FileText, text: "Como usar o sistema de airdrops?", category: "tutorial" },
  { icon: Lightbulb, text: "Explique a arquitetura do sistema", category: "technical" },
];

const CopilotAssistant = ({ open, onClose, context }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSend = async (customQuery) => {
    const userQuery = customQuery || query;
    if (!userQuery.trim()) return;

    const userMessage = { role: 'user', content: userQuery };
    setMessages(prev => [...prev, userMessage]);
    setQuery('');
    setLoading(true);

    try {
      // Build context summary
      const contextSummary = `
        Contexto do sistema Jestfly:
        - ${context.roadmapItems?.length || 0} items no roadmap
        - ${context.changelogEntries?.length || 0} entradas no changelog
        - Aba atual: ${context.activeTab}
        
        Itens recentes do roadmap:
        ${context.roadmapItems?.slice(0, 5).map(i => `- ${i.title} (${i.status})`).join('\n') || 'Nenhum'}
        
        Changelog recente:
        ${context.changelogEntries?.slice(0, 3).map(e => `- v${e.version || '?'}: ${e.title}`).join('\n') || 'Nenhum'}
      `;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é o Copilot do sistema Jestfly, um assistente técnico e amigável.
        
${contextSummary}

Pergunta do usuário: ${userQuery}

Responda de forma clara, técnica mas acessível. Use emojis para deixar mais amigável.
Se a pergunta for sobre o changelog ou roadmap, use os dados do contexto.
Se não souber, diga que não tem essa informação disponível.`,
        response_json_schema: {
          type: "object",
          properties: {
            response: { type: "string" },
            suggestions: { 
              type: "array", 
              items: { type: "string" },
              description: "2-3 perguntas de follow-up sugeridas"
            }
          }
        }
      });

      const assistantMessage = { 
        role: 'assistant', 
        content: response.response,
        suggestions: response.suggestions
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: '❌ Desculpe, ocorreu um erro ao processar sua pergunta. Tente novamente.',
        error: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    handleSend(suggestion);
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="w-full max-w-2xl bg-background border border-borderSubtle rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-purple-600 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <Bot className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-white">Jestfly Copilot</h2>
                <p className="text-sm text-white/70">Assistente inteligente do sistema</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-white" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="h-[400px] overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <Sparkles className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-medium text-textPrimary mb-2">
                  Como posso ajudar?
                </h3>
                <p className="text-textSecondary text-sm mb-6">
                  Pergunte sobre o changelog, roadmap, funcionalidades ou arquitetura do sistema.
                </p>
                
                {/* Suggested Questions */}
                <div className="grid gap-2">
                  {suggestedQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(q.text)}
                      className="flex items-center gap-3 p-3 bg-surface border border-borderSubtle rounded-lg hover:border-primary/30 transition-all text-left"
                    >
                      <q.icon className="h-5 w-5 text-primary flex-shrink-0" />
                      <span className="text-sm text-textPrimary">{q.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex gap-3",
                    msg.role === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[80%] rounded-xl p-3",
                      msg.role === 'user' 
                        ? "bg-primary text-white" 
                        : msg.error 
                          ? "bg-red-500/10 border border-red-500/20 text-red-300"
                          : "bg-surface border border-borderSubtle text-textPrimary"
                    )}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    
                    {/* Follow-up Suggestions */}
                    {msg.suggestions?.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-borderSubtle space-y-2">
                        <p className="text-xs text-textSecondary">Perguntas relacionadas:</p>
                        {msg.suggestions.map((s, i) => (
                          <button
                            key={i}
                            onClick={() => handleSuggestionClick(s)}
                            className="block w-full text-left text-xs p-2 bg-surface/50 rounded-lg hover:bg-surface transition-colors text-primary"
                          >
                            → {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                      <User className="h-4 w-4 text-white" />
                    </div>
                  )}
                </div>
              ))
            )}
            
            {loading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary" />
                </div>
                <div className="bg-surface border border-borderSubtle rounded-xl p-3">
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-borderSubtle bg-surface">
            <div className="flex gap-3">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !loading && handleSend()}
                placeholder="Digite sua pergunta..."
                className="flex-1 bg-background border border-borderSubtle rounded-lg px-4 py-2 text-textPrimary placeholder:text-textSecondary focus:outline-none focus:border-primary"
                disabled={loading}
              />
              <JButton 
                onClick={() => handleSend()} 
                disabled={loading || !query.trim()}
              >
                <Send className="h-4 w-4" />
              </JButton>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CopilotAssistant;