import { base44 } from "@/api/base44Client";
import { TransactionService } from "./TransactionService";
import { NotificationService } from "./NotificationService";
import { AuditService } from "./AuditService";
import { XPService } from "./XPService";

// NFT Service
// Handles all NFT operations: minting, transfers, listings, staking

class NFTServiceClass {
  
  // Mint a new NFT
  async mint(artistId, tokenData) {
    try {
      // Get artist profile
      const profiles = await base44.entities.Profile.filter({
        created_by: artistId
      });
      const artistProfile = profiles[0];
      
      if (!artistProfile || !artistProfile.is_official_artist) {
        throw new Error('Only official artists can mint NFTs');
      }

      // Create the token
      const token = await base44.entities.JestToken.create({
        ...tokenData,
        artist_id: artistId,
        artist_name: artistProfile.display_name,
        owner_id: artistId,
        owner_name: artistProfile.display_name,
        is_for_sale: false,
      });

      // Award XP
      await XPService.awardXP(artistId, 'mint_nft');

      // Audit log
      await AuditService.logNFTMint(token.id, artistId);

      return { success: true, token };
    } catch (error) {
      console.error('Mint failed:', error);
      throw error;
    }
  }

  // Transfer NFT between users
  async transfer(tokenId, fromUserId, toUserId) {
    try {
      // Get token
      const tokens = await base44.entities.JestToken.filter({ id: tokenId });
      const token = tokens[0];
      
      if (!token) throw new Error('Token not found');
      if (token.owner_id !== fromUserId) throw new Error('Not the owner');

      // Get new owner profile
      const toProfiles = await base44.entities.Profile.filter({
        created_by: toUserId
      });
      const toProfile = toProfiles[0];
      
      if (!toProfile) throw new Error('Recipient not found');

      // Update ownership
      await base44.entities.JestToken.update(tokenId, {
        owner_id: toUserId,
        owner_name: toProfile.display_name,
        is_for_sale: false,
      });

      // Notify recipient
      const fromProfiles = await base44.entities.Profile.filter({
        created_by: fromUserId
      });
      await NotificationService.notifyNFTReceived(
        toUserId, 
        token.name, 
        fromProfiles[0]?.display_name || 'Someone'
      );

      // Audit log
      await AuditService.logNFTTransfer(tokenId, fromUserId, toUserId);

      return { success: true };
    } catch (error) {
      console.error('Transfer failed:', error);
      throw error;
    }
  }

  // List NFT for sale
  async listForSale(tokenId, ownerId, price, listingType = 'fixed') {
    try {
      // Get token
      const tokens = await base44.entities.JestToken.filter({ id: tokenId });
      const token = tokens[0];
      
      if (!token) throw new Error('Token not found');
      if (token.owner_id !== ownerId) throw new Error('Not the owner');

      // Check if staked
      const stakes = await base44.entities.NFTStake.filter({
        token_id: tokenId,
        status: 'active'
      });
      if (stakes.length > 0) throw new Error('Cannot list staked NFT');

      // Update token
      await base44.entities.JestToken.update(tokenId, {
        is_for_sale: true,
        price,
      });

      // Create listing
      const listing = await base44.entities.NFTListing.create({
        token_id: tokenId,
        seller_id: ownerId,
        price,
        listing_type: listingType,
        status: 'active',
      });

      // Audit log
      await AuditService.log('nft_list', {
        entity_type: 'NFTListing',
        entity_id: listing.id,
        token_id: tokenId,
        price,
      });

      return { success: true, listing };
    } catch (error) {
      console.error('List failed:', error);
      throw error;
    }
  }

  // Cancel listing
  async cancelListing(listingId, ownerId) {
    try {
      const listings = await base44.entities.NFTListing.filter({ id: listingId });
      const listing = listings[0];
      
      if (!listing) throw new Error('Listing not found');
      if (listing.seller_id !== ownerId) throw new Error('Not the seller');

      // Update listing
      await base44.entities.NFTListing.update(listingId, {
        status: 'cancelled'
      });

      // Update token
      await base44.entities.JestToken.update(listing.token_id, {
        is_for_sale: false,
      });

      return { success: true };
    } catch (error) {
      console.error('Cancel failed:', error);
      throw error;
    }
  }

