import { base44 } from "@/api/base44Client";

/**
 * ArchitectureService - Servico centralizado para gestao do Canvas Nodal
 * Handles CRUD, hierarchy, progress calculation, roadmap sync, governance
 */

// Configuracao de tipos de node
export const NODE_TYPE_CONFIG = {
  PRODUCT: { 
    label: 'Produto', 
    icon: 'box', 
    color: '#8B5CF6', 
    bgColor: 'bg-purple-500/20',
    borderColor: 'border-purple-500/30',
    description: 'O sistema ou produto principal'
  },
  DOMAIN: { 
    label: 'Dominio', 
    icon: 'layers', 
    color: '#3B82F6',
    bgColor: 'bg-blue-500/20',
    borderColor: 'border-blue-500/30',
    description: 'Area de responsabilidade do sistema'
  },
  MODULE: { 
    label: 'Modulo', 
    icon: 'package', 
    color: '#10B981',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
    description: 'Modulo funcional do sistema'
  },
  SUBMODULE: { 
    label: 'Submodulo', 
    icon: 'puzzle', 
    color: '#6366F1',
    bgColor: 'bg-indigo-500/20',
    borderColor: 'border-indigo-500/30',
    description: 'Componente ou submodulo'
  },
  ENTITY: { 
    label: 'Entidade', 
    icon: 'file-json', 
    color: '#F59E0B',
    bgColor: 'bg-amber-500/20',
    borderColor: 'border-amber-500/30',
    description: 'Entidade de dados do sistema'
  },
  DB_TABLE: { 
    label: 'Tabela DB', 
    icon: 'database', 
    color: '#EF4444',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
    description: 'Tabela no banco de dados'
  },
  DB_VIEW: { 
    label: 'View DB', 
    icon: 'table', 
    color: '#EC4899',
    bgColor: 'bg-pink-500/20',
    borderColor: 'border-pink-500/30',
    description: 'View ou consulta materializada'
  },
  API_ENDPOINT: { 
    label: 'API', 
    icon: 'globe', 
    color: '#14B8A6',
    bgColor: 'bg-teal-500/20',
    borderColor: 'border-teal-500/30',
    description: 'Endpoint de API'
  },
  SERVICE: { 
    label: 'Servico', 
    icon: 'server', 
    color: '#8B5CF6',
    bgColor: 'bg-violet-500/20',
    borderColor: 'border-violet-500/30',
    description: 'Servico ou microservico'
  },
  JOB: { 
    label: 'Job', 
    icon: 'clock', 
    color: '#F97316',
    bgColor: 'bg-orange-500/20',
    borderColor: 'border-orange-500/30',
    description: 'Job agendado ou worker'
  },
  UI_SCREEN: { 
    label: 'Tela', 
    icon: 'monitor', 
    color: '#06B6D4',
    bgColor: 'bg-cyan-500/20',
    borderColor: 'border-cyan-500/30',
    description: 'Tela ou pagina do app'
  },
  UI_COMPONENT: { 
    label: 'Componente UI', 
    icon: 'component', 
    color: '#0EA5E9',
    bgColor: 'bg-sky-500/20',
    borderColor: 'border-sky-500/30',
    description: 'Componente reutilizavel de interface'
  },
  INTEGRATION: { 
    label: 'Integracao', 
    icon: 'plug', 
    color: '#A855F7',
    bgColor: 'bg-fuchsia-500/20',
    borderColor: 'border-fuchsia-500/30',
    description: 'Integracao com servico externo'
  },
  CONFIG: { 
    label: 'Configuracao', 
    icon: 'settings', 
    color: '#64748B',
    bgColor: 'bg-slate-500/20',
    borderColor: 'border-slate-500/30',
    description: 'Arquivo ou sistema de configuracao'
  },
  LOG_STREAM: { 
    label: 'Logs', 
    icon: 'scroll', 
    color: '#78716C',
    bgColor: 'bg-stone-500/20',
    borderColor: 'border-stone-500/30',
    description: 'Canal de logs ou observabilidade'
  },
  SECURITY_POLICY: { 
    label: 'Seguranca', 
    icon: 'shield', 
    color: '#DC2626',
    bgColor: 'bg-red-600/20',
    borderColor: 'border-red-600/30',
    description: 'Politica ou regra de seguranca'
  },
  OTHER: { 
    label: 'Outro', 
    icon: 'circle', 
    color: '#9CA3AF',
    bgColor: 'bg-gray-500/20',
    borderColor: 'border-gray-500/30',
    description: 'Elemento generico'
  }
};

