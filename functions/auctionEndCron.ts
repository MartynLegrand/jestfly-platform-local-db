import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Cron Job: Finalizar leilões de NFT que expiraram
 * Executa a cada hora
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date().toISOString();

    // Buscar leilões ativos que expiraram
    const activeAuctions = await base44.asServiceRole.entities.NFTListing.filter({
      listing_type: 'auction',
      status: 'active',
    });

    const expiredAuctions = activeAuctions.filter(a => 
      a.auction_end && a.auction_end <= now
    );

    let processed = 0;
    let successful = 0;
    let failed = 0;

    for (const auction of expiredAuctions) {
      processed++;

      try {
        // Se não houve lances ou não atingiu reserve price
        if (!auction.highest_bidder_id || auction.highest_bid < (auction.reserve_price || 0)) {
          // Cancelar leilão
          await base44.asServiceRole.entities.NFTListing.update(auction.id, {
            status: 'expired',
            ended_at: new Date().toISOString(),
          });

          // Deslistar NFT
          await base44.asServiceRole.entities.JestToken.update(auction.token_id, {
            is_listed: false,
            listing_id: null,
          });

          // Notificar seller
          await base44.asServiceRole.entities.Notification.create({
            user_id: auction.seller_id,
            type: 'nft',
            title: '⏰ Leilão Expirado',
            message: `O leilão de "${auction.token_name}" expirou sem atingir o preço mínimo`,
            icon: 'Clock',
            color: 'amber',
          });

          successful++;
          continue;
        }

        // Processar venda para o maior lance
        const winnerBid = auction.highest_bid;
        const winnerId = auction.highest_bidder_id;

        // Buscar NFT
        const nfts = await base44.asServiceRole.entities.JestToken.filter({
          id: auction.token_id,
        });
        const nft = nfts[0];

        if (!nft) {
          failed++;
          continue;
        }

        // Buscar wallet do vencedor
        const winnerWallets = await base44.asServiceRole.entities.Wallet.filter({
          user_id: winnerId,
        });

        if (!winnerWallets[0] || (winnerWallets[0].jestcoin_balance || 0) < winnerBid) {
          // Vencedor sem saldo suficiente
          await base44.asServiceRole.entities.NFTListing.update(auction.id, {
            status: 'cancelled',
            ended_at: new Date().toISOString(),
          });

          await base44.asServiceRole.entities.Notification.create({
            user_id: winnerId,
            type: 'nft',
            title: '❌ Leilão Cancelado',
            message: `Saldo insuficiente para completar a compra de "${nft.name}"`,
            icon: 'AlertCircle',
            color: 'red',
          });

          failed++;
          continue;
        }

        // Calcular fees
        const platformFee = Math.floor(winnerBid * 0.025); // 2.5%
        const royaltyFee = Math.floor(winnerBid * ((nft.royalty_percentage || 5) / 100));
        const sellerReceives = winnerBid - platformFee - royaltyFee;

        // Buscar perfis
        const [winnerProfiles, sellerProfiles] = await Promise.all([
          base44.asServiceRole.entities.Profile.filter({ created_by: winnerId }),
          base44.asServiceRole.entities.Profile.filter({ created_by: auction.seller_id }),
        ]);

        const winnerProfile = winnerProfiles[0];

        // Processar pagamento
        // 1. Deduzir do vencedor
        await base44.asServiceRole.entities.Wallet.update(winnerWallets[0].id, {
          jestcoin_balance: winnerWallets[0].jestcoin_balance - winnerBid,
          total_spent: (winnerWallets[0].total_spent || 0) + winnerBid,
        });

        await base44.asServiceRole.entities.Transaction.create({
          user_id: winnerId,
          type: 'spend',
          amount: winnerBid,
          source: 'nft_purchase',
          description: `Leilão vencido: ${nft.name}`,
          related_entity_type: 'NFTListing',
          related_entity_id: auction.id,
          status: 'completed',
        });

        // 2. Pagar seller
        const sellerWallets = await base44.asServiceRole.entities.Wallet.filter({
          user_id: auction.seller_id,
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
            related_entity_type: 'NFTListing',
            related_entity_id: auction.id,
            status: 'completed',
          });
        }

        // 3. Pagar royalties ao artista
        if (nft.artist_id && royaltyFee > 0) {
          const artistWallets = await base44.asServiceRole.entities.Wallet.filter({
            user_id: nft.artist_id,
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

        // 4. Transferir NFT
        await base44.asServiceRole.entities.JestToken.update(auction.token_id, {
          owner_id: winnerId,
          owner_name: winnerProfile?.display_name || winnerId,
          is_listed: false,
          listing_id: null,
          last_sale_price: winnerBid,
          last_sale_date: new Date().toISOString(),
          transfers_count: (nft.transfers_count || 0) + 1,
        });

        // 5. Atualizar listing
        await base44.asServiceRole.entities.NFTListing.update(auction.id, {
          status: 'sold',
          sold_at: new Date().toISOString(),
          buyer_id: winnerId,
          buyer_name: winnerProfile?.display_name || winnerId,
          final_price: winnerBid,
          platform_fee: platformFee,
          royalty_fee: royaltyFee,
        });

        // 6. Registrar histórico
        await base44.asServiceRole.entities.NFTTransferHistory.create({
          token_id: auction.token_id,
          token_name: nft.name,
          token_image: nft.image_url,
          token_rarity: nft.rarity,
          collection_id: nft.collection_id,
          from_user_id: auction.seller_id,
          from_user_name: auction.seller_name,
          to_user_id: winnerId,
          to_user_name: winnerProfile?.display_name || winnerId,
          transfer_type: 'sale',
          price: winnerBid,
          listing_id: auction.id,
        });

        // 7. Notificar vencedor
        await base44.asServiceRole.entities.Notification.create({
          user_id: winnerId,
          type: 'nft',
          title: '🎉 Você Venceu o Leilão!',
          message: `Parabéns! Você arrematou "${nft.name}" por ${winnerBid} JC`,
          icon: 'Trophy',
          color: 'emerald',
          action_url: '/nft-marketplace',
        });

        // 8. Notificar seller
        await base44.asServiceRole.entities.Notification.create({
          user_id: auction.seller_id,
          type: 'nft',
          title: '💰 Leilão Finalizado!',
          message: `Seu leilão de "${nft.name}" foi vendido por ${winnerBid} JC`,
          icon: 'Coins',
          color: 'emerald',
          action_url: '/wallet',
        });

        successful++;

      } catch (auctionError) {
        console.error(`Erro ao processar leilão ${auction.id}:`, auctionError);
        
        // Marcar como failed
        await base44.asServiceRole.entities.NFTListing.update(auction.id, {
          status: 'failed',
          error_message: auctionError.message,
        });

        failed++;
      }
    }

    return Response.json({
      success: true,
      processed,
      successful,
      failed,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Auction end cron error:', error);
    return Response.json({ 
      error: error.message,
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});