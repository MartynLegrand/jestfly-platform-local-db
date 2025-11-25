import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { X, Download, Smartphone, Share, Plus } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import { cn } from "@/lib/utils";

export default function InstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if already installed
    const standalone = window.matchMedia('(display-mode: standalone)').matches 
      || window.navigator.standalone 
      || document.referrer.includes('android-app://');
    setIsStandalone(standalone);

    // Detect iOS
    const ios = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
    setIsIOS(ios);

    // Check if dismissed recently
    const dismissed = localStorage.getItem('pwa-prompt-dismissed');
    if (dismissed) {
      const dismissedTime = parseInt(dismissed);
      const daysSinceDismissed = (Date.now() - dismissedTime) / (1000 * 60 * 60 * 24);
      if (daysSinceDismissed < 7) return;
    }

    // Listen for beforeinstallprompt
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setTimeout(() => setShowPrompt(true), 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Show iOS prompt after delay
    if (ios && !standalone) {
      setTimeout(() => setShowPrompt(true), 5000);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96"
      >
        <JCard variant="elevated" className="relative overflow-hidden">
          {/* Gradient accent */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-purple-500 to-pink-500" />
          
          <button 
            onClick={handleDismiss}
            className="absolute top-3 right-3 p-1 rounded-full hover:bg-surface text-textSecondary hover:text-textPrimary"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex gap-4 pt-2">
            <div className="p-3 rounded-xl bg-primary/20 h-fit">
              <Smartphone className="w-8 h-8 text-primary" />
            </div>
            
            <div className="flex-1">
              <h3 className="font-semibold text-textPrimary mb-1">
                Install Jestfly App
              </h3>
              <p className="text-sm text-textSecondary mb-4">
                Get the full experience with our app. Fast, reliable, and works offline.
              </p>

              {isIOS ? (
                <div className="space-y-2">
                  <p className="text-xs text-textSecondary">To install on iOS:</p>
                  <div className="flex items-center gap-2 text-sm text-textPrimary">
                    <span className="flex items-center gap-1">
                      1. Tap <Share className="w-4 h-4 text-primary" />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-textPrimary">
                    <span className="flex items-center gap-1">
                      2. Select "Add to Home Screen" <Plus className="w-4 h-4 text-primary" />
                    </span>
                  </div>
                </div>
              ) : (
                <JButton onClick={handleInstall} glow className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Install App
                </JButton>
              )}
            </div>
          </div>
        </JCard>
      </motion.div>
    </AnimatePresence>
  );
}