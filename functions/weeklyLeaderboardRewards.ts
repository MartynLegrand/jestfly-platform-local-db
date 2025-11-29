/**
 * weeklyLeaderboardRewards - Distribui recompensas do leaderboard semanal
 * Executar todo domingo às 23:59
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// Recompensas por posição
const LEADERBOARD_REWARDS = {
  1: { jestcoin: 5000, xp: 2000, badge: 'weekly_champion' },
  2: { jestcoin: 3000, xp: 1500, badge: null },
  3: { jestcoin: 2000, xp: 1000, badge: null },
  4: { jestcoin: 1000, xp: 500, badge: null },
  5: { jestcoin: 1000, xp: 500, badge: null },
  6: { jestcoin: 500, xp: 250, badge: null },
  7: { jestcoin: 500, xp: 250, badge: null },
  8: { jestcoin: 500, xp: 250, badge: null },
  9: { jestcoin: 500, xp: 250, badge: null },
  10: { jestcoin: 500, xp: 250, badge: null },
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Obter top 10 do leaderboard semanal
    const userLevels = await base44.asServiceRole.entities.UserLevel.list('-weekly_xp', 10);

    if (userLevels.length === 0) {
      return Response.json({ success: true, message: 'Nenhum participante no leaderboard' });
    }

    const rewards = [];

    for (let i = 0; i < userLevels.length; i++) {
      const userLevel = userLevels[i];
      const position = i + 1;
      const reward = LEADERBOARD_REWARDS[position];

      if (!reward) continue;

      const userId = userLevel.user_id;

      // Dar JestCoin
      if (reward.jestcoin > 0) {
        const wallets = await base44.asServiceRole.entities.Wallet.filter({ user_id: userId });
        if (wallets[0]) {
          await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
            jestcoin_balance: (wallets[0].jestcoin_balance || 0) + reward.jestcoin,
            total_earned: (wallets[0].total_earned || 0) + reward.jestcoin,
          });

          await base44.asServiceRole.entities.Transaction.create({
            user_id: userId,
            type: 'earn',
            amount: reward.jestcoin,
            source: 'leaderboard_reward',
            description: `#${position} no Leaderboard Semanal`,
            status: 'completed',
          });
        }
      }

      // Dar XP
      if (reward.xp > 0) {
        await base44.asServiceRole.entities.UserLevel.update(userLevel.id, {
          total_xp: (userLevel.total_xp || 0) + reward.xp,
        });
      }

      // Dar badge se aplicável
      if (reward.badge) {
        const badges = await base44.asServiceRole.entities.Badge.filter({ badge_key: reward.badge });
        if (badges[0]) {
          const existing = await base44.asServiceRole.entities.UserBadge.filter({
            user_id: userId,
            badge_id: badges[0].id,
          });

          if (existing.length === 0) {
            await base44.asServiceRole.entities.UserBadge.create({
              user_id: userId,
              badge_id: badges[0].id,
              badge_name: badges[0].name,
              badge_icon: badges[0].icon,
              earned_at: new Date().toISOString(),
            });
          }
        }
      }

      // Notificar
      await base44.asServiceRole.entities.Notification.create({
        user_id: userId,
        type: 'leaderboard',
        title: `🏆 #${position} no Leaderboard!`,
        message: `Você ganhou ${reward.jestcoin} JC e ${reward.xp} XP!`,
        icon: 'Trophy',
        color: position === 1 ? 'amber' : position <= 3 ? 'blue' : 'purple',
        priority: position <= 3 ? 'high' : 'normal',
      });

      rewards.push({
        position,
        userId,
        weeklyXP: userLevel.weekly_xp,
        reward,
      });
    }

    // Resetar XP semanal de todos
    const allLevels = await base44.asServiceRole.entities.UserLevel.filter({});
    for (const level of allLevels) {
      await base44.asServiceRole.entities.UserLevel.update(level.id, {
        weekly_xp: 0,
      });
    }

    // Log
    await base44.asServiceRole.entities.AuditLog.create({
      user_email: 'system',
      action: 'weekly_leaderboard_rewards',
      entity_type: 'Leaderboard',
      details: {
        participants: userLevels.length,
        rewards: rewards.map(r => ({ position: r.position, userId: r.userId })),
      },
    });

    return Response.json({
      success: true,
      message: `Recompensas distribuídas para ${rewards.length} participantes`,
      rewards,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});