export const STATUS_CONFIG = {
  IDEIA: { label: 'Ideia', color: '#9CA3AF', bgColor: 'bg-gray-500/20' },
  PLANEJADO: { label: 'Planejado', color: '#3B82F6', bgColor: 'bg-blue-500/20' },
  EM_DESENVOLVIMENTO: { label: 'Em Desenvolvimento', color: '#F59E0B', bgColor: 'bg-amber-500/20' },
  EM_TESTE: { label: 'Em Teste', color: '#8B5CF6', bgColor: 'bg-purple-500/20' },
  ATIVO: { label: 'Ativo', color: '#10B981', bgColor: 'bg-emerald-500/20' },
  DEPRECIADO: { label: 'Depreciado', color: '#EF4444', bgColor: 'bg-red-500/20' }
};

export const RISK_CONFIG = {
  BAIXO: { label: 'Baixo', color: '#10B981' },
  MEDIO: { label: 'Medio', color: '#F59E0B' },
  ALTO: { label: 'Alto', color: '#F97316' },
  CRITICO: { label: 'Critico', color: '#EF4444' }
};

export const RELATION_CONFIG = {
  DEPENDE_DE: { label: 'Depende de', style: 'solid', color: '#6366F1' },
  COMUNICA_COM: { label: 'Comunica com', style: 'dashed', color: '#10B981' },
  PERSISTE_DADOS_EM: { label: 'Persiste dados em', style: 'solid', color: '#EF4444' },
  EXPOE_PARA: { label: 'Expoe para', style: 'solid', color: '#3B82F6' },
  USA_CONFIG_DE: { label: 'Usa config de', style: 'dotted', color: '#64748B' },
  LOGA_EM: { label: 'Loga em', style: 'dotted', color: '#78716C' },
  COMPOE: { label: 'Compoe', style: 'solid', color: '#8B5CF6' },
  HERDA_DE: { label: 'Herda de', style: 'dashed', color: '#A855F7' },
  OUTRO: { label: 'Relacionado', style: 'dotted', color: '#9CA3AF' }
};

class ArchitectureService {

  // ==================== NODES CRUD ====================

  async listNodes(filters = {}, sort = 'sort_order', limit = 500) {
    return base44.entities.ArchitectureNode.filter(
      { is_active: true, ...filters },
      sort,
      limit
    );
  }

  async getNode(id) {
    const nodes = await base44.entities.ArchitectureNode.filter({ id });
    return nodes[0] || null;
  }

  async getNodeBySlug(slug) {
    const nodes = await base44.entities.ArchitectureNode.filter({ slug, is_active: true });
    return nodes[0] || null;
  }

  async getNodeChildren(parentId) {
    return base44.entities.ArchitectureNode.filter(
      { parent_id: parentId, is_active: true },
      'sort_order',
      100
    );
  }

  async getNodeHierarchy() {
    const allNodes = await this.listNodes();
    return this.buildTree(allNodes);
  }

  buildTree(nodes, parentId = null) {
    return nodes
      .filter(n => n.parent_id === parentId)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map(node => ({
        ...node,
        children: this.buildTree(nodes, node.id)
      }));
  }

  async createNode(data, actorEmail) {
    const node = await base44.entities.ArchitectureNode.create({
      ...data,
      is_active: true,
      completion_score: 0,
      slug: data.slug || this.generateSlug(data.name)
    });

    await this.logChange({
      node_id: node.id,
      action: 'CREATE',
      changed_by: actorEmail,
      change_summary: `Criado node "${node.name}" do tipo ${NODE_TYPE_CONFIG[node.node_type]?.label || node.node_type}`,
      affected_nodes: [node.id]
    });

    return node;
  }

