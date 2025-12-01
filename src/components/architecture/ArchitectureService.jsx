import { base44 } from "@/api/base44Client";

/**
 * ArchitectureService - Serviço central para gerenciar a arquitetura
 * Responsável por: CRUD de nodes/edges, cálculo de progresso, sincronização com roadmap
 */

// === HELPERS ===
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
};

// === NODE OPERATIONS ===
export async function createNode(data) {
  const slug = data.slug || generateSlug(data.name);
  const node = await base44.entities.ArchitectureNode.create({
    ...data,
    slug,
    is_active: true,
    version: 1
  });
  
  // Log change
  await logChange({
    node_id: node.id,
    change_type: 'create',
    change_summary: `Node criado: ${data.name} (${data.type})`
  });
  
  return node;
}

export async function updateNode(nodeId, data) {
  const existing = await base44.entities.ArchitectureNode.filter({ id: nodeId });
  if (!existing.length) return null;
  
  const updated = await base44.entities.ArchitectureNode.update(nodeId, {
    ...data,
    version: (existing[0].version || 1) + 1
  });
  
  await logChange({
    node_id: nodeId,
    change_type: 'update',
    change_summary: `Node atualizado: ${existing[0].name}`,
    change_details: { before: existing[0], after: data }
  });
  
  return updated;
}

export async function archiveNode(nodeId) {
  const node = await base44.entities.ArchitectureNode.update(nodeId, { is_active: false });
  
  await logChange({
    node_id: nodeId,
    change_type: 'delete',
    change_summary: `Node arquivado: ${node.name}`
  });
  
  return node;
}

export async function getNodeById(nodeId) {
  const nodes = await base44.entities.ArchitectureNode.filter({ id: nodeId });
  return nodes[0] || null;
}

export async function getNodeBySlug(slug) {
  const nodes = await base44.entities.ArchitectureNode.filter({ slug });
  return nodes[0] || null;
}

export async function getNodeChildren(parentId) {
  return base44.entities.ArchitectureNode.filter({ parent_id: parentId, is_active: true });
}

export async function getNodesByLevel(level) {
  return base44.entities.ArchitectureNode.filter({ level, is_active: true });
}

export async function getNodesByType(type) {
  return base44.entities.ArchitectureNode.filter({ type, is_active: true });
}

export async function getAllActiveNodes() {
  return base44.entities.ArchitectureNode.filter({ is_active: true });
}

// === EDGE OPERATIONS ===
export async function createEdge(data) {
  const edge = await base44.entities.ArchitectureEdge.create({
    ...data,
    is_active: true
  });
  
  await logChange({
    change_type: 'link',
    change_summary: `Conexão criada: ${data.relation_type}`,
    change_details: { from: data.from_node_id, to: data.to_node_id }
  });
  
  return edge;
}

export async function updateEdge(edgeId, data) {
  return base44.entities.ArchitectureEdge.update(edgeId, data);
}

export async function deleteEdge(edgeId) {
  await base44.entities.ArchitectureEdge.delete(edgeId);
  
  await logChange({
    change_type: 'unlink',
    change_summary: `Conexão removida`
  });
}

export async function toggleEdge(edgeId, isActive) {
  return base44.entities.ArchitectureEdge.update(edgeId, { is_active: isActive });
}

export async function getNodeEdges(nodeId) {
  const [incoming, outgoing] = await Promise.all([
    base44.entities.ArchitectureEdge.filter({ to_node_id: nodeId }),
    base44.entities.ArchitectureEdge.filter({ from_node_id: nodeId })
  ]);
  return { incoming, outgoing };
}

export async function getAllActiveEdges() {
  return base44.entities.ArchitectureEdge.filter({ is_active: true });
}

// === FILE OPERATIONS ===
export async function linkFileToNode(nodeId, fileData) {
  return base44.entities.ArchitectureNodeFile.create({
    node_id: nodeId,
    ...fileData
  });
}

export async function getNodeFiles(nodeId) {
  return base44.entities.ArchitectureNodeFile.filter({ node_id: nodeId });
}

export async function unlinkFile(fileId) {
  return base44.entities.ArchitectureNodeFile.delete(fileId);
}

// === ROADMAP INTEGRATION ===
export async function linkNodeToRoadmap(nodeId, roadmapId, stageId = null, taskId = null, role = 'related_to') {
  const link = await base44.entities.ArchitectureNodeRoadmapItem.create({
    node_id: nodeId,
    roadmap_id: roadmapId,
    stage_id: stageId,
    task_id: taskId,
    relation_role: role
  });
  
  // Recalculate completion
  await recalculateNodeCompletion(nodeId);
  
  return link;
}

