import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * communityBots - Processa bots da comunidade para engajamento automático
 * 
 * Tipos de bots:
 * - welcome_bot: Dá boas-vindas a novos usuários
 * - activity_bot: Posta atualizações de atividade
 * - reminder_bot: Envia lembretes de missões/eventos
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Auth check - only admin
    let user;
    try {
      user = await base44.auth.me();
      if (user?.role !== 'admin') {
        return Response.json({ error: 'Admin only' }, { status: 403 });
      }
    } catch (e) {
      // Use service role
    }

    const body = await req.json().catch(() => ({}));
    const { action } = body;

    const results = [];

    // ============== WELCOME BOT ==============
    if (!action || action === 'welcome') {
      // Find users without welcome notification
      const recentUsers = await base44.asServiceRole.entities.Profile.list('-created_date', 50);
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      for (const profile of recentUsers) {
        if (new Date(profile.created_date) < oneDayAgo) continue;

        // Check if already welcomed
        const existingWelcome = await base44.asServiceRole.entities.Notification.filter({
          user_id: profile.created_by,
          type: 'system',
          title: '👋 Bem-vindo ao Jestfly!',
        });

        if (existingWelcome.length === 0) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: profile.created_by,
            type: 'system',
            title: '👋 Bem-vindo ao Jestfly!',
            message: `Olá ${profile.display_name || 'JestFlyer'}! Explore a comunidade, colete JestTokens e ganhe JestCoins. Sua jornada começa agora!`,
            icon: 'Sparkles',
            color: 'purple',
            action_url: '/fan/dashboard',
            action_label: 'Explorar',
            priority: 'high',
          });

          // Welcome bonus
          const wallets = await base44.asServiceRole.entities.Wallet.filter({ 
            user_id: profile.created_by 
          });
          
          if (wallets[0]) {
            await base44.asServiceRole.entities.Wallet.update(wallets[0].id, {
              jestcoin_balance: (wallets[0].jestcoin_balance || 0) + 100,
              total_earned: (wallets[0].total_earned || 0) + 100,
            });

            await base44.asServiceRole.entities.Transaction.create({
              user_id: profile.created_by,
              type: 'earn',
              amount: 100,
              source: 'welcome_bonus',
              description: 'Bônus de boas-vindas ao Jestfly!',
            });
          }

          results.push({ bot: 'welcome', userId: profile.created_by, action: 'welcomed' });
        }
      }
    }

    // ============== ACTIVITY BOT ==============
    if (!action || action === 'activity') {
      // Get hot activities from last 24h
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      
      // Top NFT sales
      const recentSales = await base44.asServiceRole.entities.NFTListing.filter({ 
        status: 'sold' 
      });
      const hotSales = recentSales
        .filter(s => s.sold_at && s.sold_at > yesterday)
        .sort((a, b) => (b.final_price || 0) - (a.final_price || 0))
        .slice(0, 3);

      for (const sale of hotSales) {
        // Post activity to community
        const existingPost = await base44.asServiceRole.entities.CommunityPost.filter({
          post_type: 'announcement',
          metadata: { nft_sale_id: sale.id },
        });

        if (existingPost.length === 0) {
          await base44.asServiceRole.entities.CommunityPost.create({
            content: `🔥 NFT "${sale.token_name}" foi vendido por ${sale.final_price} JC! Parabéns ao vendedor ${sale.seller_name}!`,
            author_id: 'system',
            author_name: 'JestBot',
            author_persona: 'staff',
            post_type: 'announcement',
            metadata: { nft_sale_id: sale.id },
          });

          results.push({ bot: 'activity', type: 'nft_sale', saleId: sale.id });
        }
      }
    }

    // ============== REMINDER BOT ==============
    if (!action || action === 'reminder') {
      // Remind users with incomplete missions
      const today = new Date().toISOString().split('T')[0];
      
      const incompleteMissions = await base44.asServiceRole.entities.UserMissionProgress.filter({
        date: today,
        completed: false,
      });

      // Group by user
      const userMissions = {};
      incompleteMissions.forEach(m => {
        if (!userMissions[m.user_id]) userMissions[m.user_id] = [];
        userMissions[m.user_id].push(m);
      });

      // Only remind users with 2+ incomplete missions
      for (const [userId, missions] of Object.entries(userMissions)) {
        if (missions.length < 2) continue;

        // Check if already reminded today
        const existingReminder = await base44.asServiceRole.entities.Notification.filter({
          user_id: userId,
          type: 'system',
          metadata: { reminder_date: today },
        });

        if (existingReminder.length === 0) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: userId,
            type: 'system',
            title: '⏰ Missões te esperando!',
            message: `Você tem ${missions.length} missões para completar hoje. Não perca os rewards!`,
            icon: 'Target',
            color: 'amber',
            action_url: '/fan/dashboard',
            action_label: 'Ver Missões',
            metadata: { reminder_date: today },
          });

          results.push({ bot: 'reminder', userId, missionsCount: missions.length });
        }
      }
    }

    return Response.json({
      success: true,
      processed: results.length,
      results,
    });

  } catch (error) {
    console.error('Community bots error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});