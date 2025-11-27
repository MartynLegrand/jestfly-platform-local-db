import { base44 } from "@/api/base44Client";
import { AuditService } from "./AuditService";

// Centralized Transaction Service
// Handles all JestCoin operations with proper validation and audit

class TransactionServiceClass {
  
  // Get user's current balance
  async getBalance(userId) {
    try {
      const profiles = await base44.entities.Profile.filter({ 
        created_by: userId 
      });
      return profiles[0]?.jestcoin_balance || 0;
    } catch (error) {
      console.error('Failed to get balance:', error);
      return 0;
    }
  }

  // Credit JestCoins to user
  async credit(userId, amount, source, description, referenceId = null) {
    if (amount <= 0) throw new Error('Amount must be positive');

    try {
      // Get current profile
      const profiles = await base44.entities.Profile.filter({ 
        created_by: userId 
      });
      const profile = profiles[0];
      
      if (!profile) throw new Error('Profile not found');

      const currentBalance = profile.jestcoin_balance || 0;
      const newBalance = currentBalance + amount;

      // Update profile balance
      await base44.entities.Profile.update(profile.id, {
        jestcoin_balance: newBalance
      });

      // Create transaction record
      const transaction = await base44.entities.Transaction.create({
        user_id: userId,
        amount,
        type: 'earn',
        source,
        description,
        reference_id: referenceId,
        balance_after: newBalance,
      });

      // Audit log
      await AuditService.log('jestcoin_credit', {
        entity_type: 'Transaction',
        entity_id: transaction.id,
        amount,
        source,
        new_balance: newBalance,
      });

      return { success: true, newBalance, transaction };
    } catch (error) {
      console.error('Credit failed:', error);
      throw error;
    }
  }

  // Debit JestCoins from user
  async debit(userId, amount, source, description, referenceId = null) {
    if (amount <= 0) throw new Error('Amount must be positive');

    try {
      // Get current profile
      const profiles = await base44.entities.Profile.filter({ 
        created_by: userId 
      });
      const profile = profiles[0];
      
      if (!profile) throw new Error('Profile not found');

      const currentBalance = profile.jestcoin_balance || 0;
      
      // Check sufficient balance
      if (currentBalance < amount) {
        throw new Error('Insufficient balance');
      }

      const newBalance = currentBalance - amount;

      // Update profile balance
      await base44.entities.Profile.update(profile.id, {
        jestcoin_balance: newBalance
      });

      // Create transaction record
      const transaction = await base44.entities.Transaction.create({
        user_id: userId,
        amount,
        type: 'spend',
        source,
        description,
        reference_id: referenceId,
        balance_after: newBalance,
      });

      // Audit log
      await AuditService.log('jestcoin_debit', {
        entity_type: 'Transaction',
        entity_id: transaction.id,
        amount,
        source,
        new_balance: newBalance,
      });

      return { success: true, newBalance, transaction };
    } catch (error) {
      console.error('Debit failed:', error);
      throw error;
    }
  }

  // Transfer between users
  async transfer(fromUserId, toUserId, amount, description) {
    if (amount <= 0) throw new Error('Amount must be positive');
    if (fromUserId === toUserId) throw new Error('Cannot transfer to self');

    try {
      // Debit from sender
      await this.debit(fromUserId, amount, 'transfer', `Transfer to ${toUserId}: ${description}`);
      
      // Credit to receiver
      await this.credit(toUserId, amount, 'transfer', `Transfer from ${fromUserId}: ${description}`);

      // Audit log
      await AuditService.log('jestcoin_transfer', {
        from_user: fromUserId,
        to_user: toUserId,
        amount,
        description,
      });

      return { success: true };
    } catch (error) {
      console.error('Transfer failed:', error);
      throw error;
    }
  }

  // Purchase item from store
  async purchaseItem(userId, storeItemId) {
    try {
      // Get item details
      const item = await base44.entities.StoreItem.filter({ id: storeItemId });
      if (!item[0]) throw new Error('Item not found');
      
      const storeItem = item[0];
      
      if (storeItem.status !== 'active') {
        throw new Error('Item is not available');
      }

      if (storeItem.stock === 0) {
        throw new Error('Item is out of stock');
      }

      // Debit user
      const debitResult = await this.debit(
        userId, 
        storeItem.price, 
        'store', 
        `Purchase: ${storeItem.title}`,
        storeItemId
      );

      // Update stock if not unlimited
      if (storeItem.stock > 0) {
        const newStock = storeItem.stock - 1;
        await base44.entities.StoreItem.update(storeItemId, {
          stock: newStock,
          status: newStock === 0 ? 'sold_out' : 'active'
        });
      }

      // Audit log
      await AuditService.logPurchase('StoreItem', storeItemId, storeItem.price);

      return { 
        success: true, 
        newBalance: debitResult.newBalance,
        item: storeItem 
      };
    } catch (error) {
      console.error('Purchase failed:', error);
      throw error;
    }
  }

  // Claim airdrop
  async claimAirdrop(userId, campaignId) {
    try {
      // Get campaign details
      const campaigns = await base44.entities.AirdropCampaign.filter({ id: campaignId });
      if (!campaigns[0]) throw new Error('Campaign not found');
      
      const campaign = campaigns[0];

      // Validate campaign is active
      if (campaign.status !== 'active') {
        throw new Error('Campaign is not active');
      }

      // Check max claims
      if (campaign.max_claims && campaign.claimed_count >= campaign.max_claims) {
        throw new Error('Campaign has reached maximum claims');
      }

      // Check end date
      if (campaign.end_date && new Date(campaign.end_date) < new Date()) {
        throw new Error('Campaign has ended');
      }

      // TODO: Validate requirements (min_jestcoin, must_follow, must_own_nft, etc.)

      // Credit reward
      const creditResult = await this.credit(
        userId,
        campaign.reward_amount,
        'airdrop',
        `Airdrop: ${campaign.title}`,
        campaignId
      );

      // Update campaign claimed count
      await base44.entities.AirdropCampaign.update(campaignId, {
        claimed_count: (campaign.claimed_count || 0) + 1
      });

      // Audit log
      await AuditService.logAirdropClaim(campaignId, campaign.reward_amount);

      return {
        success: true,
        reward: campaign.reward_amount,
        newBalance: creditResult.newBalance
      };
    } catch (error) {
      console.error('Airdrop claim failed:', error);
      throw error;
    }
  }

  // Get transaction history
  async getHistory(userId, options = {}) {
    const { limit = 50, type, source } = options;
    
    try {
      let filter = { user_id: userId };
      if (type) filter.type = type;
      if (source) filter.source = source;

      const transactions = await base44.entities.Transaction.filter(
        filter, 
        '-created_date', 
        limit
      );

      return transactions;
    } catch (error) {
      console.error('Failed to get history:', error);
      return [];
    }
  }

  // Calculate stats
  async getStats(userId) {
    try {
      const transactions = await this.getHistory(userId, { limit: 1000 });
      
      const stats = {
        totalEarned: 0,
        totalSpent: 0,
        transactionCount: transactions.length,
        sources: {},
      };

      transactions.forEach(tx => {
        if (tx.type === 'earn') {
          stats.totalEarned += tx.amount;
        } else {
          stats.totalSpent += tx.amount;
        }
        
        stats.sources[tx.source] = (stats.sources[tx.source] || 0) + tx.amount;
      });

      return stats;
    } catch (error) {
      console.error('Failed to get stats:', error);
      return null;
    }
  }
}

export const TransactionService = new TransactionServiceClass();
export default TransactionService;