import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { Menu, LogOut, User, Settings, Wallet } from "lucide-react";
import JAvatar from "@/components/ui/JAvatar";
import { useQuery } from "@tanstack/react-query";
import { formatJestCoin, walletService } from "@/components/wallet/WalletService";
import NotificationBell from "@/components/notifications/NotificationBell";
import GlobalSearch from "@/components/layout/GlobalSearch";
import WalletButton from "@/components/wallet/WalletButton";

import ViewModeSelector from "@/components/admin/ViewModeSelector";
import { LanguageSelector } from "@/components/i18n/LocaleContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const AppTopbar = ({ title, onMenuClick, showMenuButton, isAdmin, viewMode, onViewModeChange }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        // User not logged in
      }
    };
    loadUser();
  }, []);

  // Buscar carteira para mostrar saldo
  const { data: wallet } = useQuery({
    queryKey: ['topbar-wallet', user?.email],
    queryFn: () => walletService.getOrCreateWallet(user.email),
    enabled: !!user?.email,
    staleTime: 30000,
  });

  const handleLogout = () => {
    base44.auth.logout();
  };

  return (
    <header className="h-16 bg-background/80 backdrop-blur-xl border-b border-borderSubtle flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
      <div className="flex items-center gap-4">
        {showMenuButton && (
          <button
            onClick={onMenuClick}
            className="p-2 rounded-lg text-textSecondary hover:text-textPrimary hover:bg-surface transition-colors lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        {title && (
          <h1 className="text-lg font-semibold text-textPrimary">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {/* Global Search */}
        <GlobalSearch className="hidden md:block w-48 lg:w-72" />

        {/* View Mode Selector for Admins */}
        {isAdmin && onViewModeChange && (
          <ViewModeSelector 
            currentMode={viewMode || "admin"} 
            onModeChange={onViewModeChange} 
          />
        )}

        {/* Language Selector */}
        <LanguageSelector className="hidden sm:block" />

        {/* Wallet Balance */}
        {wallet && (
          <Link 
            to={createPageUrl("Wallet")}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 transition-colors"
          >
            <Wallet className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-medium text-amber-400">
              {formatJestCoin(wallet.jestcoin_balance)}
            </span>
          </Link>
        )}

        {/* Web3 Wallet Connect */}
        <WalletButton className="hidden md:flex" />

        {/* Notifications */}
        <NotificationBell userId={user?.email} />

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-surface transition-colors">
              <JAvatar
                src={user?.avatar_url}
                fallback={user?.full_name || "User"}
                size="sm"
                status="online"
              />
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-textPrimary">
                  {user?.full_name || "Guest"}
                </p>
                <p className="text-xs text-textSecondary">
                  {user?.role === "admin" ? "JestOperator" : "JestFlyer"}
                </p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-surface border-borderSubtle">
            <div className="px-3 py-2">
              <p className="text-sm font-medium text-textPrimary">{user?.full_name}</p>
              <p className="text-xs text-textSecondary">{user?.email}</p>
            </div>
            <DropdownMenuSeparator className="bg-borderSubtle" />
            <DropdownMenuItem asChild>
              <Link to={createPageUrl("FanProfile")} className="flex items-center gap-2 text-textSecondary hover:text-textPrimary">
                <User className="h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={createPageUrl("Wallet")} className="flex items-center gap-2 text-textSecondary hover:text-textPrimary">
                <Wallet className="h-4 w-4" />
                Carteira
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={createPageUrl("ArtistSettings")} className="flex items-center gap-2 text-textSecondary hover:text-textPrimary">
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-borderSubtle" />
            <DropdownMenuItem 
              onClick={handleLogout}
              className="flex items-center gap-2 text-red-400 hover:text-red-300 focus:text-red-300"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default AppTopbar;