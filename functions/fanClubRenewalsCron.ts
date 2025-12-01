import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Fan Club Renewals Cron - Processa renovações e expirações
 * Roda diariamente
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date().toISOString();
    
    const members = await base44.asServiceRole.entities.FanClubMember.filter({
      status: 'active',
    });

    const expired = members.filter(m => m.expires_at <= now);

    let renewed = 0;
    let failed = 0;

    for (const member of expired) {
      if (member.auto_renew) {
        try {
          const fanClubs = await base44.asServiceRole.entities.FanClub.filter({ 
            id: member.fanclub_id 
          });
          const fanClub = fanClubs[0];
          
          if (!fanClub) {
            throw new Error('Fan Club não encontrado');
          }

          const tier = fanClub.tiers?.find(t => t.name === member.tier);
          if (!tier) {
            throw new Error('Tier não encontrado');
          }

          const wallets = await base44.asServiceRole.entities.Wallet.filter({ 
            user_id: member.user_id 
          });
          const wallet = wallets[0];

          if (!wallet || (wallet.jestcoin_balance || 0) < tier.price) {
            throw new Error('Saldo insuficiente');
          }

          await base44.asServiceRole.entities.Wallet.update(wallet.id, {
            jestcoin_balance: wallet.jestcoin_balance - tier.price,
            total_spent: (wallet.total_spent || 0) + tier.price,
          });

          await base44.asServiceRole.entities.Transaction.create({
            user_id: member.user_id,
            type: 'spend',
            amount: tier.price,
            source: 'fanclub_renewal',
            description: `Renovação: ${fanClub.name}`,
            status: 'completed',
          });

          const newExpiresAt = new Date(
            Math.max(new Date(member.expires_at), new Date()).getTime() + 
            tier.duration_days * 24 * 60 * 60 * 1000
          );

          await base44.asServiceRole.entities.FanClubMember.update(member.id, {
            expires_at: newExpiresAt.toISOString(),
            last_renewal: new Date().toISOString(),
            status: 'active',
          });

          renewed++;
        } catch (error) {
          await base44.asServiceRole.entities.FanClubMember.update(member.id, {
            status: 'expired',
          });

          await base44.asServiceRole.entities.Notification.create({
            user_id: member.user_id,
            type: 'fanclub',
            title: '⏰ Membership Expirado',
            message: `Sua membership em ${member.fanclub_name} expirou. Saldo insuficiente para renovar.`,
            icon: 'AlertCircle',
            color: 'red',
            priority: 'high',
          });

          failed++;
        }
      } else {
        await base44.asServiceRole.entities.FanClubMember.update(member.id, {
          status: 'expired',
        });

        await base44.asServiceRole.entities.Notification.create({
          user_id: member.user_id,
          type: 'fanclub',
          title: '⏰ Membership Expirado',
          message: `Sua membership em ${member.fanclub_name} expirou.`,
          icon: 'Clock',
          color: 'amber',
          priority: 'normal',
        });

        failed++;
      }
    }

    return Response.json({
      success: true,
      processed: expired.length,
      renewed,
      failed,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Fan club renewals cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});