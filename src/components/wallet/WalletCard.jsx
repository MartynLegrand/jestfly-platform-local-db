import React from 'react';
import { motion } from "framer-motion";
import { Wallet, Copy, ExternalLink, TrendingUp, TrendingDown, RefreshCw } from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { formatJC, jcToBRL, jcToUSD } from "./WalletService";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function WalletCard({ 
  wallet, 
  showActions = true,
  compact = false,
  title = "Minha Carteira",
  onBuy,
  onSend,
  className,
}) {
  const balance = wallet?.jestcoin_balance || 0;
  const lockedBalance = wallet?.locked_balance || 0;
  const totalBalance = balance + lockedBalance;
  
  const copyAddress = () => {
    navigator.clipboard.writeText(wallet?.address || '');
    toast.success('Endereço copiado!');
  };

  if (compact) {
    return (
      <div className={cn("flex items-center gap-3 p-3 rounded-xl bg-surface border border-borderSubtle", className)}>
        <div className="p-2 rounded-lg bg-amber-500/10">
          <Wallet className="h-5 w-5 text-amber-500" />
        </div>
        <div className="flex-1">
          <p className="text-lg font-bold text-textPrimary">{formatJC(balance)}</p>
          <p className="text-xs text-textSecondary">≈ {jcToBRL(balance)}</p>
        </div>
        {wallet?.nfts_owned?.length > 0 && (
          <JBadge variant="outline">
            {wallet.nfts_owned.length} NFTs
          </JBadge>
        )}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <JCard 
        className={cn(
          "overflow-hidden",
          "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900",
          className
        )}
        glow
      >
        {/* Header */}
        <div className="p-6 pb-4">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-amber-500/10">
                <Wallet className="h-6 w-6 text-amber-500" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{title}</h3>
                <p className="text-xs text-slate-500">JestFly Network</p>
              </div>
            </div>
            {wallet?.is_verified && (
              <JBadge variant="success" size="sm">Verificada</JBadge>
            )}
          </div>

          {/* Endereço */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/50 mb-4">
            <span className="text-xs text-slate-400 font-mono flex-1 truncate">
              {wallet?.address || 'Carregando...'}
            </span>
            <button 
              onClick={copyAddress}
              className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          {/* Saldo Principal */}
          <div className="text-center py-4">
            <p className="text-sm text-slate-400 mb-1">Saldo Disponível</p>
            <p className="text-4xl font-bold text-amber-400">
              {formatJC(balance)}
            </p>
            <div className="flex items-center justify-center gap-3 mt-2 text-sm text-slate-500">
              <span>≈ {jcToBRL(balance)}</span>
              <span className="w-1 h-1 rounded-full bg-slate-600" />
              <span>≈ {jcToUSD(balance)}</span>
            </div>
          </div>

          {/* Saldo bloqueado */}
          {lockedBalance > 0 && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 mt-2">
              <span className="text-sm text-slate-400">Bloqueado (Stake)</span>
              <span className="text-sm text-slate-300 font-medium">{formatJC(lockedBalance)}</span>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-px bg-slate-700/30">
          <div className="p-4 bg-slate-800/50 text-center">
            <p className="text-lg font-bold text-emerald-400">{formatJC(wallet?.total_earned || 0)}</p>
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
              <TrendingUp className="h-3 w-3" /> Ganhos
            </p>
          </div>
          <div className="p-4 bg-slate-800/50 text-center">
            <p className="text-lg font-bold text-red-400">{formatJC(wallet?.total_spent || 0)}</p>
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
              <TrendingDown className="h-3 w-3" /> Gastos
            </p>
          </div>
          <div className="p-4 bg-slate-800/50 text-center">
            <p className="text-lg font-bold text-purple-400">{wallet?.nfts_owned?.length || 0}</p>
            <p className="text-xs text-slate-500">NFTs</p>
          </div>
        </div>

        {/* Actions */}
        {showActions && (
          <div className="p-4 flex gap-3">
            <JButton 
              variant="default" 
              className="flex-1"
              onClick={onBuy}
            >
              Comprar JC
            </JButton>
            <JButton 
              variant="outline" 
              className="flex-1"
              onClick={onSend}
            >
              Enviar
            </JButton>
          </div>
        )}
      </JCard>
    </motion.div>
  );
}