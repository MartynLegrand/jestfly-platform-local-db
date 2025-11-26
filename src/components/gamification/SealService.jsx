import { base44 } from "@/api/base44Client";

// Configuração de pontos por ação
export const SEAL_POINTS = {
  // Ações de conteúdo
  create_post: 15,
  upload_media: 10,
  
  // Interações sociais
  like_post: 2,
  comment_post: 5,
  receive_like: 1,
  receive_comment: 3,
  
  // Conexões
  follow_user: 3,
  get_follower: 5,
  
  // Perfil
  complete_bio: 20,
  add_avatar: 25,
  add_cover: 15,
  add_social_link: 10,
  
  // NFTs
  create_nft: 30,
  buy_nft: 20,
  sell_nft: 25,
  stake_nft: 15,
  
  // Missões e desafios
  complete_daily_mission: 10,
  complete_challenge: 50,
  
  // Airdrops
  claim_airdrop: 5,
  
  // Streak
  daily_login: 5,
  streak_bonus_7days: 25,
  streak_bonus_30days: 100,
  
  // Referral
  invite_user: 50,
};

// Configuração dos níveis de selo
export const SEAL_LEVELS = [
  { level: 1, type: 'newcomer', name: 'Newcomer', pointsRequired: 0, perks: [] },
  { level: 2, type: 'active', name: 'Active', pointsRequired: 100, perks: ['Acesso a airdrops básicos'] },
  { level: 3, type: 'active', name: 'Active+', pointsRequired: 300, perks: ['Badge de perfil'] },
  { level: 4, type: 'engaged', name: 'Engaged', pointsRequired: 600, perks: ['Desconto 5% na loja'] },
  { level: 5, type: 'engaged', name: 'Engaged+', pointsRequired: 1000, perks: ['Acesso antecipado a drops'] },
  { level: 6, type: 'contributor', name: 'Contributor', pointsRequired: 1800, perks: ['Multiplicador 1.2x em missões'] },
  { level: 7, type: 'contributor', name: 'Contributor+', pointsRequired: 3000, perks: ['Frame de perfil exclusivo'] },
  { level: 8, type: 'influencer', name: 'Influencer', pointsRequired: 5000, perks: ['Desconto 10% na loja', 'Verificação prioritária'] },
  { level: 9, type: 'ambassador', name: 'Ambassador', pointsRequired: 8000, perks: ['Acesso VIP a eventos', 'Multiplicador 1.5x'] },
  { level: 10, type: 'legend', name: 'Legend', pointsRequired: 15000, perks: ['Todos os benefícios', 'NFT exclusivo'] },
];

// Calcular nível baseado nos pontos
export function calculateSealLevel(totalPoints) {
  let currentLevel = SEAL_LEVELS[0];
  
  for (const level of SEAL_LEVELS) {
    if (totalPoints >= level.pointsRequired) {
      currentLevel = level;
    } else {
      break;
    }
  }
  
  return currentLevel;
}

// Calcular progresso para próximo nível
export function calculateProgress(totalPoints) {
  const currentLevel = calculateSealLevel(totalPoints);
  const currentIndex = SEAL_LEVELS.findIndex(l => l.level === currentLevel.level);
  const nextLevel = SEAL_LEVELS[currentIndex + 1];
  
  if (!nextLevel) {
    return { current: currentLevel, next: null, progress: 100, pointsToNext: 0 };
  }
  
  const pointsInCurrentLevel = totalPoints - currentLevel.pointsRequired;
  const pointsNeededForNext = nextLevel.pointsRequired - currentLevel.pointsRequired;
  const progress = Math.min(100, Math.floor((pointsInCurrentLevel / pointsNeededForNext) * 100));
  const pointsToNext = nextLevel.pointsRequired - totalPoints;
  
  return { current: currentLevel, next: nextLevel, progress, pointsToNext };
}

// Adicionar pontos de selo ao usuário
export async function addSealPoints(userEmail, action, multiplier = 1) {
  const points = SEAL_POINTS[action];
  if (!points) {
    console.warn(`Unknown action: ${action}`);
    return null;
  }
  
  const earnedPoints = Math.floor(points * multiplier);
  
  // Buscar perfil atual
  const profiles = await base44.entities.Profile.filter({ created_by: userEmail });
  const profile = profiles[0];
  
  if (!profile) {
    console.warn(`Profile not found for: ${userEmail}`);
    return null;
  }
  
  // Calcular novos pontos totais
  const currentPoints = profile.seal_points || 0;
  const newTotalPoints = currentPoints + earnedPoints;
  
  // Calcular novo nível
  const newLevel = calculateSealLevel(newTotalPoints);
  const oldLevel = profile.seal_level || 1;
  const leveledUp = newLevel.level > oldLevel;
  
  // Atualizar perfil
  await base44.entities.Profile.update(profile.id, {
    seal_points: newTotalPoints,
    seal_level: newLevel.level,
    seal_type: newLevel.type,
  });
  
  // Se subiu de nível, enviar notificação
  if (leveledUp) {
    await base44.entities.Notification.create({
      user_id: userEmail,
      type: 'level_up',
      title: `Parabéns! Você alcançou o nível ${newLevel.level}!`,
      message: `Você agora é ${newLevel.name}. Continue interagindo para desbloquear mais benefícios!`,
      icon: 'star',
      read: false,
    });
  }
  
  return {
    pointsEarned: earnedPoints,
    totalPoints: newTotalPoints,
    level: newLevel,
    leveledUp,
  };
}

// Verificar e recompensar completude do perfil
export async function checkProfileCompletion(userEmail) {
  const profiles = await base44.entities.Profile.filter({ created_by: userEmail });
  const profile = profiles[0];
  
  if (!profile) return;
  
  const completionRewards = profile.completion_rewards || {};
  const rewards = [];
  
  // Verificar bio
  if (profile.bio && profile.bio.length >= 20 && !completionRewards.bio) {
    rewards.push({ action: 'complete_bio', key: 'bio' });
  }
  
  // Verificar avatar
  if (profile.avatar_url && !completionRewards.avatar) {
    rewards.push({ action: 'add_avatar', key: 'avatar' });
  }
  
  // Verificar cover
  if (profile.cover_url && !completionRewards.cover) {
    rewards.push({ action: 'add_cover', key: 'cover' });
  }
  
  // Verificar social links
  if (profile.social_links && !completionRewards.social) {
    const links = Object.values(profile.social_links).filter(v => v);
    if (links.length > 0) {
      rewards.push({ action: 'add_social_link', key: 'social' });
    }
  }
  
  // Aplicar recompensas
  for (const reward of rewards) {
    await addSealPoints(userEmail, reward.action);
    completionRewards[reward.key] = true;
  }
  
  // Atualizar flags de recompensa
  if (rewards.length > 0) {
    await base44.entities.Profile.update(profile.id, {
      completion_rewards: completionRewards,
    });
  }
  
  return rewards;
}

export default {
  SEAL_POINTS,
  SEAL_LEVELS,
  calculateSealLevel,
  calculateProgress,
  addSealPoints,
  checkProfileCompletion,
};