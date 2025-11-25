import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { Search, Bell, Menu, LogOut, User, Settings } from "lucide-react";
import JInput from "@/components/ui/JInput";
import JAvatar from "@/components/ui/JAvatar";
import JBadge from "@/components/ui/JBadge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const AppTopbar = ({ title, onMenuClick, showMenuButton }) => {
  const [user, setUser] = useState(null);
  const [notifications] = useState(3);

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
        {/* Search */}
        <div className="hidden md:block w-48 lg:w-64">
          <JInput
            placeholder="Search..."
            icon={Search}
            className="h-9"
          />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-textSecondary hover:text-textPrimary hover:bg-surface transition-colors">
          <Bell className="h-5 w-5" />
          {notifications > 0 && (
            <span className="absolute top-1 right-1 h-4 w-4 bg-primary rounded-full text-[10px] font-medium flex items-center justify-center text-white">
              {notifications}
            </span>
          )}
        </button>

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