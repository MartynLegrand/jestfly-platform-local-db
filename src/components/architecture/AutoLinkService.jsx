/**
 * AutoLinkService - Garante que todos os nodes estão corretamente linkados
 * Nodes não prontos = linha cinza tracejada com indicador de status
 */

import { base44 } from "@/api/base44Client";

// Regras de linkagem automática por tipo
const AUTO_LINK_RULES = {
  // UI screens devem linkar ao módulo pai + entidades que usam
  ui_screen: {
    shouldLinkTo: ['module', 'entity', 'service'],
    relation: 'renders'
  },
  // UI components devem linkar à tela pai
  ui_component: {
    shouldLinkTo: ['ui_screen', 'ui_component'],
    relation: 'renders'
  },
  // Services devem linkar a entidades que manipulam
  service: {
    shouldLinkTo: ['entity', 'api_endpoint'],
    relation: 'data_flow'
  },
  // API endpoints devem linkar a serviços e entidades
  api_endpoint: {
    shouldLinkTo: ['entity', 'service'],
    relation: 'api_call'
  },
  // Entidades devem estar em um domínio
  entity: {
    shouldLinkTo: ['domain', 'module'],
    relation: 'persists_data_in'
  },
  // Módulos devem estar em um domínio
  module: {
    shouldLinkTo: ['domain', 'product'],
    relation: 'hard_dependency'
  },
  // Submodules devem estar em um módulo
  submodule: {
    shouldLinkTo: ['module'],
    relation: 'hard_dependency'
  }
};

// Detectar links faltantes
export async function detectMissingLinks(nodes, edges) {
  const missingLinks = [];
  const existingLinks = new Set(edges.map(e => `${e.from_node_id}->${e.to_node_id}`));

  for (const node of nodes) {
    const rules = AUTO_LINK_RULES[node.type];
    if (!rules) continue;

    // Verificar se tem parent_id mas sem edge correspondente
    if (node.parent_id) {
      const linkKey = `${node.id}->${node.parent_id}`;
      const reverseLinkKey = `${node.parent_id}->${node.id}`;
      
      if (!existingLinks.has(linkKey) && !existingLinks.has(reverseLinkKey)) {
        const parentNode = nodes.find(n => n.id === node.parent_id);
        missingLinks.push({
          from_node_id: node.parent_id,
          to_node_id: node.id,
          relation_type: 'hard_dependency',
          status: 'active',
          is_active: true,
          reason: `${node.name} é filho de ${parentNode?.name || 'desconhecido'}`,
          auto: true
        });
      }
    }

    // Verificar config_payload para links implícitos
    const config = node.config_payload || {};
    
    // Se tem entity_name, deve linkar à entidade (mas não a si mesmo)
    if (config.entity_name) {
      const entityNode = nodes.find(n => 
        n.id !== node.id && // Não linkar a si mesmo
        n.type === 'entity' && 
        (n.name === config.entity_name || n.config_payload?.entity_name === config.entity_name)
      );
      if (entityNode && entityNode.id !== node.id) {
        const linkKey = `${node.id}->${entityNode.id}`;
        if (!existingLinks.has(linkKey)) {
          missingLinks.push({
            from_node_id: node.id,
            to_node_id: entityNode.id,
            relation_type: 'data_flow',
            status: 'planned',
            is_active: false,
            reason: `${node.name} usa entidade ${config.entity_name}`,
            auto: true
          });
        }
      }
    }

    // Se tem dependencies, linkar a elas
    if (config.dependencies?.length > 0) {
      for (const dep of config.dependencies) {
        const depNode = nodes.find(n => 
          n.name === dep || 
          n.config_payload?.component_name === dep ||
          n.config_payload?.file_path?.includes(dep)
        );
        if (depNode) {
          const linkKey = `${node.id}->${depNode.id}`;
          if (!existingLinks.has(linkKey)) {
            missingLinks.push({
              from_node_id: node.id,
              to_node_id: depNode.id,
              relation_type: 'imports',
              status: 'active',
              is_active: true,
              reason: `${node.name} importa ${dep}`,
              auto: true
            });
          }
        }
      }
    }

    // Se tem services, linkar a eles
    if (config.services?.length > 0) {
      for (const svc of config.services) {
        const svcNode = nodes.find(n => 
          n.type === 'service' && 
          (n.name === svc || n.config_payload?.component_name === svc)
        );
        if (svcNode) {
          const linkKey = `${node.id}->${svcNode.id}`;
          if (!existingLinks.has(linkKey)) {
            missingLinks.push({
              from_node_id: node.id,
              to_node_id: svcNode.id,
              relation_type: 'api_call',
              status: 'active',
              is_active: true,
              reason: `${node.name} usa serviço ${svc}`,
              auto: true
            });
          }
        }
      }
    }
  }

  return missingLinks;
}

// Detectar nodes órfãos (sem nenhuma conexão)
export function detectOrphanNodes(nodes, edges) {
  const connectedNodes = new Set();
  edges.forEach(e => {
    connectedNodes.add(e.from_node_id);
    connectedNodes.add(e.to_node_id);
  });

  return nodes.filter(n => {
    // Product e Domain podem ser raízes
    if (n.level <= 1) return false;
    return !connectedNodes.has(n.id);
  });
}

