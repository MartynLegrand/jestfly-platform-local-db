import { base44 } from "@/api/base44Client";
import { MODULE_REGISTRY, getModuleConfig, canDisableModule } from "@/components/architecture/ModuleRegistry";

/**
 * ArchitectureService - Gerencia a arquitetura REAL da plataforma
 * 
 * IMPORTANTE: Este serviço controla componentes REAIS.
 * - Cada node representa um componente/serviço/entidade REAL
 * - O config_payload pode alterar comportamento REAL da UI
 * - Desligar uma conexão crítica PROPAGA falhas
 * - Nodes linkados ao ModuleRegistry controlam módulos reais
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
  },

  // === CONTROLE REAL DE MÓDULOS ===
  
  /**
   * Verifica se um módulo pode ser desabilitado
   */
  canDisableNode(node) {
    if (!node?.slug) return true;
    const registryConfig = getModuleConfig(node.slug);
    if (!registryConfig) return true;
    return registryConfig.canDisable !== false;
  },

  /**
   * Desabilita um módulo (muda health_status para 'down')
   * Só funciona se o módulo permitir desabilitação
   */
  async disableModule(nodeId) {
    const node = await this.getNode(nodeId);
    if (!node) throw new Error('Node não encontrado');
    
    if (!this.canDisableNode(node)) {
      throw new Error(`Módulo "${node.name}" não pode ser desabilitado`);
    }

    await this.updateNode(nodeId, { health_status: 'down' });
    await this.propagateHealthStatus(nodeId, 'down');
    
    return { success: true, message: `Módulo ${node.name} desabilitado` };
  },

  /**
   * Habilita um módulo (muda health_status para 'operational')
   */
  async enableModule(nodeId) {
    const canRestore = await this.checkCanRestore(nodeId);
    if (!canRestore) {
      throw new Error('Não é possível habilitar: dependências offline');
    }

    await this.updateNode(nodeId, { health_status: 'operational' });
    await this.propagateHealthStatus(nodeId, 'operational');
    
    return { success: true };
  },

  /**
   * Toggle rápido de módulo
   */
  async toggleModule(nodeId) {
    const node = await this.getNode(nodeId);
    if (!node) throw new Error('Node não encontrado');

    if (node.health_status === 'operational') {
      return this.disableModule(nodeId);
    } else {
      return this.enableModule(nodeId);
    }
  },

  /**
   * Obtém info de impacto ao desabilitar um módulo
   */
  async getDisableImpact(nodeId) {
    const edges = await this.listEdges();
    const affectedNodes = [];

    // Encontrar todos os nodes que dependem deste
    const findDependents = async (sourceId, visited = new Set()) => {
      if (visited.has(sourceId)) return;
      visited.add(sourceId);

      const dependentEdges = edges.filter(e => 
        e.from_node_id === sourceId && 
        e.is_active &&
        (e.relation_type === 'hard_dependency' || e.criticality === 'critical')
      );

      for (const edge of dependentEdges) {
        const node = await this.getNode(edge.to_node_id);
        if (node && !affectedNodes.find(n => n.id === node.id)) {
          affectedNodes.push(node);
          await findDependents(edge.to_node_id, visited);
        }
      }
    };

    await findDependents(nodeId);

    return {
      affectedCount: affectedNodes.length,
      affectedNodes,
      hasCritical: affectedNodes.some(n => n.is_critical),
      impact: affectedNodes.length === 0 ? 'none' :
              affectedNodes.some(n => n.is_critical) ? 'critical' :
              affectedNodes.length > 3 ? 'high' : 'medium'
    };
  },

  /**
   * Obtém estatísticas de saúde geral
   */
  async getHealthStats() {
    const nodes = await this.listNodes();
    
    return {
      total: nodes.length,
      operational: nodes.filter(n => n.health_status === 'operational').length,
      degraded: nodes.filter(n => n.health_status === 'degraded').length,
      down: nodes.filter(n => n.health_status === 'down').length,
      maintenance: nodes.filter(n => n.health_status === 'maintenance').length,
      critical: nodes.filter(n => n.is_critical).length,
      criticalDown: nodes.filter(n => n.is_critical && n.health_status === 'down').length
    };
  },

  /**
   * Obtém nodes por tipo para organização no canvas
   */
  async getNodesByType() {
    const nodes = await this.listNodes();
    const byType = {};
    
    nodes.forEach(node => {
      const type = node.type || 'other';
      if (!byType[type]) byType[type] = [];
      byType[type].push(node);
    });

    return byType;
  },

  /**
   * Importa estrutura de um projeto existente
   * Cria nodes baseados nos arquivos reais
   */
  async importFromProject(projectStructure) {
    const created = [];

    for (const item of projectStructure) {
      const existingNode = await this.getNodeBySlug(item.slug);
      if (!existingNode) {
        const node = await this.createNode({
          name: item.name,
          slug: item.slug,
          type: item.type,
          level: item.level || 0,
          parent_id: item.parent_id,
          short_label: item.short_label || item.name,
          config_payload: {
            file_path: item.file_path,
            component_name: item.component_name,
            entity_name: item.entity_name
          }
        });
        created.push(node);
      }
    }

    return created;
  },

  /**
   * Exporta arquitetura atual como JSON
   */
  async exportArchitecture() {
    const { nodes, edges } = await this.getFullTree();
    
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      nodes: nodes.map(n => ({
        id: n.id,
        name: n.name,
        slug: n.slug,
        type: n.type,
        level: n.level,
        parent_id: n.parent_id,
        health_status: n.health_status,
        is_critical: n.is_critical,
        config_payload: n.config_payload,
        position_x: n.position_x,
        position_y: n.position_y
      })),
      edges: edges.map(e => ({
        from_node_id: e.from_node_id,
        to_node_id: e.to_node_id,
        relation_type: e.relation_type,
        criticality: e.criticality,
        is_active: e.is_active
      }))
    };
  }
};

export default ArchitectureService;