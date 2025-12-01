import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { MODULE_REGISTRY } from "./ModuleRegistry";

/**
 * useModuleStatus - Hook para verificar status de um módulo via ArchitectureNode
 * 
 * USO REAL: Componentes e páginas usam este hook para saber se devem renderizar
 * 
 * @example
 * const { isEnabled, isLoading, config, healthStatus } = useModuleStatus('nft-marketplace');
 * if (!isEnabled) return <ModuleDisabled name="NFT Marketplace" />;
 */
export function useModuleStatus(moduleSlug) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['module-status', moduleSlug],
    queryFn: async () => {
      // Buscar o node correspondente ao módulo
      const nodes = await base44.entities.ArchitectureNode.filter({ 
        slug: moduleSlug, 
        is_active: true 
      });
      return nodes[0] || null;
    },
    staleTime: 30000, // Cache por 30 segundos
    retry: 1
  });

  const registryConfig = MODULE_REGISTRY[moduleSlug];
  
  // Determinar se está habilitado
  const isEnabled = (() => {
    // Se não tem registro, considerar habilitado (fallback)
    if (!registryConfig) return true;
    
    // Se não pode ser desabilitado, sempre habilitado
    if (registryConfig.canDisable === false) return true;
    
    // Se não tem node, considerar habilitado (ainda não configurado)
    if (!data) return true;
    
    // Se node está inativo, desabilitado
    if (!data.is_active) return false;
    
    // Se health_status é down, desabilitado
    if (data.health_status === 'down') return false;
    
    return true;
  })();

  // Determinar status de saúde
  const healthStatus = data?.health_status || 'operational';
  
  // Pegar config payload do node
  const config = data?.config_payload || {};
  
  // Feature flags do node
  const featureFlags = config.feature_flags || {};

  return {
    // Status principal
    isEnabled,
    isLoading,
    error,
    
    // Dados do node
    node: data,
    healthStatus,
    
    // Configurações
    config,
    featureFlags,
    
    // Info do registro
    registryConfig,
    
    // Helpers
    isDegraded: healthStatus === 'degraded',
    isDown: healthStatus === 'down',
    isMaintenance: healthStatus === 'maintenance',
    isCritical: data?.is_critical || registryConfig?.critical
  };
}

/**
 * useMultipleModuleStatus - Hook para verificar status de múltiplos módulos
 */
export function useMultipleModuleStatus(moduleSlugs) {
  const { data, isLoading } = useQuery({
    queryKey: ['multiple-module-status', moduleSlugs],
    queryFn: async () => {
      const nodes = await base44.entities.ArchitectureNode.filter({ is_active: true });
      const nodeMap = {};
      nodes.forEach(node => {
        if (moduleSlugs.includes(node.slug)) {
          nodeMap[node.slug] = node;
        }
      });
      return nodeMap;
    },
    staleTime: 30000
  });

  const statuses = {};
  moduleSlugs.forEach(slug => {
    const node = data?.[slug];
    const registryConfig = MODULE_REGISTRY[slug];
    
    statuses[slug] = {
      isEnabled: registryConfig?.canDisable === false ? true : 
                 node ? (node.is_active && node.health_status !== 'down') : true,
      healthStatus: node?.health_status || 'operational',
      node
    };
  });

  return { statuses, isLoading };
}

/**
 * useFeatureFlag - Hook para verificar feature flag de um módulo
 */
export function useFeatureFlag(moduleSlug, flagName) {
  const { config, isLoading } = useModuleStatus(moduleSlug);
  const featureFlags = config.feature_flags || {};
  
  return {
    isEnabled: featureFlags[flagName] === true,
    value: featureFlags[flagName],
    isLoading
  };
}

/**
 * useAllModulesHealth - Hook para dashboard de saúde geral
 */
export function useAllModulesHealth() {
  const { data: nodes = [], isLoading } = useQuery({
    queryKey: ['all-modules-health'],
    queryFn: () => base44.entities.ArchitectureNode.filter({ is_active: true }),
    staleTime: 10000
  });

  const stats = {
    total: nodes.length,
    operational: nodes.filter(n => n.health_status === 'operational').length,
    degraded: nodes.filter(n => n.health_status === 'degraded').length,
    down: nodes.filter(n => n.health_status === 'down').length,
    maintenance: nodes.filter(n => n.health_status === 'maintenance').length,
    critical: nodes.filter(n => n.is_critical).length,
    criticalDown: nodes.filter(n => n.is_critical && n.health_status === 'down').length
  };

  const overallHealth = stats.criticalDown > 0 ? 'critical' :
                        stats.down > 0 ? 'degraded' :
                        stats.degraded > 0 ? 'warning' : 'healthy';

  return {
    stats,
    nodes,
    overallHealth,
    isLoading
  };
}

export default useModuleStatus;