// Sugerir posição para nodes órfãos baseado em tipo
export function suggestPositionForOrphan(node, existingNodes) {
  // Agrupar por tipo
  const sameTypeNodes = existingNodes.filter(n => n.type === node.type);
  
  if (sameTypeNodes.length > 0) {
    // Posicionar próximo a outros do mesmo tipo
    const avgX = sameTypeNodes.reduce((sum, n) => sum + (n.position_x || 0), 0) / sameTypeNodes.length;
    const maxY = Math.max(...sameTypeNodes.map(n => n.position_y || 0));
    
    return {
      x: avgX + (Math.random() - 0.5) * 50,
      y: maxY + 100
    };
  }

  // Default: baseado no level
  const levelOffsets = {
    0: { x: 800, y: 50 },
    1: { x: 400, y: 150 },
    2: { x: 200, y: 300 },
    3: { x: 100, y: 500 },
    4: { x: 50, y: 700 }
  };
  
  const offset = levelOffsets[node.level] || levelOffsets[4];
  return {
    x: offset.x + Math.random() * 200,
    y: offset.y + Math.random() * 100
  };
}

// Criar links planejados (linhas cinza tracejadas)
export async function createPlannedLinks(missingLinks) {
  const createdEdges = [];
  
  for (const link of missingLinks) {
    // Skip self-referencing links
    if (link.from_node_id === link.to_node_id) continue;
    
    try {
      const edge = await base44.entities.ArchitectureEdge.create({
        from_node_id: link.from_node_id,
        to_node_id: link.to_node_id,
        relation_type: link.relation_type,
        status: 'planned', // Linha cinza tracejada
        is_active: false,
        label: null, // Não mostrar label longo
        notes: `Auto-detectado: ${link.reason}`,
        criticality: 'low'
      });
      createdEdges.push(edge);
    } catch (e) {
      console.error('Erro ao criar link:', e);
    }
  }
  
  return createdEdges;
}

// Status de completude de um node
export function getNodeCompleteness(node, edges) {
  const issues = [];
  let score = 100;

  // Verificar se tem descrição
  if (!node.description_simple && !node.description_technical) {
    issues.push({ type: 'missing_description', message: 'Sem descrição', severity: 'medium' });
    score -= 15;
  }

  // Verificar se tem file_path para types que precisam
  const needsFilePath = ['ui_screen', 'ui_component', 'service', 'api_endpoint'];
  if (needsFilePath.includes(node.type) && !node.config_payload?.file_path) {
    issues.push({ type: 'missing_file', message: 'Sem arquivo vinculado', severity: 'high' });
    score -= 20;
  }

  // Verificar conexões
  const nodeEdges = edges.filter(e => e.from_node_id === node.id || e.to_node_id === node.id);
  if (nodeEdges.length === 0 && node.level > 1) {
    issues.push({ type: 'orphan', message: 'Sem conexões', severity: 'critical' });
    score -= 30;
  }

  // Verificar se todas conexões são planejadas
  const plannedEdges = nodeEdges.filter(e => e.status === 'planned');
  if (plannedEdges.length > 0 && plannedEdges.length === nodeEdges.length) {
    issues.push({ type: 'only_planned', message: 'Apenas conexões planejadas', severity: 'medium' });
    score -= 10;
  }

  // Verificar health status
  if (node.health_status === 'down') {
    issues.push({ type: 'down', message: 'Status: offline', severity: 'critical' });
    score -= 25;
  } else if (node.health_status === 'degraded') {
    issues.push({ type: 'degraded', message: 'Status: degradado', severity: 'high' });
    score -= 15;
  }

  // Verificar status de desenvolvimento
  if (node.status === 'idea' || node.status === 'planned') {
    issues.push({ type: 'not_started', message: `Status: ${node.status}`, severity: 'info' });
    score -= 5;
  } else if (node.status === 'in_development') {
    issues.push({ type: 'in_progress', message: 'Em desenvolvimento', severity: 'info' });
  }

  return {
    score: Math.max(0, score),
    issues,
    isComplete: score >= 80 && issues.filter(i => i.severity === 'critical').length === 0
  };
}

// Executar auto-link em todo o sistema
export async function runAutoLink(nodes, edges) {
  const results = {
    missingLinks: [],
    orphanNodes: [],
    createdEdges: [],
    errors: []
  };

  try {
    // Detectar links faltantes
    results.missingLinks = await detectMissingLinks(nodes, edges);
    
    // Detectar nodes órfãos
    results.orphanNodes = detectOrphanNodes(nodes, edges);
    
    // Criar links planejados automaticamente
    if (results.missingLinks.length > 0) {
      results.createdEdges = await createPlannedLinks(results.missingLinks);
    }

    // Atualizar posição de nodes órfãos
    for (const orphan of results.orphanNodes) {
      const pos = suggestPositionForOrphan(orphan, nodes);
      try {
        await base44.entities.ArchitectureNode.update(orphan.id, {
          position_x: Math.round(pos.x),
          position_y: Math.round(pos.y)
        });
      } catch (e) {
        results.errors.push({ node: orphan.name, error: e.message });
      }
    }

  } catch (e) {
    results.errors.push({ error: e.message });
  }

  return results;
}

export default {
  detectMissingLinks,
  detectOrphanNodes,
  suggestPositionForOrphan,
  createPlannedLinks,
  getNodeCompleteness,
  runAutoLink
};