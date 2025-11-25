import React from 'react';
import { cn } from "@/lib/utils";
import { 
  ShoppingBag, 
  Gift, 
  Calendar, 
  Award, 
  ArrowUpRight, 
  ArrowDownRight,
  RefreshCw
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import { format } from "date-fns";

const sourceIcons = {
  store: ShoppingBag,
  booking: Calendar,
  airdrop: Gift,
  reward: Award,
  transfer: ArrowUpRight,
  refund: RefreshCw
};

const sourceLabels = {
  store: "Store Purchase",
  booking: "Booking",
  airdrop: "Airdrop",
  reward: "Reward",
  transfer: "Transfer",
  refund: "Refund"
};

export default function TransactionList({ 
  transactions = [], 
  limit = 5,
  showHeader = true,
  className 
}) {
  const displayTransactions = transactions.slice(0, limit);

  if (displayTransactions.length === 0) {
    return (
      <JCard variant="glass" className={className}>
        {showHeader && (
          <h3 className="font-semibold text-textPrimary mb-4">Recent Transactions</h3>
        )}
        <div className="text-center py-8 text-textSecondary">
          <Gift className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p>No transactions yet</p>
        </div>
      </JCard>
    );
  }

  return (
    <JCard variant="glass" className={className}>
      {showHeader && (
        <h3 className="font-semibold text-textPrimary mb-4">Recent Transactions</h3>
      )}
      <div className="space-y-3">
        {displayTransactions.map((tx, idx) => {
          const IconComponent = sourceIcons[tx.source] || Gift;
          const isEarn = tx.type === "earn";
          
          return (
            <div 
              key={tx.id || idx}
              className="flex items-center justify-between py-2 border-b border-borderSubtle last:border-0"
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded-lg",
                  isEarn ? "bg-emerald-500/10" : "bg-red-500/10"
                )}>
                  <IconComponent className={cn(
                    "w-4 h-4",
                    isEarn ? "text-emerald-400" : "text-red-400"
                  )} />
                </div>
                <div>
                  <p className="text-sm font-medium text-textPrimary">
                    {tx.description || sourceLabels[tx.source]}
                  </p>
                  <p className="text-xs text-textSecondary">
                    {tx.created_date ? format(new Date(tx.created_date), 'MMM d, h:mm a') : 'Just now'}
                  </p>
                </div>
              </div>
              <div className={cn(
                "flex items-center gap-1 font-semibold",
                isEarn ? "text-emerald-400" : "text-red-400"
              )}>
                {isEarn ? (
                  <ArrowUpRight className="w-4 h-4" />
                ) : (
                  <ArrowDownRight className="w-4 h-4" />
                )}
                <span>{isEarn ? "+" : "-"}{tx.amount.toLocaleString()}</span>
              </div>
            </div>
          );
        })}
      </div>
    </JCard>
  );
}