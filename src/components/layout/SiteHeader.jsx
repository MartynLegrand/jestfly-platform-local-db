import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Sparkles, Menu, X } from "lucide-react";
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

  const navLinks = [
    { label: "Product", path: "Landing" },
    { label: "Changelog", path: "Changelog" },
    { label: "About", path: "About" },
    { label: "Press Kit", path: "PressKit" },
  ];

  const handleLogin = () => {
    base44.auth.redirectToLogin();
  };

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled 
          ? "bg-background/80 backdrop-blur-xl border-b border-borderSubtle" 
          : "bg-transparent"
      )}
    >
      <div className="max-w-6xl mx-auto px-6">
        <nav className="h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to={createPageUrl("Landing")} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold text-textPrimary text-lg">Jestfly</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={createPageUrl(link.path)}
                className="text-sm text-textSecondary hover:text-textPrimary transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={createPageUrl("FanDashboard")}>
                <JButton>Dashboard</JButton>
              </Link>
            ) : (
              <>
                <JButton variant="ghost" onClick={handleLogin}>
                  Sign in
                </JButton>
                <JButton glow onClick={handleLogin}>
                  Get Started
                </JButton>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-textSecondary hover:text-textPrimary"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden py-4 border-t border-borderSubtle"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={createPageUrl(link.path)}
                  className="px-4 py-2 text-textSecondary hover:text-textPrimary hover:bg-surface rounded-lg transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-4 mt-2 border-t border-borderSubtle px-4">
                {isAuthenticated ? (
                  <Link to={createPageUrl("FanDashboard")} onClick={() => setMobileMenuOpen(false)}>
                    <JButton className="w-full">Dashboard</JButton>
                  </Link>
                ) : (
                  <JButton className="w-full" glow onClick={handleLogin}>
                    Get Started
                  </JButton>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.header>
  );
};

export default SiteHeader;