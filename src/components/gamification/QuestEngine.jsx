/**
 * QuestEngine - Motor de quests e campanhas gamificadas
 * Inspirado em CKBoost e KindFi
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

class QuestEngineClass {
  // ============== CHALLENGE MANAGEMENT ==============

  // Criar challenge/quest
  async createChallenge(data) {
    const user = await base44.auth.me();

    const challenge = await base44.entities.Challenge.create({
      ...data,
      created_by: user?.email,
      status: 'draft',
      participants_count: 0,
      completions_count: 0,
    });

    return challenge;
  }

  // Publicar challenge
  async publishChallenge(challengeId) {
    await base44.entities.Challenge.update(challengeId, {
      status: 'active',
      published_at: new Date().toISOString(),
    });
    return { success: true };
  }

  // Participar de um challenge
  async joinChallenge(challengeId, userId) {
    // Verificar se já participa
    const existing = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
      user_id: userId,
    });

    if (existing.length > 0) {
      return { success: false, error: 'Já participa deste challenge' };
    }

    // Buscar challenge
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) throw new Error('Challenge não encontrado');

    // Verificar requisitos
    if (challenge.min_level) {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (levels[0]?.current_level < challenge.min_level) {
        return { success: false, error: `Requer nível ${challenge.min_level}` };
      }
    }

    // Criar progresso
    const progress = await base44.entities.ChallengeProgress.create({
      challenge_id: challengeId,
      challenge_name: challenge.title,
      user_id: userId,
      status: 'in_progress',
      current_progress: 0,
      target_progress: challenge.target_value || 1,
      started_at: new Date().toISOString(),
    });

    // Atualizar contagem
    await base44.entities.Challenge.update(challengeId, {
      participants_count: (challenge.participants_count || 0) + 1,
    });

    return { success: true, progress };
  }

  // Atualizar progresso
  async updateProgress(challengeId, userId, increment = 1) {
    const progresses = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
      user_id: userId,
      status: 'in_progress',
    });

    if (progresses.length === 0) return null;

    const progress = progresses[0];
    const newProgress = (progress.current_progress || 0) + increment;
    const completed = newProgress >= progress.target_progress;

    await base44.entities.ChallengeProgress.update(progress.id, {
      current_progress: newProgress,
      status: completed ? 'completed' : 'in_progress',
      completed_at: completed ? new Date().toISOString() : null,
    });

    // Se completou, processar rewards
    if (completed) {
      await this._processCompletion(challengeId, userId, progress);
    }

    return { 
      success: true, 
      currentProgress: newProgress, 
      completed,
      percentage: Math.min(100, Math.round((newProgress / progress.target_progress) * 100)),
    };
  }

  // Processar conclusão
  async _processCompletion(challengeId, userId, progress) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) return;

    // Atualizar challenge
    await base44.entities.Challenge.update(challengeId, {
      completions_count: (challenge.completions_count || 0) + 1,
    });

    // Dar rewards
    if (challenge.xp_reward > 0) {
      const levels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (levels[0]) {
        await base44.entities.UserLevel.update(levels[0].id, {
          current_xp: (levels[0].current_xp || 0) + challenge.xp_reward,
          total_xp: (levels[0].total_xp || 0) + challenge.xp_reward,
        });
      }
    }

    if (challenge.jestcoin_reward > 0) {
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets[0]) {
        await base44.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + challenge.jestcoin_reward,
          total_earned: (wallets[0].total_earned || 0) + challenge.jestcoin_reward,
        });

        await base44.entities.Transaction.create({
          user_id: userId,
          type: 'earn',
          amount: challenge.jestcoin_reward,
          source: 'challenge',
          description: `Challenge: ${challenge.title}`,
          related_entity_type: 'Challenge',
          related_entity_id: challengeId,
        });
      }
    }

    // Badge reward
    if (challenge.badge_id) {
      const existingBadge = await base44.entities.UserBadge.filter({
        user_id: userId,
        badge_id: challenge.badge_id,
      });

      if (existingBadge.length === 0) {
        const badge = await base44.entities.Badge.get(challenge.badge_id);
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: challenge.badge_id,
          badge_name: badge?.name,
          badge_icon: badge?.icon,
          earned_at: new Date().toISOString(),
          source: 'challenge',
          source_id: challengeId,
        });
      }
    }

    // Notificar
    await NotificationService.create(userId, {
      type: 'achievement',
      title: '🎯 Challenge Completado!',
      message: `Você completou "${challenge.title}"`,
      icon: 'Target',
      color: 'emerald',
      entity_type: 'Challenge',
      entity_id: challengeId,
      metadata: {
        xp_reward: challenge.xp_reward,
        jc_reward: challenge.jestcoin_reward,
      },
    });

    // Log activity
    await base44.entities.ActivityFeed.create({
      user_id: userId,
      action: 'challenge_completed',
      target_type: 'Challenge',
      target_id: challengeId,
      target_name: challenge.title,
      metadata: {
        xp_earned: challenge.xp_reward,
        jc_earned: challenge.jestcoin_reward,
      },
    });
  }

  // ============== QUERIES ==============

  // Buscar challenges ativos
  async getActiveChallenges() {
    return base44.entities.Challenge.filter({ status: 'active' }, '-created_date');
  }

  // Buscar challenges do usuário
  async getUserChallenges(userId) {
    const progress = await base44.entities.ChallengeProgress.filter({ user_id: userId });
    const challengeIds = progress.map(p => p.challenge_id);

    if (challengeIds.length === 0) return { active: [], completed: [] };

    // Enrich with challenge data
    const challenges = await base44.entities.Challenge.list();
    const challengeMap = {};
    challenges.forEach(c => { challengeMap[c.id] = c; });

    const enriched = progress.map(p => ({
      ...p,
      challenge: challengeMap[p.challenge_id],
      percentage: Math.round((p.current_progress / p.target_progress) * 100),
    }));

    return {
      active: enriched.filter(p => p.status === 'in_progress'),
      completed: enriched.filter(p => p.status === 'completed'),
    };
  }

  // Buscar leaderboard do challenge
  async getChallengeLeaderboard(challengeId, limit = 20) {
    const progress = await base44.entities.ChallengeProgress.filter(
      { challenge_id: challengeId },
      '-current_progress'
    );

    // Enrich with user data
    const userIds = progress.map(p => p.user_id);
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return progress.slice(0, limit).map((p, idx) => ({
      rank: idx + 1,
      userId: p.user_id,
      userName: profileMap[p.user_id]?.display_name || 'Usuário',
      userAvatar: profileMap[p.user_id]?.avatar_url,
      progress: p.current_progress,
      target: p.target_progress,
      percentage: Math.round((p.current_progress / p.target_progress) * 100),
      completed: p.status === 'completed',
      completedAt: p.completed_at,
    }));
  }

  // Track ação automática (para challenges baseados em ações)
  async trackAction(userId, actionType, metadata = {}) {
    // Buscar challenges ativos que usam esta ação
    const challenges = await base44.entities.Challenge.filter({
      status: 'active',
      action_type: actionType,
    });

    for (const challenge of challenges) {
      // Verificar se usuário participa
      const progress = await base44.entities.ChallengeProgress.filter({
        challenge_id: challenge.id,
        user_id: userId,
        status: 'in_progress',
      });

      if (progress.length > 0) {
        await this.updateProgress(challenge.id, userId, 1);
      }
    }
  }

  // Stats gerais
  async getGlobalStats() {
    const challenges = await base44.entities.Challenge.filter({ status: 'active' });
    const allProgress = await base44.entities.ChallengeProgress.list();

    return {
      activeChallenges: challenges.length,
      totalParticipants: allProgress.length,
      totalCompletions: allProgress.filter(p => p.status === 'completed').length,
      mostPopular: challenges.sort((a, b) => 
        (b.participants_count || 0) - (a.participants_count || 0)
      ).slice(0, 5),
    };
  }
}

export const questEngine = new QuestEngineClass();
export default questEngine;