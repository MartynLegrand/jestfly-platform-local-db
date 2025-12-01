import React from 'react';
import { motion } from "framer-motion";
import { AlertTriangle, Power, Settings, ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useModuleStatus } from "./useModuleStatus";
import JButton from "@/components/ui/JButton";
import GlassCard from "@/components/ui/GlassCard";

/**
 * ModuleGate - Wrapper que verifica se um módulo está habilitado
 * 
 * USO: Envolver páginas/componentes que dependem de um módulo do Architecture Canvas
 * 
 * @example
 * <ModuleGate moduleSlug="nft-marketplace">
 *   <NFTMarketplacePage />
 * </ModuleGate>
 */
export function ModuleGate({ 
  moduleSlug, 
  children, 
  fallback = null,
  showDisabledMessage = true,
  loadingComponent = null 
}) {
  const { isEnabled, isLoading, healthStatus, isDegraded, node, registryConfig } = useModuleStatus(moduleSlug);

  if (isLoading) {
    return loadingComponent || (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Se não está habilitado, mostrar fallback ou mensagem padrão
  if (!isEnabled) {
    if (fallback) return fallback;
    if (!showDisabledMessage) return null;
    
    return (
      <ModuleDisabledMessage 
        moduleName={node?.name || moduleSlug}
        healthStatus={healthStatus}
      />
    );
  }

  // Se está degradado, mostrar banner de aviso mas continuar renderizando
  if (isDegraded) {
    return (
      <>
        <DegradedBanner moduleName={node?.name || moduleSlug} />
        {children}
      </>
    );
  }

  return children;
}

/**
 * Mensagem quando módulo está desabilitado
 */
function ModuleDisabledMessage({ moduleName, healthStatus }) {
  const statusConfig = {
    down: {
      icon: Power,
      title: 'Módulo Offline',
      description: `O módulo "${moduleName}" está temporariamente desabilitado.`,
      color: 'text-red-500',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20'
    },
    maintenance: {
      icon: Settings,
      title: 'Em Manutenção',
      description: `O módulo "${moduleName}" está em manutenção programada.`,
      color: 'text-gray-500',
      bgColor: 'bg-gray-500/10',
      borderColor: 'border-gray-500/20'
    },
    degraded: {
      icon: AlertTriangle,
      title: 'Funcionalidade Limitada',
      description: `O módulo "${moduleName}" está com funcionalidade reduzida.`,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20'
    }
  };

  const config = statusConfig[healthStatus] || statusConfig.down;
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-[60vh] flex items-center justify-center p-6"
    >
      <GlassCard padding="lg" className="max-w-md text-center">
        <div className={cn(
          "w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6",
          config.bgColor,
          "border",
          config.borderColor
        )}>
          <Icon className={cn("w-10 h-10", config.color)} />
        </div>

        <h1 className="text-2xl font-bold text-white mb-2">{config.title}</h1>
        <p className="text-gray-400 mb-6">{config.description}</p>

        <div className="space-y-3">
          <p className="text-sm text-gray-500">
            Esta funcionalidade foi desativada pelo administrador através do Canvas de Arquitetura.
          </p>
          
          <Link to={createPageUrl('Home')}>
            <JButton variant="secondary" className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao Início
            </JButton>
          </Link>
        </div>
      </GlassCard>
    </motion.div>
  );
}

/**
 * Banner para módulos degradados
 */
function DegradedBanner({ moduleName }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 mb-4 flex items-center gap-3"
    >
      <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
      <div className="flex-1">
        <p className="text-sm text-amber-400 font-medium">
          Funcionalidade Limitada
        </p>
        <p className="text-xs text-amber-400/70">
          Algumas funcionalidades de "{moduleName}" podem estar indisponíveis.
        </p>
      </div>
    </motion.div>
  );
}

/**
 * HOC para envolver páginas com ModuleGate
 */
export function withModuleGate(moduleSlug, WrappedComponent) {
  return function GatedComponent(props) {
    return (
      <ModuleGate moduleSlug={moduleSlug}>
        <WrappedComponent {...props} />
      </ModuleGate>
    );
  };
}

export default ModuleGate;