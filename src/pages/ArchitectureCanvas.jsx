import React from 'react';
import ArchitectureCanvasV3 from '@/components/architecture/ArchitectureCanvasV3';

/**
 * Página dedicada do Canvas Nodal de Arquitetura
 * Rota: /roadmaps/canvas-arquitetura (ou /architecture-canvas)
 * 
 * Representa toda a arquitetura do produto de forma visual:
 * - Modo Simplificado: níveis 0-2 (Produto, Domínios, Módulos) para stakeholders
 * - Modo Avançado: todos os níveis técnicos para devs
 * 
 * Features:
 * - Visualização hierárquica de nodes
 * - Conexões animadas entre componentes
 * - Edição de código real vinculado aos nodes
 * - Integração com Roadmap para tracking de progresso
 * - Health status e propagação de falhas
 */
export default function ArchitectureCanvas() {
  return (
    <div className="h-[calc(100vh-4rem)] w-full">
      <ArchitectureCanvasV3 />
    </div>
  );
}