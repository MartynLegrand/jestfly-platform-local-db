import { base44 } from "@/api/base44Client";

// Architecture Canvas Service
export const ArchitectureService = {
  // === NODES ===
  async listNodes(filters = {}) {
    return base44.entities.ArchitectureNode.filter({
      is_active: true,
      ...filters
    }, 'sort_order');
  },

  async getNodesByLevel(level) {
    return base44.entities.ArchitectureNode.filter({
      level,
      is_active: true
    }, 'sort_order');
  },

  async getNodeChildren(parentId) {
    return base44.entities.ArchitectureNode.filter({
      parent_id: parentId,
      is_active: true
    }, 'sort_order');
  },

  async getNode(id) {
    const results = await base44.entities.ArchitectureNode.filter({ id });
    return results[0] || null;
  },

  async createNode(data) {
    const slug = data.slug || data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return base44.entities.ArchitectureNode.create({
      ...data,
      slug,
      is_active: true,
      completion_score: 0
    });
  },

  async updateNode(id, data) {
    return base44.entities.ArchitectureNode.update(id, data);
  },

  async archiveNode(id) {
    return base44.entities.ArchitectureNode.update(id, { is_active: false });
  },

  // === EDGES ===
  async listEdges() {
    return base44.entities.ArchitectureEdge.list();
  },

  async getNodeEdges(nodeId) {
    const allEdges = await this.listEdges();
    return allEdges.filter(e => e.from_node_id === nodeId || e.to_node_id === nodeId);
  },

  async createEdge(data) {
    return base44.entities.ArchitectureEdge.create(data);
  },

  async deleteEdge(id) {
    return base44.entities.ArchitectureEdge.delete(id);
  },

  // === TREE STRUCTURE ===
  async getFullTree() {
    const nodes = await this.listNodes();
    const edges = await this.listEdges();

    // Build hierarchy
    const nodeMap = {};
    nodes.forEach(n => {
      nodeMap[n.id] = { ...n, children: [] };
    });

    const roots = [];
    nodes.forEach(n => {
      if (n.parent_id && nodeMap[n.parent_id]) {
        nodeMap[n.parent_id].children.push(nodeMap[n.id]);
      } else if (!n.parent_id || n.level === 0) {
        roots.push(nodeMap[n.id]);
      }
    });

    return { roots, nodes, edges, nodeMap };
  },

  // === LINK TO ROADMAP ===
  async linkNodeToRoadmap(nodeId, roadmapId) {
    const node = await this.getNode(nodeId);
    const currentLinks = node?.linked_roadmap_ids || [];
    if (!currentLinks.includes(roadmapId)) {
      await this.updateNode(nodeId, {
        linked_roadmap_ids: [...currentLinks, roadmapId]
      });
    }
  },

  async linkNodeToStage(nodeId, stageId) {
    const node = await this.getNode(nodeId);
    const currentLinks = node?.linked_stage_ids || [];
    if (!currentLinks.includes(stageId)) {
      await this.updateNode(nodeId, {
        linked_stage_ids: [...currentLinks, stageId]
      });
    }
  },

  // === RECALCULATE COMPLETION ===
  async recalculateNodeCompletion(nodeId) {
    const node = await this.getNode(nodeId);
    if (!node) return 0;

    // Get linked stages and calculate
    const stageIds = node.linked_stage_ids || [];
    if (stageIds.length === 0) {
      // Check children
      const children = await this.getNodeChildren(nodeId);
      if (children.length === 0) return node.completion_score || 0;

      const total = children.reduce((sum, c) => sum + (c.completion_score || 0), 0);
      const progress = Math.round(total / children.length);
      await this.updateNode(nodeId, { completion_score: progress });
      return progress;
    }

    // Calculate from stages
    let total = 0;
    for (const stageId of stageIds) {
      const stages = await base44.entities.JestStage.filter({ id: stageId });
      if (stages[0]) {
        total += stages[0].progress_percent || 0;
      }
    }

    const progress = stageIds.length > 0 ? Math.round(total / stageIds.length) : 0;
    await this.updateNode(nodeId, { completion_score: progress });
    return progress;
  },

  // === ICON MAPPING ===
  getIconForType(type) {
    const iconMap = {
      product: 'Layers',
      domain: 'FolderKanban',
      module: 'Package',
      submodule: 'Component',
      entity: 'Database',
      db_table: 'Table2',
      db_view: 'Eye',
      api_endpoint: 'Code2',
      service: 'Server',
      job: 'Clock',
      ui_screen: 'Monitor',
      ui_component: 'LayoutGrid',
      integration: 'Plug',
      config: 'Settings',
      log_stream: 'FileText',
      security_policy: 'Shield',
      other: 'Box'
    };
    return iconMap[type] || 'Box';
  },

  getColorForType(type) {
    const colorMap = {
      product: '#8B5CF6',
      domain: '#3B82F6',
      module: '#10B981',
      submodule: '#14B8A6',
      entity: '#F59E0B',
      db_table: '#EF4444',
      db_view: '#EC4899',
      api_endpoint: '#6366F1',
      service: '#8B5CF6',
      job: '#F97316',
      ui_screen: '#06B6D4',
      ui_component: '#84CC16',
      integration: '#A855F7',
      config: '#6B7280',
      log_stream: '#64748B',
      security_policy: '#DC2626',
      other: '#9CA3AF'
    };
    return colorMap[type] || '#6B7280';
  },

  getStatusLabel(status) {
    const labels = {
      idea: 'Ideia',
      planned: 'Planejado',
      in_development: 'Em Desenvolvimento',
      testing: 'Em Teste',
      active: 'Ativo',
      deprecated: 'Depreciado'
    };
    return labels[status] || status;
  }
};

export default ArchitectureService;