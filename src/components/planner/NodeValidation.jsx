import React from 'react';
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

// Validation rules for each node type
const VALIDATION_RULES = {
  // LLM nodes require prompt
  llm: {
    required: ['prompt'],
    messages: {
      prompt: 'Adicione um prompt para a IA'
    }
  },
  analyzer: {
    required: ['prompt'],
    messages: {
      prompt: 'Defina o que deve ser analisado'
    }
  },
  summarizer: {
    required: ['prompt'],
    messages: {
      prompt: 'Defina as instruções de resumo'
    }
  },
  translator: {
    required: ['target_language'],
    messages: {
      target_language: 'Selecione o idioma de destino'
    }
  },
  image_gen: {
    required: ['prompt'],
    messages: {
      prompt: 'Descreva a imagem a ser gerada'
    }
  },
  
  // Email requires to, subject, body
  email: {
    required: ['to', 'subject', 'body'],
    messages: {
      to: 'Informe o destinatário',
      subject: 'Adicione um assunto',
      body: 'Escreva o corpo do email'
    }
  },
  
  // Webhook/API requires URL
  webhook: {
    required: ['url'],
    messages: {
      url: 'Informe a URL do webhook'
    }
  },
  api_call: {
    required: ['url'],
    messages: {
      url: 'Informe a URL da API'
    }
  },
  
  // Condition requires condition expression
  condition: {
    required: ['condition'],
    messages: {
      condition: 'Defina a condição'
    }
  },
  
  // Loop requires items variable
  loop: {
    required: ['items_var'],
    messages: {
      items_var: 'Informe a variável com a lista'
    }
  },
  
  // User operations
  user_notify: {
    required: ['message'],
    messages: {
      message: 'Escreva a mensagem'
    }
  },
  user_reward: {
    required: ['reward_type', 'reward_amount'],
    messages: {
      reward_type: 'Selecione o tipo de recompensa',
      reward_amount: 'Informe a quantidade'
    }
  },
  
  // Store/NFT
  store_item: {
    required: ['price'],
    messages: {
      price: 'Defina o preço'
    }
  },
  nft: {
    required: ['rarity', 'token_type'],
    messages: {
      rarity: 'Selecione a raridade',
      token_type: 'Selecione o tipo de token'
    }
  },
  
  // Airdrop
  airdrop: {
    required: ['reward_type', 'reward_amount'],
    messages: {
      reward_type: 'Selecione o tipo de recompensa',
      reward_amount: 'Defina a quantidade por pessoa'
    }
  },
  
  // Schedule
  schedule: {
    required: ['interval'],
    messages: {
      interval: 'Selecione a frequência'
    }
  },
  
  // Code
  code: {
    required: ['code'],
    messages: {
      code: 'Adicione o código JavaScript'
    }
  }
};

