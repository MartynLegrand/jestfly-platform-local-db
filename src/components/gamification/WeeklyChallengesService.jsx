/**
 * WeeklyChallengesService - Desafios semanais
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

// Templates de desafios semanais
const WEEKLY_CHALLENGE_TEMPLATES = [
  {
    title: 'Colecionador da Semana',
    description: 'Adquira 3 NFTs esta semana',
    action: 'nft_purchase',
    target: 3,
    rewards: { xp: 500, jestcoin: 200 },
    difficulty: 'medium',
    category: 'nft',
  },
  {
    title: 'Socializador',
    description: 'Faça 50 interações na comunidade',
    action: 'community_interaction',
    target: 50,
    rewards: { xp: 300, jestcoin: 100 },
    difficulty: 'easy',
    category: 'community',
  },
  {
    title: 'Explorador de Lives',
    description: 'Assista a 5 lives diferentes',
    action: 'watch_live',
    target: 5,
    rewards: { xp: 400, jestcoin: 150 },
    difficulty: 'medium',
    category: 'live',
  },
  {
    title: 'Staker Dedicado',
    description: 'Mantenha 3 NFTs em stake por toda a semana',
    action: 'stake_maintain',
    target: 3,
    rewards: { xp: 600, jestcoin: 300 },
    difficulty: 'hard',
    category: 'staking',
  },
  {
    title: 'Comerciante',
    description: 'Complete 5 transações na loja',
    action: 'store_transaction',
    target: 5,
    rewards: { xp: 350, jestcoin: 120 },
    difficulty: 'medium',
    category: 'store',
  },
  {
    title: 'Fã Dedicado',
    description: 'Siga 10 novos artistas',
    action: 'follow_artist',
    target: 10,
    rewards: { xp: 250, jestcoin: 80 },
    difficulty: 'easy',
    category: 'social',
  },
  {
    title: 'Criador de Conteúdo',
    description: 'Crie 7 posts esta semana',
    action: 'create_post',
    target: 7,
    rewards: { xp: 400, jestcoin: 150 },
    difficulty: 'medium',
    category: 'community',
  },
  {
    title: 'Generoso',
    description: 'Envie 500 JC em tips para artistas',
    action: 'send_tip',
    target: 500,
    rewards: { xp: 800, jestcoin: 100, badge_id: 'generous_tipper' },
    difficulty: 'hard',
    category: 'economy',
  },
];

class WeeklyChallengesServiceClass {
  // Obter início da semana atual
  getWeekStart() {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Segunda-feira
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  getWeekEnd() {
    const start = this.getWeekStart();
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
  }

  getWeekId() {
    const start = this.getWeekStart();
    return `${start.getFullYear()}-W${Math.ceil((start.getDate() + 6 - start.getDay()) / 7)}`;
  }

  // Gerar desafios da semana (chamado por cron)
  async generateWeeklyChallenges() {
    const weekId = this.getWeekId();
    
    // Verificar se já existem
    const existing = await base44.entities.Challenge.filter({
      week_id: weekId,
      challenge_type: 'weekly',
    });

    if (existing.length > 0) {
      return { message: 'Desafios da semana já existem', challenges: existing };
    }

    // Selecionar 5 desafios aleatórios
    const shuffled = [...WEEKLY_CHALLENGE_TEMPLATES].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 5);

    const weekStart = this.getWeekStart().toISOString();
    const weekEnd = this.getWeekEnd().toISOString();

    const challenges = [];
    for (const template of selected) {
      const challenge = await base44.entities.Challenge.create({
        ...template,
        challenge_type: 'weekly',
        week_id: weekId,
        starts_at: weekStart,
        ends_at: weekEnd,
        status: 'active',
        participants_count: 0,
        completions_count: 0,
      });
      challenges.push(challenge);
    }

    return { success: true, challenges };
  }

  // Obter desafios da semana atual
  async getCurrentChallenges(userId = null) {
    const weekId = this.getWeekId();
    const challenges = await base44.entities.Challenge.filter({
      week_id: weekId,
      challenge_type: 'weekly',
      status: 'active',
    });

    if (!userId) return challenges;

    // Enriquecer com progresso do usuário
    const enriched = await Promise.all(challenges.map(async (challenge) => {
      const progress = await base44.entities.ChallengeProgress.filter({
        challenge_id: challenge.id,
        user_id: userId,
      });

      return {
        ...challenge,
        userProgress: progress[0] || null,
        isJoined: progress.length > 0,
        isCompleted: progress[0]?.status === 'completed',
        currentProgress: progress[0]?.current_progress || 0,
      };
    }));

    return enriched;
  }

  // Participar de um desafio semanal
  async joinChallenge(userId, challengeId) {
    const challenge = await base44.entities.Challenge.get(challengeId);
    if (!challenge) throw new Error('Desafio não encontrado');
    if (challenge.status !== 'active') throw new Error('Desafio não está ativo');

    // Verificar se já participa
    const existing = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
      user_id: userId,
    });

    if (existing.length > 0) {
      return { success: false, message: 'Já participa deste desafio' };
    }

    // Criar progresso
    const progress = await base44.entities.ChallengeProgress.create({
      challenge_id: challengeId,
      challenge_name: challenge.title,
      user_id: userId,
      status: 'in_progress',
      current_progress: 0,
      target_progress: challenge.target,
      started_at: new Date().toISOString(),
    });

    // Atualizar contador de participantes
    await base44.entities.Challenge.update(challengeId, {
      participants_count: (challenge.participants_count || 0) + 1,
    });

    return { success: true, progress };
  }

  // Atualizar progresso de um desafio
  async updateProgress(userId, action, count = 1, metadata = {}) {
    const weekId = this.getWeekId();
    
    // Buscar desafios ativos que requerem essa ação
    const challenges = await base44.entities.Challenge.filter({
      week_id: weekId,
      action,
      status: 'active',
    });

    const updates = [];

    for (const challenge of challenges) {
      // Buscar progresso do usuário
      const progressList = await base44.entities.ChallengeProgress.filter({
        challenge_id: challenge.id,
        user_id: userId,
        status: 'in_progress',
      });

      if (progressList.length === 0) continue;

      const progress = progressList[0];
      const newProgress = (progress.current_progress || 0) + count;
      const completed = newProgress >= challenge.target;

      await base44.entities.ChallengeProgress.update(progress.id, {
        current_progress: newProgress,
        status: completed ? 'completed' : 'in_progress',
        completed_at: completed ? new Date().toISOString() : null,
        progress_history: [
          ...(progress.progress_history || []),
          {
            timestamp: new Date().toISOString(),
            progress: count,
            action,
            metadata,
          },
        ],
      });

      if (completed) {
        // Atualizar contador do desafio
        await base44.entities.Challenge.update(challenge.id, {
          completions_count: (challenge.completions_count || 0) + 1,
        });

        // Notificar
        await NotificationService.create(userId, {
          type: 'challenge',
          title: '🎯 Desafio Semanal Completado!',
          message: `Você completou "${challenge.title}"`,
          icon: 'Target',
          color: 'emerald',
          entity_type: 'Challenge',
          entity_id: challenge.id,
          action_url: '/challenges',
        });
      }

      updates.push({
        challenge,
        newProgress,
        completed,
      });
    }

    return updates;
  }

  // Resgatar rewards de desafio completado
  async claimRewards(userId, challengeId) {
    const progress = await base44.entities.ChallengeProgress.filter({
      challenge_id: challengeId,
      user_id: userId,
    });

    if (progress.length === 0) throw new Error('Não participa deste desafio');
    if (progress[0].status !== 'completed') throw new Error('Desafio não completado');
    if (progress[0].rewards_claimed) throw new Error('Rewards já resgatados');

    const challenge = await base44.entities.Challenge.get(challengeId);
    const rewards = challenge.rewards || {};

    // Dar XP
    if (rewards.xp > 0) {
      const userLevels = await base44.entities.UserLevel.filter({ user_id: userId });
      if (userLevels[0]) {
        await base44.entities.UserLevel.update(userLevels[0].id, {
          total_xp: (userLevels[0].total_xp || 0) + rewards.xp,
          weekly_xp: (userLevels[0].weekly_xp || 0) + rewards.xp,
        });
      }
    }

    // Dar JestCoin
    if (rewards.jestcoin > 0) {
      const wallets = await base44.entities.Wallet.filter({ user_id: userId });
      if (wallets[0]) {
        await base44.entities.Wallet.update(wallets[0].id, {
          jestcoin_balance: (wallets[0].jestcoin_balance || 0) + rewards.jestcoin,
          total_earned: (wallets[0].total_earned || 0) + rewards.jestcoin,
        });

        await base44.entities.Transaction.create({
          user_id: userId,
          type: 'earn',
          amount: rewards.jestcoin,
          source: 'weekly_challenge',
          description: `Desafio: ${challenge.title}`,
          status: 'completed',
        });
      }
    }

    // Dar badge se houver
    if (rewards.badge_id) {
      const badges = await base44.entities.Badge.filter({ badge_key: rewards.badge_id });
      if (badges[0]) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: badges[0].id,
          badge_name: badges[0].name,
          badge_icon: badges[0].icon,
          earned_at: new Date().toISOString(),
        });
      }
    }

    // Marcar como resgatado
    await base44.entities.ChallengeProgress.update(progress[0].id, {
      rewards_claimed: true,
      rewards_claimed_at: new Date().toISOString(),
    });

    return { success: true, rewards };
  }

  // Obter leaderboard da semana
  async getWeeklyLeaderboard(limit = 50) {
    const weekId = this.getWeekId();
    
    // Buscar todos os progressos completados desta semana
    const challenges = await base44.entities.Challenge.filter({
      week_id: weekId,
      challenge_type: 'weekly',
    });

    const challengeIds = challenges.map(c => c.id);
    const allProgress = [];

    for (const cId of challengeIds) {
      const progress = await base44.entities.ChallengeProgress.filter({
        challenge_id: cId,
        status: 'completed',
      });
      allProgress.push(...progress);
    }

    // Agrupar por usuário
    const userScores = {};
    allProgress.forEach(p => {
      if (!userScores[p.user_id]) {
        userScores[p.user_id] = { completed: 0, userId: p.user_id };
      }
      userScores[p.user_id].completed++;
    });

    // Ordenar
    const sorted = Object.values(userScores)
      .sort((a, b) => b.completed - a.completed)
      .slice(0, limit);

    // Enriquecer com dados do perfil
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return sorted.map((score, idx) => ({
      rank: idx + 1,
      userId: score.userId,
      name: profileMap[score.userId]?.display_name || score.userId.split('@')[0],
      avatar: profileMap[score.userId]?.avatar_url,
      completedChallenges: score.completed,
    }));
  }
}

export const weeklyChallengesService = new WeeklyChallengesServiceClass();
export default weeklyChallengesService;