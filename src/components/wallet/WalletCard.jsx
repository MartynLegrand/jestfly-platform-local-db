import React from 'react';
import { motion } from 'framer-motion';
import { Coins, TrendingUp, TrendingDown, Lock, Gift, Wallet, Copy, Check, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { toast } from 'sonner';

export default function WalletCard({
  balance = 0,
  lockedBalance = 0,
  pendingRewards = 0,
  walletAddress,
  isVerified = false,
  earned30d = 0,
  spent30d = 0,
  onClaimRewards,
  onConnect,
  isLoading,
}) {
  const [copied, setCopied] = React.useState(false);

  const copyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      toast.success('Endereço copiado!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shortenAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const netChange = earned30d - spent30d;
  const isPositive = netChange >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-[#0a0a12] to-blue-600/20" />
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.3) 1px, transparent 0)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Glow orbs */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-purple-500/20 rounded-full blur-[60px]" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/15 rounded-full blur-[50px]" />

      {/* Content */}
      <div className="relative p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <Wallet className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Minha Carteira</h3>
              {walletAddress ? (
                <button 
                  onClick={copyAddress}
                  className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
                >
                  <span>{shortenAddress(walletAddress)}</span>
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              ) : (
                <p className="text-sm text-gray-500">Carteira interna</p>
              )}
            </div>
          </div>
          
          {walletAddress ? (
            <JBadge 
              variant={isVerified ? 'success' : 'warning'}
              size="sm"
            >
              {isVerified ? 'Verificada' : 'Não verificada'}
            </JBadge>
          ) : (
            <JButton variant="outline" size="sm" onClick={onConnect}>
              Conectar
            </JButton>
          )}
        </div>

        {/* Main Balance */}
        <div className="mb-6">
          <p className="text-sm text-gray-400 mb-1">Saldo Disponível</p>
          <div className="flex items-baseline gap-2">
            <Coins className="h-8 w-8 text-purple-400" />
            <span className="text-4xl font-bold text-white">
              {balance.toLocaleString()}
            </span>
            <span className="text-lg text-gray-400">JC</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-3 rounded-xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-1 mb-1">
              <Lock className="h-3 w-3 text-amber-400" />
              <span className="text-xs text-gray-500">Bloqueado</span>
            </div>
            <p className="text-lg font-semibold text-white">{lockedBalance.toLocaleString()}</p>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-1 mb-1">
              <TrendingUp className="h-3 w-3 text-emerald-400" />
              <span className="text-xs text-gray-500">Ganho 30d</span>
            </div>
            <p className="text-lg font-semibold text-emerald-400">+{earned30d.toLocaleString()}</p>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-1 mb-1">
              <TrendingDown className="h-3 w-3 text-red-400" />
              <span className="text-xs text-gray-500">Gasto 30d</span>
            </div>
            <p className="text-lg font-semibold text-red-400">-{spent30d.toLocaleString()}</p>
          </div>
        </div>

        {/* Net Change */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 mb-6">
          <span className="text-sm text-gray-400">Variação 30 dias</span>
          <div className={cn(
            "flex items-center gap-1 font-semibold",
            isPositive ? "text-emerald-400" : "text-red-400"
          )}>
            {isPositive ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
            <span>{isPositive ? '+' : ''}{netChange.toLocaleString()} JC</span>
          </div>
        </div>

        {/* Pending Rewards */}
        {pendingRewards > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Gift className="h-5 w-5 text-amber-400" />
                <div>
                  <p className="text-sm text-gray-300">Recompensas Pendentes</p>
                  <p className="text-lg font-bold text-amber-400">{pendingRewards.toLocaleString()} JC</p>
                </div>
              </div>
              <JButton 
                size="sm" 
                onClick={onClaimRewards}
                disabled={isLoading}
              >
                Resgatar
              </JButton>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}