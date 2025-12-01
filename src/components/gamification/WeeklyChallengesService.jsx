/**
 * WeeklyChallengesService - Desafios semanais rotativos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { challengeService } from "@/components/services/ChallengeService";
import { NotificationService } from "@/components/services/NotificationService";

class WeeklyChallengesServiceClass {
  // ============== WEEKLY ROTATION ==============

  async rotateWeeklyChallenges() {
    // Fechar desafios semanais ativos
    const activeChallenges = await base44.entities.Challenge.filter({
      challenge_type: 'weekly',
      status: 'active',
    });

    for (const challenge of activeChallenges) {
      await challengeService.closeChallenge(challenge.id);
    }

    // Criar novos desafios para a semana
    const newChallenges = this.generateWeeklyChallenges();

    const created = [];
    for (const challengeData of newChallenges) {
      const challenge = await challengeService.createChallenge({
        ...challengeData,
        challengeType: 'weekly',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      });
      created.push(challenge);
    }

    // Notificar todos os usuários (últimos 100 ativos)
    const profiles = await base44.entities.Profile.list('-updated_date', 100);
    
    for (const profile of profiles.slice(0, 50)) {
      await NotificationService.create(profile.created_by, {
        type: 'challenge',
        title: '🎯 Novos Desafios Semanais!',
        message: `${created.length} novos desafios disponíveis. Complete e ganhe recompensas!`,
        icon: 'Target',
        priority: 'normal',
      });
    }

    return { created: created.length, closed: activeChallenges.length };
  }

  generateWeeklyChallenges() {
    const challengePool = [
      {
        title: 'Colecionador Ativo',
        description: 'Compre 3 NFTs diferentes esta semana',
        category: 'nft',
        objectives: [
          { id: 'obj1', description: 'Comprar NFT 1', target: 1, action: 'nft_purchase' },
          { id: 'obj2', description: 'Comprar NFT 2', target: 1, action: 'nft_purchase' },
          { id: 'obj3', description: 'Comprar NFT 3', target: 1, action: 'nft_purchase' },
        ],
        rewards: { xp: 150, jestcoin: 100, seal_points: 20 },
      },
      {
        title: 'Social Butterfly',
        description: 'Faça 20 interações sociais (likes, comments, follows)',
        category: 'social',
        objectives: [
          { id: 'obj1', description: 'Curtir posts', target: 10, action: 'like' },
          { id: 'obj2', description: 'Comentar em posts', target: 5, action: 'comment' },
          { id: 'obj3', description: 'Seguir usuários', target: 5, action: 'follow' },
        ],
        rewards: { xp: 100, jestcoin: 50, seal_points: 10 },
      },
      {
        title: 'Comprador Premium',
        description: 'Gaste 500 JC na loja',
        category: 'store',
        objectives: [
          { id: 'obj1', description: 'Gastar JestCoins', target: 500, action: 'store_purchase' },
        ],
        rewards: { xp: 200, jestcoin: 100, seal_points: 25 },
      },
      {
        title: 'Criador de Conteúdo',
        description: 'Publique 5 posts na comunidade',
        category: 'community',
        objectives: [
          { id: 'obj1', description: 'Criar posts', target: 5, action: 'post' },
        ],
        rewards: { xp: 120, jestcoin: 75, seal_points: 15 },
      },
      {
        title: 'Staker Dedicado',
        description: 'Mantenha NFTs em stake por 7 dias',
        category: 'nft',
        objectives: [
          { id: 'obj1', description: 'Stake por 7 dias', target: 7, action: 'stake_day' },
        ],
        rewards: { xp: 180, jestcoin: 150, seal_points: 30 },
      },
    ];

    // Selecionar 3 desafios aleatórios
    const shuffled = challengePool.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  async getActiveWeeklyChallenges() {
    const challenges = await base44.entities.Challenge.filter({
      challenge_type: 'weekly',
      status: 'active',
    });

    // Verificar se expiraram
    const now = new Date();
    for (const challenge of challenges) {
      if (challenge.end_date && new Date(challenge.end_date) < now) {
        await challengeService.closeChallenge(challenge.id);
      }
    }

    return challenges.filter(c => 
      !c.end_date || new Date(c.end_date) > now
    );
  }

  async getUserWeeklyProgress(userId) {
    const challenges = await this.getActiveWeeklyChallenges();
    
    const progress = await Promise.all(
      challenges.map(async challenge => {
        const userProgress = await challengeService.getUserProgress(userId, challenge.id);
        return {
          challenge,
          progress: userProgress,
          isParticipating: !!userProgress,
        };
      })
    );

    return progress;
  }

  // ============== STATS ==============

  async getWeeklyStats() {
    const challenges = await this.getActiveWeeklyChallenges();
    
    const stats = {
      activeChallenges: challenges.length,
      totalParticipants: 0,
      totalCompletions: 0,
    };

    for (const challenge of challenges) {
      stats.totalParticipants += challenge.participants_count || 0;
      stats.totalCompletions += challenge.completions_count || 0;
    }

    return stats;
  }
}

export const weeklyChallengesService = new WeeklyChallengesServiceClass();
export default weeklyChallengesService;