// Validate a single node
export function validateNode(node) {
  const rules = VALIDATION_RULES[node.type];
  if (!rules) return { valid: true, errors: [], warnings: [] };
  
  const errors = [];
  const warnings = [];
  const data = node.data || {};
  
  // Check required fields
  if (rules.required) {
    rules.required.forEach(field => {
      const value = data[field];
      if (value === undefined || value === null || value === '') {
        errors.push({
          field,
          message: rules.messages?.[field] || `Campo ${field} é obrigatório`
        });
      }
    });
  }
  
  // Type-specific validations
  if (node.type === 'email' && data.to && !isValidEmailOrVariable(data.to)) {
    warnings.push({
      field: 'to',
      message: 'Verifique o formato do email'
    });
  }
  
  if ((node.type === 'webhook' || node.type === 'api_call') && data.url && !isValidUrl(data.url)) {
    warnings.push({
      field: 'url',
      message: 'URL pode estar incorreta'
    });
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

// Validate all nodes in a flow
export function validateFlow(nodes, edges) {
  const results = {
    valid: true,
    nodeErrors: {},
    warnings: [],
    summary: {
      totalNodes: nodes.length,
      validNodes: 0,
      invalidNodes: 0,
      nodesWithWarnings: 0
    }
  };
  
  // Validate each node
  nodes.forEach(node => {
    const validation = validateNode(node);
    results.nodeErrors[node.id] = validation;
    
    if (!validation.valid) {
      results.valid = false;
      results.summary.invalidNodes++;
    } else {
      results.summary.validNodes++;
    }
    
    if (validation.warnings.length > 0) {
      results.summary.nodesWithWarnings++;
    }
  });
  
  // Check flow structure
  // - Check for disconnected nodes
  const connectedNodeIds = new Set();
  edges.forEach(e => {
    connectedNodeIds.add(e.source);
    connectedNodeIds.add(e.target);
  });
  
  nodes.forEach(node => {
    if (nodes.length > 1 && !connectedNodeIds.has(node.id)) {
      results.warnings.push({
        nodeId: node.id,
        message: `Nó "${node.data?.title || node.type}" está desconectado`
      });
    }
  });
  
  // Check for cycles (simplified - just warn about potential loops)
  const hasPotentialCycle = edges.some(e1 => 
    edges.some(e2 => e1.source === e2.target && e1.target === e2.source)
  );
  
  if (hasPotentialCycle) {
    results.warnings.push({
      message: 'Possível ciclo detectado no fluxo'
    });
  }
  
  return results;
}

// Helper functions
function isValidEmailOrVariable(value) {
  if (value.includes('{{')) return true; // It's a variable
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidUrl(value) {
  if (value.includes('{{')) return true; // It's a variable
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

// Validation Badge Component
export function ValidationBadge({ node }) {
  const validation = validateNode(node);
  
  if (validation.valid && validation.warnings.length === 0) {
    return null; // Don't show anything if valid
  }
  
  if (!validation.valid) {
    return (
      <div className="absolute -top-1 -left-1 z-30" title={validation.errors[0]?.message}>
        <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center shadow-lg animate-pulse">
          <AlertTriangle className="w-3 h-3 text-white" />
        </div>
      </div>
    );
  }
  
  if (validation.warnings.length > 0) {
    return (
      <div className="absolute -top-1 -left-1 z-30" title={validation.warnings[0]?.message}>
        <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shadow-lg">
          <Info className="w-3 h-3 text-white" />
        </div>
      </div>
    );
  }
  
  return null;
}

// Validation Summary Panel
export function ValidationSummary({ nodes, edges, onNodeClick }) {
  const validation = validateFlow(nodes, edges);
  
  if (validation.valid && validation.warnings.length === 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <span className="text-sm text-emerald-400">Fluxo válido</span>
      </div>
    );
  }
  
  const invalidNodes = Object.entries(validation.nodeErrors)
    .filter(([_, v]) => !v.valid);
  
  return (
    <div className="space-y-2">
      {invalidNodes.length > 0 && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-sm font-medium text-red-400">
              {invalidNodes.length} nó(s) com erro
            </span>
          </div>
          <div className="space-y-1">
            {invalidNodes.slice(0, 3).map(([nodeId, v]) => {
              const node = nodes.find(n => n.id === nodeId);
              return (
                <button
                  key={nodeId}
                  onClick={() => onNodeClick?.(nodeId)}
                  className="w-full text-left px-2 py-1 rounded hover:bg-red-500/10 text-xs text-red-300"
                >
                  {node?.data?.title || node?.type}: {v.errors[0]?.message}
                </button>
              );
            })}
            {invalidNodes.length > 3 && (
              <p className="text-xs text-red-400 pl-2">
                +{invalidNodes.length - 3} mais erros
              </p>
            )}
          </div>
        </div>
      )}
      
      {validation.warnings.length > 0 && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center gap-2 mb-2">
            <Info className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-medium text-amber-400">
              {validation.warnings.length} aviso(s)
            </span>
          </div>
          <div className="space-y-1">
            {validation.warnings.slice(0, 3).map((warning, i) => (
              <p key={i} className="text-xs text-amber-300 pl-2">
                • {warning.message}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default { validateNode, validateFlow, ValidationBadge, ValidationSummary };