/**
 * PollService - Sistema de enquetes em posts
 * Criação, votação e resultados
 */

import { base44 } from "@/api/base44Client";

class PollServiceClass {
  // Criar enquete
  async createPoll(postId, question, options, endsAt = null, multipleChoice = false) {
    // Format options
    const formattedOptions = options.map((text, idx) => ({
      id: `opt_${idx}_${Date.now()}`,
      text,
      votes: 0,
    }));

    const poll = await base44.entities.PostPoll.create({
      post_id: postId,
      question,
      options: formattedOptions,
      voters: {},
      total_votes: 0,
      multiple_choice: multipleChoice,
      ends_at: endsAt,
      is_closed: false,
    });

    return poll;
  }

  // Votar
  async vote(pollId, userId, optionId) {
    const polls = await base44.entities.PostPoll.filter({ id: pollId });
    const poll = polls[0];

    if (!poll) {
      return { success: false, error: 'Enquete não encontrada' };
    }

    if (poll.is_closed) {
      return { success: false, error: 'Enquete encerrada' };
    }

    if (poll.ends_at && new Date(poll.ends_at) < new Date()) {
      await base44.entities.PostPoll.update(pollId, { is_closed: true });
      return { success: false, error: 'Enquete encerrada' };
    }

    const voters = poll.voters || {};

    // Check if already voted
    if (!poll.multiple_choice && voters[userId]) {
      return { success: false, error: 'Você já votou nesta enquete' };
    }

    // For multiple choice, check if already voted for this option
    if (poll.multiple_choice && voters[userId]?.includes(optionId)) {
      return { success: false, error: 'Você já votou nesta opção' };
    }

    // Update option vote count
    const options = poll.options.map(opt => {
      if (opt.id === optionId) {
        return { ...opt, votes: (opt.votes || 0) + 1 };
      }
      return opt;
    });

    // Update voters map
    if (poll.multiple_choice) {
      voters[userId] = [...(voters[userId] || []), optionId];
    } else {
      voters[userId] = optionId;
    }

    await base44.entities.PostPoll.update(pollId, {
      options,
      voters,
      total_votes: (poll.total_votes || 0) + 1,
    });

    return { success: true, options };
  }

  // Remover voto
  async removeVote(pollId, userId, optionId) {
    const polls = await base44.entities.PostPoll.filter({ id: pollId });
    const poll = polls[0];

    if (!poll || poll.is_closed) {
      return { success: false, error: 'Não é possível remover o voto' };
    }

    const voters = poll.voters || {};
    
    if (!voters[userId]) {
      return { success: false, error: 'Você não votou nesta enquete' };
    }

    // Update option vote count
    const options = poll.options.map(opt => {
      if (opt.id === optionId) {
        return { ...opt, votes: Math.max(0, (opt.votes || 0) - 1) };
      }
      return opt;
    });

    // Update voters
    if (poll.multiple_choice) {
      voters[userId] = voters[userId].filter(id => id !== optionId);
      if (voters[userId].length === 0) delete voters[userId];
    } else {
      delete voters[userId];
    }

    await base44.entities.PostPoll.update(pollId, {
      options,
      voters,
      total_votes: Math.max(0, (poll.total_votes || 0) - 1),
    });

    return { success: true };
  }

  // Fechar enquete
  async closePoll(pollId, userId) {
    const polls = await base44.entities.PostPoll.filter({ id: pollId });
    const poll = polls[0];

    if (!poll) {
      return { success: false, error: 'Enquete não encontrada' };
    }

    // Check ownership via post
    const posts = await base44.entities.CommunityPost.filter({ id: poll.post_id });
    if (posts[0]?.author_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.PostPoll.update(pollId, { is_closed: true });

    return { success: true };
  }

  // Obter enquete por post
  async getPollByPost(postId) {
    const polls = await base44.entities.PostPoll.filter({ post_id: postId });
    return polls[0] || null;
  }

  // Obter resultados
  async getResults(pollId) {
    const polls = await base44.entities.PostPoll.filter({ id: pollId });
    const poll = polls[0];

    if (!poll) return null;

    const totalVotes = poll.total_votes || 0;
    const results = poll.options.map(opt => ({
      ...opt,
      percentage: totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0,
    }));

    // Sort by votes (highest first)
    results.sort((a, b) => b.votes - a.votes);

    return {
      question: poll.question,
      options: results,
      total_votes: totalVotes,
      is_closed: poll.is_closed,
      ends_at: poll.ends_at,
      winner: results[0],
    };
  }

  // Verificar se usuário votou
  hasUserVoted(poll, userId) {
    if (!poll?.voters) return false;
    return !!poll.voters[userId];
  }

  // Obter voto do usuário
  getUserVote(poll, userId) {
    if (!poll?.voters) return null;
    return poll.voters[userId];
  }
}

export const pollService = new PollServiceClass();
export default pollService;