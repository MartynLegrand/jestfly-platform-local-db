/**
 * Cron job para renovar assinaturas de fan clubs
 * Executa diariamente
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date();
    
    // Get memberships due for renewal
    const memberships = await base44.asServiceRole.entities.FanClubMember.filter({
      status: 'active',
      auto_renew: true,
    });
    
    const dueRenewals = memberships.filter(m => 
      m.expires_at && new Date(m.expires_at) <= now
    );
    
    const results = [];
    
    for (const membership of dueRenewals) {
      try {
        // Get club
        const clubs = await base44.asServiceRole.entities.FanClub.filter({
          id: membership.club_id,
        });
        const club = clubs[0];
        
        if (!club || !club.is_active) {
          await base44.asServiceRole.entities.FanClubMember.update(membership.id, {
            status: 'expired',
          });
          results.push({ id: membership.id, success: false, reason: 'Club inactive' });
          continue;
        }
        
        // Get wallet
        const wallets = await base44.asServiceRole.entities.Wallet.filter({
          user_id: membership.user_id,
        });
        const wallet = wallets[0];
        
        if (!wallet || (wallet.jestcoin_balance || 0) < club.monthly_price) {
          await base44.asServiceRole.entities.FanClubMember.update(membership.id, {
            status: 'expired',
          });
          
          // Notify user
          await base44.asServiceRole.entities.Notification.create({
            user_id: membership.user_id,
            type: 'transaction',
            title: 'Assinatura Expirada',
            message: `Sua assinatura do ${club.name} expirou por saldo insuficiente`,
            icon: 'AlertCircle',
            color: 'red',
            priority: 'high',
            is_read: false,
          });
          
          results.push({ id: membership.id, success: false, reason: 'Insufficient balance' });
          continue;
        }
        
        // Process payment - deduct from user
        await base44.asServiceRole.entities.Wallet.update(wallet.id, {
          jestcoin_balance: (wallet.jestcoin_balance || 0) - club.monthly_price,
          total_spent: (wallet.total_spent || 0) + club.monthly_price,
        });
        
        // Create transaction record
        await base44.asServiceRole.entities.Transaction.create({
          user_id: membership.user_id,
          type: 'spend',
          amount: club.monthly_price,
          source: 'fanclub',
          description: `Renovação: ${club.name}`,
          status: 'completed',
        });
        
        // Pay artist (90%)
        const artistWallets = await base44.asServiceRole.entities.Wallet.filter({
          user_id: club.artist_id,
        });
        
        if (artistWallets[0]) {
          const artistAmount = club.monthly_price * 0.9;
          await base44.asServiceRole.entities.Wallet.update(artistWallets[0].id, {
            jestcoin_balance: (artistWallets[0].jestcoin_balance || 0) + artistAmount,
            total_earned: (artistWallets[0].total_earned || 0) + artistAmount,
          });
          
          await base44.asServiceRole.entities.Transaction.create({
            user_id: club.artist_id,
            type: 'earn',
            amount: artistAmount,
            source: 'fanclub',
            description: `Renovação: ${club.name}`,
            status: 'completed',
          });
        }
        
        // Update membership
        const newExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        await base44.asServiceRole.entities.FanClubMember.update(membership.id, {
          expires_at: newExpiresAt,
          total_paid: (membership.total_paid || 0) + club.monthly_price,
          months_subscribed: (membership.months_subscribed || 0) + 1,
        });
        
        results.push({ id: membership.id, success: true });
      } catch (error) {
        results.push({ id: membership.id, success: false, error: error.message });
      }
    }
    
    return Response.json({
      success: true,
      processed: dueRenewals.length,
      renewed: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});