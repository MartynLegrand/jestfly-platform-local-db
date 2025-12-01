import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Menu, X, Home, Info, FileText, Gift, Store, 
  Users, LayoutDashboard, LogIn, UserPlus 
} from "lucide-react";
import { FloatingDock } from "@/components/ui/FloatingDock";
import JButton from "@/components/ui/JButton";

const SiteHeader = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
      : [{ title: "Sign In", icon: <LogIn className="h-full w-full" />, href: "Landing" }]
    ),
  ];

  return (
    <>
      {/* Floating Dock - Fixed at top center */}
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 100, damping: 20 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50"
      >
        <FloatingDock 
          items={dockItems}
          desktopClassName="shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_60px_-10px_rgba(79,70,229,0.3)]"
        />
      </motion.div>

      {/* Mobile Header - Logo + Menu Button */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={cn(
          "fixed top-0 left-0 right-0 z-40 md:hidden transition-all duration-300",
          isScrolled 
            ? "bg-background/80 backdrop-blur-xl border-b border-borderSubtle" 
            : "bg-transparent"
        )}
      >
        <div className="px-4">
          <nav className="h-14 flex items-center justify-between">
            {/* Logo */}
            <Link to={createPageUrl("Landing")} className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold text-textPrimary">Jestfly</span>
            </Link>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-textSecondary hover:text-textPrimary rounded-lg hover:bg-white/5"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </nav>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-surface/95 backdrop-blur-xl border-t border-borderSubtle overflow-hidden"
            >
              <div className="p-4 flex flex-col gap-2">
                {dockItems.map((item) => (
                  <Link
                    key={item.title}
                    to={createPageUrl(item.href)}
                    className="flex items-center gap-3 px-4 py-3 text-textSecondary hover:text-textPrimary hover:bg-white/5 rounded-xl transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <div className="w-5 h-5">{item.icon}</div>
                    <span className="font-medium">{item.title}</span>
                  </Link>
                ))}
                
                {!isAuthenticated && (
                  <div className="pt-4 mt-2 border-t border-borderSubtle">
                    <JButton className="w-full" glow onClick={handleLogin}>
                      Get Started
                    </JButton>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Desktop - Logo floats top-left */}
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed top-4 left-6 z-50 hidden md:flex items-center gap-3"
      >
        <Link 
          to={createPageUrl("Landing")} 
          className={cn(
            "flex items-center gap-2.5 px-3 py-2 rounded-xl",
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
          <span className="font-semibold text-textPrimary text-sm">Jestfly</span>
        </Link>
      </motion.div>

      {/* Desktop - CTA floats top-right */}
      <motion.div
        initial={{ x: 20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed top-4 right-6 z-50 hidden md:flex items-center gap-2"
      >
        {isAuthenticated ? (
          <Link to={createPageUrl("FanDashboard")}>
            <JButton 
              size="sm"
              className={cn(
                "bg-surface/80 backdrop-blur-xl border border-white/[0.08]",
                "hover:border-primary/40 hover:bg-primary/10",
                "shadow-lg"
              )}
            >
              <LayoutDashboard className="h-4 w-4 mr-1.5" />
              Dashboard
            </JButton>
          </Link>
        ) : (
          <>
            <JButton 
              variant="ghost" 
              size="sm"
              onClick={handleLogin}
              className={cn(
                "bg-surface/80 backdrop-blur-xl border border-white/[0.08]",
                "hover:border-white/20",
                "shadow-lg"
              )}
            >
              Sign in
            </JButton>
            <JButton 
              size="sm"
              glow 
              onClick={handleLogin}
              className="shadow-lg shadow-primary/20"
            >
              Get Started
            </JButton>
          </>
        )}
      </motion.div>
    </>
  );
};

export default SiteHeader;