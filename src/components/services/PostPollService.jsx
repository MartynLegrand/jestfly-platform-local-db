/**
 * PostPollService - Sistema de enquetes em posts
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class PostPollServiceClass {
  // ============== POLL CRUD ==============

  async createPoll(postId, authorId, data) {
    const { question, options, duration_hours = 24, multiple_choice = false } = data;

    // Validar
    if (!question || !options || options.length < 2) {
      throw new Error('Enquete deve ter pergunta e no mínimo 2 opções');
    }

    if (options.length > 10) {
      throw new Error('Máximo de 10 opções por enquete');
    }

    // Criar poll
    const poll = await base44.entities.PostPoll.create({
      post_id: postId,
      author_id: authorId,
      question,
      options: options.map((opt, idx) => ({
        id: `opt_${idx}`,
        text: opt,
        votes: 0,
        voters: [],
      })),
      multiple_choice,
      total_votes: 0,
      expires_at: duration_hours > 0 
        ? new Date(Date.now() + duration_hours * 60 * 60 * 1000).toISOString()
        : null,
      status: 'active',
    });

    // Atualizar post para incluir poll
    await base44.entities.CommunityPost.update(postId, {
      poll_id: poll.id,
      has_poll: true,
    });

    return poll;
  }

  async getPoll(pollId) {
    return base44.entities.PostPoll.get(pollId);
  }

  async getPollByPost(postId) {
    const polls = await base44.entities.PostPoll.filter({ post_id: postId });
    return polls[0] || null;
  }

  // ============== VOTING ==============

  async vote(pollId, userId, optionIds) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) throw new Error('Enquete não encontrada');

    // Validar se ainda está ativa
    if (poll.status === 'closed') {
      throw new Error('Enquete encerrada');
    }

    if (poll.expires_at && new Date(poll.expires_at) < new Date()) {
      // Fechar automaticamente
      await this.closePoll(pollId);
      throw new Error('Enquete expirou');
    }

    // Validar opções
    if (!Array.isArray(optionIds)) {
      optionIds = [optionIds];
    }

    if (!poll.multiple_choice && optionIds.length > 1) {
      throw new Error('Esta enquete permite apenas uma escolha');
    }

    // Buscar perfil do votante
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Verificar se já votou
    const options = poll.options || [];
    const hasVoted = options.some(opt => opt.voters?.includes(userId));

    if (hasVoted) {
      // Remover votos antigos
      options.forEach(opt => {
        if (opt.voters?.includes(userId)) {
          opt.voters = opt.voters.filter(v => v !== userId);
          opt.votes = Math.max(0, opt.votes - 1);
        }
      });
    }

    // Adicionar novos votos
    optionIds.forEach(optId => {
      const option = options.find(o => o.id === optId);
      if (option) {
        if (!option.voters) option.voters = [];
        option.voters.push(userId);
        option.votes = (option.votes || 0) + 1;
      }
    });

    // Atualizar poll
    const totalVotes = options.reduce((sum, opt) => sum + (opt.votes || 0), 0);
    const uniqueVoters = new Set();
    options.forEach(opt => opt.voters?.forEach(v => uniqueVoters.add(v)));

    await base44.entities.PostPoll.update(pollId, {
      options,
      total_votes: totalVotes,
      unique_voters: uniqueVoters.size,
    });

    // Award XP
    if (!hasVoted) {
      await gamificationEngine.awardXP(userId, 5, 'poll_vote', 'Votou em uma enquete');
    }

    return { success: true, hasVoted };
  }

  async removeVote(pollId, userId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) throw new Error('Enquete não encontrada');

    const options = poll.options || [];
    let voteRemoved = false;

    options.forEach(opt => {
      if (opt.voters?.includes(userId)) {
        opt.voters = opt.voters.filter(v => v !== userId);
        opt.votes = Math.max(0, opt.votes - 1);
        voteRemoved = true;
      }
    });

    if (!voteRemoved) {
      throw new Error('Você não votou nesta enquete');
    }

    const totalVotes = options.reduce((sum, opt) => sum + (opt.votes || 0), 0);
    const uniqueVoters = new Set();
    options.forEach(opt => opt.voters?.forEach(v => uniqueVoters.add(v)));

    await base44.entities.PostPoll.update(pollId, {
      options,
      total_votes: totalVotes,
      unique_voters: uniqueVoters.size,
    });

    return { success: true };
  }

  async hasVoted(pollId, userId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) return false;

    const options = poll.options || [];
    return options.some(opt => opt.voters?.includes(userId));
  }

  async getUserVote(pollId, userId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) return null;

    const options = poll.options || [];
    const voted = options.filter(opt => opt.voters?.includes(userId));

    return voted.map(opt => opt.id);
  }

  // ============== POLL MANAGEMENT ==============

  async closePoll(pollId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) throw new Error('Enquete não encontrada');

    await base44.entities.PostPoll.update(pollId, {
      status: 'closed',
      closed_at: new Date().toISOString(),
    });

    // Notificar autor com resultados
    const winner = this.getWinningOption(poll);
    
    await NotificationService.create(poll.author_id, {
      type: 'community',
      title: '📊 Enquete Encerrada',
      message: `Sua enquete "${poll.question}" teve ${poll.unique_voters || 0} votos. Vencedor: "${winner?.text}"`,
      icon: 'BarChart',
      priority: 'normal',
    });

    return { success: true };
  }

  async deletePoll(pollId, userId, isAdmin = false) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) throw new Error('Enquete não encontrada');

    if (poll.author_id !== userId && !isAdmin) {
      throw new Error('Sem permissão');
    }

    // Remover referência do post
    if (poll.post_id) {
      const posts = await base44.entities.CommunityPost.filter({ id: poll.post_id });
      if (posts[0]) {
        await base44.entities.CommunityPost.update(poll.post_id, {
          poll_id: null,
          has_poll: false,
        });
      }
    }

    await base44.entities.PostPoll.delete(pollId);

    return { success: true };
  }

  // ============== STATS ==============

  async getPollResults(pollId) {
    const poll = await base44.entities.PostPoll.get(pollId);
    if (!poll) throw new Error('Enquete não encontrada');

    const options = poll.options || [];
    const totalVotes = poll.total_votes || 0;

    const results = options.map(opt => ({
      id: opt.id,
      text: opt.text,
      votes: opt.votes || 0,
      percentage: totalVotes > 0 ? ((opt.votes || 0) / totalVotes) * 100 : 0,
    }));

    return {
      question: poll.question,
      totalVotes,
      uniqueVoters: poll.unique_voters || 0,
      results,
      winner: this.getWinningOption(poll),
      status: poll.status,
      expiresAt: poll.expires_at,
      isExpired: poll.expires_at ? new Date(poll.expires_at) < new Date() : false,
    };
  }

  getWinningOption(poll) {
    const options = poll.options || [];
    if (options.length === 0) return null;

    return options.reduce((max, opt) => 
      (opt.votes || 0) > (max.votes || 0) ? opt : max
    , options[0]);
  }

  async getTrendingPolls(limit = 10) {
    const polls = await base44.entities.PostPoll.filter(
      { status: 'active' },
      '-total_votes',
      limit
    );

    return polls;
  }
}

export const postPollService = new PostPollServiceClass();
export default postPollService;