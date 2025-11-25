import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Coins, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CoinBalanceCard({ 
  balance = 0, 
  change,
  changeType = "earn",
  showActions = true,
  compact = false,
  className 
}) {
  const formattedBalance = balance.toLocaleString();

  if (compact) {
    return (
      <div className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-lg",
        "bg-amber-500/10 border border-amber-500/20",
        className
      )}>
        <Coins className="w-4 h-4 text-amber-400" />
        <span className="font-semibold text-amber-400">{formattedBalance}</span>
        <span className="text-xs text-amber-400/70">JC</span>
      </div>
    );
  }

  return (
    <JCard variant="glass" className={cn("relative overflow-hidden", className)}>
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
      
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-sm text-textSecondary mb-1">JestCoin Balance</p>
            <div className="flex items-baseline gap-2">
              <motion.span 
                className="text-3xl font-bold text-amber-400"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {formattedBalance}
              </motion.span>
              <span className="text-sm text-amber-400/70">JC</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/20">
            <Coins className="w-6 h-6 text-amber-400" />
          </div>
        </div>

        {change !== undefined && (
          <div className={cn(
            "flex items-center gap-1 text-sm",
            changeType === "earn" ? "text-emerald-400" : "text-red-400"
          )}>
            {changeType === "earn" ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span>{changeType === "earn" ? "+" : "-"}{change.toLocaleString()} JC</span>
            <span className="text-textSecondary ml-1">this week</span>
          </div>
        )}

        {showActions && (
          <div className="flex gap-2 mt-4 pt-4 border-t border-borderSubtle">
            <Link to={createPageUrl("FanStore")} className="flex-1">
              <JButton variant="secondary" className="w-full justify-center">
                <Coins className="w-4 h-4 mr-2" />
                Spend
              </JButton>
            </Link>
            <Link to={createPageUrl("FanAirdrop")} className="flex-1">
              <JButton variant="outline" className="w-full justify-center">
                Earn More
                <ArrowRight className="w-4 h-4 ml-2" />
              </JButton>
            </Link>
          </div>
        )}
      </div>
    </JCard>
  );
}