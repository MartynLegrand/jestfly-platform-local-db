/**
 * ChallengeService - Sistema de desafios gamificados
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";
import { NotificationService } from "@/components/services/NotificationService";

class ChallengeServiceClass {
  // ============== CHALLENGE CRUD ==============

  async createChallenge(data) {
    const {
      title,
      description,
      challengeType, // 'daily', 'weekly', 'monthly', 'special'
      category, // 'social', 'nft', 'store', 'community', 'all'
      objectives,
      rewards,
      startDate,
      endDate,
      maxParticipants,
      requiredLevel,
      requiredBadge,
    } = data;

    const challenge = await base44.entities.Challenge.create({
      title,
      description,
      challenge_type: challengeType || 'special',
      category: category || 'all',
      objectives: objectives || [],
      rewards: rewards || { xp: 0, jestcoin: 0, seal_points: 0 },
      status: 'active',
      start_date: startDate || new Date().toISOString(),
      end_date: endDate,
      participants_count: 0,
      completions_count: 0,
      max_participants: maxParticipants,
      requirements: {
        min_level: requiredLevel || 0,
        required_badge: requiredBadge,
      },
    });

    return challenge;
  }

  async updateChallenge(challengeId, data) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) throw new Error('Desafio não encontrado');

    return base44.entities.Challenge.update(challengeId, data);
  }

  async deleteChallenge(challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) throw new Error('Desafio não encontrado');

    // Deletar progresso de todos os usuários
    const progress = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
    });

    for (const p of progress) {
      await base44.entities.ChallengeProgress.delete(p.id);
    }

    await base44.entities.Challenge.delete(challengeId);

    return { success: true };
  }

  async activateChallenge(challengeId) {
    await base44.entities.Challenge.update(challengeId, {
      status: 'active',
      start_date: new Date().toISOString(),
    });

    return { success: true };
  }

  async closeChallenge(challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) throw new Error('Desafio não encontrado');

    await base44.entities.Challenge.update(challengeId, {
      status: 'closed',
      end_date: new Date().toISOString(),
    });

    // Notificar participantes
    const progress = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
    });

    for (const p of progress) {
      await NotificationService.create(p.user_id, {
        type: 'challenge',
        title: '🏁 Desafio Encerrado',
        message: `O desafio "${challenge.title}" foi encerrado. ${p.is_completed ? 'Parabéns!' : 'Tente novamente na próxima!'}`,
        icon: 'Flag',
        priority: 'normal',
      });
    }

    return { success: true };
  }

  // ============== USER PARTICIPATION ==============

  async joinChallenge(userId, challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) throw new Error('Desafio não encontrado');

    // Validar status
    if (challenge.status !== 'active') {
      throw new Error('Desafio não está ativo');
    }

    // Validar requisitos
    if (challenge.requirements?.min_level > 0) {
      const userLevel = await gamificationEngine.getUserLevel(userId);
      if (userLevel.current_level < challenge.requirements.min_level) {
        throw new Error(`Nível ${challenge.requirements.min_level} necessário`);
      }
    }

    // Validar limite de participantes
    if (challenge.max_participants && 
        (challenge.participants_count || 0) >= challenge.max_participants) {
      throw new Error('Desafio já está lotado');
    }

    // Verificar se já está participando
    const existing = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      challenge_id: challengeId,
    });

    if (existing.length > 0) {
      throw new Error('Você já está participando deste desafio');
    }

    // Criar progresso
    const progress = await base44.entities.ChallengeProgress.create({
      user_id: userId,
      challenge_id: challengeId,
      challenge_title: challenge.title,
      objectives_progress: challenge.objectives.map(obj => ({
        id: obj.id,
        description: obj.description,
        target: obj.target,
        current: 0,
        completed: false,
      })),
      overall_progress: 0,
      is_completed: false,
      started_at: new Date().toISOString(),
    });

    // Atualizar contagem de participantes
    await base44.entities.Challenge.update(challengeId, {
      participants_count: (challenge.participants_count || 0) + 1,
    });

    return progress;
  }

  async updateProgress(userId, challengeId, objectiveId, increment = 1) {
    const progress = await this.getUserProgress(userId, challengeId);
    if (!progress) throw new Error('Você não está participando deste desafio');

    if (progress.is_completed) {
      return { success: true, alreadyCompleted: true };
    }

    // Atualizar objetivo específico
    const objectives = progress.objectives_progress || [];
    const objective = objectives.find(o => o.id === objectiveId);

    if (!objective) {
      throw new Error('Objetivo não encontrado');
    }

    objective.current = Math.min(objective.target, (objective.current || 0) + increment);
    objective.completed = objective.current >= objective.target;

    // Calcular progresso geral
    const totalObjectives = objectives.length;
    const completedObjectives = objectives.filter(o => o.completed).length;
    const overallProgress = (completedObjectives / totalObjectives) * 100;
    const isCompleted = completedObjectives === totalObjectives;

    await base44.entities.ChallengeProgress.update(progress.id, {
      objectives_progress: objectives,
      overall_progress: overallProgress,
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    });

    // Se completou, dar recompensas
    if (isCompleted) {
      await this.completeChallenge(userId, challengeId);
    }

    return { success: true, isCompleted, overallProgress };
  }

  async completeChallenge(userId, challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    const progress = await this.getUserProgress(userId, challengeId);

    if (!challenge || !progress) return;
    if (progress.rewards_claimed) return { success: true, alreadyClaimed: true };

    // Dar recompensas
    const rewards = challenge.rewards || {};

    if (rewards.xp > 0) {
      await gamificationEngine.awardXP(userId, rewards.xp, 'challenge', challenge.title);
    }

    if (rewards.jestcoin > 0) {
      await walletService.addBalance(userId, rewards.jestcoin, 'challenge', `Desafio: ${challenge.title}`);
    }

    if (rewards.seal_points > 0) {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (profiles[0]) {
        await base44.entities.Profile.update(profiles[0].id, {
          seal_points: (profiles[0].seal_points || 0) + rewards.seal_points,
        });
      }
    }

    if (rewards.badge_id) {
      await base44.entities.UserBadge.create({
        user_id: userId,
        badge_id: rewards.badge_id,
        earned_source: 'challenge',
        earned_context: challenge.title,
      });
    }

    // Marcar como claimed
    await base44.entities.ChallengeProgress.update(progress.id, {
      rewards_claimed: true,
      claimed_at: new Date().toISOString(),
    });

    // Atualizar contagem de conclusões
    await base44.entities.Challenge.update(challengeId, {
      completions_count: (challenge.completions_count || 0) + 1,
    });

    // Notificar usuário
    await NotificationService.create(userId, {
      type: 'challenge',
      title: '🏆 Desafio Completado!',
      message: `Você completou "${challenge.title}" e ganhou recompensas!`,
      icon: 'Trophy',
      priority: 'high',
    });

    return { success: true, rewards };
  }

  async leaveChallenge(userId, challengeId) {
    const progress = await this.getUserProgress(userId, challengeId);
    if (!progress) throw new Error('Você não está participando');

    if (progress.is_completed && progress.rewards_claimed) {
      throw new Error('Não é possível sair após completar e resgatar recompensas');
    }

    const challenge = await base44.entities.Challenge.get(challengeId);

    await base44.entities.ChallengeProgress.delete(progress.id);

    // Atualizar contagem
    if (challenge) {
      await base44.entities.Challenge.update(challengeId, {
        participants_count: Math.max(0, (challenge.participants_count || 0) - 1),
      });
    }

    return { success: true };
  }

  // ============== QUERIES ==============

  async getUserProgress(userId, challengeId) {
    const progress = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      challenge_id: challengeId,
    });
    return progress[0] || null;
  }

  async getUserChallenges(userId) {
    return base44.entities.ChallengeProgress.filter(
      { user_id: userId },
      '-started_at'
    );
  }

  async getActiveChallenges() {
    return base44.entities.Challenge.filter(
      { status: 'active' },
      '-created_date'
    );
  }

  async getChallengeParticipants(challengeId) {
    return base44.entities.ChallengeProgress.filter(
      { challenge_id: challengeId },
      '-overall_progress'
    );
  }

  async getChallengeLeaderboard(challengeId, limit = 20) {
    const participants = await this.getChallengeParticipants(challengeId);

    // Ordenar por progresso e tempo de conclusão
    const sorted = participants
      .sort((a, b) => {
        // Completados primeiro
        if (a.is_completed && !b.is_completed) return -1;
        if (!a.is_completed && b.is_completed) return 1;
        
        // Entre completados, ordenar por tempo
        if (a.is_completed && b.is_completed) {
          return new Date(a.completed_at) - new Date(b.completed_at);
        }
        
        // Entre não completados, ordenar por progresso
        return b.overall_progress - a.overall_progress;
      })
      .slice(0, limit);

    // Enriquecer com perfis
    const enriched = await Promise.all(sorted.map(async (p, idx) => {
      const profiles = await base44.entities.Profile.filter({ created_by: p.user_id });
      return {
        rank: idx + 1,
        userId: p.user_id,
        userName: profiles[0]?.display_name || p.user_id.split('@')[0],
        userAvatar: profiles[0]?.avatar_url,
        progress: p.overall_progress,
        isCompleted: p.is_completed,
        completedAt: p.completed_at,
      };
    }));

    return enriched;
  }

  // ============== STATS ==============

  async getChallengeStats(challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    const participants = await this.getChallengeParticipants(challengeId);

    const completed = participants.filter(p => p.is_completed);
    const avgProgress = participants.length > 0
      ? participants.reduce((sum, p) => sum + p.overall_progress, 0) / participants.length
      : 0;

    return {
      participants: participants.length,
      completed: completed.length,
      completionRate: participants.length > 0 
        ? (completed.length / participants.length) * 100 
        : 0,
      avgProgress,
      fastestCompletion: this.getFastestCompletion(completed),
    };
  }

  getFastestCompletion(completedList) {
    if (completedList.length === 0) return null;

    const fastest = completedList.reduce((min, p) => {
      const duration = new Date(p.completed_at) - new Date(p.started_at);
      const minDuration = new Date(min.completed_at) - new Date(min.started_at);
      return duration < minDuration ? p : min;
    });

    const durationMs = new Date(fastest.completed_at) - new Date(fastest.started_at);
    const durationHours = Math.round(durationMs / (1000 * 60 * 60));

    return {
      userId: fastest.user_id,
      duration: durationHours,
    };
  }
}

export const challengeService = new ChallengeServiceClass();
export default challengeService;