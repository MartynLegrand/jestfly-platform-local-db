/**
 * weeklyChallengesCron - Gera desafios semanais
 * Executar toda segunda-feira às 00:00
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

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
    rewards: { xp: 800, jestcoin: 100 },
    difficulty: 'hard',
    category: 'economy',
  },
];

function getWeekId() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return `${monday.getFullYear()}-W${Math.ceil((monday.getDate() + 6 - monday.getDay()) / 7)}`;
}

function getWeekStart() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getWeekEnd() {
  const start = getWeekStart();
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const weekId = getWeekId();

    // Verificar se já existem desafios da semana
    const existing = await base44.asServiceRole.entities.Challenge.filter({
      week_id: weekId,
      challenge_type: 'weekly',
    });

    if (existing.length > 0) {
      return Response.json({
        success: true,
        message: 'Desafios da semana já existem',
        count: existing.length,
      });
    }

    // Selecionar 5 desafios aleatórios
    const shuffled = [...WEEKLY_CHALLENGE_TEMPLATES].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 5);

    const weekStart = getWeekStart().toISOString();
    const weekEnd = getWeekEnd().toISOString();

    const challenges = [];
    for (const template of selected) {
      const challenge = await base44.asServiceRole.entities.Challenge.create({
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

    // Log
    await base44.asServiceRole.entities.AuditLog.create({
      user_email: 'system',
      action: 'weekly_challenges_generated',
      entity_type: 'Challenge',
      details: {
        week_id: weekId,
        count: challenges.length,
        challenges: challenges.map(c => c.title),
      },
    });

    return Response.json({
      success: true,
      message: 'Desafios semanais gerados',
      weekId,
      count: challenges.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});