/**
 * PollService - Sistema de enquetes em posts
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class PollServiceClass {
  
  async createPoll(postId, userId, data) {
    const { question, options, duration_hours = 24, allow_multiple = false } = data;

    if (!question || !options || options.length < 2) {
      throw new Error('Enquete precisa de pergunta e pelo menos 2 opções');
    }

    if (options.length > 10) {
      throw new Error('Máximo de 10 opções');
    }

    const expiresAt = new Date(Date.now() + duration_hours * 60 * 60 * 1000);

    const poll = await base44.entities.PostPoll.create({
      post_id: postId,
      created_by: userId,
      question,
      options: options.map((opt, idx) => ({
        id: idx,
        text: opt,
        votes: 0,
      })),
      allow_multiple_votes: allow_multiple,
      expires_at: expiresAt.toISOString(),
      total_votes: 0,
      status: 'active',
    });

    return poll;
  }

  async vote(pollId, userId, optionIds) {
    const poll = await base44.entities.PostPoll.get(pollId);
    
    if (!poll) throw new Error('Enquete não encontrada');
    if (poll.status !== 'active') throw new Error('Enquete não está ativa');
    
    if (new Date(poll.expires_at) < new Date()) {
      await base44.entities.PostPoll.update(pollId, { status: 'closed' });
      throw new Error('Enquete expirada');
    }

    // Verificar se já votou
    const voters = poll.voters || [];
    if (voters.includes(userId)) {
      throw new Error('Você já votou nesta enquete');
    }

    // Validar opções
    const validOptionIds = poll.options.map(opt => opt.id);
    const selectedIds = Array.isArray(optionIds) ? optionIds : [optionIds];

    if (!poll.allow_multiple_votes && selectedIds.length > 1) {
      throw new Error('Esta enquete permite apenas um voto');
    }

    for (const optId of selectedIds) {
      if (!validOptionIds.includes(optId)) {
        throw new Error('Opção inválida');
      }
    }

    // Atualizar votos
    const updatedOptions = poll.options.map(opt => {
      if (selectedIds.includes(opt.id)) {
        return { ...opt, votes: opt.votes + 1 };
      }
      return opt;
    });

    voters.push(userId);

    await base44.entities.PostPoll.update(pollId, {
      options: updatedOptions,
      voters,
      total_votes: voters.length,
    });

    // Award XP
    await gamificationEngine.awardXP(userId, 5, 'poll_vote', 'Votou em enquete');

    return { success: true, options: updatedOptions };
  }

  async getPoll(pollId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    
    if (poll && poll.status === 'active' && new Date(poll.expires_at) < new Date()) {
      await base44.entities.PostPoll.update(pollId, { status: 'closed' });
      poll.status = 'closed';
    }

    return poll;
  }

  async getPostPoll(postId) {
    const polls = await base44.entities.PostPoll.filter({ post_id: postId });
    return polls[0] || null;
  }

  async hasVoted(pollId, userId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) return false;
    
    const voters = poll.voters || [];
    return voters.includes(userId);
  }

  async closePoll(pollId, userId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    
    if (!poll) throw new Error('Enquete não encontrada');
    if (poll.created_by !== userId) throw new Error('Sem permissão');

    await base44.entities.PostPoll.update(pollId, { status: 'closed' });

    return { success: true };
  }

  async getPollResults(pollId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) throw new Error('Enquete não encontrada');

    const totalVotes = poll.total_votes || 0;
    const results = poll.options.map(opt => ({
      ...opt,
      percentage: totalVotes > 0 ? (opt.votes / totalVotes) * 100 : 0,
    }));

    return {
      question: poll.question,
      options: results,
      totalVotes,
      status: poll.status,
      expiresAt: poll.expires_at,
    };
  }
}

export const pollService = new PollServiceClass();
export default pollService;