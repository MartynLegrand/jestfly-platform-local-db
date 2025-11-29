/**
 * Cron job para finalizar leilões expirados
 * Executa a cada 5 minutos
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const now = new Date();
    
    // Get active auctions that have ended
    const listings = await base44.asServiceRole.entities.NFTListing.filter({
      status: 'active',
      listing_type: 'auction',
    });
    
    const endedAuctions = listings.filter(l => 
      l.auction_end && new Date(l.auction_end) <= now
    );
    
    const results = [];
    
    for (const listing of endedAuctions) {
      try {
        // Check if there's a winning bid
        if (listing.highest_bid && listing.highest_bid >= (listing.reserve_price || 0)) {
          // Process sale to highest bidder
          const buyerId = listing.highest_bidder_id;
          const finalPrice = listing.highest_bid;
          
          // Get buyer wallet
          const buyerWallets = await base44.asServiceRole.entities.Wallet.filter({
            user_id: buyerId,
          });
          const buyerWallet = buyerWallets[0];
          
          if (!buyerWallet || (buyerWallet.jestcoin_balance || 0) < finalPrice) {
            // Buyer doesn't have balance, mark as failed
            await base44.asServiceRole.entities.NFTListing.update(listing.id, {
              status: 'expired',
            });
            results.push({ id: listing.id, success: false, reason: 'Buyer insufficient balance' });
            continue;
          }
          
          // Get NFT
          const nfts = await base44.asServiceRole.entities.JestToken.filter({
            id: listing.token_id,
          });
          const nft = nfts[0];
          
          // Calculate fees
          const platformFee = finalPrice * 0.025; // 2.5%
          const royaltyFee = finalPrice * ((nft?.royalty_percentage || 5) / 100);
          const sellerReceives = finalPrice - platformFee - royaltyFee;
          
          // Deduct from buyer
          await base44.asServiceRole.entities.Wallet.update(buyerWallet.id, {
            jestcoin_balance: (buyerWallet.jestcoin_balance || 0) - finalPrice,
            total_spent: (buyerWallet.total_spent || 0) + finalPrice,
          });
          
          // Pay seller
          const sellerWallets = await base44.asServiceRole.entities.Wallet.filter({
            user_id: listing.seller_id,
          });
          if (sellerWallets[0]) {
            await base44.asServiceRole.entities.Wallet.update(sellerWallets[0].id, {
              jestcoin_balance: (sellerWallets[0].jestcoin_balance || 0) + sellerReceives,
              total_earned: (sellerWallets[0].total_earned || 0) + sellerReceives,
            });
          }
          
          // Pay royalties
          if (nft?.artist_id && nft.artist_id !== listing.seller_id && royaltyFee > 0) {
            const artistWallets = await base44.asServiceRole.entities.Wallet.filter({
              user_id: nft.artist_id,
            });
            if (artistWallets[0]) {
              await base44.asServiceRole.entities.Wallet.update(artistWallets[0].id, {
                jestcoin_balance: (artistWallets[0].jestcoin_balance || 0) + royaltyFee,
                total_earned: (artistWallets[0].total_earned || 0) + royaltyFee,
              });
            }
          }
          
          // Get buyer profile
          const buyerProfiles = await base44.asServiceRole.entities.Profile.filter({
            created_by: buyerId,
          });
          const buyerProfile = buyerProfiles[0];
          
          // Update listing
          await base44.asServiceRole.entities.NFTListing.update(listing.id, {
            status: 'sold',
            sold_at: now.toISOString(),
            buyer_id: buyerId,
            buyer_name: buyerProfile?.display_name || 'Usuário',
            final_price: finalPrice,
            platform_fee: platformFee,
            royalty_fee: royaltyFee,
          });
          
          // Transfer NFT ownership
          await base44.asServiceRole.entities.JestToken.update(listing.token_id, {
            owner_id: buyerId,
            owner_name: buyerProfile?.display_name || 'Usuário',
            is_listed: false,
            listing_id: null,
            last_sale_price: finalPrice,
            last_sale_date: now.toISOString(),
            transfers_count: (nft?.transfers_count || 0) + 1,
          });
          
          // Record transfer
          await base44.asServiceRole.entities.NFTTransferHistory.create({
            token_id: listing.token_id,
            token_name: nft?.name || listing.token_name,
            from_user_id: listing.seller_id,
            from_user_name: listing.seller_name,
            to_user_id: buyerId,
            to_user_name: buyerProfile?.display_name || 'Usuário',
            transfer_type: 'auction_won',
            price: finalPrice,
            listing_id: listing.id,
          });
          
          // Notify parties
          await base44.asServiceRole.entities.Notification.create({
            user_id: buyerId,
            type: 'nft',
            title: '🎉 Leilão Vencido!',
            message: `Você venceu o leilão de "${listing.token_name}" por ${finalPrice} JC`,
            icon: 'Gavel',
            color: 'purple',
            is_read: false,
          });
          
          await base44.asServiceRole.entities.Notification.create({
            user_id: listing.seller_id,
            type: 'transaction',
            title: 'Leilão Finalizado!',
            message: `"${listing.token_name}" foi vendido por ${finalPrice} JC`,
            icon: 'Coins',
            color: 'emerald',
            is_read: false,
          });
          
          results.push({ id: listing.id, success: true, type: 'sold', price: finalPrice });
        } else {
          // No valid bids, mark as expired
          await base44.asServiceRole.entities.NFTListing.update(listing.id, {
            status: 'expired',
          });
          
          // Un-list the NFT
          await base44.asServiceRole.entities.JestToken.update(listing.token_id, {
            is_listed: false,
            listing_id: null,
          });
          
          // Notify seller
          await base44.asServiceRole.entities.Notification.create({
            user_id: listing.seller_id,
            type: 'nft',
            title: 'Leilão Expirado',
            message: `O leilão de "${listing.token_name}" terminou sem lances suficientes`,
            icon: 'Clock',
            color: 'amber',
            is_read: false,
          });
          
          results.push({ id: listing.id, success: true, type: 'expired' });
        }
      } catch (error) {
        results.push({ id: listing.id, success: false, error: error.message });
      }
    }
    
    return Response.json({
      success: true,
      processed: endedAuctions.length,
      sold: results.filter(r => r.type === 'sold').length,
      expired: results.filter(r => r.type === 'expired').length,
      failed: results.filter(r => !r.success).length,
      results,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});