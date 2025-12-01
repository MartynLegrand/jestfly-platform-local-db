import React, { useState, useEffect, useRef } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { 
  Home, Store, Users, Gift, Spade, X
} from "lucide-react";

// Asset URLs
const HAT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/08c42110a_CARTOLAEFEITOS.png";
const TEXT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/692564fe3766723caac2c812/0018d42ed_NOMEEFEITO1.png";

// Navigation items - center item is special (login/spade)
const navItems = [
  { id: 'home', icon: Home, href: 'Landing', label: 'Home' },
  { id: 'store', icon: Store, href: 'PublicStore', label: 'Store' },
  { id: 'community', icon: Users, href: 'PublicCommunity', label: 'Community' },
  { id: 'center', icon: Spade, href: null, label: 'Jestfly', isCenter: true },
  { id: 'airdrop', icon: Gift, href: 'PublicAirdrop', label: 'Airdrops' },
  { id: 'bookings', icon: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-full h-full"><path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"/></svg>, href: 'PublicBookings', label: 'Bookings' },
  { id: 'user', icon: () => <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>, href: null, label: 'Login', isLogin: true },
];

// Desktop Dock Item with magnification
const DockItem = ({ item, mouseX, onCenterHover, isCenterHovered }) => {
  const ref = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  
  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const widthSync = useTransform(distance, [-150, 0, 150], [48, 72, 48]);
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 150, damping: 12 });

  const handleClick = () => {
    if (item.isLogin) {
      base44.auth.redirectToLogin();
    }
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (item.isCenter) onCenterHover?.(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (item.isCenter) onCenterHover?.(false);
  };

  const Icon = item.icon;
  const content = (
    <motion.div
      ref={ref}
      style={{ width, height: width }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={cn(
        "relative flex items-center justify-center rounded-full cursor-pointer transition-colors duration-200",
        item.isCenter 
          ? "bg-[#1a1a24] border-2 border-[#2a2a3a]" 
          : "bg-[#1a1a24]/80 hover:bg-[#252532]"
      )}
    >
      <Icon className={cn(
        "transition-all duration-200",
        item.isCenter ? "w-[45%] h-[45%] text-gray-300" : "w-[40%] h-[40%] text-gray-400"
      )} />
      
      {/* Tooltip */}
      <AnimatePresence>
        {isHovered && !item.isCenter && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-[#1a1a24] border border-[#2a2a3a] rounded text-xs text-gray-300 whitespace-nowrap"
          >
            {item.label}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );

  if (item.href && !item.isLogin) {
    return <Link to={createPageUrl(item.href)}>{content}</Link>;
  }
  return content;
};

// Desktop Dock
const DesktopDock = () => {
  const mouseX = useMotionValue(Infinity);
  const [isCenterHovered, setIsCenterHovered] = useState(false);

  return (
    <div className="hidden md:block">
      {/* Hat Logo - appears on center hover */}
      <AnimatePresence>
        {isCenterHovered && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="absolute left-1/2 -translate-x-1/2 -top-20 z-20 pointer-events-none"
          >
            <img 
              src={HAT_LOGO_URL} 
              alt="Jestfly"
              className="h-24 w-auto object-contain drop-shadow-[0_0_40px_rgba(99,102,241,0.6)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Text Logo - appears on center hover */}
      <AnimatePresence>
        {isCenterHovered && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.05 }}
            className="absolute left-1/2 -translate-x-1/2 -bottom-10 z-20 pointer-events-none"
          >
            <img 
              src={TEXT_LOGO_URL} 
              alt="JESTFLY"
              className="h-8 w-auto object-contain drop-shadow-[0_0_25px_rgba(99,102,241,0.5)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock Bar */}
      <motion.div
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#0d0d12]/90 backdrop-blur-xl border border-[#1f1f2a]"
        style={{
          boxShadow: '0 8px 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.03)',
        }}
      >
        {navItems.map((item) => (
          <DockItem 
            key={item.id} 
            item={item} 
            mouseX={mouseX}
            onCenterHover={setIsCenterHovered}
            isCenterHovered={isCenterHovered}
          />
        ))}
      </motion.div>
    </div>
  );
};

// Mobile Dock
const MobileDock = () => {
  const [isOpen, setIsOpen] = useState(false);

  const handleLogin = () => {
    base44.auth.redirectToLogin();
  };

  return (
    <div className="md:hidden">
      {/* Center button with hat */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-14 h-14 rounded-full bg-[#0d0d12]/95 backdrop-blur-xl border border-[#1f1f2a] flex items-center justify-center"
        style={{
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}
        whileTap={{ scale: 0.95 }}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
            >
              <X className="w-6 h-6 text-gray-300" />
            </motion.div>
          ) : (
            <motion.img
              key="hat"
              src={HAT_LOGO_URL}
              alt="Menu"
              className="w-10 h-10 object-contain drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
            />
          )}
        </AnimatePresence>
      </motion.button>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Menu Panel */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-24 left-4 right-4 z-50 bg-[#0d0d12]/95 backdrop-blur-xl rounded-2xl border border-[#1f1f2a] p-4 overflow-hidden"
              style={{
                boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
              }}
            >
              {/* Logo at top */}
              <div className="flex justify-center mb-4">
                <img 
                  src={TEXT_LOGO_URL} 
                  alt="JESTFLY"
                  className="h-8 object-contain drop-shadow-[0_0_20px_rgba(99,102,241,0.4)]"
                />
              </div>

              {/* Nav Items Grid */}
              <div className="grid grid-cols-4 gap-3">
                {navItems.filter(item => !item.isCenter).map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      {item.isLogin ? (
                        <button
                          onClick={() => { handleLogin(); setIsOpen(false); }}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#1a1a24] hover:bg-[#252532] transition-colors w-full"
                        >
                          <div className="w-10 h-10 rounded-full bg-[#252532] flex items-center justify-center">
                            <Icon className="w-5 h-5 text-gray-400" />
                          </div>
                          <span className="text-xs text-gray-400">{item.label}</span>
                        </button>
                      ) : (
                        <Link
                          to={createPageUrl(item.href)}
                          onClick={() => setIsOpen(false)}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#1a1a24] hover:bg-[#252532] transition-colors"
                        >
                          <div className="w-10 h-10 rounded-full bg-[#252532] flex items-center justify-center">
                            <Icon className="w-5 h-5 text-gray-400" />
                          </div>
                          <span className="text-xs text-gray-400">{item.label}</span>
                        </Link>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

const SiteHeader = () => {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
      <DesktopDock />
      <MobileDock />
    </div>
  );
};

export default SiteHeader;