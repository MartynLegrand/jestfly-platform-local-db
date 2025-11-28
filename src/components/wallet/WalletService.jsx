import { base44 } from '@/api/base44Client';

// Helper functions (exported for backwards compatibility)
export const formatJC = (amount) => `${(amount || 0).toLocaleString()} JC`;
export const jcToBRL = (amount) => `R$ ${((amount || 0) * 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
export const jcToUSD = (amount) => `$ ${((amount || 0) * 181.82).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
export const JESTCOIN_TO_BRL = 1000;

// Legacy export for backwards compatibility
export const getOrCreateWallet = async (userId) => {
  return walletService.getOrCreateWallet(userId);
};

class WalletService {
  // ============== WALLET MANAGEMENT ==============

  // Get or create wallet for user
  async getOrCreateWallet(userId) {
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    
    if (wallets.length > 0) {
      return wallets[0];
    }

    // Create new wallet
    const wallet = await base44.entities.Wallet.create({
      user_id: userId,
      wallet_type: 'internal',
      jestcoin_balance: 0,
      locked_balance: 0,
      total_earned: 0,
      total_spent: 0,
      nfts_owned: [],
      pending_rewards: 0,
      staking_info: {
        total_staked: 0,
        staked_nfts: 0,
        daily_yield: 0,
      },
    });

    return wallet;
  }

  // Get wallet by user ID
  async getWallet(userId) {
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    return wallets[0] || null;
  }

  // ============== BALANCE OPERATIONS ==============

  // Add JestCoins (earn)
  async addBalance(userId, amount, source, description, referenceId = null) {
    const wallet = await this.getOrCreateWallet(userId);
    
    const newBalance = (wallet.jestcoin_balance || 0) + amount;
    const newTotalEarned = (wallet.total_earned || 0) + amount;

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: newBalance,
      total_earned: newTotalEarned,
      last_activity: new Date().toISOString(),
    });

    // Create transaction record
    await base44.entities.Transaction.create({
      user_id: userId,
      amount,
      type: 'earn',
      source,
      description,
      reference_id: referenceId,
      balance_after: newBalance,
      status: 'completed',
    });

    // Update profile balance too (for backwards compatibility)
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        jestcoin_balance: newBalance,
      });
    }

    return { success: true, newBalance };
  }

  // Deduct JestCoins (spend)
  async deductBalance(userId, amount, source, description, referenceId = null) {
    const wallet = await this.getOrCreateWallet(userId);
    
    if ((wallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    const newBalance = wallet.jestcoin_balance - amount;
    const newTotalSpent = (wallet.total_spent || 0) + amount;

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: newBalance,
      total_spent: newTotalSpent,
      last_activity: new Date().toISOString(),
    });

    // Create transaction record
    await base44.entities.Transaction.create({
      user_id: userId,
      amount,
      type: 'spend',
      source,
      description,
      reference_id: referenceId,
      balance_after: newBalance,
      status: 'completed',
    });

    // Update profile balance
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        jestcoin_balance: newBalance,
      });
    }

    return { success: true, newBalance };
  }

  // Transfer between users
  async transfer(fromUserId, toUserId, amount, description = 'Transfer') {
    const fromWallet = await this.getOrCreateWallet(fromUserId);
    
    if ((fromWallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    // Deduct from sender
    await this.deductBalance(fromUserId, amount, 'transfer', `Enviado: ${description}`);
    
    // Add to receiver
    await this.addBalance(toUserId, amount, 'transfer', `Recebido: ${description}`);

    return { success: true };
  }

  // ============== STAKING ==============

  // Lock balance for staking
  async lockBalance(userId, amount) {
    const wallet = await this.getOrCreateWallet(userId);
    
    if ((wallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente para staking');
    }

    const newBalance = wallet.jestcoin_balance - amount;
    const newLocked = (wallet.locked_balance || 0) + amount;

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: newBalance,
      locked_balance: newLocked,
      staking_info: {
        ...wallet.staking_info,
        total_staked: newLocked,
      },
      last_activity: new Date().toISOString(),
    });

    await base44.entities.Transaction.create({
      user_id: userId,
      amount,
      type: 'stake',
      source: 'staking',
      description: 'JestCoins em staking',
      balance_after: newBalance,
      status: 'completed',
    });

    return { success: true, newBalance, lockedBalance: newLocked };
  }

  // Unlock staked balance
  async unlockBalance(userId, amount) {
    const wallet = await this.getOrCreateWallet(userId);
    
    if ((wallet.locked_balance || 0) < amount) {
      throw new Error('Saldo bloqueado insuficiente');
    }

    const newLocked = wallet.locked_balance - amount;
    const newBalance = (wallet.jestcoin_balance || 0) + amount;

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: newBalance,
      locked_balance: newLocked,
      staking_info: {
        ...wallet.staking_info,
        total_staked: newLocked,
      },
      last_activity: new Date().toISOString(),
    });

    await base44.entities.Transaction.create({
      user_id: userId,
      amount,
      type: 'unstake',
      source: 'staking',
      description: 'Resgate de staking',
      balance_after: newBalance,
      status: 'completed',
    });

    return { success: true, newBalance, lockedBalance: newLocked };
  }

  // Claim staking rewards
  async claimRewards(userId) {
    const wallet = await this.getOrCreateWallet(userId);
    const rewards = wallet.pending_rewards || 0;

    if (rewards <= 0) {
      throw new Error('Sem recompensas para resgatar');
    }

    await this.addBalance(userId, rewards, 'staking_rewards', 'Recompensas de staking');

    await base44.entities.Wallet.update(wallet.id, {
      pending_rewards: 0,
      staking_info: {
        ...wallet.staking_info,
        last_claim: new Date().toISOString(),
      },
    });

    return { success: true, claimed: rewards };
  }

  // ============== NFT OPERATIONS ==============

  // Add NFT to wallet
  async addNFT(userId, nftData) {
    const wallet = await this.getOrCreateWallet(userId);
    const nfts = wallet.nfts_owned || [];

    nfts.push({
      ...nftData,
      acquired_at: new Date().toISOString(),
      is_staked: false,
    });

    await base44.entities.Wallet.update(wallet.id, {
      nfts_owned: nfts,
      last_activity: new Date().toISOString(),
    });

    return { success: true };
  }

  // Remove NFT from wallet
  async removeNFT(userId, nftId) {
    const wallet = await this.getOrCreateWallet(userId);
    const nfts = (wallet.nfts_owned || []).filter(n => n.nft_id !== nftId);

    await base44.entities.Wallet.update(wallet.id, {
      nfts_owned: nfts,
      last_activity: new Date().toISOString(),
    });

    return { success: true };
  }

  // ============== TRANSACTIONS ==============

  // Get user transactions
  async getTransactions(userId, limit = 50, type = null) {
    const filter = { user_id: userId };
    if (type) filter.type = type;
    
    return base44.entities.Transaction.filter(filter, '-created_date', limit);
  }

  // Get transaction stats
  async getStats(userId) {
    const wallet = await this.getOrCreateWallet(userId);
    const transactions = await this.getTransactions(userId, 100);

    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const recentTransactions = transactions.filter(t => 
      new Date(t.created_date) >= last30Days
    );

    const earned30d = recentTransactions
      .filter(t => t.type === 'earn')
      .reduce((sum, t) => sum + t.amount, 0);

    const spent30d = recentTransactions
      .filter(t => t.type === 'spend')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      balance: wallet.jestcoin_balance || 0,
      lockedBalance: wallet.locked_balance || 0,
      totalEarned: wallet.total_earned || 0,
      totalSpent: wallet.total_spent || 0,
      earned30d,
      spent30d,
      nftsOwned: (wallet.nfts_owned || []).length,
      pendingRewards: wallet.pending_rewards || 0,
      stakingInfo: wallet.staking_info || {},
    };
  }

  // ============== WEB3 CONNECTION ==============

  // Connect external wallet
  async connectWallet(userId, address, walletType) {
    const wallet = await this.getOrCreateWallet(userId);

    await base44.entities.Wallet.update(wallet.id, {
      wallet_address: address,
      wallet_type: walletType,
      is_verified: false,
    });

    // Update profile too
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        wallet_address: address,
      });
    }

    return { success: true };
  }

  // Verify wallet (after signature)
  async verifyWallet(userId) {
    const wallet = await this.getWallet(userId);
    if (!wallet) throw new Error('Wallet not found');

    await base44.entities.Wallet.update(wallet.id, {
      is_verified: true,
    });

    return { success: true };
  }

  // Disconnect wallet
  async disconnectWallet(userId) {
    const wallet = await this.getWallet(userId);
    if (!wallet) return { success: true };

    await base44.entities.Wallet.update(wallet.id, {
      wallet_address: null,
      wallet_type: 'internal',
      is_verified: false,
    });

    return { success: true };
  }
}

export const walletService = new WalletService();
export { WalletService };
export default walletService;