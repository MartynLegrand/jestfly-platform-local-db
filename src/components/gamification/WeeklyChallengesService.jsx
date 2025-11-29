/**
 * WeeklyChallengesService - Desafios semanais
 */

import { base44 } from "@/api/base44Client";
import { gamificationEngine } from './GamificationEngine';
import { NotificationService } from '@/components/notifications/NotificationService';

class WeeklyChallengesServiceClass {
  // Obter semana atual (ISO week)
  getCurrentWeek() {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const days = Math.floor((now - startOfYear) / (24 * 60 * 60 * 1000));
    return Math.ceil((days + startOfYear.getDay() + 1) / 7);
  }

  // Buscar desafios semanais ativos
  async getWeeklyChallenges() {
    const now = new Date();
    const weekStart = this.getWeekStart(now);
    const weekEnd = this.getWeekEnd(now);

    const challenges = await base44.entities.Challenge.filter({
      challenge_type: 'weekly',
      is_active: true,
    });

    // Filtrar por data
    return challenges.filter(c => {
      if (!c.start_date && !c.end_date) return true;
      const start = c.start_date ? new Date(c.start_date) : weekStart;
      const end = c.end_date ? new Date(c.end_date) : weekEnd;
      return now >= start && now <= end;
    });
  }

  // Obter progresso do usuário em desafios semanais
  async getUserWeeklyProgress(userId) {
    const challenges = await this.getWeeklyChallenges();
    const progress = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
    });

    const progressMap = {};
    progress.forEach(p => { progressMap[p.challenge_id] = p; });

    return challenges.map(challenge => ({
      ...challenge,
      progress: progressMap[challenge.id] || {
        current_progress: 0,
        status: 'in_progress',
        rewards_claimed: false,
      },
      percentage: Math.min(100, Math.round(
        ((progressMap[challenge.id]?.current_progress || 0) / challenge.target_value) * 100
      )),
    }));
  }

  // Atualizar progresso
  async updateProgress(userId, challengeId, increment = 1) {
    const challenges = await base44.entities.Challenge.filter({ id: challengeId });
    const challenge = challenges[0];
    if (!challenge) return { success: false };

    let progressRecords = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      challenge_id: challengeId,
    });

    let progress = progressRecords[0];

    if (!progress) {
      progress = await base44.entities.ChallengeProgress.create({
        user_id: userId,
        challenge_id: challengeId,
        challenge_name: challenge.name,
        current_progress: 0,
        target_progress: challenge.target_value,
        status: 'in_progress',
        started_at: new Date().toISOString(),
      });
    }

    if (progress.status === 'completed') {
      return { success: true, alreadyCompleted: true };
    }

    const newProgress = Math.min(
      challenge.target_value,
      (progress.current_progress || 0) + increment
    );

    const isCompleted = newProgress >= challenge.target_value;

    await base44.entities.ChallengeProgress.update(progress.id, {
      current_progress: newProgress,
      status: isCompleted ? 'completed' : 'in_progress',
      completed_at: isCompleted ? new Date().toISOString() : null,
      progress_history: [
        ...(progress.progress_history || []),
        {
          timestamp: new Date().toISOString(),
          progress: newProgress,
          action: 'increment',
        },
      ],
    });

    if (isCompleted) {
      await NotificationService.create(userId, {
        type: 'achievement',
        title: '🎯 Desafio Semanal Completo!',
        message: `Você completou "${challenge.name}"! Resgate sua recompensa.`,
        icon: 'Target',
        color: 'emerald',
      });
    }

    return { success: true, newProgress, isCompleted };
  }

  // Reclamar recompensas
  async claimRewards(userId, challengeId) {
    const progressRecords = await base44.entities.ChallengeProgress.filter({
      user_id: userId,
      challenge_id: challengeId,
    });

    const progress = progressRecords[0];
    if (!progress || progress.status !== 'completed' || progress.rewards_claimed) {
      return { success: false, error: 'Recompensa não disponível' };
    }

    const challenges = await base44.entities.Challenge.filter({ id: challengeId });
    const challenge = challenges[0];

    // Award rewards
    if (challenge.xp_reward) {
      await gamificationEngine.awardXP(userId, challenge.xp_reward, 'weekly_challenge', challenge.name);
    }

    if (challenge.jestcoin_reward) {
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
          source: 'weekly_challenge',
          description: `Desafio: ${challenge.name}`,
          status: 'completed',
        });
      }
    }

    await base44.entities.ChallengeProgress.update(progress.id, {
      rewards_claimed: true,
      rewards_claimed_at: new Date().toISOString(),
    });

    return {
      success: true,
      rewards: {
        xp: challenge.xp_reward || 0,
        jestcoin: challenge.jestcoin_reward || 0,
      },
    };
  }

  // Helpers
  getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  getWeekEnd(date) {
    const start = this.getWeekStart(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
  }
}

export const weeklyChallengesService = new WeeklyChallengesServiceClass();
export default weeklyChallengesService;