export async function getNodeRoadmapLinks(nodeId) {
  return base44.entities.ArchitectureNodeRoadmapItem.filter({ node_id: nodeId });
}

export async function unlinkNodeFromRoadmap(linkId) {
  const link = await base44.entities.ArchitectureNodeRoadmapItem.filter({ id: linkId });
  if (link.length) {
    await base44.entities.ArchitectureNodeRoadmapItem.delete(linkId);
    await recalculateNodeCompletion(link[0].node_id);
  }
}

// === PROGRESS CALCULATION ===
const ITEM_TYPE_WEIGHTS = {
  epic: 10,
  feature: 5,
  task: 1
};

const STATUS_PROGRESS = {
  todo: 0,
  planned: 0,
  doing: 50,
  in_progress: 50,
  done: 100,
  completed: 100,
  blocked: 25
};

export async function recalculateNodeCompletion(nodeId) {
  const links = await base44.entities.ArchitectureNodeRoadmapItem.filter({ node_id: nodeId });
  
  if (links.length === 0) {
    await base44.entities.ArchitectureNode.update(nodeId, { completion_score: 0 });
    return 0;
  }
  
  let weightedTotal = 0;
  let totalWeight = 0;
  
  for (const link of links) {
    let itemStatus = 'todo';
    let itemType = 'task';
    
    // Get status from linked items
    if (link.task_id) {
      const tasks = await base44.entities.JestTask.filter({ id: link.task_id });
      if (tasks.length) {
        itemStatus = tasks[0].status || 'todo';
        itemType = 'task';
      }
    } else if (link.stage_id) {
      const stages = await base44.entities.JestStage.filter({ id: link.stage_id });
      if (stages.length) {
        itemStatus = stages[0].status || 'planned';
        itemType = 'feature';
      }
    } else if (link.roadmap_id) {
      const roadmaps = await base44.entities.JestRoadmap.filter({ id: link.roadmap_id });
      if (roadmaps.length) {
        itemStatus = roadmaps[0].status || 'draft';
        itemType = 'epic';
      }
    }
    
    const weight = ITEM_TYPE_WEIGHTS[itemType] || 1;
    const progress = STATUS_PROGRESS[itemStatus] || 0;
    
    weightedTotal += weight * progress;
    totalWeight += weight;
  }
  
  const completionScore = totalWeight > 0 ? Math.round(weightedTotal / totalWeight) : 0;
  
  await base44.entities.ArchitectureNode.update(nodeId, { completion_score: completionScore });
  
  return completionScore;
}

export async function recalculateAllNodesCompletion() {
  const nodes = await getAllActiveNodes();
  
  for (const node of nodes) {
    await recalculateNodeCompletion(node.id);
  }
}

// === HEALTH PROPAGATION ===
export async function propagateHealthStatus(nodeId, newStatus) {
  const node = await getNodeById(nodeId);
  if (!node || !node.is_critical) return;
  
  // Get outgoing edges
  const { outgoing } = await getNodeEdges(nodeId);
  
  for (const edge of outgoing) {
    if (edge.criticality === 'critical' || edge.criticality === 'high') {
      // Propagate degraded status to dependents
      if (newStatus === 'down' || newStatus === 'degraded') {
        await base44.entities.ArchitectureNode.update(edge.to_node_id, {
          health_status: 'degraded'
        });
      }
    }
  }
}

// === CHANGE LOG ===
export async function logChange(data) {
  try {
    const user = await base44.auth.me();
    await base44.entities.ArchitectureChangeLog.create({
      ...data,
      changed_by: user?.email || 'system'
    });
  } catch (e) {
    console.error('Error logging change:', e);
  }
}

export async function getChangeLog(nodeId = null, limit = 50) {
  if (nodeId) {
    return base44.entities.ArchitectureChangeLog.filter({ node_id: nodeId }, '-created_date', limit);
  }
  return base44.entities.ArchitectureChangeLog.list('-created_date', limit);
}

// === GOVERNANCE RULES ===
export async function getGovernanceRules(category = null) {
  if (category) {
    return base44.entities.GovernanceRule.filter({ category, is_active: true });
  }
  return base44.entities.GovernanceRule.filter({ is_active: true });
}

