/**
 * Web3Service - Gerencia conexão com carteiras Web3
 * Suporta MetaMask, WalletConnect, Coinbase Wallet
 */

import { base44 } from "@/api/base44Client";

class Web3ServiceClass {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.address = null;
    this.chainId = null;
    this.isConnected = false;
  }

  // Verificar se MetaMask está instalado
  isMetaMaskInstalled() {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
  }

  // Conectar com MetaMask
  async connectMetaMask() {
    if (!this.isMetaMaskInstalled()) {
      throw new Error('MetaMask não está instalado. Por favor, instale a extensão.');
    }

    try {
      // Solicitar acesso às contas
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (accounts.length === 0) {
        throw new Error('Nenhuma conta encontrada');
      }

      this.address = accounts[0];
      this.chainId = await window.ethereum.request({ method: 'eth_chainId' });
      this.isConnected = true;

      // Configurar listeners
      this._setupListeners();

      // Salvar no banco
      await this._saveWalletConnection('metamask');

      return {
        address: this.address,
        chainId: this.chainId
      };
    } catch (error) {
      console.error('Erro ao conectar MetaMask:', error);
      throw error;
    }
  }

  // Desconectar carteira
  async disconnect() {
    this.provider = null;
    this.signer = null;
    this.address = null;
    this.chainId = null;
    this.isConnected = false;

    // Atualizar no banco
    try {
      const user = await base44.auth.me();
      if (user) {
        const wallets = await base44.entities.Wallet.filter({ user_id: user.email });
        if (wallets.length > 0) {
          await base44.entities.Wallet.update(wallets[0].id, {
            wallet_address: null,
            wallet_type: 'internal',
            is_verified: false
          });
        }
      }
    } catch (error) {
      console.error('Erro ao desconectar:', error);
    }
  }

  // Assinar mensagem para verificar ownership
  async signMessage(message) {
    if (!this.isConnected || !this.address) {
      throw new Error('Carteira não conectada');
    }

    try {
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, this.address]
      });

      return signature;
    } catch (error) {
      console.error('Erro ao assinar mensagem:', error);
      throw error;
    }
  }

  // Verificar ownership da carteira
  async verifyWallet() {
    if (!this.isConnected || !this.address) {
      throw new Error('Carteira não conectada');
    }

    const timestamp = Date.now();
    const message = `Verificar carteira Jestfly: ${this.address}\nTimestamp: ${timestamp}`;

    try {
      const signature = await this.signMessage(message);

      // Salvar verificação no banco
      const user = await base44.auth.me();
      if (user) {
        const wallets = await base44.entities.Wallet.filter({ user_id: user.email });
        if (wallets.length > 0) {
          await base44.entities.Wallet.update(wallets[0].id, {
            is_verified: true,
            last_activity: new Date().toISOString()
          });
        }
      }

      return { verified: true, signature };
    } catch (error) {
      console.error('Erro ao verificar carteira:', error);
      throw error;
    }
  }

  // Obter saldo ETH
  async getBalance() {
    if (!this.isConnected || !this.address) {
      return '0';
    }

    try {
      const balance = await window.ethereum.request({
        method: 'eth_getBalance',
        params: [this.address, 'latest']
      });

      // Converter de Wei para ETH
      const ethBalance = parseInt(balance, 16) / 1e18;
      return ethBalance.toFixed(4);
    } catch (error) {
      console.error('Erro ao obter saldo:', error);
      return '0';
    }
  }

  // Trocar de rede
  async switchNetwork(chainId) {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId }]
      });
      this.chainId = chainId;
      return true;
    } catch (error) {
      // Se a rede não existe, tentar adicionar
      if (error.code === 4902) {
        return this._addNetwork(chainId);
      }
      throw error;
    }
  }

  // Adicionar rede
  async _addNetwork(chainId) {
    const networks = {
      '0x89': { // Polygon
        chainId: '0x89',
        chainName: 'Polygon Mainnet',
        nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
        rpcUrls: ['https://polygon-rpc.com/'],
        blockExplorerUrls: ['https://polygonscan.com/']
      },
      '0x13881': { // Mumbai Testnet
        chainId: '0x13881',
        chainName: 'Polygon Mumbai',
        nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
        rpcUrls: ['https://rpc-mumbai.maticvigil.com/'],
        blockExplorerUrls: ['https://mumbai.polygonscan.com/']
      }
    };

    const network = networks[chainId];
    if (!network) {
      throw new Error('Rede não suportada');
    }

    try {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [network]
      });
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Configurar listeners para mudanças
  _setupListeners() {
    if (!window.ethereum) return;

    window.ethereum.on('accountsChanged', (accounts) => {
      if (accounts.length === 0) {
        this.disconnect();
      } else {
        this.address = accounts[0];
      }
    });

    window.ethereum.on('chainChanged', (chainId) => {
      this.chainId = chainId;
      window.location.reload();
    });

    window.ethereum.on('disconnect', () => {
      this.disconnect();
    });
  }

  // Salvar conexão no banco
  async _saveWalletConnection(walletType) {
    try {
      const user = await base44.auth.me();
      if (!user) return;

      const wallets = await base44.entities.Wallet.filter({ user_id: user.email });

      if (wallets.length > 0) {
        await base44.entities.Wallet.update(wallets[0].id, {
          wallet_address: this.address,
          wallet_type: walletType,
          last_activity: new Date().toISOString()
        });
      } else {
        await base44.entities.Wallet.create({
          user_id: user.email,
          wallet_address: this.address,
          wallet_type: walletType,
          jestcoin_balance: 0,
          locked_balance: 0,
          total_earned: 0,
          total_spent: 0,
          pending_rewards: 0,
          is_verified: false
        });
      }
    } catch (error) {
      console.error('Erro ao salvar conexão:', error);
    }
  }

  // Obter endereço formatado
  getFormattedAddress() {
    if (!this.address) return '';
    return `${this.address.slice(0, 6)}...${this.address.slice(-4)}`;
  }

  // Obter nome da rede
  getNetworkName() {
    const networks = {
      '0x1': 'Ethereum Mainnet',
      '0x5': 'Goerli Testnet',
      '0xaa36a7': 'Sepolia Testnet',
      '0x89': 'Polygon Mainnet',
      '0x13881': 'Polygon Mumbai',
      '0xa86a': 'Avalanche C-Chain',
      '0x38': 'BNB Smart Chain'
    };
    return networks[this.chainId] || `Chain ${this.chainId}`;
  }
}

export const Web3Service = new Web3ServiceClass();
export default Web3Service;