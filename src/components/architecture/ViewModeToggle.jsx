import React from 'react';
import { cn } from "@/lib/utils";
import { Layers, Layers2, Layers3 } from "lucide-react";

/**
 * Toggle entre modos de visualização do canvas:
 * - simplified: Níveis 0-2 (Produto, Domínios, Módulos) - para leigos/stakeholders
 * - advanced: Todos os níveis (0-4) - para devs e visão técnica completa
 */
export default function ViewModeToggle({ mode, onChange }) {
  return (
    <div className="flex items-center bg-gray-900/95 backdrop-blur-sm rounded-lg border border-gray-800 p-1">
      <button
        onClick={() => onChange('simplified')}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
          mode === 'simplified' 
            ? "bg-primary text-white" 
            : "text-gray-400 hover:text-white hover:bg-gray-800"
        )}
        title="Modo Simplificado: Produto, Domínios e Módulos"
      >
        <Layers2 className="w-3.5 h-3.5" />
        Simplificado
      </button>
      <button
        onClick={() => onChange('advanced')}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
          mode === 'advanced' 
            ? "bg-primary text-white" 
            : "text-gray-400 hover:text-white hover:bg-gray-800"
        )}
        title="Modo Avançado: Todos os níveis técnicos"
      >
        <Layers3 className="w-3.5 h-3.5" />
        Avançado
      </button>
    </div>
  );
}

// Helper para filtrar nodes por modo
export function filterNodesByViewMode(nodes, mode) {
  if (mode === 'simplified') {
    // Níveis 0, 1, 2 apenas
    return nodes.filter(n => (n.level || 0) <= 2);
  }
  // Modo avançado: todos
  return nodes;
}

// Helper para determinar se um tipo deve aparecer no modo simplificado
export function isTypeVisibleInSimplifiedMode(type) {
  const simplifiedTypes = ['product', 'domain', 'module'];
  return simplifiedTypes.includes(type);
}