import { base44 } from "@/api/base44Client";

/**
 * RoadmapService - Serviço centralizado para gestão de roadmaps
 * Handles CRUD, progress calculation, hierarchy, and logging
 */
class RoadmapService {
  
  // ==================== CRUD Operations ====================
  
  async listRoadmaps(filters = {}, sort = '-created_date', limit = 100) {
    const items = await base44.entities.RoadmapItem.filter(
      { item_type: 'roadmap', record_status: 'active', ...filters },
      sort,
      limit
    );
    return items;
  }
  
  async listStages(roadmapId, sort = 'order', limit = 100) {
    const items = await base44.entities.RoadmapItem.filter(
      { item_type: 'stage', parent_id: roadmapId, record_status: 'active' },
      sort,
      limit
    );
    return items;
  }
  
  async listTasks(stageId, sort = 'order', limit = 200) {
    const items = await base44.entities.RoadmapItem.filter(
      { item_type: 'task', parent_id: stageId, record_status: 'active' },
      sort,
      limit
    );
    return items;
  }
  
  async getItem(id) {
    const items = await base44.entities.RoadmapItem.filter({ id });
    return items[0] || null;
  }
  
  async getFullRoadmap(roadmapId) {
    const roadmap = await this.getItem(roadmapId);
    if (!roadmap) return null;
    
    const stages = await this.listStages(roadmapId);
    const stagesWithTasks = await Promise.all(
      stages.map(async (stage) => {
        const tasks = await this.listTasks(stage.id);
        return { ...stage, tasks };
      })
    );
    
    return { ...roadmap, stages: stagesWithTasks };
  }
  
  async createItem(data, actorEmail) {
    const item = await base44.entities.RoadmapItem.create({
      ...data,
      record_status: 'active',
      progress: data.progress || 0,
      order: data.order || 0
    });
    
    await this.logAction(item.id, 'create', actorEmail, null, item);
    return item;
  }
  
  async updateItem(id, data, actorEmail) {
    const previous = await this.getItem(id);
    await base44.entities.RoadmapItem.update(id, data);
    const updated = await this.getItem(id);
    
    await this.logAction(id, 'update', actorEmail, previous, updated);
    
    // Recalculate parent progress if status changed
    if (previous.status !== updated.status || previous.progress !== updated.progress) {
      await this.recalculateParentProgress(updated.parent_id);
    }
    
    return updated;
  }
  
  async archiveItem(id, actorEmail) {
    const previous = await this.getItem(id);
    await base44.entities.RoadmapItem.update(id, { record_status: 'archived' });
    await this.logAction(id, 'archive', actorEmail, previous, { record_status: 'archived' });
    
    // Archive children too
    if (previous.item_type === 'roadmap') {
      const stages = await this.listStages(id);
      for (const stage of stages) {
        await this.archiveItem(stage.id, actorEmail);
      }
    } else if (previous.item_type === 'stage') {
      const tasks = await this.listTasks(id);
      for (const task of tasks) {
        await this.archiveItem(task.id, actorEmail);
      }
    }
  }
  
  // ==================== Progress Calculation ====================
  
  calculateProgressFromChildren(children) {
    if (!children || children.length === 0) return 0;
    
    const statusWeights = {
      'done': 100,
      'in_progress': 50,
      'planned': 10,
      'backlog': 0,
      'blocked': 25,
      'archived': 0
    };
    
    let totalWeight = 0;
    let weightedProgress = 0;
    
    children.forEach(child => {
      // Use explicit progress if available, otherwise use status weight
      const childProgress = child.progress > 0 ? child.progress : statusWeights[child.status] || 0;
      
      // Priority-based weighting (critical items count more)
      const priorityMultiplier = {
        'critical': 2,
        'high': 1.5,
        'medium': 1,
        'low': 0.75
      }[child.priority] || 1;
      
      weightedProgress += childProgress * priorityMultiplier;
      totalWeight += 100 * priorityMultiplier;
    });
    
    return totalWeight > 0 ? Math.round((weightedProgress / totalWeight) * 100) : 0;
  }
  
  async recalculateParentProgress(parentId) {
    if (!parentId) return;
    
    const parent = await this.getItem(parentId);
    if (!parent) return;
    
    let children = [];
    if (parent.item_type === 'roadmap') {
      children = await this.listStages(parentId);
    } else if (parent.item_type === 'stage') {
      children = await this.listTasks(parentId);
    }
    
    const newProgress = this.calculateProgressFromChildren(children);
    
    if (newProgress !== parent.progress) {
      await base44.entities.RoadmapItem.update(parentId, { progress: newProgress });
      
      // Recursively update grandparent
      if (parent.parent_id) {
        await this.recalculateParentProgress(parent.parent_id);
      }
    }
  }
  