  // Purchase NFT
  async purchase(listingId, buyerId) {
    try {
      // Get listing
      const listings = await base44.entities.NFTListing.filter({ id: listingId });
      const listing = listings[0];
      
      if (!listing) throw new Error('Listing not found');
      if (listing.status !== 'active') throw new Error('Listing not active');
      if (listing.seller_id === buyerId) throw new Error('Cannot buy own NFT');

      // Get token
      const tokens = await base44.entities.JestToken.filter({ id: listing.token_id });
      const token = tokens[0];

      // Get buyer profile
      const buyerProfiles = await base44.entities.Profile.filter({
        created_by: buyerId
      });
      const buyerProfile = buyerProfiles[0];

      // Process payment
      const debitResult = await TransactionService.debit(
        buyerId,
        listing.price,
        'store',
        `NFT Purchase: ${token.name}`,
        listing.token_id
      );

      // Pay seller (minus platform fee - 5%)
      const platformFee = Math.round(listing.price * 0.05);
      const sellerAmount = listing.price - platformFee;

      await TransactionService.credit(
        listing.seller_id,
        sellerAmount,
        'store',
        `NFT Sale: ${token.name}`,
        listing.token_id
      );

      // Transfer ownership
      await base44.entities.JestToken.update(listing.token_id, {
        owner_id: buyerId,
        owner_name: buyerProfile.display_name,
        is_for_sale: false,
      });

      // Update listing
      await base44.entities.NFTListing.update(listingId, {
        status: 'sold',
        buyer_id: buyerId,
        sold_at: new Date().toISOString(),
      });

      // Award XP
      await XPService.awardXP(buyerId, 'purchase_nft');
      await XPService.awardXP(listing.seller_id, 'sell_nft');

      // Notifications
      await NotificationService.notifyNFTReceived(buyerId, token.name, token.owner_name);
      await NotificationService.notifyNFTSold(
        listing.seller_id, 
        token.name, 
        sellerAmount, 
        buyerProfile.display_name
      );

      // Audit log
      await AuditService.log('nft_purchase', {
        entity_type: 'JestToken',
        entity_id: listing.token_id,
        listing_id: listingId,
        buyer_id: buyerId,
        seller_id: listing.seller_id,
        price: listing.price,
        platform_fee: platformFee,
      });

      return { 
        success: true, 
        token,
        newBalance: debitResult.newBalance 
      };
    } catch (error) {
      console.error('Purchase failed:', error);
      throw error;
    }
  }

  // Stake NFT
  async stake(tokenId, ownerId, durationDays) {
    try {
      // Validate duration
      const validDurations = [7, 30, 90];
      if (!validDurations.includes(durationDays)) {
        throw new Error('Invalid staking duration');
      }

      // Get token
      const tokens = await base44.entities.JestToken.filter({ id: tokenId });
      const token = tokens[0];
      
      if (!token) throw new Error('Token not found');
      if (token.owner_id !== ownerId) throw new Error('Not the owner');
      if (token.is_for_sale) throw new Error('Cannot stake listed NFT');

      // Check if already staked
      const existingStakes = await base44.entities.NFTStake.filter({
        token_id: tokenId,
        status: 'active'
      });
      if (existingStakes.length > 0) throw new Error('Already staked');

      // Calculate rewards based on rarity and duration
      const rarityMultipliers = {
        common: 1,
        uncommon: 1.25,
        rare: 1.5,
        epic: 2,
        legendary: 3,
      };
      const durationMultipliers = {
        7: 1,
        30: 1.5,
        90: 2.5,
      };

      const baseReward = 5; // JC per day
      const dailyReward = Math.round(
        baseReward * 
        (rarityMultipliers[token.rarity] || 1) * 
        (durationMultipliers[durationDays] || 1)
      );

      const endDate = new Date();
      endDate.setDate(endDate.getDate() + durationDays);

      // Create stake
      const stake = await base44.entities.NFTStake.create({
        token_id: tokenId,
        owner_id: ownerId,
        start_date: new Date().toISOString(),
        end_date: endDate.toISOString(),
        duration_days: durationDays,
        daily_reward: dailyReward,
        total_reward: dailyReward * durationDays,
        claimed_reward: 0,
        status: 'active',
      });

      // Award XP
      await XPService.awardXP(ownerId, 'stake_nft');

      // Audit log
      await AuditService.logStakeStart(tokenId, durationDays);

      return { success: true, stake };
    } catch (error) {
      console.error('Stake failed:', error);
      throw error;
    }
  }

