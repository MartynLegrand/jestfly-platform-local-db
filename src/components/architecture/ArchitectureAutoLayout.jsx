/**
 * ArchitectureAutoLayout - Auto-organiza nodes por camadas
 * Baseado no prompt técnico de Canvas Nodal de Arquitetura
 */

// === LAYER CONFIG ===
export const LAYER_CONFIG = {
  0: { label: 'Plataforma', y: 40, color: '#8B5CF6' },      // Product
  1: { label: 'Domínios', y: 200, color: '#3B82F6' },        // Domains  
  2: { label: 'Módulos', y: 400, color: '#10B981' },         // Modules
  3: { label: 'Componentes', y: 620, color: '#F59E0B' },     // Submodules/Entities
  4: { label: 'Recursos', y: 840, color: '#6B7280' }         // Backend/Infra
};

// === TYPE TO LAYER MAPPING ===
const typeToLayer = {
  product: 0,
  domain: 1,
  module: 2,
  submodule: 3,
  entity: 3,
  db_table: 3,
  ui_screen: 3,
  ui_component: 3,
  service: 4,
  api_endpoint: 4,
  job: 4,
  integration: 4,
  config: 4,
  security_policy: 4,
  other: 3
};

// === ZONE CONFIG ===
export const ZONE_CONFIG = {
  platform: { x: 700, y: 20, width: 400, height: 140, label: 'Plataforma', color: '#8B5CF6' },
  domains: { x: 40, y: 180, width: 1720, height: 180, label: 'Domínios', color: '#3B82F6' },
  modules: { x: 40, y: 380, width: 600, height: 220, label: 'Entidades (DB)', color: '#10B981' },
  screens: { x: 660, y: 380, width: 550, height: 220, label: 'Telas (UI)', color: '#06B6D4' },
  services: { x: 1230, y: 380, width: 530, height: 220, label: 'Services', color: '#8B5CF6' },
  backend: { x: 40, y: 620, width: 600, height: 200, label: 'Backend Functions', color: '#6366F1' },
  jobs: { x: 660, y: 620, width: 350, height: 200, label: 'Jobs (Cron)', color: '#F97316' },
  integrations: { x: 1030, y: 620, width: 350, height: 200, label: 'Integrações', color: '#A855F7' },
  infra: { x: 1400, y: 620, width: 360, height: 200, label: 'Config & Infra', color: '#6B7280' }
};

/**
 * Calcula posições automáticas para todos os nodes baseado em:
 * 1. Level/Type -> Camada Y
 * 2. Parent -> Agrupamento horizontal
 * 3. Ordem alfabética dentro do grupo
 */
export function calculateAutoLayout(nodes) {
  const positions = {};
  const nodeWidth = 210;
  const nodeHeight = 90;
  const gapX = 20;
  const gapY = 30;

  // Agrupar nodes por layer
  const byLayer = {};
  nodes.forEach(node => {
    const layer = node.level ?? typeToLayer[node.type] ?? 3;
    if (!byLayer[layer]) byLayer[layer] = [];
    byLayer[layer].push(node);
  });

  // Processar cada layer
  Object.keys(byLayer).sort((a, b) => a - b).forEach(layerKey => {
    const layer = parseInt(layerKey);
    const layerNodes = byLayer[layer];
    const layerConfig = LAYER_CONFIG[layer] || LAYER_CONFIG[3];
    
    // Subdividir por tipo dentro da layer
    const byType = {};
    layerNodes.forEach(node => {
      const type = node.type || 'other';
      if (!byType[type]) byType[type] = [];
      byType[type].push(node);
    });

    // Calcular posições
    let currentX = 60;
    
    Object.entries(byType).forEach(([type, typeNodes]) => {
      // Ordenar por nome
      typeNodes.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      
      // Calcular grid para este tipo
      const zone = getZoneForType(type);
      const startX = zone ? zone.x + 20 : currentX;
      const startY = zone ? zone.y + 40 : layerConfig.y;
      const maxWidth = zone ? zone.width - 40 : 1600;
      const cols = Math.floor(maxWidth / (nodeWidth + gapX)) || 1;

      typeNodes.forEach((node, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        
        positions[node.id] = {
          x: startX + col * (nodeWidth + gapX),
          y: startY + row * (nodeHeight + gapY)
        };
      });

      if (!zone) {
        currentX = startX + (typeNodes.length % cols + 1) * (nodeWidth + gapX) + 50;
      }
    });
  });

  return positions;
}

function getZoneForType(type) {
  const typeZoneMap = {
    product: ZONE_CONFIG.platform,
    domain: ZONE_CONFIG.domains,
    entity: ZONE_CONFIG.modules,
    db_table: ZONE_CONFIG.modules,
    ui_screen: ZONE_CONFIG.screens,
    ui_component: ZONE_CONFIG.screens,
    module: ZONE_CONFIG.services,
    service: ZONE_CONFIG.services,
    api_endpoint: ZONE_CONFIG.backend,
    job: ZONE_CONFIG.jobs,
    integration: ZONE_CONFIG.integrations,
    config: ZONE_CONFIG.infra,
    security_policy: ZONE_CONFIG.infra
  };
  return typeZoneMap[type] || null;
}

/**
 * Aplica auto-layout a um array de nodes
 * Retorna nodes com position_x e position_y atualizados
 */
export function applyAutoLayout(nodes) {
  const positions = calculateAutoLayout(nodes);
  return nodes.map(node => ({
    ...node,
    position_x: positions[node.id]?.x ?? node.position_x ?? 100,
    position_y: positions[node.id]?.y ?? node.position_y ?? 100
  }));
}

/**
 * Gera dados de update para batch update no DB
 */
export function getLayoutUpdates(nodes) {
  const positions = calculateAutoLayout(nodes);
  return nodes.map(node => ({
    id: node.id,
    position_x: positions[node.id]?.x ?? node.position_x ?? 100,
    position_y: positions[node.id]?.y ?? node.position_y ?? 100
  }));
}

export default { calculateAutoLayout, applyAutoLayout, getLayoutUpdates, LAYER_CONFIG, ZONE_CONFIG };