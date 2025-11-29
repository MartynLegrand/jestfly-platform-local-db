/**
 * WalletService - Serviço completo de carteira
 * Saldo, transações, staking, NFTs, conexão Web3
 */

import { base44 } from "@/api/base44Client";

// Helpers
export const formatJestCoin = (amount) => {
  if (!amount || amount === 0) return '0';
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(2)}M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(1)}K`;
  return amount.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
};

export const jestCoinToBRL = (jc, rate = 0.1) => {
  return (jc * rate).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

export const jestCoinToUSD = (jc, rate = 0.02) => {
  return (jc * rate).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

class WalletServiceClass {

  // ============== WALLET CRUD ==============

  async getWallet(userId) {
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    return wallets[0] || null;
  }

  async getOrCreateWallet(userId) {
    let wallet = await this.getWallet(userId);
    
    if (!wallet) {
      wallet = await base44.entities.Wallet.create({
        user_id: userId,
        jestcoin_balance: 100, // Bônus inicial
        staking_balance: 0,
        total_earned: 100,
        total_spent: 0,
        nfts_owned: [],
        staking_info: {
          total_staked: 0,
          daily_yield: 0,
          pending_rewards: 0,
        },
        external_wallet: null,
        is_verified: false,
      });

      // Criar transação de bônus
      await this.createTransaction(userId, {
        type: 'earn',
        amount: 100,
        source: 'welcome_bonus',
        description: 'Bônus de boas-vindas',
      });
    }

    return wallet;
  }

  // ============== BALANCE OPERATIONS ==============

  async addBalance(userId, amount, source, description) {
    const wallet = await this.getOrCreateWallet(userId);

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) + amount,
      total_earned: (wallet.total_earned || 0) + amount,
    });

    await this.createTransaction(userId, {
      type: 'earn',
      amount,
      source,
      description,
    });

    return { success: true, newBalance: (wallet.jestcoin_balance || 0) + amount };
  }

  async deductBalance(userId, amount, source, description) {
    const wallet = await this.getOrCreateWallet(userId);

    if ((wallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) - amount,
      total_spent: (wallet.total_spent || 0) + amount,
    });

    await this.createTransaction(userId, {
      type: 'spend',
      amount,
      source,
      description,
    });

    return { success: true, newBalance: (wallet.jestcoin_balance || 0) - amount };
  }

  // Alias for compatibility
  async spendBalance(userId, amount, source, description) {
    return this.deductBalance(userId, amount, source, description);
  }

  async transferBalance(fromUserId, toUserId, amount, message = '') {
    // Verificar saldo
    const fromWallet = await this.getOrCreateWallet(fromUserId);
    if ((fromWallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    // Deduzir do remetente
    await this.deductBalance(fromUserId, amount, 'transfer_out', `Transferência para ${toUserId}`);

    // Adicionar ao destinatário
    await this.addBalance(toUserId, amount, 'transfer_in', `Transferência de ${fromUserId}${message ? `: ${message}` : ''}`);

    return { success: true };
  }

  // ============== TRANSACTIONS ==============

  async createTransaction(userId, data) {
    return base44.entities.Transaction.create({
      user_id: userId,
      type: data.type,
      amount: data.amount,
      source: data.source,
      description: data.description,
      status: 'completed',
      metadata: data.metadata || {},
    });
  }

  async getTransactions(userId, options = {}) {
    const { limit = 50, type = null } = options;

    let query = { user_id: userId };
    if (type) query.type = type;

    return base44.entities.Transaction.filter(query, '-created_date', limit);
  }

  async getTransactionsSummary(userId, period = 'month') {
    const now = new Date();
    let startDate;

    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const transactions = await this.getTransactions(userId, { limit: 1000 });
    
    const filtered = transactions.filter(t => 
      new Date(t.created_date) >= startDate
    );

    const earned = filtered
      .filter(t => t.type === 'earn')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const spent = filtered
      .filter(t => t.type === 'spend')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    return {
      earned,
      spent,
      net: earned - spent,
      count: filtered.length,
    };
  }

  // ============== NFT MANAGEMENT ==============

  async addNFTToWallet(userId, nftId) {
    const wallet = await this.getOrCreateWallet(userId);
    const nftsOwned = wallet.nfts_owned || [];

    if (!nftsOwned.includes(nftId)) {
      nftsOwned.push(nftId);
      await base44.entities.Wallet.update(wallet.id, { nfts_owned: nftsOwned });
    }

    return { success: true };
  }

  async removeNFTFromWallet(userId, nftId) {
    const wallet = await this.getOrCreateWallet(userId);
    const nftsOwned = (wallet.nfts_owned || []).filter(id => id !== nftId);

    await base44.entities.Wallet.update(wallet.id, { nfts_owned: nftsOwned });

    return { success: true };
  }

  async getOwnedNFTs(userId) {
    const wallet = await this.getWallet(userId);
    if (!wallet || !wallet.nfts_owned || wallet.nfts_owned.length === 0) {
      return [];
    }

    const nfts = await base44.entities.JestToken.filter({ owner_id: userId });
    return nfts;
  }

  // ============== STAKING ==============

  async updateStakingInfo(userId, stakingData) {
    const wallet = await this.getOrCreateWallet(userId);

    await base44.entities.Wallet.update(wallet.id, {
      staking_info: {
        ...wallet.staking_info,
        ...stakingData,
      },
    });

    return { success: true };
  }

  async addToStakingBalance(userId, amount) {
    const wallet = await this.getOrCreateWallet(userId);

    if ((wallet.jestcoin_balance || 0) < amount) {
      throw new Error('Saldo insuficiente');
    }

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) - amount,
      staking_balance: (wallet.staking_balance || 0) + amount,
    });

    await this.createTransaction(userId, {
      type: 'stake',
      amount,
      source: 'jestcoin_stake',
      description: 'JestCoin em staking',
    });

    return { success: true };
  }

  async withdrawFromStaking(userId, amount) {
    const wallet = await this.getOrCreateWallet(userId);

    if ((wallet.staking_balance || 0) < amount) {
      throw new Error('Saldo de staking insuficiente');
    }

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) + amount,
      staking_balance: (wallet.staking_balance || 0) - amount,
    });

    await this.createTransaction(userId, {
      type: 'unstake',
      amount,
      source: 'jestcoin_unstake',
      description: 'Retirada de staking',
    });

    return { success: true };
  }

  // ============== EXTERNAL WALLET ==============

  async connectExternalWallet(userId, walletAddress, network = 'ethereum') {
    const wallet = await this.getOrCreateWallet(userId);

    // Verificar se já está em uso
    const existing = await base44.entities.Wallet.filter({
      'external_wallet.address': walletAddress,
    });

    if (existing.length > 0 && existing[0].user_id !== userId) {
      throw new Error('Esta carteira já está vinculada a outra conta');
    }

    await base44.entities.Wallet.update(wallet.id, {
      external_wallet: {
        address: walletAddress,
        network,
        connected_at: new Date().toISOString(),
      },
    });

    return { success: true };
  }

  async disconnectExternalWallet(userId) {
    const wallet = await this.getWallet(userId);
    if (!wallet) return { success: false, error: 'Wallet não encontrada' };

    await base44.entities.Wallet.update(wallet.id, {
      external_wallet: null,
      is_verified: false,
    });

    return { success: true };
  }

  async verifyWallet(userId) {
    const wallet = await this.getWallet(userId);
    if (!wallet?.external_wallet) {
      throw new Error('Nenhuma carteira externa conectada');
    }

    await base44.entities.Wallet.update(wallet.id, {
      is_verified: true,
    });

    // Bônus de verificação
    await this.addBalance(userId, 50, 'wallet_verification', 'Bônus de verificação de carteira');

    return { success: true };
  }

  // ============== STATS ==============

  async getWalletStats(userId) {
    const wallet = await this.getOrCreateWallet(userId);
    const transactions = await this.getTransactions(userId, { limit: 100 });

    const summary = await this.getTransactionsSummary(userId, 'month');

    return {
      balance: wallet.jestcoin_balance || 0,
      stakingBalance: wallet.staking_balance || 0,
      totalEarned: wallet.total_earned || 0,
      totalSpent: wallet.total_spent || 0,
      nftsOwned: wallet.nfts_owned?.length || 0,
      stakingInfo: wallet.staking_info || {},
      externalWallet: wallet.external_wallet,
      isVerified: wallet.is_verified || false,
      monthlyStats: summary,
      recentTransactions: transactions.slice(0, 10),
    };
  }
}

export const walletService = new WalletServiceClass();
export default walletService;