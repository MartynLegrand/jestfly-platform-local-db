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
  Activity, User, ShoppingBag, Lock, Crown, Coins, Wallet, Bot, MessageCircle, Map, Download, Database } from
"lucide-react";

const iconMap = {
  Home, Store, Users, Gift, BookOpen, Calendar, Music,
  Settings, BarChart3, Layers, FileText, Image, Sparkles,
  Compass, Shield, Terminal, Radio, Palette, Navigation,
  LayoutGrid, Award, Zap, Wand2, Trophy, Target, Activity, User,
  ShoppingBag, Lock, Crown, Coins, Wallet, Bot, MessageCircle, Map, Download, Database
};

// Navegação para artistas NÃO oficiais (mesma visão do fan, mas com opção de solicitar verificação)
const getArtistUnofficialNav = () => [
{ group: "Main", items: [
  { id: "dashboard", label: "Dashboard", icon: "Home", path: "FanDashboard" },
  { id: "community", label: "Comunidade", icon: "Users", path: "FanCommunity" },
  { id: "messages", label: "Mensagens", icon: "MessageCircle", path: "Messages" },
  { id: "store", label: "Loja", icon: "Store", path: "FanStore" },
  { id: "airdrop", label: "Airdrops", icon: "Gift", path: "FanAirdrop" }]
},
{ group: "NFTs", items: [
  { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
  { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" }]
},
{ group: "Carteira", items: [
  { id: "wallet", label: "Minha Carteira", icon: "Wallet", path: "Wallet" }]
},
{ group: "Gamificação", items: [
  { id: "seal", label: "Meu Selo", icon: "Award", path: "SealProgress" },
  { id: "achievements", label: "Conquistas", icon: "Trophy", path: "Achievements" },
  { id: "leaderboard", label: "Ranking", icon: "Crown", path: "Leaderboard" },
  { id: "referral", label: "Indicações", icon: "Users", path: "Referral" }]
},
{ group: "Account", items: [
  { id: "myprofile", label: "Meu Perfil", icon: "User", path: "UserProfile" },
  { id: "profile", label: "Configurações", icon: "Settings", path: "FanProfile" }]
}];


// Navegação para artistas OFICIAIS (acesso completo)
const getArtistOfficialNav = () => [
{ group: "Overview", items: [
  { id: "dashboard", label: "Dashboard", icon: "Home", path: "ArtistDashboard" },
  { id: "fanbase", label: "Fanbase", icon: "Users", path: "ArtistFanbase" },
  { id: "messages", label: "Mensagens", icon: "MessageCircle", path: "Messages" }]
},
{ group: "Content", items: [
  { id: "community", label: "Comunidade", icon: "Users", path: "ArtistCommunity" },
  { id: "store", label: "Loja", icon: "Store", path: "ArtistStore" },
  { id: "airdrop", label: "Airdrops", icon: "Gift", path: "ArtistAirdrop" }]
},
{ group: "NFTs", items: [
  { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
  { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" }]
},
{ group: "Carteira", items: [
  { id: "wallet", label: "Minha Carteira", icon: "Wallet", path: "Wallet" }]
},
{ group: "Tools", items: [
  { id: "planner", label: "Planner", icon: "Layers", path: "ArtistPlanner" },
  { id: "bookings", label: "Bookings", icon: "Calendar", path: "ArtistBookings" }]
},
{ group: "Settings", items: [
  { id: "presskit", label: "Press Kit", icon: "FileText", path: "ArtistPresskit" },
  { id: "myprofile", label: "Meu Perfil", icon: "User", path: "UserProfile" },
  { id: "settings", label: "Configurações", icon: "Settings", path: "ArtistSettings" }]
}];


const getNavItems = (persona, isOfficialArtist = false) => {
  const items = {
    fan: [
    { group: "Main", items: [
      { id: "dashboard", label: "Dashboard", icon: "Home", path: "FanDashboard" },
      { id: "community", label: "Comunidade", icon: "Users", path: "FanCommunity" },
      { id: "messages", label: "Mensagens", icon: "MessageCircle", path: "Messages" },
      { id: "store", label: "Loja", icon: "Store", path: "FanStore" },
      { id: "airdrop", label: "Airdrops", icon: "Gift", path: "FanAirdrop" }]
    },
    { group: "Media", items: [
      { id: "live", label: "Lives", icon: "Activity", path: "FanLive" },
      { id: "radio", label: "Rádio", icon: "Radio", path: "FanRadio" },
      { id: "bookings", label: "Reservas", icon: "Calendar", path: "FanBookings" }]
    },
    { group: "Recursos", items: [
      { id: "resources", label: "Biblioteca", icon: "BookOpen", path: "FanResources" },
      { id: "demo", label: "Enviar Demo", icon: "Music", path: "FanDemoSubmission" }]
    },
    { group: "NFTs", items: [
      { id: "marketplace", label: "Marketplace", icon: "ShoppingBag", path: "NFTMarketplace" },
      { id: "staking", label: "Staking", icon: "Lock", path: "NFTStaking" }]
    },
    { group: "Carteira", items: [
      { id: "wallet", label: "Minha Carteira", icon: "Wallet", path: "Wallet" }]
    },
    { group: "Gamificação", items: [
      { id: "seal", label: "Meu Selo", icon: "Award", path: "SealProgress" },
      { id: "achievements", label: "Conquistas", icon: "Trophy", path: "Achievements" },
      { id: "leaderboard", label: "Ranking", icon: "Crown", path: "Leaderboard" }]
    },
    { group: "Account", items: [
      { id: "myprofile", label: "Meu Perfil", icon: "User", path: "UserProfile" },
      { id: "profile", label: "Configurações", icon: "Settings", path: "FanProfile" }]
    }],

    artist: isOfficialArtist ? getArtistOfficialNav() : getArtistUnofficialNav(),
    staff: [
    { group: "Overview", items: [
      { id: "dashboard", label: "Dashboard", icon: "Home", path: "StaffDashboard" }]
    },
    { group: "Moderation", items: [
      { id: "users", label: "Users", icon: "Users", path: "AdminUsers" }]
    }],

    admin: [
    { group: "Admin", items: [
      { id: "admin-dashboard", label: "Admin Dashboard", icon: "Home", path: "AdminDashboard" },
      { id: "analytics", label: "Analytics", icon: "BarChart3", path: "AdminAnalytics" }]
    },
    { group: "Dev Tools", items: [
      { id: "roadmap", label: "Roadmap", icon: "Map", path: "AdminRoadmap" },
      { id: "brain", label: "JestBrain AI", icon: "Sparkles", path: "AdminBrain" },
      { id: "planner", label: "Planner Global", icon: "Layers", path: "AdminPlanner" }]
    },
    { group: "Platform Config", items: [
      { id: "modules", label: "Modules", icon: "LayoutGrid", path: "AdminModules" },
      { id: "navigation", label: "Navigation", icon: "Navigation", path: "AdminNavigation" },
      { id: "theme", label: "Theme & Brand", icon: "Palette", path: "AdminTheme" }]
    },
    { group: "Users & Content", items: [
      { id: "users", label: "Users", icon: "Users", path: "AdminUsers" },
      { id: "media", label: "Media Library", icon: "Image", path: "AdminMedia" },
      { id: "resources", label: "Recursos", icon: "BookOpen", path: "AdminResources" },
      { id: "design", label: "Design System", icon: "Layers", path: "AdminDesignSystem" },
      { id: "public-pages", label: "Páginas Públicas", icon: "LayoutGrid", path: "AdminPublicPages" }]
    },
    { group: "Economy", items: [
      { id: "store", label: "Store Config", icon: "Store", path: "ArtistStore" },
      { id: "airdrop", label: "Airdrops Config", icon: "Gift", path: "ArtistAirdrop" },
      { id: "nft", label: "NFT Manager", icon: "Sparkles", path: "ArtistNFT" },
      { id: "nftlab", label: "NFT Card Lab", icon: "Wand2", path: "NftCardLab" },
      { id: "bookings", label: "Bookings", icon: "Calendar", path: "ArtistBookings" }]
    },
    { group: "Gamification", items: [
      { id: "challenges", label: "Challenges", icon: "Target", path: "AdminChallenges" },
      { id: "achievements-admin", label: "Achievements", icon: "Trophy", path: "AdminAchievements" },
      { id: "badges", label: "Badges", icon: "Award", path: "AdminBadges" },
      { id: "booking-requests", label: "Booking Requests", icon: "Calendar", path: "AdminBookingRequests" }]
    },
    { group: "Media", items: [
      { id: "radio", label: "Jestfly Radio", icon: "Radio", path: "AdminRadio" },
      { id: "live", label: "Live Streaming", icon: "Activity", path: "AdminLive" },
      { id: "demos", label: "Demos A&R", icon: "Music", path: "AdminDemos" },
      { id: "bots", label: "Community Bots", icon: "Bot", path: "AdminBots" }]
    },
    { group: "System", items: [
      { id: "permissions", label: "Permissões", icon: "Lock", path: "AdminPermissions" },
      { id: "integrations", label: "Integrations", icon: "Zap", path: "AdminIntegrations" },
      { id: "audit", label: "Audit Log", icon: "Shield", path: "AdminAudit" },
      { id: "arch-audit", label: "Arquitetura", icon: "Database", path: "AdminArchitectureAudit" }]
    },
    { group: "Export", items: [
      { id: "export-data", label: "Exportar Dados", icon: "Download", path: "AdminExportData" }]
    }]

  };
  return items[persona] || items.fan;
};

const AppSidebar = ({ persona = "fan", isOfficialArtist = false, collapsed, onToggle, onHoverChange }) => {
  const navGroups = getNavItems(persona, isOfficialArtist);
  const [activeItem, setActiveItem] = React.useState(null);
  const [isHovered, setIsHovered] = React.useState(false);

  // Expand on hover (desktop only)
  const handleMouseEnter = () => {
    setIsHovered(true);
    if (onHoverChange) onHoverChange(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (onHoverChange) onHoverChange(false);
  };

  // Determine if expanded (hover takes priority on desktop)
  const isExpanded = isHovered || !collapsed;

  return (
    <motion.aside
      initial={false}
      animate={{ width: isExpanded ? 260 : 72 }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "fixed left-0 top-0 h-screen z-40",
        "flex flex-col",
        // Glassmorphism background with more color
        "bg-gradient-to-b from-[#0c0c18] via-[#080810] to-[#050508]",
        "backdrop-blur-2xl",
        "border-r border-white/[0.03]",
        // Glow effect on hover
        isHovered && "shadow-[0_0_60px_-10px_rgba(79,70,229,0.3)]",
        "transition-shadow duration-500"
      )}>

      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className={cn(
          "absolute -top-20 -left-20 w-60 h-60 rounded-full",
          "bg-primary/10 blur-[100px]",
          "transition-opacity duration-500",
          isHovered ? "opacity-60" : "opacity-20"
        )} />
        <div className={cn(
          "absolute -bottom-20 -left-10 w-40 h-40 rounded-full",
          "bg-purple-500/10 blur-[80px]",
          "transition-opacity duration-500",
          isHovered ? "opacity-50" : "opacity-10"
        )} />
      </div>

      {/* Background texture */}
      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.5) 1px, transparent 1px)`,
          backgroundSize: '24px 24px'
        }} />


      {/* Logo */}
      <div className="relative h-16 flex items-center px-4">
        <Link to={createPageUrl("Landing")} className="flex items-center gap-3 group">
          <motion.div
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center",
              "bg-gradient-to-br from-primary via-primary to-purple-600",
              "border border-white/10"
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}>

            <Sparkles className="h-5 w-5 text-white" />
          </motion.div>
          <AnimatePresence>
            {isExpanded &&
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
              className="font-bold text-textPrimary text-lg tracking-tight">

                Jestfly
              </motion.span>
            }
          </AnimatePresence>
        </Link>
      </div>

      {/* Navigation - Hidden scrollbar */}
      <nav className="px-3 py-4 opacity-100 relative flex-1 overflow-y-auto scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {navGroups.map((group, idx) =>
        <div key={group.group} className={cn(idx > 0 && "mt-6")}>
            <AnimatePresence>
              {isExpanded &&
            <motion.p
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
              className="text-[10px] uppercase tracking-widest text-primary/50 font-semibold px-3 mb-2">

                  {group.group}
                </motion.p>
            }
            </AnimatePresence>
            <div className="space-y-1">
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
                    isActive ?
                    "text-white bg-gradient-to-r from-primary/20 to-purple-500/10 shadow-[inset_0_0_0_1px_rgba(79,70,229,0.3),0_0_20px_-5px_rgba(79,70,229,0.4)]" :
                    "text-textSecondary hover:text-textPrimary hover:bg-white/[0.04]"
                  )}>

                    {/* Active glow */}
                    {isActive &&
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/5 to-transparent pointer-events-none" />
                  }
                    
                    {/* Active indicator bar */}
                    {isActive &&
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 rounded-full bg-gradient-to-b from-primary to-purple-500 shadow-[0_0_12px_rgba(79,70,229,0.8)]" />

                  }
                    
                    <div className={cn(
                    "relative flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200",
                    isActive ?
                    "bg-primary/20 shadow-[0_0_15px_rgba(79,70,229,0.5)]" :
                    "group-hover:bg-primary/10"
                  )}>
                      <Icon className={cn(
                      "h-[18px] w-[18px] transition-all duration-200",
                      isActive ?
                      "text-primary drop-shadow-[0_0_8px_rgba(79,70,229,0.8)]" :
                      "text-textSecondary group-hover:text-primary"
                    )} />
                    </div>
                    
                    <AnimatePresence>
                      {isExpanded &&
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.15 }}
                      className={cn(
                        "text-sm font-medium overflow-hidden whitespace-nowrap",
                        isActive && "text-white"
                      )}>

                          {item.label}
                        </motion.span>
                    }
                    </AnimatePresence>
                  </Link>);

            })}
            </div>
          </div>
        )}
      </nav>

    </motion.aside>);

};

export default AppSidebar;