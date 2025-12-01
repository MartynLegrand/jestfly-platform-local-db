import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Auction End Cron - Finaliza leilões encerrados
 * Roda a cada 10 minutos
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date().toISOString();
    
    const activeAuctions = await base44.asServiceRole.entities.NFTListing.filter({
      listing_type: 'auction',
      status: 'active',
    });

    const endedAuctions = activeAuctions.filter(a => a.auction_end <= now);

    let processed = 0;
    let failed = 0;

    for (const auction of endedAuctions) {
      try {
        if (!auction.highest_bidder_id || auction.highest_bid === 0) {
          await base44.asServiceRole.entities.NFTListing.update(auction.id, {
            status: 'cancelled',
          });

          await base44.asServiceRole.entities.JestToken.update(auction.token_id, {
            is_listed: false,
            listing_id: null,
          });

          await base44.asServiceRole.entities.Notification.create({
            user_id: auction.seller_id,
            type: 'nft',
            title: '📋 Leilão Sem Lances',
            message: `O leilão de ${auction.token_name} encerrou sem lances`,
            icon: 'AlertCircle',
            color: 'amber',
            priority: 'normal',
          });

          processed++;
          continue;
        }

        const buyerId = auction.highest_bidder_id;
        const price = auction.highest_bid;

        const buyerWallets = await base44.asServiceRole.entities.Wallet.filter({ 
          user_id: buyerId 
        });
        const buyerWallet = buyerWallets[0];

        if (!buyerWallet || (buyerWallet.jestcoin_balance || 0) < price) {
          await base44.asServiceRole.entities.NFTListing.update(auction.id, {
            status: 'cancelled',
          });

          await base44.asServiceRole.entities.JestToken.update(auction.token_id, {
            is_listed: false,
            listing_id: null,
          });

          await base44.asServiceRole.entities.Notification.create({
            user_id: buyerId,
            type: 'nft',
            title: '❌ Leilão Cancelado',
            message: `Saldo insuficiente para ${auction.token_name}`,
            icon: 'XCircle',
            color: 'red',
            priority: 'high',
          });

          failed++;
          continue;
        }

        const nfts = await base44.asServiceRole.entities.JestToken.filter({ 
          id: auction.token_id 
        });
        const nft = nfts[0];

        const platformFee = price * 0.025;
        const royaltyFee = price * ((nft.royalty_percentage || 5) / 100);
        const sellerReceives = price - platformFee - royaltyFee;

        const buyerProfiles = await base44.asServiceRole.entities.Profile.filter({ 
          created_by: buyerId 
        });
        const buyerProfile = buyerProfiles[0];

        await base44.asServiceRole.entities.Wallet.update(buyerWallet.id, {
          jestcoin_balance: buyerWallet.jestcoin_balance - price,
          total_spent: (buyerWallet.total_spent || 0) + price,
        });

        await base44.asServiceRole.entities.Transaction.create({
          user_id: buyerId,
          type: 'spend',
          amount: price,
          source: 'nft_purchase',
          description: `Leilão vencido: ${nft.name}`,
          status: 'completed',
        });

        const sellerWallets = await base44.asServiceRole.entities.Wallet.filter({ 
          user_id: auction.seller_id 
        });
        if (sellerWallets[0]) {
          await base44.asServiceRole.entities.Wallet.update(sellerWallets[0].id, {
            jestcoin_balance: (sellerWallets[0].jestcoin_balance || 0) + sellerReceives,
            total_earned: (sellerWallets[0].total_earned || 0) + sellerReceives,
          });

          await base44.asServiceRole.entities.Transaction.create({
            user_id: auction.seller_id,
            type: 'earn',
            amount: sellerReceives,
            source: 'nft_sale',
            description: `Leilão: ${nft.name}`,
            status: 'completed',
          });
        }

        if (nft.artist_id && royaltyFee > 0) {
          const artistWallets = await base44.asServiceRole.entities.Wallet.filter({ 
            user_id: nft.artist_id 
          });
          if (artistWallets[0]) {
            await base44.asServiceRole.entities.Wallet.update(artistWallets[0].id, {
              jestcoin_balance: (artistWallets[0].jestcoin_balance || 0) + royaltyFee,
              total_earned: (artistWallets[0].total_earned || 0) + royaltyFee,
            });

            await base44.asServiceRole.entities.Transaction.create({
              user_id: nft.artist_id,
              type: 'earn',
              amount: royaltyFee,
              source: 'nft_royalty',
              description: `Royalty: ${nft.name}`,
              status: 'completed',
            });
          }
        }

        await base44.asServiceRole.entities.NFTListing.update(auction.id, {
          status: 'sold',
          sold_at: new Date().toISOString(),
          buyer_id: buyerId,
          buyer_name: buyerProfile?.display_name || 'Usuário',
          final_price: price,
          platform_fee: platformFee,
          royalty_fee: royaltyFee,
        });

        await base44.asServiceRole.entities.JestToken.update(auction.token_id, {
          owner_id: buyerId,
          owner_name: buyerProfile?.display_name || 'Usuário',
          is_listed: false,
          listing_id: null,
          last_sale_price: price,
          last_sale_date: new Date().toISOString(),
          transfers_count: (nft.transfers_count || 0) + 1,
        });

        await base44.asServiceRole.entities.Notification.create({
          user_id: buyerId,
          type: 'nft',
          title: '🎉 Leilão Vencido!',
          message: `Você ganhou o leilão de ${nft.name} por ${price} JC`,
          icon: 'Trophy',
          color: 'emerald',
          priority: 'high',
        });

        await base44.asServiceRole.entities.Notification.create({
          user_id: auction.seller_id,
          type: 'nft',
          title: '✅ Leilão Finalizado',
          message: `${auction.token_name} foi vendido por ${price} JC`,
          icon: 'Coins',
          color: 'emerald',
          priority: 'high',
        });

        processed++;
      } catch (error) {
        console.error(`Erro ao processar leilão ${auction.id}:`, error);
        
        await base44.asServiceRole.entities.NFTListing.update(auction.id, {
          status: 'failed',
        });

        failed++;
      }
    }

    return Response.json({
      success: true,
      auctionsProcessed: processed,
      auctionsFailed: failed,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Auction end cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});