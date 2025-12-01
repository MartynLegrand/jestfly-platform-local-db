import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Home, Info, FileText, Gift, Store, 
  Users, LayoutDashboard, LogIn 
} from "lucide-react";
import { FloatingDock } from "@/components/ui/FloatingDock";

// Asset URLs
const HAT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/08c42110a_CARTOLAEFEITOS.png";
const TEXT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/0018d42ed_NOMEEFEITO1.png";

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
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
      {/* Centered Navigation Container */}
      <div className="flex flex-col items-center pt-2 md:pt-3">
        {/* Hat Logo - Centered above dock */}
        <motion.div
          initial={{ y: -50, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 100, damping: 15 }}
          className="pointer-events-auto mb-[-20px] md:mb-[-28px] z-10"
        >
          <Link to={createPageUrl("Landing")}>
            <img 
              src={HAT_LOGO_URL} 
              alt="Jestfly"
              className="h-16 md:h-24 w-auto object-contain drop-shadow-[0_0_30px_rgba(79,70,229,0.5)] hover:drop-shadow-[0_0_40px_rgba(124,58,237,0.7)] transition-all duration-300 hover:scale-105"
            />
          </Link>
        </motion.div>

        {/* Floating Dock */}
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 100, damping: 20 }}
          className="pointer-events-auto"
        >
          <FloatingDock 
            items={dockItems}
            desktopClassName="shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_60px_-10px_rgba(79,70,229,0.3)]"
            mobileClassName="shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
          />
        </motion.div>

        {/* Text Logo - Below dock */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, type: "spring", stiffness: 100, damping: 20 }}
          className="pointer-events-auto mt-[-8px] md:mt-[-12px]"
        >
          <Link to={createPageUrl("Landing")}>
            <img 
              src={TEXT_LOGO_URL} 
              alt="JESTFLY"
              className="h-6 md:h-10 w-auto object-contain drop-shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:drop-shadow-[0_0_30px_rgba(124,58,237,0.6)] transition-all duration-300"
            />
          </Link>
        </motion.div>
      </div>
    </div>
  );
};

export default SiteHeader;