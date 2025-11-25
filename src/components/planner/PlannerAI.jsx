import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { 
  Sparkles, Wand2, ArrowRight, Lightbulb, FileText, 
  Loader2, X, ChevronDown, ChevronUp, Plus, Copy
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { NODE_CONFIG } from './FlowNode';

// Available node types for AI generation
const NODE_TYPES = Object.keys(NODE_CONFIG);

export default function PlannerAI({ 
  nodes, 
  edges, 
  onGenerateFlow, 
  onAddSuggestedNodes,
  onClose 
}) {
  const [activeTab, setActiveTab] = useState('generate');
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState(true);

  // Generate a complete flow from description
  const handleGenerateFlow = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setResult(null);
    
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a workflow builder AI. Create a visual flow based on this description: "${prompt}"
        
Available node types: ${NODE_TYPES.join(', ')}

Generate a JSON with:
1. nodes: array of {id, type, x, y, data: {title, ...relevant fields}}
2. edges: array of {id, source, target}

Position nodes in a logical flow (left to right, top to bottom).
Start nodes at x:200, increment by 300 for each column.
y positions: start at 100, increment by 150 for rows.

Return ONLY valid JSON, no explanation.`,
        response_json_schema: {
          type: "object",
          properties: {
            nodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  type: { type: "string" },
                  x: { type: "number" },
                  y: { type: "number" },
                  data: { type: "object" }
                }
              }
            },
            edges: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  source: { type: "string" },
                  target: { type: "string" }
                }
              }
            }
          }
        }
      });

      setResult({ type: 'flow', data: response });
      toast.success('Fluxo gerado com sucesso!');
    } catch (err) {
      toast.error('Erro ao gerar fluxo');
      console.error(err);
    }
    setIsLoading(false);
  };

  // Suggest next steps based on current flow
  const handleSuggestNextSteps = async () => {
    if (nodes.length === 0) {
      toast.error('Adicione alguns nós primeiro');
      return;
    }
    setIsLoading(true);
    setResult(null);

    const flowDescription = nodes.map(n => `${n.type}: ${n.data?.title || 'Untitled'}`).join(', ');
    
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this workflow and suggest 3-5 logical next steps or improvements.

Current flow nodes: ${flowDescription}
Connections: ${edges.map(e => `${e.source} → ${e.target}`).join(', ')}

Available node types: ${NODE_TYPES.join(', ')}

For each suggestion, provide:
1. A brief description
2. The node type to add
3. Why it would improve the flow

Return as JSON array.`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  description: { type: "string" },
                  node_type: { type: "string" },
                  reason: { type: "string" },
                  connect_after: { type: "string" }
                }
              }
            }
          }
        }
      });

      setResult({ type: 'suggestions', data: response.suggestions || [] });
    } catch (err) {
      toast.error('Erro ao gerar sugestões');
    }
    setIsLoading(false);
  };

  // Generate insights/summary from complex flow
  const handleGenerateInsights = async () => {
    if (nodes.length === 0) {
      toast.error('Adicione alguns nós primeiro');
      return;
    }
    setIsLoading(true);
    setResult(null);

    const flowData = {
      nodes: nodes.map(n => ({ type: n.type, title: n.data?.title, data: n.data })),
      edges: edges.map(e => ({ source: e.source, target: e.target }))
    };
    
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this workflow and provide insights:

Flow: ${JSON.stringify(flowData, null, 2)}

Provide:
1. A summary of what this flow does (2-3 sentences)
2. Key strengths (2-3 points)
3. Potential improvements (2-3 points)
4. Estimated complexity level (simple, moderate, complex)
5. Main purpose/category

Format as JSON.`,
        response_json_schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            strengths: { type: "array", items: { type: "string" } },
            improvements: { type: "array", items: { type: "string" } },
            complexity: { type: "string" },
            purpose: { type: "string" }
          }
        }
      });

      setResult({ type: 'insights', data: response });
    } catch (err) {
      toast.error('Erro ao gerar insights');
    }
    setIsLoading(false);
  };

  const applyGeneratedFlow = () => {
    if (result?.type === 'flow' && result.data) {
      onGenerateFlow(result.data.nodes || [], result.data.edges || []);
      toast.success('Fluxo aplicado!');
      setResult(null);
      setPrompt('');
    }
  };

  const addSuggestedNode = (suggestion) => {
    const lastNode = nodes[nodes.length - 1];
    const newNode = {
      id: `node-${Date.now()}`,
      type: suggestion.node_type,
      x: lastNode ? lastNode.x + 300 : 200,
      y: lastNode ? lastNode.y : 100,
      data: { title: suggestion.description }
    };
    
    const newEdge = suggestion.connect_after && nodes.find(n => n.id === suggestion.connect_after)
      ? { id: `edge-${Date.now()}`, source: suggestion.connect_after, target: newNode.id }
      : lastNode 
        ? { id: `edge-${Date.now()}`, source: lastNode.id, target: newNode.id }
        : null;

    onAddSuggestedNodes([newNode], newEdge ? [newEdge] : []);
    toast.success('Nó adicionado!');
  };

  return (
    <div className="absolute top-16 right-4 z-30 w-96 bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden">
      {/* Header */}
      <div 
        className="flex items-center justify-between px-4 py-3 border-b border-gray-800 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/20">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <span className="font-semibold text-white">Assistente IA</span>
        </div>
        <div className="flex items-center gap-2">
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
          <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="p-1 hover:bg-gray-800 rounded-lg">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {expanded && (
        <>
          {/* Tabs */}
          <div className="flex border-b border-gray-800">
            {[
              { id: 'generate', icon: Wand2, label: 'Gerar Fluxo' },
              { id: 'suggest', icon: Lightbulb, label: 'Sugestões' },
              { id: 'insights', icon: FileText, label: 'Insights' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setResult(null); }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors",
                  activeTab === tab.id 
                    ? "text-primary border-b-2 border-primary bg-primary/5" 
                    : "text-gray-500 hover:text-white"
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="p-4">
            {activeTab === 'generate' && (
              <div className="space-y-3">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Descreva o fluxo que deseja criar... Ex: 'Um fluxo para processar pedidos: receber pedido, validar, notificar cliente, enviar para estoque'"
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 resize-none"
                  rows={4}
                />
                <Button
                  onClick={handleGenerateFlow}
                  disabled={isLoading || !prompt.trim()}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                  Gerar Fluxo
                </Button>
              </div>
            )}

            {activeTab === 'suggest' && (
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Analise seu fluxo atual e receba sugestões de próximos passos lógicos.
                </p>
                <Button
                  onClick={handleSuggestNextSteps}
                  disabled={isLoading || nodes.length === 0}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Lightbulb className="w-4 h-4 mr-2" />}
                  Sugerir Próximos Passos
                </Button>
                {nodes.length === 0 && (
                  <p className="text-xs text-amber-400">Adicione nós ao canvas primeiro</p>
                )}
              </div>
            )}

            {activeTab === 'insights' && (
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Obtenha um resumo e análise do seu fluxo atual.
                </p>
                <Button
                  onClick={handleGenerateInsights}
                  disabled={isLoading || nodes.length === 0}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
                  Analisar Fluxo
                </Button>
              </div>
            )}

            {/* Results */}
            {result && (
              <div className="mt-4 pt-4 border-t border-gray-800">
                {result.type === 'flow' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">Fluxo Gerado</span>
                      <span className="text-xs text-gray-500">
                        {result.data.nodes?.length || 0} nós, {result.data.edges?.length || 0} conexões
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto bg-gray-800 rounded-lg p-2">
                      {result.data.nodes?.map((n, i) => (
                        <div key={i} className="flex items-center gap-2 py-1 text-xs">
                          <span className="text-primary">{n.type}</span>
                          <ArrowRight className="w-3 h-3 text-gray-600" />
                          <span className="text-gray-400">{n.data?.title}</span>
                        </div>
                      ))}
                    </div>
                    <Button onClick={applyGeneratedFlow} className="w-full bg-emerald-600 hover:bg-emerald-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Aplicar ao Canvas
                    </Button>
                  </div>
                )}

                {result.type === 'suggestions' && (
                  <div className="space-y-2">
                    <span className="text-sm font-medium text-white">Sugestões</span>
                    {result.data.map((suggestion, i) => (
                      <div key={i} className="bg-gray-800 rounded-lg p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm text-white">{suggestion.description}</p>
                            <p className="text-xs text-gray-500 mt-1">{suggestion.reason}</p>
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary whitespace-nowrap">
                            {suggestion.node_type}
                          </span>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full text-xs"
                          onClick={() => addSuggestedNode(suggestion)}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Adicionar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {result.type === 'insights' && (
                  <div className="space-y-3">
                    <div>
                      <span className="text-xs text-gray-500 uppercase">Resumo</span>
                      <p className="text-sm text-white mt-1">{result.data.summary}</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <span className={cn(
                        "text-xs px-2 py-1 rounded-full",
                        result.data.complexity === 'simple' && "bg-emerald-500/20 text-emerald-400",
                        result.data.complexity === 'moderate' && "bg-amber-500/20 text-amber-400",
                        result.data.complexity === 'complex' && "bg-red-500/20 text-red-400"
                      )}>
                        {result.data.complexity}
                      </span>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary">
                        {result.data.purpose}
                      </span>
                    </div>

                    {result.data.strengths?.length > 0 && (
                      <div>
                        <span className="text-xs text-emerald-400">✓ Pontos fortes</span>
                        <ul className="mt-1 space-y-1">
                          {result.data.strengths.map((s, i) => (
                            <li key={i} className="text-xs text-gray-400">• {s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {result.data.improvements?.length > 0 && (
                      <div>
                        <span className="text-xs text-amber-400">↑ Melhorias</span>
                        <ul className="mt-1 space-y-1">
                          {result.data.improvements.map((s, i) => (
                            <li key={i} className="text-xs text-gray-400">• {s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="w-full text-xs"
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify(result.data, null, 2));
                        toast.success('Copiado!');
                      }}
                    >
                      <Copy className="w-3 h-3 mr-1" />
                      Copiar Análise
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}