  async recalculateAllProgress(roadmapId) {
    const stages = await this.listStages(roadmapId);
    
    for (const stage of stages) {
      const tasks = await this.listTasks(stage.id);
      const stageProgress = this.calculateProgressFromChildren(tasks);
      await base44.entities.RoadmapItem.update(stage.id, { progress: stageProgress });
    }
    
    const updatedStages = await this.listStages(roadmapId);
    const roadmapProgress = this.calculateProgressFromChildren(updatedStages);
    await base44.entities.RoadmapItem.update(roadmapId, { progress: roadmapProgress });
    
    return roadmapProgress;
  }
  
  // ==================== Status Management ====================
  
  async updateStatus(id, newStatus, actorEmail) {
    const item = await this.getItem(id);
    const previousStatus = item.status;
    
    const updates = { status: newStatus };
    
    // Auto-set dates
    if (newStatus === 'done' && !item.completed_date) {
      updates.completed_date = new Date().toISOString().split('T')[0];
      updates.progress = 100;
    }
    if (newStatus === 'in_progress' && !item.start_date) {
      updates.start_date = new Date().toISOString().split('T')[0];
    }
    
    await base44.entities.RoadmapItem.update(id, updates);
    
    await this.logAction(id, 'status_change', actorEmail, 
      { status: previousStatus }, 
      { status: newStatus }
    );
    
    // Recalculate parent progress
    if (item.parent_id) {
      await this.recalculateParentProgress(item.parent_id);
    }
  }
  
  // ==================== Reordering ====================
  
  async reorderItems(items) {
    const updates = items.map((item, index) => 
      base44.entities.RoadmapItem.update(item.id, { order: index })
    );
    await Promise.all(updates);
  }
  
  async moveItem(itemId, newParentId, actorEmail) {
    const item = await this.getItem(itemId);
    const oldParentId = item.parent_id;
    
    await base44.entities.RoadmapItem.update(itemId, { parent_id: newParentId });
    
    await this.logAction(itemId, 'update', actorEmail,
      { parent_id: oldParentId },
      { parent_id: newParentId }
    );
    
    // Recalculate both old and new parent progress
    if (oldParentId) await this.recalculateParentProgress(oldParentId);
    if (newParentId) await this.recalculateParentProgress(newParentId);
  }
  
  // ==================== Dependencies ====================
  
  async checkDependencies(itemId) {
    const item = await this.getItem(itemId);
    if (!item.dependencies || item.dependencies.length === 0) {
      return { canStart: true, blockedBy: [] };
    }
    
    const blockedBy = [];
    
    for (const depId of item.dependencies) {
      const dep = await this.getItem(depId);
      if (dep && dep.status !== 'done') {
        blockedBy.push(dep);
      }
    }
    
    return {
      canStart: blockedBy.length === 0,
      blockedBy
    };
  }
  
  // ==================== Logging ====================
  
  async logAction(itemId, action, actorEmail, previousState, newState) {
    await base44.entities.RoadmapLog.create({
      roadmap_item_id: itemId,
      action,
      actor_email: actorEmail,
      previous_state: previousState,
      new_state: newState,
      changes_summary: this.generateChangesSummary(action, previousState, newState)
    });
  }
  
  generateChangesSummary(action, prev, next) {
    switch (action) {
      case 'create':
        return `Criado: ${next?.title || 'item'}`;
      case 'archive':
        return `Arquivado: ${prev?.title || 'item'}`;
      case 'status_change':
        return `Status alterado: ${prev?.status} → ${next?.status}`;
      case 'update':
        const changes = [];
        if (prev && next) {
          if (prev.title !== next.title) changes.push(`título`);
          if (prev.status !== next.status) changes.push(`status`);
          if (prev.progress !== next.progress) changes.push(`progresso`);
          if (prev.assigned_to !== next.assigned_to) changes.push(`assignee`);
        }
        return changes.length > 0 ? `Atualizado: ${changes.join(', ')}` : 'Atualizado';
      default:
        return action;
    }
  }
  
  async getItemLogs(itemId, limit = 50) {
    return base44.entities.RoadmapLog.filter(
      { roadmap_item_id: itemId },
      '-created_date',
      limit
    );
  }
  
  // ==================== Stats ====================
  
  async getRoadmapStats(roadmapId) {
    const stages = await this.listStages(roadmapId);
    let allTasks = [];
    
    for (const stage of stages) {
      const tasks = await this.listTasks(stage.id);
      allTasks = [...allTasks, ...tasks];
    }
    
    const statusCounts = {
      done: 0,
      in_progress: 0,
      planned: 0,
      backlog: 0,
      blocked: 0
    };
    
    allTasks.forEach(task => {
      if (statusCounts[task.status] !== undefined) {
        statusCounts[task.status]++;
      }
    });
    
    const totalHoursEstimated = allTasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);
    const totalHoursActual = allTasks.reduce((sum, t) => sum + (t.actual_hours || 0), 0);
    
    return {
      stagesCount: stages.length,
      tasksCount: allTasks.length,
      statusCounts,
      totalHoursEstimated,
      totalHoursActual,
      overdueTasks: allTasks.filter(t => 
        t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'
      ).length
    };
  }
}

export const roadmapService = new RoadmapService();
export default roadmapService;