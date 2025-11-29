/**
 * Web3Config - Configuração centralizada para Web3
 * Inicialmente desativado, pode ser ativado via PlatformConfig
 */

// Chains suportadas
export const SUPPORTED_CHAINS = {
  ethereum: {
    chainId: 1,
    name: 'Ethereum Mainnet',
    rpcUrl: 'https://mainnet.infura.io/v3/',
    blockExplorer: 'https://etherscan.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '⟠',
  },
  polygon: {
    chainId: 137,
    name: 'Polygon',
    rpcUrl: 'https://polygon-rpc.com',
    blockExplorer: 'https://polygonscan.com',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    icon: '⬡',
  },
  arbitrum: {
    chainId: 42161,
    name: 'Arbitrum One',
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    blockExplorer: 'https://arbiscan.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '🔷',
  },
  base: {
    chainId: 8453,
    name: 'Base',
    rpcUrl: 'https://mainnet.base.org',
    blockExplorer: 'https://basescan.org',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '🔵',
  },
  // Testnets
  sepolia: {
    chainId: 11155111,
    name: 'Sepolia Testnet',
    rpcUrl: 'https://sepolia.infura.io/v3/',
    blockExplorer: 'https://sepolia.etherscan.io',
    nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
    icon: '🧪',
    isTestnet: true,
  },
  mumbai: {
    chainId: 80001,
    name: 'Polygon Mumbai',
    rpcUrl: 'https://rpc-mumbai.maticvigil.com',
    blockExplorer: 'https://mumbai.polygonscan.com',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    icon: '🧪',
    isTestnet: true,
  },
};

// Contract ABIs (placeholder - serão substituídos pelos reais)
export const CONTRACT_ABIS = {
  JestToken: [],
  JestMarketplace: [],
  JestAirdrop: [],
};

// Contract addresses por chain
export const CONTRACT_ADDRESSES = {
  ethereum: {
    JestToken: null,
    JestMarketplace: null,
    JestAirdrop: null,
  },
  polygon: {
    JestToken: null,
    JestMarketplace: null,
    JestAirdrop: null,
  },
};

// IPFS/Pinata config
export const IPFS_CONFIG = {
  gateway: 'https://gateway.pinata.cloud/ipfs/',
  apiUrl: 'https://api.pinata.cloud',
};

// Feature flags para Web3
export const WEB3_FEATURES = {
  walletConnect: false,
  onChainNFTs: false,
  onChainAirdrops: false,
  multiChain: false,
  ipfsUpload: false,
};

// Helper para verificar se Web3 está habilitado
export const isWeb3Enabled = async () => {
  // Por enquanto sempre retorna false
  // Quando ativado, verificará PlatformConfig
  return false;
};

// Helper para obter chain config
export const getChainConfig = (chainId) => {
  return Object.values(SUPPORTED_CHAINS).find(c => c.chainId === chainId);
};

// Helper para formatar endereço
export const formatAddress = (address) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

// Helper para verificar se é endereço válido
export const isValidAddress = (address) => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

export default {
  SUPPORTED_CHAINS,
  CONTRACT_ABIS,
  CONTRACT_ADDRESSES,
  IPFS_CONFIG,
  WEB3_FEATURES,
  isWeb3Enabled,
  getChainConfig,
  formatAddress,
  isValidAddress,
};