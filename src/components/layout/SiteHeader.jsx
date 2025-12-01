import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Sparkles, Home, Info, FileText, Gift, Store, 
  Users, LayoutDashboard, LogIn 
} from "lucide-react";
import { FloatingDock } from "@/components/ui/FloatingDock";

const SiteHeader = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const auth = await base44.auth.isAuthenticated();
      setIsAuthenticated(auth);
    };
    checkAuth();
  }, []);

  const handleLogin = () => {
    base44.auth.redirectToLogin();
  };

  // Dock items for navigation
  const dockItems = [
    { title: "Home", icon: <Home className="h-full w-full" />, href: "Landing" },
    { title: "Store", icon: <Store className="h-full w-full" />, href: "PublicStore" },
    { title: "Community", icon: <Users className="h-full w-full" />, href: "PublicCommunity" },
    { title: "Airdrops", icon: <Gift className="h-full w-full" />, href: "PublicAirdrop" },
    { title: "About", icon: <Info className="h-full w-full" />, href: "About" },
    { title: "Press Kit", icon: <FileText className="h-full w-full" />, href: "PressKit" },
    ...(isAuthenticated 
      ? [{ title: "Dashboard", icon: <LayoutDashboard className="h-full w-full" />, href: "FanDashboard" }]
      : [{ title: "Sign In", icon: <LogIn className="h-full w-full" />, href: "Landing", onClick: handleLogin }]
    ),
  ];

  return (
    <>
      {/* Floating Dock - Fixed at top center (both desktop and mobile) */}
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 100, damping: 20 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50"
      >
        <FloatingDock 
          items={dockItems}
          desktopClassName="shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_60px_-10px_rgba(79,70,229,0.3)]"
          mobileClassName="shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
        />
      </motion.div>

      {/* Desktop - Logo floats top-left */}
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed top-4 left-4 md:left-6 z-50"
      >
        <Link 
          to={createPageUrl("Landing")} 
          className={cn(
            "flex items-center gap-2 md:gap-2.5 px-2.5 md:px-3 py-2 rounded-xl",
            "bg-surface/80 backdrop-blur-xl",
            "border border-white/[0.08]",
            "hover:border-primary/40 hover:bg-primary/5",
            "transition-all duration-300",
            "shadow-lg"
          )}
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="font-semibold text-textPrimary text-sm hidden md:block">Jestfly</span>
        </Link>
      </motion.div>
    </>
  );
};

export default SiteHeader;