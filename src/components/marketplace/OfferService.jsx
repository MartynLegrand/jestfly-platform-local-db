import { base44 } from '@/api/base44Client';

export class OfferService {
  // Create a new offer
  static async createOffer({ tokenId, listingId, amount, expiresAt }) {
    const user = await base44.auth.me();
    if (!user) throw new Error('Unauthorized');

    // Check balance
    const profiles = await base44.entities.Profile.filter({ created_by: user.email });
    const profile = profiles[0];
    if (!profile || (profile.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    // Create offer
    const offer = await base44.entities.NFTOffer.create({
      token_id: tokenId,
      listing_id: listingId,
      buyer_id: user.email,
      buyer_name: user.full_name,
      amount,
      expires_at: expiresAt,
      status: 'pending',
    });

    return offer;
  }

  // Accept an offer (for token owner)
  static async acceptOffer(offerId) {
    const user = await base44.auth.me();
    if (!user) throw new Error('Unauthorized');

    const offers = await base44.entities.NFTOffer.filter({ id: offerId });
    const offer = offers[0];
    if (!offer) throw new Error('Oferta não encontrada');

    // Get token
    const tokens = await base44.entities.JestToken.filter({ id: offer.token_id });
    const token = tokens[0];
    if (!token) throw new Error('NFT não encontrado');

    // Verify ownership
    if (token.owner_id !== user.email) {
      throw new Error('Você não é o dono deste NFT');
    }

    // Check buyer balance
    const buyerProfiles = await base44.entities.Profile.filter({ created_by: offer.buyer_id });
    const buyerProfile = buyerProfiles[0];
    if (!buyerProfile || (buyerProfile.jestcoin_balance || 0) < offer.amount) {
      throw new Error('Comprador não tem saldo suficiente');
    }

    // Get seller profile
    const sellerProfiles = await base44.entities.Profile.filter({ created_by: user.email });
    const sellerProfile = sellerProfiles[0];

    // Calculate fees
    const platformFee = Math.floor(offer.amount * 0.025); // 2.5%
    const royaltyFee = Math.floor(offer.amount * (token.royalty_percentage || 5) / 100);
    const sellerReceives = offer.amount - platformFee - royaltyFee;

    // Transfer funds
    await base44.entities.Profile.update(buyerProfile.id, {
      jestcoin_balance: (buyerProfile.jestcoin_balance || 0) - offer.amount,
    });

    if (sellerProfile) {
      await base44.entities.Profile.update(sellerProfile.id, {
        jestcoin_balance: (sellerProfile.jestcoin_balance || 0) + sellerReceives,
      });
    }

    // Transfer NFT ownership
    await base44.entities.JestToken.update(token.id, {
      owner_id: offer.buyer_id,
      owner_name: offer.buyer_name,
      is_listed: false,
      last_sale_price: offer.amount,
      last_sale_date: new Date().toISOString(),
      transfers_count: (token.transfers_count || 0) + 1,
    });

    // Update offer status
    await base44.entities.NFTOffer.update(offerId, { status: 'accepted' });

    // Reject other pending offers for same token
    const otherOffers = await base44.entities.NFTOffer.filter({
      token_id: token.id,
      status: 'pending',
    });
    for (const o of otherOffers) {
      if (o.id !== offerId) {
        await base44.entities.NFTOffer.update(o.id, { status: 'rejected' });
      }
    }

    // Cancel listing if exists
    if (token.listing_id) {
      await base44.entities.NFTListing.update(token.listing_id, { status: 'sold' });
    }

    // Create transaction record
    await base44.entities.Transaction.create({
      user_id: offer.buyer_id,
      type: 'spend',
      amount: offer.amount,
      balance_after: buyerProfile.jestcoin_balance - offer.amount,
      description: `Compra NFT: ${token.name}`,
      reference_type: 'nft_purchase',
      reference_id: token.id,
    });

    // Notify buyer
    await base44.entities.Notification.create({
      user_id: offer.buyer_id,
      type: 'nft',
      title: 'Oferta Aceita!',
      message: `Sua oferta de ${offer.amount} JC foi aceita! "${token.name}" agora é seu.`,
      icon: 'Check',
      color: 'green',
    });

    return { token, offer, sellerReceives };
  }

  // Reject an offer
  static async rejectOffer(offerId) {
    const user = await base44.auth.me();
    if (!user) throw new Error('Unauthorized');

    const offers = await base44.entities.NFTOffer.filter({ id: offerId });
    const offer = offers[0];
    if (!offer) throw new Error('Oferta não encontrada');

    // Verify ownership
    const tokens = await base44.entities.JestToken.filter({ id: offer.token_id });
    const token = tokens[0];
    if (!token || token.owner_id !== user.email) {
      throw new Error('Você não é o dono deste NFT');
    }

    await base44.entities.NFTOffer.update(offerId, { status: 'rejected' });

    // Notify buyer
    await base44.entities.Notification.create({
      user_id: offer.buyer_id,
      type: 'nft',
      title: 'Oferta Recusada',
      message: `Sua oferta de ${offer.amount} JC para "${token.name}" foi recusada.`,
      icon: 'X',
      color: 'red',
    });

    return offer;
  }

  // Cancel own offer
  static async cancelOffer(offerId) {
    const user = await base44.auth.me();
    if (!user) throw new Error('Unauthorized');

    const offers = await base44.entities.NFTOffer.filter({ id: offerId });
    const offer = offers[0];
    if (!offer) throw new Error('Oferta não encontrada');

    if (offer.buyer_id !== user.email) {
      throw new Error('Esta não é sua oferta');
    }

    await base44.entities.NFTOffer.delete(offerId);
    return offer;
  }

  // Get offers for a token
  static async getTokenOffers(tokenId) {
    return base44.entities.NFTOffer.filter({ token_id: tokenId, status: 'pending' }, '-amount');
  }

  // Get user's sent offers
  static async getUserOffers(userEmail) {
    return base44.entities.NFTOffer.filter({ buyer_id: userEmail }, '-created_date');
  }

  // Get offers received on user's NFTs
  static async getReceivedOffers(userEmail) {
    const tokens = await base44.entities.JestToken.filter({ owner_id: userEmail });
    const tokenIds = tokens.map(t => t.id);
    
    if (!tokenIds.length) return [];

    const allOffers = await base44.entities.NFTOffer.filter({ status: 'pending' }, '-amount');
    return allOffers.filter(o => tokenIds.includes(o.token_id));
  }

  // Expire old offers
  static async expireOffers() {
    const now = new Date().toISOString();
    const pendingOffers = await base44.entities.NFTOffer.filter({ status: 'pending' });
    
    for (const offer of pendingOffers) {
      if (offer.expires_at && offer.expires_at < now) {
        await base44.entities.NFTOffer.update(offer.id, { status: 'expired' });
      }
    }
  }
}

export default OfferService;