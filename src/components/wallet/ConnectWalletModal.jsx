import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Wallet, ExternalLink, Check, Loader2, AlertCircle, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { Web3Service } from "./Web3Service";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";

const walletOptions = [
  {
    id: 'metamask',
    name: 'MetaMask',
    icon: '🦊',
    description: 'Carteira mais popular para Ethereum',
    color: 'from-orange-500/20 to-amber-500/20',
    available: true
  },
  {
    id: 'walletconnect',
    name: 'WalletConnect',
    icon: '🔗',
    description: 'Conecte qualquer carteira mobile',
    color: 'from-blue-500/20 to-cyan-500/20',
    available: false,
    comingSoon: true
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    icon: '💰',
    description: 'Carteira oficial da Coinbase',
    color: 'from-blue-600/20 to-indigo-500/20',
    available: false,
    comingSoon: true
  },
  {
    id: 'phantom',
    name: 'Phantom',
    icon: '👻',
    description: 'Para Solana e multi-chain',
    color: 'from-purple-500/20 to-violet-500/20',
    available: false,
    comingSoon: true
  }
];

export default function ConnectWalletModal({ open, onOpenChange, onConnect }) {
  const [connecting, setConnecting] = useState(null);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(null);

  const handleConnect = async (walletId) => {
    setConnecting(walletId);
    setError(null);

    try {
      let result;

      switch (walletId) {
        case 'metamask':
          result = await Web3Service.connectMetaMask();
          break;
        default:
          throw new Error('Carteira não suportada ainda');
      }

      setConnected(result);
      
      setTimeout(() => {
        onConnect?.(result);
        onOpenChange(false);
        setConnected(null);
      }, 1500);

    } catch (err) {
      console.error('Erro ao conectar:', err);
      setError(err.message || 'Erro ao conectar carteira');
    } finally {
      setConnecting(null);
    }
  };

  const handleInstallMetaMask = () => {
    window.open('https://metamask.io/download/', '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-borderSubtle max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-textPrimary flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" />
            Conectar Carteira
          </DialogTitle>
          <DialogDescription className="text-textSecondary">
            Conecte sua carteira Web3 para acessar NFTs e transações on-chain
          </DialogDescription>
        </DialogHeader>

        {/* Status de conexão */}
        {connected && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Check className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-emerald-400 font-medium">Conectado com sucesso!</p>
              <p className="text-xs text-textSecondary font-mono">
                {connected.address?.slice(0, 10)}...{connected.address?.slice(-8)}
              </p>
            </div>
          </motion.div>
        )}

        {/* Erro */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-500/10 border border-red-500/20 rounded-xl p-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-red-400 font-medium text-sm">{error}</p>
                {error.includes('MetaMask não está instalado') && (
                  <Button
                    variant="link"
                    className="text-primary p-0 h-auto mt-1"
                    onClick={handleInstallMetaMask}
                  >
                    Instalar MetaMask <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Lista de carteiras */}
        <div className="space-y-3 mt-2">
          {walletOptions.map((wallet, index) => (
            <motion.button
              key={wallet.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => wallet.available && handleConnect(wallet.id)}
              disabled={!wallet.available || connecting !== null}
              className={cn(
                "w-full p-4 rounded-xl border transition-all duration-200 text-left",
                "flex items-center gap-4",
                wallet.available
                  ? "border-borderSubtle hover:border-primary/30 hover:bg-primary/5 cursor-pointer"
                  : "border-borderSubtle/50 opacity-60 cursor-not-allowed",
                connecting === wallet.id && "border-primary bg-primary/10"
              )}
            >
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center text-2xl",
                "bg-gradient-to-br",
                wallet.color
              )}>
                {wallet.icon}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-textPrimary">{wallet.name}</span>
                  {wallet.comingSoon && (
                    <JBadge variant="outline" size="sm">Em breve</JBadge>
                  )}
                </div>
                <p className="text-xs text-textSecondary mt-0.5">{wallet.description}</p>
              </div>

              {connecting === wallet.id ? (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              ) : wallet.available ? (
                <ExternalLink className="w-4 h-4 text-textSecondary" />
              ) : null}
            </motion.button>
          ))}
        </div>

        {/* Aviso de segurança */}
        <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg mt-4">
          <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-textSecondary">
            Nunca compartilhe sua seed phrase. A Jestfly nunca pedirá sua frase de recuperação.
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end mt-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-textSecondary"
          >
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}