/**
 * WeeklyChallengesService - Desafios semanais rotativos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { challengeService } from "@/components/services/ChallengeService";

const WEEKLY_CHALLENGE_TEMPLATES = [
  {
    title: 'Colecionador da Semana',
    description: 'Adquira 3 NFTs esta semana',
    category: 'nft',
    difficulty: 'medium',
    requirements: {
      action: 'nft_purchase',
      target: 3,
    },
    rewards: {
      jestcoin: 200,
      xp: 150,
      badge_id: null,
    },
  },
  {
    title: 'Social Butterfly',
    description: 'Faça 10 posts ou comentários',
    category: 'social',
    difficulty: 'easy',
    requirements: {
      actions: ['post', 'comment'],
      target: 10,
    },
    rewards: {
      jestcoin: 100,
      xp: 100,
    },
  },
  {
    title: 'Apoiador Dedicado',
    description: 'Envie tips totalizando 500 JC',
    category: 'community',
    difficulty: 'hard',
    requirements: {
      action: 'tip',
      target_amount: 500,
    },
    rewards: {
      jestcoin: 300,
      xp: 250,
      seal_points: 50,
    },
  },
  {
    title: 'Trader Expert',
    description: 'Venda 5 NFTs no marketplace',
    category: 'marketplace',
    difficulty: 'hard',
    requirements: {
      action: 'nft_sale',
      target: 5,
    },
    rewards: {
      jestcoin: 500,
      xp: 300,
    },
  },
  {
    title: 'Caçador de Airdrops',
    description: 'Resgatar 3 airdrops',
    category: 'rewards',
    difficulty: 'easy',
    requirements: {
      action: 'airdrop_claim',
      target: 3,
    },
    rewards: {
      jestcoin: 150,
      xp: 120,
    },
  },
];

class WeeklyChallengesServiceClass {
  
  async generateWeeklyChallenges() {
    const selectedTemplates = this.selectRandomTemplates(3);
    
    const startOfWeek = this.getStartOfWeek();
    const endOfWeek = this.getEndOfWeek();

    const challenges = [];

    for (const template of selectedTemplates) {
      const challenge = await challengeService.createChallenge({
        ...template,
        duration_days: 7,
        starts_at: startOfWeek.toISOString(),
        max_participants: null,
      });

      challenges.push(challenge);
    }

    return challenges;
  }

  async getCurrentWeeklyChallenges() {
    const startOfWeek = this.getStartOfWeek();
    const endOfWeek = this.getEndOfWeek();

    const challenges = await base44.entities.Challenge.filter({
      status: 'active',
    });

    return challenges.filter(c => {
      const starts = new Date(c.starts_at);
      const ends = new Date(c.ends_at);
      return starts >= startOfWeek && ends <= endOfWeek;
    });
  }

  async rotateWeeklyChallenges() {
    const current = await this.getCurrentWeeklyChallenges();

    for (const challenge of current) {
      const stats = await challengeService.getChallengeStats(challenge.id);
      
      await base44.entities.Challenge.update(challenge.id, {
        status: 'ended',
        final_stats: stats,
      });
    }

    const newChallenges = await this.generateWeeklyChallenges();

    const allUsers = await base44.entities.Profile.list('-created_date', 100);
    for (const profile of allUsers) {
      await base44.entities.Notification.create({
        user_id: profile.created_by,
        type: 'challenge',
        title: '🔄 Novos Desafios Semanais!',
        message: `${newChallenges.length} novos desafios disponíveis. Participe e ganhe recompensas!`,
        icon: 'Target',
        color: 'purple',
        priority: 'normal',
      });
    }

    return { newChallenges, endedChallenges: current.length };
  }

  selectRandomTemplates(count) {
    const shuffled = [...WEEKLY_CHALLENGE_TEMPLATES].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  getStartOfWeek() {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek;
    return new Date(now.setDate(diff));
  }

  getEndOfWeek() {
    const start = this.getStartOfWeek();
    return new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  }

  async getUserWeeklyProgress(userId) {
    const current = await this.getCurrentWeeklyChallenges();
    
    const progress = await Promise.all(current.map(async challenge => {
      const userProgress = await challengeService.getUserProgress(challenge.id, userId);
      return {
        challenge,
        progress: userProgress,
        isParticipating: !!userProgress,
        isCompleted: userProgress?.status === 'completed',
      };
    }));

    return progress;
  }
}

export const weeklyChallengesService = new WeeklyChallengesServiceClass();
export default weeklyChallengesService;