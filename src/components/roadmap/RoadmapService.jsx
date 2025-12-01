import { base44 } from "@/api/base44Client";

// Roadmap Service - handles all CRUD and calculations
export const RoadmapService = {
  // === ROADMAPS ===
  async listRoadmaps(filters = {}) {
    const roadmaps = await base44.entities.JestRoadmap.filter({
      record_status: 'active',
      ...filters
    }, '-created_date');
    return roadmaps;
  },

  async getRoadmap(id) {
    const results = await base44.entities.JestRoadmap.filter({ id });
    return results[0] || null;
  },

  async createRoadmap(data) {
    return base44.entities.JestRoadmap.create({
      ...data,
      record_status: 'active',
      version: 1,
      progress_percent: 0
    });
  },

  async updateRoadmap(id, data) {
    const current = await this.getRoadmap(id);
    return base44.entities.JestRoadmap.update(id, {
      ...data,
      version: (current?.version || 0) + 1
    });
  },

  async archiveRoadmap(id) {
    return base44.entities.JestRoadmap.update(id, { record_status: 'archived' });
  },

  // === STAGES ===
  async listStages(roadmapId) {
    const stages = await base44.entities.JestStage.filter({
      roadmap_id: roadmapId,
      record_status: 'active'
    }, 'order_index');
    return stages;
  },

  async getStage(id) {
    const results = await base44.entities.JestStage.filter({ id });
    return results[0] || null;
  },

  async createStage(data) {
    return base44.entities.JestStage.create({
      ...data,
      record_status: 'active',
      version: 1,
      progress_percent: 0
    });
  },

  async updateStage(id, data) {
    const current = await this.getStage(id);
    const updated = await base44.entities.JestStage.update(id, {
      ...data,
      version: (current?.version || 0) + 1
    });
    // Recalculate parent roadmap progress
    if (current?.roadmap_id) {
      await this.recalculateRoadmapProgress(current.roadmap_id);
    }
    return updated;
  },

  async archiveStage(id) {
    const stage = await this.getStage(id);
    await base44.entities.JestStage.update(id, { record_status: 'archived' });
    if (stage?.roadmap_id) {
      await this.recalculateRoadmapProgress(stage.roadmap_id);
    }
  },

  // === TASKS ===
  async listTasks(stageId) {
    const tasks = await base44.entities.JestTask.filter({
      stage_id: stageId,
      record_status: 'active'
    }, 'order_index');
    return tasks;
  },

  async getTask(id) {
    const results = await base44.entities.JestTask.filter({ id });
    return results[0] || null;
  },

  async createTask(data) {
    return base44.entities.JestTask.create({
      ...data,
      record_status: 'active',
      version: 1
    });
  },

  async updateTask(id, data) {
    const current = await this.getTask(id);
    const updated = await base44.entities.JestTask.update(id, {
      ...data,
      version: (current?.version || 0) + 1
    });
    // Recalculate parent stage progress
    if (current?.stage_id) {
      await this.recalculateStageProgress(current.stage_id);
    }
    return updated;
  },

  async archiveTask(id) {
    const task = await this.getTask(id);
    await base44.entities.JestTask.update(id, { record_status: 'archived' });
    if (task?.stage_id) {
      await this.recalculateStageProgress(task.stage_id);
    }
  },

  // === PROGRESS CALCULATIONS ===
  async recalculateStageProgress(stageId) {
    const tasks = await this.listTasks(stageId);
    if (tasks.length === 0) {
      await base44.entities.JestStage.update(stageId, { progress_percent: 0 });
      return 0;
    }

    const statusWeights = { todo: 0, doing: 50, done: 100, blocked: 0 };
    const priorityWeights = { low: 1, medium: 2, high: 3, critical: 4 };

    let weightedTotal = 0;
    let totalWeight = 0;

    tasks.forEach(task => {
      const weight = priorityWeights[task.priority] || 2;
      const progress = statusWeights[task.status] || 0;
      weightedTotal += weight * progress;
      totalWeight += weight;
    });

    const progress = totalWeight > 0 ? Math.round(weightedTotal / totalWeight) : 0;
    await base44.entities.JestStage.update(stageId, { progress_percent: progress });

    // Also recalculate parent roadmap
    const stage = await this.getStage(stageId);
    if (stage?.roadmap_id) {
      await this.recalculateRoadmapProgress(stage.roadmap_id);
    }

    return progress;
  },

  async recalculateRoadmapProgress(roadmapId) {
    const stages = await this.listStages(roadmapId);
    if (stages.length === 0) {
      await base44.entities.JestRoadmap.update(roadmapId, { progress_percent: 0 });
      return 0;
    }

    const total = stages.reduce((sum, s) => sum + (s.progress_percent || 0), 0);
    const progress = Math.round(total / stages.length);
    await base44.entities.JestRoadmap.update(roadmapId, { progress_percent: progress });
    return progress;
  },

  // === BULK OPERATIONS ===
  async reorderStages(roadmapId, stageIds) {
    for (let i = 0; i < stageIds.length; i++) {
      await base44.entities.JestStage.update(stageIds[i], { order_index: i });
    }
  },

  async reorderTasks(stageId, taskIds) {
    for (let i = 0; i < taskIds.length; i++) {
      await base44.entities.JestTask.update(taskIds[i], { order_index: i });
    }
  },

  // === STATS ===
  async getRoadmapStats(roadmapId) {
    const stages = await this.listStages(roadmapId);
    let totalTasks = 0;
    let completedTasks = 0;
    let blockedTasks = 0;

    for (const stage of stages) {
      const tasks = await this.listTasks(stage.id);
      totalTasks += tasks.length;
      completedTasks += tasks.filter(t => t.status === 'done').length;
      blockedTasks += tasks.filter(t => t.status === 'blocked').length;
    }

    return {
      totalStages: stages.length,
      completedStages: stages.filter(s => s.status === 'completed').length,
      blockedStages: stages.filter(s => s.status === 'blocked').length,
      totalTasks,
      completedTasks,
      blockedTasks,
      progress: stages.length > 0 ? Math.round(stages.reduce((s, st) => s + (st.progress_percent || 0), 0) / stages.length) : 0
    };
  }
};

export default RoadmapService;