  // Claim staking rewards
  async claimStakingRewards(stakeId, ownerId) {
    try {
      const stakes = await base44.entities.NFTStake.filter({ id: stakeId });
      const stake = stakes[0];
      
      if (!stake) throw new Error('Stake not found');
      if (stake.owner_id !== ownerId) throw new Error('Not the owner');
      if (stake.status !== 'active') throw new Error('Stake not active');

      // Calculate claimable rewards
      const startDate = new Date(stake.start_date);
      const now = new Date();
      const daysStaked = Math.floor((now - startDate) / (1000 * 60 * 60 * 24));
      const totalEarned = daysStaked * stake.daily_reward;
      const claimable = totalEarned - (stake.claimed_reward || 0);

      if (claimable <= 0) {
        return { success: false, reason: 'No rewards to claim' };
      }

      // Credit rewards
      await TransactionService.credit(
        ownerId,
        claimable,
        'reward',
        `Staking rewards for ${daysStaked} days`,
        stakeId
      );

      // Update stake
      await base44.entities.NFTStake.update(stakeId, {
        claimed_reward: totalEarned,
      });

      // Notify
      await NotificationService.notifyStakingReward(ownerId, claimable);

      return { success: true, claimed: claimable };
    } catch (error) {
      console.error('Claim failed:', error);
      throw error;
    }
  }

  // Unstake NFT
  async unstake(stakeId, ownerId) {
    try {
      const stakes = await base44.entities.NFTStake.filter({ id: stakeId });
      const stake = stakes[0];
      
      if (!stake) throw new Error('Stake not found');
      if (stake.owner_id !== ownerId) throw new Error('Not the owner');
      if (stake.status !== 'active') throw new Error('Stake not active');

      // Check if lock period ended
      const endDate = new Date(stake.end_date);
      if (new Date() < endDate) {
        throw new Error('Staking period not yet complete');
      }

      // Claim remaining rewards first
      await this.claimStakingRewards(stakeId, ownerId);

      // Update stake status
      await base44.entities.NFTStake.update(stakeId, {
        status: 'completed',
        unstaked_at: new Date().toISOString(),
      });

      // Audit log
      await AuditService.logStakeEnd(stake.token_id, stake.total_reward);

      return { success: true };
    } catch (error) {
      console.error('Unstake failed:', error);
      throw error;
    }
  }

  // Get user's NFTs
  async getUserNFTs(userId) {
    try {
      return await base44.entities.JestToken.filter({
        owner_id: userId
      }, '-created_date');
    } catch (error) {
      console.error('Failed to get NFTs:', error);
      return [];
    }
  }

  // Get active stakes
  async getUserStakes(userId) {
    try {
      return await base44.entities.NFTStake.filter({
        owner_id: userId,
        status: 'active'
      });
    } catch (error) {
      console.error('Failed to get stakes:', error);
      return [];
    }
  }

  // Get marketplace listings
  async getListings(options = {}) {
    const { limit = 50, rarity, priceMin, priceMax } = options;
    
    try {
      let filter = { status: 'active' };
      // Note: Complex filters would need backend support
      
      const listings = await base44.entities.NFTListing.filter(
        filter,
        '-created_date',
        limit
      );

      // Enrich with token data
      const enriched = await Promise.all(
        listings.map(async (listing) => {
          const tokens = await base44.entities.JestToken.filter({
            id: listing.token_id
          });
          return { ...listing, token: tokens[0] };
        })
      );

      // Apply client-side filters
      let result = enriched;
      if (rarity) {
        result = result.filter(l => l.token?.rarity === rarity);
      }
      if (priceMin) {
        result = result.filter(l => l.price >= priceMin);
      }
      if (priceMax) {
        result = result.filter(l => l.price <= priceMax);
      }

      return result;
    } catch (error) {
      console.error('Failed to get listings:', error);
      return [];
    }
  }
}

export const NFTService = new NFTServiceClass();
export default NFTService;