  async updateNode(id, data, actorEmail) {
    const previous = await this.getNode(id);
    await base44.entities.ArchitectureNode.update(id, data);
    const updated = await this.getNode(id);

    await this.logChange({
      node_id: id,
      action: 'UPDATE',
      changed_by: actorEmail,
      change_summary: `Atualizado node "${updated.name}"`,
      change_details: { before: previous, after: updated },
      affected_nodes: [id]
    });

    return updated;
  }

  async deleteNode(id, actorEmail, hardDelete = false) {
    const node = await this.getNode(id);
    
    if (hardDelete) {
      await base44.entities.ArchitectureNode.delete(id);
    } else {
      await base44.entities.ArchitectureNode.update(id, { 
        is_active: false, 
        status: 'DEPRECIADO' 
      });
    }

    await this.logChange({
      node_id: id,
      action: 'DELETE',
      changed_by: actorEmail,
      change_summary: `${hardDelete ? 'Removido' : 'Depreciado'} node "${node?.name}"`,
      affected_nodes: [id]
    });
  }

  generateSlug(name) {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  // ==================== EDGES CRUD ====================

  async listEdges(filters = {}) {
    return base44.entities.ArchitectureEdge.filter(filters, 'created_date', 1000);
  }

  async getNodeEdges(nodeId) {
    const [outgoing, incoming] = await Promise.all([
      base44.entities.ArchitectureEdge.filter({ from_node_id: nodeId }),
      base44.entities.ArchitectureEdge.filter({ to_node_id: nodeId })
    ]);
    return { outgoing, incoming };
  }

  async createEdge(data, actorEmail) {
    const edge = await base44.entities.ArchitectureEdge.create(data);

    await this.logChange({
      action: 'LINK',
      changed_by: actorEmail,
      change_summary: `Criada conexao "${RELATION_CONFIG[data.relation_type]?.label}" entre nodes`,
      affected_nodes: [data.from_node_id, data.to_node_id]
    });

    return edge;
  }

  async deleteEdge(id, actorEmail) {
    const edge = await base44.entities.ArchitectureEdge.filter({ id });
    await base44.entities.ArchitectureEdge.delete(id);

    if (edge[0]) {
      await this.logChange({
        action: 'UNLINK',
        changed_by: actorEmail,
        change_summary: `Removida conexao entre nodes`,
        affected_nodes: [edge[0].from_node_id, edge[0].to_node_id]
      });
    }
  }

  // ==================== FILES ====================

  async getNodeFiles(nodeId) {
    return base44.entities.ArchitectureNodeFile.filter({ node_id: nodeId }, 'file_type');
  }

  async addNodeFile(nodeId, fileData, actorEmail) {
    const file = await base44.entities.ArchitectureNodeFile.create({
      ...fileData,
      node_id: nodeId
    });

    await this.logChange({
      node_id: nodeId,
      action: 'UPDATE',
      changed_by: actorEmail,
      change_summary: `Adicionado arquivo "${fileData.file_path}" ao node`,
      affected_nodes: [nodeId]
    });

    return file;
  }

  async removeNodeFile(fileId, actorEmail) {
    const files = await base44.entities.ArchitectureNodeFile.filter({ id: fileId });
    if (files[0]) {
      await base44.entities.ArchitectureNodeFile.delete(fileId);
      await this.logChange({
        node_id: files[0].node_id,
        action: 'UPDATE',
        changed_by: actorEmail,
        change_summary: `Removido arquivo do node`,
        affected_nodes: [files[0].node_id]
      });
    }
  }

  // ==================== ROADMAP INTEGRATION ====================

  async getNodeRoadmapItems(nodeId) {
    const links = await base44.entities.ArchitectureNodeRoadmapLink.filter({ node_id: nodeId });
    if (links.length === 0) return [];

    const itemIds = links.map(l => l.roadmap_item_id);
    const items = await Promise.all(
      itemIds.map(id => base44.entities.RoadmapItem.filter({ id }))
    );

    return items.flat().map((item, i) => ({
      ...item,
      relation_role: links[i]?.relation_role
    }));
  }

  async linkNodeToRoadmapItem(nodeId, roadmapItemId, role = 'IMPLEMENTA', actorEmail) {
    const existing = await base44.entities.ArchitectureNodeRoadmapLink.filter({
      node_id: nodeId,
      roadmap_item_id: roadmapItemId
    });

    if (existing.length > 0) return existing[0];

    const link = await base44.entities.ArchitectureNodeRoadmapLink.create({
      node_id: nodeId,
      roadmap_item_id: roadmapItemId,
      relation_role: role
    });

    await this.recalculateNodeCompletion(nodeId);

    await this.logChange({
      node_id: nodeId,
      roadmap_item_id: roadmapItemId,
      action: 'LINK',
      changed_by: actorEmail,
      change_summary: `Vinculado node a item do roadmap`,
      affected_nodes: [nodeId],
      affected_items: [roadmapItemId]
    });

    return link;
  }

  async unlinkNodeFromRoadmapItem(nodeId, roadmapItemId, actorEmail) {
    const links = await base44.entities.ArchitectureNodeRoadmapLink.filter({
      node_id: nodeId,
      roadmap_item_id: roadmapItemId
    });

    for (const link of links) {
      await base44.entities.ArchitectureNodeRoadmapLink.delete(link.id);
    }

    await this.recalculateNodeCompletion(nodeId);

    await this.logChange({
      node_id: nodeId,
      roadmap_item_id: roadmapItemId,
      action: 'UNLINK',
      changed_by: actorEmail,
      change_summary: `Desvinculado node de item do roadmap`,
      affected_nodes: [nodeId],
      affected_items: [roadmapItemId]
    });
  }

  // ==================== PROGRESS CALCULATION ====================

  async recalculateNodeCompletion(nodeId) {
    const items = await this.getNodeRoadmapItems(nodeId);
    
    if (items.length === 0) {
      await base44.entities.ArchitectureNode.update(nodeId, { completion_score: 0 });
      return 0;
    }

    const statusProgress = {
      'done': 100,
      'in_progress': 50,
      'planned': 10,
      'backlog': 0,
      'blocked': 25
    };

    const typeWeight = {
      'roadmap': 3,
      'stage': 2,
      'task': 1
    };

    let weightedTotal = 0;
    let totalWeight = 0;

    for (const item of items) {
      const weight = typeWeight[item.item_type] || 1;
      const progress = statusProgress[item.status] || 0;
      weightedTotal += weight * progress;
      totalWeight += weight * 100;
    }

    const score = totalWeight > 0 ? Math.round((weightedTotal / totalWeight) * 100) : 0;
    
    await base44.entities.ArchitectureNode.update(nodeId, { completion_score: score });

    // Recalculate parent
    const node = await this.getNode(nodeId);
    if (node?.parent_id) {
      await this.recalculateNodeCompletionFromChildren(node.parent_id);
    }

    return score;
  }

  async recalculateNodeCompletionFromChildren(nodeId) {
    const children = await this.getNodeChildren(nodeId);
    
    if (children.length === 0) return;

    const avgScore = children.reduce((sum, c) => sum + (c.completion_score || 0), 0) / children.length;
    await base44.entities.ArchitectureNode.update(nodeId, { 
      completion_score: Math.round(avgScore) 
    });

    const node = await this.getNode(nodeId);
    if (node?.parent_id) {
      await this.recalculateNodeCompletionFromChildren(node.parent_id);
    }
  }

  async recalculateAllNodes() {
    const nodes = await this.listNodes();
    
    // Start from leaf nodes (highest level) and work up
    const sortedNodes = nodes.sort((a, b) => (b.level || 0) - (a.level || 0));
    
    for (const node of sortedNodes) {
      await this.recalculateNodeCompletion(node.id);
    }
  }

  // ==================== STATISTICS ====================

  async getArchitectureStats() {
    const nodes = await this.listNodes();
    const edges = await this.listEdges();

    const byType = {};
    const byStatus = {};
    let totalCompletion = 0;

    nodes.forEach(node => {
      byType[node.node_type] = (byType[node.node_type] || 0) + 1;
      byStatus[node.status] = (byStatus[node.status] || 0) + 1;
      totalCompletion += node.completion_score || 0;
    });

    return {
      totalNodes: nodes.length,
      totalEdges: edges.length,
      byType,
      byStatus,
      averageCompletion: nodes.length > 0 ? Math.round(totalCompletion / nodes.length) : 0,
      activeNodes: nodes.filter(n => n.status === 'ATIVO').length,
      inDevelopment: nodes.filter(n => n.status === 'EM_DESENVOLVIMENTO').length
    };
  }

  // ==================== GOVERNANCE ====================

  async getActiveGovernanceRules() {
    return base44.entities.GovernanceRule.filter(
      { is_active: true },
      '-priority',
      100
    );
  }

  async getGovernanceRule(key) {
    const rules = await base44.entities.GovernanceRule.filter({ rule_key: key, is_active: true });
    return rules[0] || null;
  }

  // ==================== CHANGE LOG ====================

  async logChange(data) {
    return base44.entities.ArchitectureChangeLog.create(data);
  }

  async getChangeLog(nodeId = null, limit = 50) {
    const filter = nodeId ? { node_id: nodeId } : {};
    return base44.entities.ArchitectureChangeLog.filter(filter, '-created_date', limit);
  }

  // ==================== AUTO-SYNC FROM ROADMAP ====================

  async syncNodeFromRoadmapItem(roadmapItem, actorEmail) {
    // Check if node already exists for this module
    const existingNode = await this.getNodeBySlug(this.generateSlug(roadmapItem.title));
    
    if (existingNode) {
      // Update existing
      await this.updateNode(existingNode.id, {
        status: this.mapRoadmapStatusToNodeStatus(roadmapItem.status),
        description_simple: existingNode.description_simple || roadmapItem.description
      }, actorEmail);

      await this.linkNodeToRoadmapItem(existingNode.id, roadmapItem.id, 'IMPLEMENTA', actorEmail);
      return existingNode;
    }

    // Determine node type based on roadmap item
    const nodeType = this.inferNodeTypeFromRoadmapItem(roadmapItem);
    const level = this.inferLevelFromRoadmapItem(roadmapItem);

    // Create new node
    const newNode = await this.createNode({
      name: roadmapItem.title,
      node_type: nodeType,
      level,
      status: this.mapRoadmapStatusToNodeStatus(roadmapItem.status),
      description_simple: roadmapItem.description,
      description_technical: roadmapItem.details?.technical_notes,
      tags: roadmapItem.tags
    }, actorEmail);

    await this.linkNodeToRoadmapItem(newNode.id, roadmapItem.id, 'IMPLEMENTA', actorEmail);
    
    return newNode;
  }

  mapRoadmapStatusToNodeStatus(roadmapStatus) {
    const mapping = {
      'done': 'ATIVO',
      'in_progress': 'EM_DESENVOLVIMENTO',
      'planned': 'PLANEJADO',
      'backlog': 'IDEIA',
      'blocked': 'EM_DESENVOLVIMENTO'
    };
    return mapping[roadmapStatus] || 'PLANEJADO';
  }

  inferNodeTypeFromRoadmapItem(item) {
    const category = item.category?.toLowerCase();
    const type = item.type?.toLowerCase();
    
    if (category === 'frontend' || type === 'page') return 'UI_SCREEN';
    if (type === 'component') return 'UI_COMPONENT';
    if (category === 'backend' || type === 'service') return 'SERVICE';
    if (category === 'database' || type === 'entity') return 'ENTITY';
    if (category === 'api') return 'API_ENDPOINT';
    if (category === 'integration') return 'INTEGRATION';
    if (item.item_type === 'roadmap') return 'DOMAIN';
    if (item.item_type === 'stage') return 'MODULE';
    
    return 'SUBMODULE';
  }

  inferLevelFromRoadmapItem(item) {
    if (item.item_type === 'roadmap') return 1;
    if (item.item_type === 'stage') return 2;
    return 3;
  }
}

export const architectureService = new ArchitectureService();
export default architectureService;