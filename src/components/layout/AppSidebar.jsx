import React, { useState } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home, Store, Users, Gift, BookOpen, Calendar, Music, 
  Settings, BarChart3, Layers, FileText, Image, ChevronLeft,
  ChevronRight, Sparkles, Compass, Shield, Terminal, Radio,
  Palette, Navigation, LayoutGrid, Award, Zap, Wand2, Trophy, Target,
  Activity, User, ShoppingBag, Lock, Crown, Coins, Wallet
} from "lucide-react";

const iconMap = {
  Home, Store, Users, Gift, BookOpen, Calendar, Music,
  Settings, BarChart3, Layers, FileText, Image, Sparkles,
  Compass, Shield, Terminal, Radio, Palette, Navigation,
  LayoutGrid, Award, Zap, Wand2, Trophy, Target, Activity, User,
  ShoppingBag, Lock, Crown, Coins, Wallet
};

// Navegação para artistas NÃO oficiais (mesma visão do fan, mas com opção de solicitar verificação)
const getArtistUnofficialNav = () => [
  { group: "Main", items: [
    { id: "dashboard", label: "Dashboard", icon: "Home", path: "FanDashboard" },
    { id: "community", label: "Comunidade", icon: "Users", path: "FanCommunity" },
    { id: "store", label: "Loja", icon: "Store", path: "FanStore" },
    { id: "airdrop", label: "Airdrops", icon: "Gift", path: "FanAirdrop" },
  ]},
  { group: "NFTs", items: [
    { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
    { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" },
  ]},
  { group: "Carteira", items: [
    { id: "wallet", label: "Minha Carteira", icon: "Wallet", path: "Wallet" },
  ]},
  { group: "Gamificação", items: [
    { id: "seal", label: "Meu Selo", icon: "Award", path: "SealProgress" },
    { id: "achievements", label: "Conquistas", icon: "Trophy", path: "Achievements" },
    { id: "leaderboard", label: "Ranking", icon: "Crown", path: "Leaderboard" },
  ]},
  { group: "Account", items: [
    { id: "myprofile", label: "Meu Perfil", icon: "User", path: "UserProfile" },
    { id: "profile", label: "Configurações", icon: "Settings", path: "FanProfile" },
  ]},
];

// Navegação para artistas OFICIAIS (acesso completo)
const getArtistOfficialNav = () => [
  { group: "Overview", items: [
    { id: "dashboard", label: "Dashboard", icon: "Home", path: "ArtistDashboard" },
    { id: "fanbase", label: "Fanbase", icon: "Users", path: "ArtistFanbase" },
  ]},
  { group: "Content", items: [
    { id: "community", label: "Comunidade", icon: "Users", path: "ArtistCommunity" },
    { id: "store", label: "Loja", icon: "Store", path: "ArtistStore" },
    { id: "airdrop", label: "Airdrops", icon: "Gift", path: "ArtistAirdrop" },
  ]},
  { group: "NFTs", items: [
    { id: "nft", label: "NFT Manager", icon: "Sparkles", path: "ArtistNFT" },
    { id: "nftlab", label: "NFT Lab", icon: "Wand2", path: "ArtistNftGenerator" },
    { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
    { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" },
  ]},
  { group: "Carteira", items: [
    { id: "wallet", label: "Minha Carteira", icon: "Wallet", path: "Wallet" },
  ]},
  { group: "Tools", items: [
    { id: "planner", label: "Planner", icon: "Layers", path: "ArtistPlanner" },
    { id: "bookings", label: "Bookings", icon: "Calendar", path: "ArtistBookings" },
  ]},
  { group: "Settings", items: [
    { id: "presskit", label: "Press Kit", icon: "FileText", path: "ArtistPresskit" },
    { id: "myprofile", label: "Meu Perfil", icon: "User", path: "UserProfile" },
    { id: "settings", label: "Configurações", icon: "Settings", path: "ArtistSettings" },
  ]},
];

const getNavItems = (persona, isOfficialArtist = false) => {
  const items = {
    fan: [
      { group: "Main", items: [
        { id: "dashboard", label: "Dashboard", icon: "Home", path: "FanDashboard" },
        { id: "community", label: "Comunidade", icon: "Users", path: "FanCommunity" },
        { id: "store", label: "Loja", icon: "Store", path: "FanStore" },
        { id: "airdrop", label: "Airdrops", icon: "Gift", path: "FanAirdrop" },
      ]},
      { group: "NFTs", items: [
        { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
        { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" },
      ]},
      { group: "Carteira", items: [
        { id: "wallet", label: "Minha Carteira", icon: "Wallet", path: "Wallet" },
      ]},
      { group: "Gamificação", items: [
        { id: "seal", label: "Meu Selo", icon: "Award", path: "SealProgress" },
        { id: "achievements", label: "Conquistas", icon: "Trophy", path: "Achievements" },
        { id: "leaderboard", label: "Ranking", icon: "Crown", path: "Leaderboard" },
      ]},
      { group: "Account", items: [
        { id: "myprofile", label: "Meu Perfil", icon: "User", path: "UserProfile" },
        { id: "profile", label: "Configurações", icon: "Settings", path: "FanProfile" },
      ]},
    ],
    artist: isOfficialArtist ? getArtistOfficialNav() : getArtistUnofficialNav(),
    staff: [
      { group: "Overview", items: [
        { id: "dashboard", label: "Dashboard", icon: "Home", path: "StaffDashboard" },
      ]},
      { group: "Moderation", items: [
        { id: "users", label: "Users", icon: "Users", path: "AdminUsers" },
      ]},
    ],
    admin: [
      { group: "Admin", items: [
        { id: "admin-dashboard", label: "Admin Dashboard", icon: "Home", path: "AdminDashboard" },
        { id: "analytics", label: "Analytics", icon: "BarChart3", path: "AdminAnalytics" },
      ]},
      { group: "Dev Tools", items: [
        { id: "changelog", label: "Changelog", icon: "FileText", path: "AdminChangelog" },
        { id: "brain", label: "JestBrain AI", icon: "Sparkles", path: "AdminBrain" },
        { id: "planner", label: "Planner", icon: "Layers", path: "ArtistPlanner" },
      ]},
      { group: "Platform Config", items: [
        { id: "modules", label: "Modules", icon: "LayoutGrid", path: "AdminModules" },
        { id: "navigation", label: "Navigation", icon: "Navigation", path: "AdminNavigation" },
        { id: "theme", label: "Theme & Brand", icon: "Palette", path: "AdminTheme" },
      ]},
      { group: "Users & Content", items: [
        { id: "users", label: "Users", icon: "Users", path: "AdminUsers" },
        { id: "media", label: "Media Library", icon: "Image", path: "AdminMedia" },
        { id: "design", label: "Design System", icon: "Layers", path: "AdminDesignSystem" },
      ]},
      { group: "Economy", items: [
        { id: "store", label: "Store", icon: "Store", path: "ArtistStore" },
        { id: "airdrop", label: "Airdrops", icon: "Gift", path: "ArtistAirdrop" },
        { id: "nft", label: "NFT Manager", icon: "Sparkles", path: "ArtistNFT" },
        { id: "nftlab", label: "NFT Lab", icon: "Wand2", path: "ArtistNftGenerator" },
        { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
        { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" },
        { id: "bookings", label: "Bookings", icon: "Calendar", path: "ArtistBookings" },
        { id: "wallet", label: "Wallet", icon: "Wallet", path: "Wallet" },
      ]},
      { group: "Gamification", items: [
        { id: "challenges", label: "Challenges", icon: "Target", path: "AdminChallenges" },
        { id: "achievements-admin", label: "Achievements Config", icon: "Trophy", path: "AdminAchievements" },
        { id: "achievements", label: "Achievements", icon: "Award", path: "Achievements" },
        { id: "seal", label: "Seal Progress", icon: "Award", path: "SealProgress" },
        { id: "leaderboard", label: "Leaderboard", icon: "Crown", path: "Leaderboard" },
      ]},
      { group: "Community", items: [
        { id: "community", label: "Community", icon: "Users", path: "FanCommunity" },
        { id: "artist-community", label: "Artist Community", icon: "Users", path: "ArtistCommunity" },
        { id: "fanbase", label: "Fanbase", icon: "Users", path: "ArtistFanbase" },
      ]},
      { group: "Media & Radio", items: [
        { id: "radio", label: "Jestfly Radio", icon: "Radio", path: "AdminRadio" },
        { id: "resources", label: "Resources", icon: "BookOpen", path: "FanResources" },
        { id: "demo", label: "Demo Submissions", icon: "Music", path: "FanDemoSubmission" },
      ]},
      { group: "Artist Tools", items: [
        { id: "artist-dashboard", label: "Artist Dashboard", icon: "Home", path: "ArtistDashboard" },
        { id: "presskit", label: "Press Kit", icon: "FileText", path: "ArtistPresskit" },
        { id: "artist-settings", label: "Artist Settings", icon: "Settings", path: "ArtistSettings" },
      ]},
      { group: "Fan View", items: [
        { id: "fan-dashboard", label: "Fan Dashboard", icon: "Home", path: "FanDashboard" },
        { id: "fan-store", label: "Fan Store", icon: "Store", path: "FanStore" },
        { id: "fan-airdrop", label: "Fan Airdrops", icon: "Gift", path: "FanAirdrop" },
        { id: "fan-profile", label: "Fan Profile", icon: "User", path: "FanProfile" },
      ]},
      { group: "Profiles", items: [
        { id: "myprofile", label: "My Profile", icon: "User", path: "UserProfile" },
      ]},
      { group: "System", items: [
        { id: "integrations", label: "Integrations", icon: "Zap", path: "AdminIntegrations" },
        { id: "audit", label: "Audit Log", icon: "Shield", path: "AdminAudit" },
      ]},
    ],
  };
  return items[persona] || items.fan;
};

const AppSidebar = ({ persona = "fan", isOfficialArtist = false, collapsed, onToggle }) => {
  const navGroups = getNavItems(persona, isOfficialArtist);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 256 }}
      className={cn(
        "fixed left-0 top-0 h-screen bg-background border-r border-borderSubtle",
        "flex flex-col z-40"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-borderSubtle">
        <Link to={createPageUrl("Landing")} className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="font-semibold text-textPrimary text-lg overflow-hidden whitespace-nowrap"
              >
                Jestfly
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {navGroups.map((group, idx) => (
          <div key={group.group} className={cn(idx > 0 && "mt-6")}>
            <AnimatePresence>
              {!collapsed && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-[10px] uppercase tracking-wider text-textSecondary/60 font-medium px-3 mb-2"
                >
                  {group.group}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = iconMap[item.icon] || Home;
                return (
                  <Link
                    key={item.id}
                    to={createPageUrl(item.path)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                      "text-textSecondary hover:text-textPrimary hover:bg-surface",
                      "group"
                    )}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0 group-hover:text-primary transition-colors" />
                    <AnimatePresence>
                      {!collapsed && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={{ opacity: 0, width: 0 }}
                          className="text-sm font-medium overflow-hidden whitespace-nowrap"
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Toggle Button */}
      <div className="p-3 border-t border-borderSubtle">
        <button
          onClick={onToggle}
          className={cn(
            "w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg",
            "text-textSecondary hover:text-textPrimary hover:bg-surface transition-colors"
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <>
              <ChevronLeft className="h-5 w-5" />
              <span className="text-sm">Collapse</span>
            </>
          )}
        </button>
      </div>
    </motion.aside>
  );
};

export default AppSidebar;