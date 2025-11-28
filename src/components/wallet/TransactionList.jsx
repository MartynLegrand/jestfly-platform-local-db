import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowUpRight, ArrowDownLeft, Lock, Unlock, Gift, 
  ShoppingBag, Users, Trophy, Calendar, Coins, Filter, Search
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';

const TYPE_CONFIG = {
  earn: { 
    icon: ArrowDownLeft, 
    color: 'text-emerald-400', 
    bg: 'bg-emerald-500/10',
    label: 'Recebido' 
  },
  spend: { 
    icon: ArrowUpRight, 
    color: 'text-red-400', 
    bg: 'bg-red-500/10',
    label: 'Gasto' 
  },
  stake: { 
    icon: Lock, 
    color: 'text-amber-400', 
    bg: 'bg-amber-500/10',
    label: 'Staking' 
  },
  unstake: { 
    icon: Unlock, 
    color: 'text-blue-400', 
    bg: 'bg-blue-500/10',
    label: 'Resgate' 
  },
  transfer: { 
    icon: Users, 
    color: 'text-purple-400', 
    bg: 'bg-purple-500/10',
    label: 'Transferência' 
  },
};

const SOURCE_ICONS = {
  daily_login: Calendar,
  purchase: ShoppingBag,
  staking: Lock,
  staking_rewards: Gift,
  airdrop: Gift,
  referral: Users,
  challenge: Trophy,
  booking: Calendar,
  transfer: Users,
};

const TransactionItem = ({ transaction, index }) => {
  const typeConfig = TYPE_CONFIG[transaction.type] || TYPE_CONFIG.earn;
  const Icon = typeConfig.icon;
  const SourceIcon = SOURCE_ICONS[transaction.source] || Coins;
  const isPositive = transaction.type === 'earn' || transaction.type === 'unstake';

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      className="group"
    >
      <div className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 transition-all">
        {/* Icon */}
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
          typeConfig.bg
        )}>
          <Icon className={cn("h-5 w-5", typeConfig.color)} />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="font-medium text-white truncate">
              {transaction.description || typeConfig.label}
            </p>
            <JBadge variant="outline" size="sm" className="capitalize hidden sm:inline-flex">
              {transaction.source?.replace(/_/g, ' ') || 'Outro'}
            </JBadge>
          </div>
          <p className="text-xs text-gray-500">
            {transaction.created_date && formatDistanceToNow(new Date(transaction.created_date), { 
              addSuffix: true, 
              locale: ptBR 
            })}
          </p>
        </div>

        {/* Amount */}
        <div className="text-right">
          <p className={cn(
            "font-semibold",
            isPositive ? "text-emerald-400" : "text-red-400"
          )}>
            {isPositive ? '+' : '-'}{transaction.amount?.toLocaleString()} JC
          </p>
          {transaction.balance_after !== undefined && (
            <p className="text-xs text-gray-500">
              Saldo: {transaction.balance_after?.toLocaleString()}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default function TransactionList({
  transactions = [],
  isLoading,
  showFilters = true,
  maxItems,
}) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredTransactions = transactions
    .filter(t => filter === 'all' || t.type === filter)
    .filter(t => !search || 
      t.description?.toLowerCase().includes(search.toLowerCase()) ||
      t.source?.toLowerCase().includes(search.toLowerCase())
    )
    .slice(0, maxItems || transactions.length);

  const typeFilters = [
    { id: 'all', label: 'Todos' },
    { id: 'earn', label: 'Recebidos' },
    { id: 'spend', label: 'Gastos' },
    { id: 'stake', label: 'Staking' },
    { id: 'transfer', label: 'Transferências' },
  ];

  return (
    <div className="space-y-4">
      {showFilters && (
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar transação..."
              className="pl-10 bg-white/5 border-white/10"
            />
          </div>

          {/* Type Filters */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {typeFilters.map(f => (
              <JButton
                key={f.id}
                variant={filter === f.id ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilter(f.id)}
                className="shrink-0"
              >
                {f.label}
              </JButton>
            ))}
          </div>
        </div>
      )}

      {/* Transactions */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-18 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <Coins className="h-12 w-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500">
            {search || filter !== 'all' 
              ? 'Nenhuma transação encontrada com esses filtros'
              : 'Nenhuma transação ainda'}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {filteredTransactions.map((tx, i) => (
              <TransactionItem 
                key={tx.id} 
                transaction={tx} 
                index={i}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}