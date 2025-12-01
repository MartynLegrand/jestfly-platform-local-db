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

// === ZONE CONFIG - Otimizado para melhor visualização ===
export const ZONE_CONFIG = {
  platform: { x: 600, y: 20, width: 500, height: 140, label: 'Plataforma', color: '#8B5CF6' },
  domains: { x: 40, y: 180, width: 1600, height: 200, label: 'Domínios', color: '#3B82F6' },
  data: { x: 40, y: 400, width: 550, height: 350, label: 'Entidades (DB)', color: '#F59E0B' },
  screens: { x: 610, y: 400, width: 550, height: 350, label: 'Telas (UI)', color: '#06B6D4' },
  services: { x: 1180, y: 400, width: 460, height: 350, label: 'Services', color: '#10B981' },
  backend: { x: 40, y: 770, width: 500, height: 250, label: 'Backend Functions', color: '#6366F1' },
  jobs: { x: 560, y: 770, width: 340, height: 250, label: 'Jobs (Cron)', color: '#F97316' },
  integrations: { x: 920, y: 770, width: 360, height: 250, label: 'Integrações', color: '#A855F7' },
  infra: { x: 1300, y: 770, width: 340, height: 250, label: 'Config & Infra', color: '#6B7280' }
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
    entity: ZONE_CONFIG.data,
    db_table: ZONE_CONFIG.data,
    db_view: ZONE_CONFIG.data,
    db_index: ZONE_CONFIG.data,
    ui_screen: ZONE_CONFIG.screens,
    ui_component: ZONE_CONFIG.screens,
    module: ZONE_CONFIG.services,
    submodule: ZONE_CONFIG.services,
    service: ZONE_CONFIG.services,
    api_endpoint: ZONE_CONFIG.backend,
    job: ZONE_CONFIG.jobs,
    integration: ZONE_CONFIG.integrations,
    config: ZONE_CONFIG.infra,
    security_policy: ZONE_CONFIG.infra,
    log_stream: ZONE_CONFIG.infra
  };
  return typeZoneMap[type] || ZONE_CONFIG.services;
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