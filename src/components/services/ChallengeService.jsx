/**
 * ChallengeService - Sistema de desafios gamificados
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";
import { walletService } from "@/components/wallet/WalletService";

class ChallengeServiceClass {
  
  async createChallenge(data) {
    const {
      title,
      description,
      category,
      difficulty,
      requirements,
      rewards,
      duration_days,
      max_participants,
      starts_at,
    } = data;

    const startDate = starts_at ? new Date(starts_at) : new Date();
    const endDate = new Date(startDate.getTime() + duration_days * 24 * 60 * 60 * 1000);

    const challenge = await base44.entities.Challenge.create({
      title,
      description,
      category: category || 'general',
      difficulty: difficulty || 'medium',
      requirements,
      rewards,
      starts_at: startDate.toISOString(),
      ends_at: endDate.toISOString(),
      duration_days,
      max_participants,
      participants_count: 0,
      completions_count: 0,
      status: 'active',
      is_featured: false,
    });

    return challenge;
  }

  async joinChallenge(challengeId, userId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    
    if (!challenge) throw new Error('Desafio não encontrado');
    if (challenge.status !== 'active') throw new Error('Desafio não está ativo');
    
    if (new Date(challenge.ends_at) < new Date()) {
      await base44.entities.Challenge.update(challengeId, { status: 'ended' });
      throw new Error('Desafio já encerrou');
    }

    if (challenge.max_participants && challenge.participants_count >= challenge.max_participants) {
      throw new Error('Desafio está cheio');
    }

    const existing = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
      user_id: userId,
    });

    if (existing.length > 0) {
      throw new Error('Você já está participando deste desafio');
    }

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    const progress = await base44.entities.ChallengeProgress.create({
      challenge_id: challengeId,
      challenge_title: challenge.title,
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      current_progress: 0,
      target_progress: challenge.requirements?.target || 100,
      status: 'in_progress',
      actions_completed: {},
    });

    await base44.entities.Challenge.update(challengeId, {
      participants_count: (challenge.participants_count || 0) + 1,
    });

    return progress;
  }

  async updateProgress(challengeId, userId, progressData) {
    const progress = await this.getUserProgress(challengeId, userId);
    
    if (!progress) throw new Error('Você não está participando deste desafio');
    if (progress.status === 'completed') throw new Error('Desafio já completado');

    const challenge = await base44.entities.Challenge.get(challengeId);

    const newProgress = (progress.current_progress || 0) + (progressData.increment || 1);
    const completed = newProgress >= progress.target_progress;

    const updates = {
      current_progress: newProgress,
      actions_completed: {
        ...progress.actions_completed,
        ...progressData.actions,
      },
    };

    if (completed) {
      updates.status = 'completed';
      updates.completed_at = new Date().toISOString();

      await base44.entities.Challenge.update(challengeId, {
        completions_count: (challenge.completions_count || 0) + 1,
      });

      await this.giveRewards(userId, challenge);

      await NotificationService.create(userId, {
        type: 'achievement',
        title: '🏆 Desafio Completado!',
        message: `Você completou "${challenge.title}"!`,
        icon: 'Trophy',
        priority: 'high',
      });
    }

    await base44.entities.ChallengeProgress.update(progress.id, updates);

    return { success: true, completed, progress: newProgress };
  }

  async getUserProgress(challengeId, userId) {
    const progress = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
      user_id: userId,
    });

    return progress[0] || null;
  }

  async giveRewards(userId, challenge) {
    const rewards = challenge.rewards || {};

    if (rewards.jestcoin) {
      await walletService.addBalance(
        userId,
        rewards.jestcoin,
        'challenge',
        `Desafio: ${challenge.title}`
      );
    }

    if (rewards.xp) {
      await gamificationEngine.awardXP(
        userId,
        rewards.xp,
        'challenge',
        challenge.title
      );
    }

    if (rewards.badge_id) {
      const badges = await base44.entities.Badge.filter({ id: rewards.badge_id });
      if (badges[0]) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: rewards.badge_id,
          badge_name: badges[0].name,
          badge_icon: badges[0].icon,
          badge_rarity: badges[0].rarity,
        });
      }
    }

    if (rewards.seal_points) {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (profiles[0]) {
        await base44.entities.Profile.update(profiles[0].id, {
          seal_points: (profiles[0].seal_points || 0) + rewards.seal_points,
        });
      }
    }

    return { success: true };
  }

  async getActiveChallenges(options = {}) {
    const { category, difficulty, limit = 50 } = options;

    let query = { status: 'active' };
    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;

    const challenges = await base44.entities.Challenge.filter(query, '-created_date', limit);

    return challenges.filter(c => new Date(c.ends_at) > new Date());
  }

  async getUserChallenges(userId) {
    return base44.entities.ChallengeProgress.filter(
      { user_id: userId },
      '-created_date'
    );
  }

  async getLeaderboard(challengeId, limit = 20) {
    const allProgress = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
    });

    const sorted = allProgress.sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return -1;
      if (b.status === 'completed' && a.status !== 'completed') return 1;
      return (b.current_progress || 0) - (a.current_progress || 0);
    });

    return sorted.slice(0, limit).map((p, idx) => ({
      rank: idx + 1,
      ...p,
    }));
  }

  async getChallengeStats(challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    const progress = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
    });

    return {
      participants: challenge.participants_count || 0,
      completions: challenge.completions_count || 0,
      completionRate: progress.length > 0 
        ? (challenge.completions_count || 0) / progress.length * 100
        : 0,
      avgProgress: progress.length > 0
        ? progress.reduce((sum, p) => sum + (p.current_progress || 0), 0) / progress.length
        : 0,
    };
  }
}

export const challengeService = new ChallengeServiceClass();
export default challengeService;