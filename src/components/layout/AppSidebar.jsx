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
  Activity, User, ShoppingBag, Lock, Crown, Coins, Wallet, Bot
} from "lucide-react";

const iconMap = {
  Home, Store, Users, Gift, BookOpen, Calendar, Music,
  Settings, BarChart3, Layers, FileText, Image, Sparkles,
  Compass, Shield, Terminal, Radio, Palette, Navigation,
  LayoutGrid, Award, Zap, Wand2, Trophy, Target, Activity, User,
  ShoppingBag, Lock, Crown, Coins, Wallet, Bot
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
    { id: "nftlab", label: "NFT Card Lab", icon: "Wand2", path: "NftCardLab" },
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
        { id: "store", label: "Store Config", icon: "Store", path: "ArtistStore" },
        { id: "airdrop", label: "Airdrops Config", icon: "Gift", path: "ArtistAirdrop" },
        { id: "nft", label: "NFT Manager", icon: "Sparkles", path: "ArtistNFT" },
        { id: "nftlab", label: "NFT Card Lab", icon: "Wand2", path: "NftCardLab" },
        { id: "bookings", label: "Bookings", icon: "Calendar", path: "ArtistBookings" },
      ]},
      { group: "Gamification", items: [
        { id: "challenges", label: "Challenges", icon: "Target", path: "AdminChallenges" },
        { id: "achievements-admin", label: "Achievements", icon: "Trophy", path: "AdminAchievements" },
      ]},
      { group: "Media", items: [
        { id: "radio", label: "Jestfly Radio", icon: "Radio", path: "AdminRadio" },
        { id: "live", label: "Live Streaming", icon: "Activity", path: "AdminLive" },
        { id: "bots", label: "Community Bots", icon: "Bot", path: "AdminBots" },
      ]},
      { group: "System", items: [
        { id: "permissions", label: "Permissões", icon: "Lock", path: "AdminPermissions" },
        { id: "integrations", label: "Integrations", icon: "Zap", path: "AdminIntegrations" },
        { id: "audit", label: "Audit Log", icon: "Shield", path: "AdminAudit" },
      ]},
    ],
  };
  return items[persona] || items.fan;
};

const AppSidebar = ({ persona = "fan", isOfficialArtist = false, collapsed, onToggle }) => {
  const navGroups = getNavItems(persona, isOfficialArtist);
  const [activeItem, setActiveItem] = React.useState(null);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 260 }}
      className={cn(
        "fixed left-0 top-0 h-screen z-40",
        "flex flex-col",
        // Glassmorphism background
        "bg-gradient-to-b from-surface/95 via-background/98 to-background",
        "backdrop-blur-xl",
        "border-r border-white/[0.06]",
        // Subtle inner glow
        "shadow-[inset_1px_0_0_0_rgba(255,255,255,0.03)]"
      )}
    >
      {/* Background texture */}
      <div 
        className="absolute inset-0 opacity-[0.015] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 1px)`,
          backgroundSize: '32px 32px',
        }}
      />

      {/* Logo */}
      <div className="relative h-16 flex items-center px-4 border-b border-white/[0.04]">
        <Link to={createPageUrl("Landing")} className="flex items-center gap-3 group">
          <motion.div 
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center",
              "bg-gradient-to-br from-primary via-primary to-purple-600",
              "shadow-lg shadow-primary/25",
              "border border-white/10"
            )}
            whileHover={{ scale: 1.05, rotate: 5 }}
            whileTap={{ scale: 0.95 }}
          >
            <Sparkles className="h-5 w-5 text-white" />
          </motion.div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="font-bold text-textPrimary text-lg tracking-tight"
              >
                Jestfly
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="relative flex-1 overflow-y-auto py-4 px-3">
        {navGroups.map((group, idx) => (
          <div key={group.group} className={cn(idx > 0 && "mt-5")}>
            <AnimatePresence>
              {!collapsed && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-[10px] uppercase tracking-widest text-textSecondary/40 font-semibold px-3 mb-2"
                >
                  {group.group}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = iconMap[item.icon] || Home;
                const isActive = window.location.pathname.includes(item.path);
                
                return (
                  <Link
                    key={item.id}
                    to={createPageUrl(item.path)}
                    onMouseEnter={() => setActiveItem(item.id)}
                    onMouseLeave={() => setActiveItem(null)}
                    className={cn(
                      "relative flex items-center gap-3 px-3 py-2.5 rounded-xl",
                      "transition-all duration-200 group",
                      isActive 
                        ? "text-primary bg-primary/10 shadow-[inset_0_0_0_1px_rgba(79,70,229,0.2)]" 
                        : "text-textSecondary hover:text-textPrimary"
                    )}
                  >
                    {/* Hover background */}
                    <motion.div
                      className="absolute inset-0 rounded-xl bg-white/[0.03] opacity-0"
                      animate={{ opacity: activeItem === item.id && !isActive ? 1 : 0 }}
                      transition={{ duration: 0.15 }}
                    />
                    
                    {/* Active indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="activeIndicator"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-full bg-primary shadow-lg shadow-primary/50"
                      />
                    )}
                    
                    <Icon className={cn(
                      "h-5 w-5 flex-shrink-0 transition-all duration-200",
                      isActive ? "text-primary" : "group-hover:text-primary group-hover:scale-110"
                    )} />
                    
                    <AnimatePresence>
                      {!collapsed && (
                        <motion.span
                          initial={{ opacity: 0, x: -5 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -5 }}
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
      <div className="relative p-3 border-t border-white/[0.04]">
        <motion.button
          onClick={onToggle}
          className={cn(
            "w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl",
            "text-textSecondary hover:text-textPrimary",
            "bg-white/[0.02] hover:bg-white/[0.05]",
            "border border-white/[0.04] hover:border-white/[0.08]",
            "transition-all duration-200"
          )}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <>
              <ChevronLeft className="h-5 w-5" />
              <span className="text-sm font-medium">Recolher</span>
            </>
          )}
        </motion.button>
      </div>
    </motion.aside>
  );
};

export default AppSidebar;