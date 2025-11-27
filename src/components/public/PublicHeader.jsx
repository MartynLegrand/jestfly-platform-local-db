import React, { useState } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Menu, X, Store, Users, Calendar, Gift, 
  FileText, Radio, Home, ArrowRight, Palette
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import { cn } from "@/lib/utils";

const navItems = [
  { id: 'home', label: 'Home', path: 'Landing', icon: Home },
  { id: 'store', label: 'Store', path: 'PublicStore', icon: Store },
  { id: 'community', label: 'Community', path: 'PublicCommunity', icon: Users },
  { id: 'airdrop', label: 'Airdrops', path: 'PublicAirdrop', icon: Gift },
  { id: 'bookings', label: 'Bookings', path: 'PublicBookings', icon: Calendar },
  { id: 'labs', label: 'NFT Labs', path: 'PublicLabs', icon: Palette },
  { id: 'presskit', label: 'Press Kit', path: 'PublicPressKit', icon: FileText },
];

const PublicHeader = ({ currentPage }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-borderSubtle">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={createPageUrl("Landing")} className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-semibold text-textPrimary text-lg">
              Jestfly
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <Link
                  key={item.id}
                  to={createPageUrl(item.path)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-textSecondary hover:text-textPrimary hover:bg-surface"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* CTA Buttons */}
          <div className="flex items-center gap-3">
            <JButton variant="ghost" size="sm" className="hidden sm:flex" onClick={() => window.location.href = createPageUrl("Home")}>
              Login
            </JButton>
            <JButton size="sm" onClick={() => window.location.href = createPageUrl("Home")}>
              Join Jestfly
              <ArrowRight className="ml-1 h-4 w-4" />
            </JButton>

            {/* Mobile Menu Toggle */}
            <button
              className="lg:hidden p-2 text-textSecondary hover:text-textPrimary"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-borderSubtle bg-background"
          >
            <nav className="p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <Link
                    key={item.id}
                    to={createPageUrl(item.path)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-all",
                      isActive 
                        ? "bg-primary/10 text-primary" 
                        : "text-textSecondary hover:text-textPrimary hover:bg-surface"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default PublicHeader;