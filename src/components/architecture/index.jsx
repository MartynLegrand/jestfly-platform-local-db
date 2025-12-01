/**
 * Architecture Module - Sistema de controle REAL da plataforma
 * 
 * Este módulo permite que o Canvas de Arquitetura controle módulos reais:
 * - Habilitar/Desabilitar módulos via toggle no canvas
 * - Propagação de falhas entre dependências
 * - Feature flags controlados via config_payload
 * - Monitoramento de saúde em tempo real
 */

// Core exports
export { default as ModuleRegistry, MODULE_REGISTRY, getModuleConfig, canDisableModule } from './ModuleRegistry';
export { default as useModuleStatus, useMultipleModuleStatus, useFeatureFlag, useAllModulesHealth } from './useModuleStatus';
export { default as ModuleGate, withModuleGate } from './ModuleGate';
export { default as HealthDashboard } from './HealthDashboard';

/**
 * Guia de Uso:
 * 
 * 1. PROTEGER UMA PÁGINA:
 * 
 *    import { ModuleGate } from '@/components/architecture';
 *    
 *    export default function NFTMarketplace() {
 *      return (
 *        <ModuleGate moduleSlug="nft-marketplace">
 *          <NFTMarketplaceContent />
 *        </ModuleGate>
 *      );
 *    }
 * 
 * 2. VERIFICAR STATUS DE MÓDULO:
 * 
 *    import { useModuleStatus } from '@/components/architecture';
 *    
 *    function MyComponent() {
 *      const { isEnabled, healthStatus, config } = useModuleStatus('gamification');
 *      if (!isEnabled) return null;
 *      return <GamificationContent featureFlags={config.feature_flags} />;
 *    }
 * 
 * 3. VERIFICAR FEATURE FLAG:
 * 
 *    import { useFeatureFlag } from '@/components/architecture';
 *    
 *    function StakingSection() {
 *      const { isEnabled } = useFeatureFlag('nft-system', 'staking_enabled');
 *      if (!isEnabled) return null;
 *      return <StakingUI />;
 *    }
 * 
 * 4. MOSTRAR SAÚDE GERAL:
 * 
 *    import { HealthDashboard } from '@/components/architecture';
 *    
 *    <HealthDashboard /> // Completo
 *    <HealthDashboard compact /> // Compacto
 * 
 * 5. REGISTRAR NOVO MÓDULO:
 * 
 *    Adicione ao ModuleRegistry.js:
 *    
 *    'meu-modulo': {
 *      type: 'module',
 *      pages: ['MinhaPage'],
 *      entities: ['MinhaEntity'],
 *      canDisable: true,
 *      featureFlag: 'meu_modulo_enabled'
 *    }
 * 
 * 6. NO CANVAS DE ARQUITETURA:
 * 
 *    - Crie um ArchitectureNode com slug = 'meu-modulo'
 *    - Configure config_payload com feature_flags
 *    - Use o botão Ligar/Desligar para controlar o módulo
 */