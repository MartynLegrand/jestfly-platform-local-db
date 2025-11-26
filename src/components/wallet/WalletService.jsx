import { base44 } from "@/api/base44Client";

// Constantes de conversão
export const JESTCOIN_TO_BRL = 1000; // 1 JC = 1000 BRL
export const BRL_TO_USD = 5.5; // Taxa aproximada

// Gerar endereço de carteira único
export function generateWalletAddress() {
  const chars = '0123456789abcdef';
  let address = '0x';
  for (let i = 0; i < 40; i++) {
    address += chars[Math.floor(Math.random() * chars.length)];
  }
  return address;
}

// Formatar JestCoin
export function formatJC(amount, showSymbol = true) {
  if (amount === undefined || amount === null) return '0 JC';
  
  if (amount >= 1) {
    const formatted = amount.toFixed(4).replace(/\.?0+$/, '');
    return showSymbol ? `${formatted} JC` : formatted;
  }
  
  // Para frações menores, mostrar em miliJestCoin (mJC)
  const mJC = amount * 1000;
  if (mJC >= 1) {
    const formatted = mJC.toFixed(2).replace(/\.?0+$/, '');
    return showSymbol ? `${formatted} mJC` : formatted;
  }
  
  // Para frações ainda menores, usar notação científica ou microJC
  const uJC = amount * 1000000;
  const formatted = uJC.toFixed(2).replace(/\.?0+$/, '');
  return showSymbol ? `${formatted} µJC` : formatted;
}

// Converter para BRL
export function jcToBRL(amount) {
  const brl = amount * JESTCOIN_TO_BRL;
  return brl.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Converter para USD
export function jcToUSD(amount) {
  const usd = (amount * JESTCOIN_TO_BRL) / BRL_TO_USD;
  return usd.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

// Converter BRL para JC
export function brlToJC(brlAmount) {
  return brlAmount / JESTCOIN_TO_BRL;
}

// Criar ou buscar carteira do usuário
export async function getOrCreateWallet(userEmail) {
  // Buscar carteira existente
  const wallets = await base44.entities.Wallet.filter({ user_id: userEmail });
  
  if (wallets.length > 0) {
    return wallets[0];
  }
  
  // Criar nova carteira com 1 JC inicial
  const newWallet = await base44.entities.Wallet.create({
    user_id: userEmail,
    address: generateWalletAddress(),
    jestcoin_balance: 1, // 1 JC = 1000 BRL inicial
    locked_balance: 0,
    total_earned: 1,
    total_spent: 0,
    nfts_owned: [],
    nfts_created: [],
    is_verified: false,
    network: 'jestfly',
  });
  
  // Registrar transação inicial
  await base44.entities.Transaction.create({
    user_id: userEmail,
    amount: 1,
    type: 'earn',
    source: 'welcome_bonus',
    description: 'Bônus de boas-vindas - 1 JestCoin',
    status: 'completed',
  });
  
  return newWallet;
}

// Adicionar JestCoins à carteira
export async function addJestCoins(walletId, amount, source, description) {
  const wallet = await base44.entities.Wallet.filter({ id: walletId });
  if (!wallet.length) throw new Error('Carteira não encontrada');
  
  const currentWallet = wallet[0];
  const newBalance = (currentWallet.jestcoin_balance || 0) + amount;
  const newTotalEarned = (currentWallet.total_earned || 0) + amount;
  
  await base44.entities.Wallet.update(walletId, {
    jestcoin_balance: newBalance,
    total_earned: newTotalEarned,
  });
  
  // Registrar transação
  await base44.entities.Transaction.create({
    user_id: currentWallet.user_id,
    amount,
    type: 'earn',
    source,
    description,
    status: 'completed',
  });
  
  return newBalance;
}

// Gastar JestCoins
export async function spendJestCoins(walletId, amount, source, description) {
  const wallet = await base44.entities.Wallet.filter({ id: walletId });
  if (!wallet.length) throw new Error('Carteira não encontrada');
  
  const currentWallet = wallet[0];
  if ((currentWallet.jestcoin_balance || 0) < amount) {
    throw new Error('Saldo insuficiente');
  }
  
  const newBalance = currentWallet.jestcoin_balance - amount;
  const newTotalSpent = (currentWallet.total_spent || 0) + amount;
  
  await base44.entities.Wallet.update(walletId, {
    jestcoin_balance: newBalance,
    total_spent: newTotalSpent,
  });
  
  // Registrar transação
  await base44.entities.Transaction.create({
    user_id: currentWallet.user_id,
    amount,
    type: 'spend',
    source,
    description,
    status: 'completed',
  });
  
  return newBalance;
}

// Transferir JestCoins entre carteiras
export async function transferJestCoins(fromWalletId, toWalletId, amount, description) {
  await spendJestCoins(fromWalletId, amount, 'transfer', description);
  await addJestCoins(toWalletId, amount, 'transfer', description);
}

// Adicionar NFT à carteira
export async function addNFTToWallet(walletId, nftId, isCreator = false) {
  const wallet = await base44.entities.Wallet.filter({ id: walletId });
  if (!wallet.length) throw new Error('Carteira não encontrada');
  
  const currentWallet = wallet[0];
  const nftsOwned = [...(currentWallet.nfts_owned || [])];
  const nftsCreated = [...(currentWallet.nfts_created || [])];
  
  if (!nftsOwned.includes(nftId)) {
    nftsOwned.push(nftId);
  }
  
  if (isCreator && !nftsCreated.includes(nftId)) {
    nftsCreated.push(nftId);
  }
  
  await base44.entities.Wallet.update(walletId, {
    nfts_owned: nftsOwned,
    nfts_created: nftsCreated,
  });
}

// Remover NFT da carteira
export async function removeNFTFromWallet(walletId, nftId) {
  const wallet = await base44.entities.Wallet.filter({ id: walletId });
  if (!wallet.length) throw new Error('Carteira não encontrada');
  
  const currentWallet = wallet[0];
  const nftsOwned = (currentWallet.nfts_owned || []).filter(id => id !== nftId);
  
  await base44.entities.Wallet.update(walletId, {
    nfts_owned: nftsOwned,
  });
}

export default {
  JESTCOIN_TO_BRL,
  BRL_TO_USD,
  formatJC,
  jcToBRL,
  jcToUSD,
  brlToJC,
  generateWalletAddress,
  getOrCreateWallet,
  addJestCoins,
  spendJestCoins,
  transferJestCoins,
  addNFTToWallet,
  removeNFTFromWallet,
};