export async function getGovernanceRule(key) {
  const rules = await base44.entities.GovernanceRule.filter({ key, is_active: true });
  return rules[0] || null;
}

// === TREE BUILDING ===
export async function buildArchitectureTree() {
  const nodes = await getAllActiveNodes();
  const edges = await getAllActiveEdges();
  
  // Build node map
  const nodeMap = {};
  for (const node of nodes) {
    nodeMap[node.id] = { ...node, children: [], edges: { incoming: [], outgoing: [] } };
  }
  
  // Assign children
  for (const node of nodes) {
    if (node.parent_id && nodeMap[node.parent_id]) {
      nodeMap[node.parent_id].children.push(nodeMap[node.id]);
    }
  }
  
  // Assign edges
  for (const edge of edges) {
    if (nodeMap[edge.from_node_id]) {
      nodeMap[edge.from_node_id].edges.outgoing.push(edge);
    }
    if (nodeMap[edge.to_node_id]) {
      nodeMap[edge.to_node_id].edges.incoming.push(edge);
    }
  }
  
  // Get root nodes (level 0 or no parent)
  const roots = nodes.filter(n => n.level === 0 || !n.parent_id).map(n => nodeMap[n.id]);
  
  return { roots, nodeMap, nodes, edges };
}

// === STATS ===
export async function getArchitectureStats() {
  const nodes = await getAllActiveNodes();
  const edges = await getAllActiveEdges();
  
  const byType = {};
  const byLevel = {};
  const byHealth = { operational: 0, degraded: 0, down: 0, maintenance: 0 };
  const byStatus = {};
  let totalCompletion = 0;
  let criticalCount = 0;
  
  for (const node of nodes) {
    byType[node.type] = (byType[node.type] || 0) + 1;
    byLevel[node.level] = (byLevel[node.level] || 0) + 1;
    byHealth[node.health_status || 'operational']++;
    byStatus[node.status] = (byStatus[node.status] || 0) + 1;
    totalCompletion += node.completion_score || 0;
    if (node.is_critical) criticalCount++;
  }
  
  return {
    totalNodes: nodes.length,
    totalEdges: edges.length,
    byType,
    byLevel,
    byHealth,
    byStatus,
    avgCompletion: nodes.length > 0 ? Math.round(totalCompletion / nodes.length) : 0,
    criticalCount
  };
}

// === EXPORT/IMPORT ===
export async function exportArchitecture() {
  const [nodes, edges, files, links] = await Promise.all([
    getAllActiveNodes(),
    getAllActiveEdges(),
    base44.entities.ArchitectureNodeFile.list(),
    base44.entities.ArchitectureNodeRoadmapItem.list()
  ]);
  
  return {
    exportedAt: new Date().toISOString(),
    nodes,
    edges,
    files,
    roadmapLinks: links
  };
}

export async function importArchitecture(data) {
  // Import nodes
  for (const node of data.nodes || []) {
    const { id, created_date, updated_date, ...nodeData } = node;
    await base44.entities.ArchitectureNode.create(nodeData);
  }
  
  // Import edges
  for (const edge of data.edges || []) {
    const { id, created_date, updated_date, ...edgeData } = edge;
    await base44.entities.ArchitectureEdge.create(edgeData);
  }
  
  await logChange({
    change_type: 'sync',
    change_summary: `Importação de arquitetura: ${data.nodes?.length || 0} nodes, ${data.edges?.length || 0} edges`
  });
}

export default {
  // Nodes
  createNode,
  updateNode,
  archiveNode,
  getNodeById,
  getNodeBySlug,
  getNodeChildren,
  getNodesByLevel,
  getNodesByType,
  getAllActiveNodes,
  
  // Edges
  createEdge,
  updateEdge,
  deleteEdge,
  toggleEdge,
  getNodeEdges,
  getAllActiveEdges,
  
  // Files
  linkFileToNode,
  getNodeFiles,
  unlinkFile,
  
  // Roadmap
  linkNodeToRoadmap,
  getNodeRoadmapLinks,
  unlinkNodeFromRoadmap,
  
  // Progress
  recalculateNodeCompletion,
  recalculateAllNodesCompletion,
  
  // Health
  propagateHealthStatus,
  
  // Change Log
  logChange,
  getChangeLog,
  
  // Governance
  getGovernanceRules,
  getGovernanceRule,
  
  // Tree
  buildArchitectureTree,
  
  // Stats
  getArchitectureStats,
  
  // Export/Import
  exportArchitecture,
  importArchitecture
};