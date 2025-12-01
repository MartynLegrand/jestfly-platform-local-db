import { base44 } from "@/api/base44Client";

/**
 * ArchitectureService - Gerencia a arquitetura REAL da plataforma
 * 
 * IMPORTANTE: Este serviço controla componentes REAIS.
 * - Cada node representa um componente/serviço/entidade REAL
 * - O config_payload pode alterar comportamento REAL da UI
 * - Desligar uma conexão crítica PROPAGA falhas
 */
export const ArchitectureService = {
  // === NODES ===
  async listNodes(filters = {}) {
    return base44.entities.ArchitectureNode.filter({
      is_active: true,
      ...filters
    }, 'sort_order');
  },

  async getNode(id) {
    const results = await base44.entities.ArchitectureNode.filter({ id });
    return results[0] || null;
  },

  async getNodeBySlug(slug) {
    const results = await base44.entities.ArchitectureNode.filter({ slug, is_active: true });
    return results[0] || null;
  },

  async getNodeChildren(parentId) {
    return base44.entities.ArchitectureNode.filter({
      parent_id: parentId,
      is_active: true
    }, 'sort_order');
  },

  async createNode(data) {
    const slug = data.slug || data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return base44.entities.ArchitectureNode.create({
      ...data,
      slug,
      is_active: true,
      health_status: 'operational',
      completion_score: data.status === 'active' ? 100 : 0
    });
  },

  async updateNode(id, data) {
    const updated = await base44.entities.ArchitectureNode.update(id, {
      ...data,
      version: (data.version || 1) + 1
    });
    
    // Se mudou health_status, propagar para dependentes
    if (data.health_status) {
      await this.propagateHealthStatus(id, data.health_status);
    }
    
    return updated;
  },

  async archiveNode(id) {
    return base44.entities.ArchitectureNode.update(id, { is_active: false });
  },

  // === EDGES (CONEXÕES) ===
  async listEdges(filters = {}) {
    return base44.entities.ArchitectureEdge.filter({
      is_active: true,
      ...filters
    });
  },

  async getNodeEdges(nodeId) {
    const allEdges = await this.listEdges();
    return {
      incoming: allEdges.filter(e => e.to_node_id === nodeId),
      outgoing: allEdges.filter(e => e.from_node_id === nodeId)
    };
  },

  async createEdge(data) {
    return base44.entities.ArchitectureEdge.create({
      ...data,
      is_active: true
    });
  },

  async updateEdge(id, data) {
    return base44.entities.ArchitectureEdge.update(id, data);
  },

  async toggleEdge(id, isActive) {
    const edge = await base44.entities.ArchitectureEdge.filter({ id });
    if (!edge[0]) return null;
    
    await base44.entities.ArchitectureEdge.update(id, { is_active: isActive });
    
    // Se desligou uma conexão crítica, propagar impacto
    if (!isActive && (edge[0].criticality === 'critical' || edge[0].relation_type === 'hard_dependency')) {
      await this.propagateConnectionFailure(edge[0]);
    }
    
    return edge[0];
  },

  async deleteEdge(id) {
    return base44.entities.ArchitectureEdge.delete(id);
  },

  // === PROPAGAÇÃO DE FALHAS (CORE FEATURE) ===
  async propagateHealthStatus(nodeId, status) {
    // Buscar todos os nodes que dependem deste
    const edges = await this.listEdges();
    const dependentEdges = edges.filter(e => 
      e.from_node_id === nodeId && 
      e.is_active && 
      (e.relation_type === 'hard_dependency' || e.criticality === 'critical')
    );

    for (const edge of dependentEdges) {
      const dependentNode = await this.getNode(edge.to_node_id);
      if (!dependentNode) continue;

      // Se o node fonte está down, propagar para dependentes
      if (status === 'down') {
        await this.updateNode(edge.to_node_id, { 
          health_status: 'degraded',
          // Não sobrescrever se já está down
        });
      }
      // Se voltou a funcionar, verificar se pode restaurar
      else if (status === 'operational') {
        const canRestore = await this.checkCanRestore(edge.to_node_id);
        if (canRestore) {
          await this.updateNode(edge.to_node_id, { health_status: 'operational' });
        }
      }
    }
  },

  async propagateConnectionFailure(edge) {
    // Quando uma conexão crítica é desligada
    const targetNode = await this.getNode(edge.to_node_id);
    if (!targetNode) return;

    // Marcar o node alvo como degraded
    await this.updateNode(edge.to_node_id, {
      health_status: 'degraded'
    });

    // Continuar propagando para dependentes do alvo
    await this.propagateHealthStatus(edge.to_node_id, 'degraded');
  },

  async checkCanRestore(nodeId) {
    // Verificar se todas as dependências críticas estão operacionais
    const edges = await this.listEdges();
    const incomingCritical = edges.filter(e => 
      e.to_node_id === nodeId && 
      e.is_active && 
      (e.relation_type === 'hard_dependency' || e.criticality === 'critical')
    );

    for (const edge of incomingCritical) {
      const sourceNode = await this.getNode(edge.from_node_id);
      if (!sourceNode || sourceNode.health_status !== 'operational') {
        return false;
      }
    }
    return true;
  },

  // === ÁRVORE COMPLETA ===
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

  // === CONFIG PAYLOAD - CONTROLE REAL DA UI ===
  async getNodeConfig(nodeId) {
    const node = await this.getNode(nodeId);
    return node?.config_payload || {};
  },

  async updateNodeConfig(nodeId, configPayload) {
    return this.updateNode(nodeId, { config_payload: configPayload });
  },

  // Aplica configuração de um node na UI real
  getComponentConfig(node) {
    if (!node?.config_payload) return null;
    
    const config = node.config_payload;
    return {
      componentName: config.component_name,
      filePath: config.file_path,
      props: config.default_props || {},
      featureFlags: config.feature_flags || {},
      isEnabled: node.health_status === 'operational' && node.is_active
    };
  },

  // === LINK COM ROADMAP ===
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

  // === RECALCULAR COMPLETION BASEADO EM ROADMAP ===
  async recalculateNodeCompletion(nodeId) {
    const node = await this.getNode(nodeId);
    if (!node) return 0;

    const stageIds = node.linked_stage_ids || [];
    if (stageIds.length === 0) {
      const children = await this.getNodeChildren(nodeId);
      if (children.length === 0) return node.completion_score || 0;

      const total = children.reduce((sum, c) => sum + (c.completion_score || 0), 0);
      const progress = Math.round(total / children.length);
      await this.updateNode(nodeId, { completion_score: progress });
      return progress;
    }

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

  // === HELPERS ===
  getIconForType(type) {
    const iconMap = {
      product: 'Layers',
      domain: 'FolderKanban',
      module: 'Package',
      submodule: 'Component',
      entity: 'Database',
      db_table: 'Table2',
      api_endpoint: 'Code2',
      service: 'Server',
      job: 'Clock',
      ui_screen: 'Monitor',
      ui_component: 'LayoutGrid',
      integration: 'Plug',
      config: 'Settings',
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
      api_endpoint: '#6366F1',
      service: '#8B5CF6',
      job: '#F97316',
      ui_screen: '#06B6D4',
      ui_component: '#84CC16',
      integration: '#A855F7',
      config: '#6B7280',
      security_policy: '#DC2626',
      other: '#9CA3AF'
    };
    return colorMap[type] || '#6B7280';
  },

  getHealthColor(status) {
    const colors = {
      operational: '#10B981',
      degraded: '#F59E0B',
      down: '#EF4444',
      maintenance: '#6B7280'
    };
    return colors[status] || '#6B7280';
  },

  getStatusLabel(status) {
    const labels = {
      idea: 'Ideia',
      planned: 'Planejado',
      in_development: 'Em Dev',
      testing: 'Testando',
      active: 'Ativo',
      deprecated: 'Depreciado'
    };
    return labels[status] || status;
  },

  getHealthLabel(status) {
    const labels = {
      operational: 'Operacional',
      degraded: 'Degradado',
      down: 'Offline',
      maintenance: 'Manutenção'
    };
    return labels[status] || status;
  }
};

export default ArchitectureService;