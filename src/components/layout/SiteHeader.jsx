import React, { useState, useEffect, useRef } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ChevronUp } from "lucide-react";

// Asset URLs - cartola com asas conectada ao dock
const HAT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/08c42110a_CARTOLAEFEITOS.png";
const TEXT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/0018d42ed_NOMEEFEITO1.png";

// Dark glass theme colors
const DOCK_BG = "rgba(8,8,12,0.85)";
const ITEM_BG = "rgba(25,25,35,0.9)";
const ICON_COLOR = "#707080";
const ICON_COLOR_LIGHT = "#a0a0b0";

// Gradient glow colors (matching logo purple/blue tones)
const GLOW_PRIMARY = "rgba(139, 92, 246, 0.5)"; // Purple
const GLOW_SECONDARY = "rgba(59, 130, 246, 0.4)"; // Blue
const GLOW_ACCENT = "rgba(168, 85, 247, 0.35)"; // Violet

// Icons - Home
const HomeIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
  </svg>
);

// Store
const StoreIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
  </svg>
);

// Community
const CommunityIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
  </svg>
);

// Spade center
const SpadeIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 2C12 2 4 10 4 14c0 2.5 2 4.5 4.5 4.5 1.5 0 2.8-.7 3.5-1.8v3.3h-2v2h4v-2h-2v-3.3c.7 1.1 2 1.8 3.5 1.8 2.5 0 4.5-2 4.5-4.5C20 10 12 2 12 2z"/>
  </svg>
);

// Airdrop/Gift
const GiftIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>
  </svg>
);

// Live
const LiveIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
  </svg>
);

// Radio
const RadioIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M4.75 8.75C4.75 7.64543 5.64543 6.75 6.75 6.75H17.25C18.3546 6.75 19.25 7.64543 19.25 8.75V17.25C19.25 18.3546 18.3546 19.25 17.25 19.25H6.75C5.64543 19.25 4.75 18.3546 4.75 17.25V8.75Z"/>
    <path d="M8 13C8 11.8954 8.89543 11 10 11C11.1046 11 12 11.8954 12 13C12 14.1046 11.1046 15 10 15C8.89543 15 8 14.1046 8 13Z"/>
    <path d="M15 12H16.5M15 15H16.5"/>
    <path d="M7 6.75L16 4"/>
  </svg>
);

// User/Login
const UserIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
  </svg>
);

// Labs/NFT Gallery
const LabsIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714a2.25 2.25 0 00.659 1.591L19 14.5m-4.75-11.396c.251.023.501.05.75.082M19 14.5l-2.47 2.47a.75.75 0 01-.53.22H8a.75.75 0 01-.53-.22L5 14.5m14 0a2.25 2.25 0 00-.659-1.591L14.25 8.818m-4.5 0L5.659 12.91A2.25 2.25 0 005 14.5"/>
    <path d="M12 17.5v3"/>
  </svg>
);

// Navigation items - public pages only + login (center item is in the middle)
const navItems = [
  { id: 'home', icon: HomeIcon, href: 'Landing', label: 'Home' },
  { id: 'store', icon: StoreIcon, href: 'PublicStore', label: 'Store' },
  { id: 'community', icon: CommunityIcon, href: 'PublicCommunity', label: 'Community' },
  { id: 'labs', icon: LabsIcon, href: 'PublicLabs', label: 'Labs' },
  { id: 'center', icon: SpadeIcon, href: null, label: 'Jestfly', isCenter: true },
  { id: 'airdrop', icon: GiftIcon, href: 'PublicAirdrop', label: 'Airdrops' },
  { id: 'live', icon: LiveIcon, href: 'PublicLive', label: 'Live' },
  { id: 'radio', icon: RadioIcon, href: 'PublicRadio', label: 'Radio' },
  { id: 'login', icon: UserIcon, href: null, label: 'Login', isLogin: true },
];

// Desktop Dock Item with magnification
const DockItem = ({ item, mouseX, onCenterHover, isCenterHovered }) => {
  const ref = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  
  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  // Magnification - center item is bigger
  const baseSize = item.isCenter ? 52 : 42;
  const maxSize = item.isCenter ? 72 : 64;
  
  const widthSync = useTransform(distance, [-150, 0, 150], [baseSize, maxSize, baseSize]);
  const heightSync = useTransform(distance, [-150, 0, 150], [baseSize, maxSize, baseSize]);
  
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 150, damping: 12 });
  const height = useSpring(heightSync, { mass: 0.1, stiffness: 150, damping: 12 });

  const iconSizeSync = useTransform(distance, [-150, 0, 150], [baseSize * 0.45, maxSize * 0.45, baseSize * 0.45]);
  const iconSize = useSpring(iconSizeSync, { mass: 0.1, stiffness: 150, damping: 12 });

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
      style={{ width, height }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className="relative flex items-center justify-center rounded-full cursor-pointer"
      initial={false}
    >
      {/* Glow border gradient */}
      <div 
        className="absolute -inset-[1px] rounded-full opacity-60"
        style={{
          background: `linear-gradient(135deg, ${GLOW_PRIMARY}, ${GLOW_SECONDARY}, ${GLOW_ACCENT})`,
          filter: item.isCenter ? 'blur(3px)' : 'blur(2px)',
        }}
      />
      
      {/* Glass background with soft light reflection */}
      <div 
        className="absolute inset-0 rounded-full backdrop-blur-sm"
        style={{
          background: item.isCenter 
            ? `radial-gradient(ellipse 100% 60% at 50% 25%, rgba(139,92,246,0.08) 0%, rgba(30,30,40,0.95) 70%)`
            : `radial-gradient(ellipse 100% 60% at 50% 25%, rgba(139,92,246,0.05) 0%, rgba(25,25,35,0.95) 70%)`,
          boxShadow: `
            inset 0 1px 1px rgba(255,255,255,0.08),
            inset 0 -1px 2px rgba(0,0,0,0.3),
            0 0 20px rgba(139,92,246,0.15),
            0 2px 8px rgba(0,0,0,0.3)
          `,
        }}
      />
      
      {/* Icon */}
      <motion.div
        style={{ width: iconSize, height: iconSize }}
        className="flex items-center justify-center relative z-10"
      >
        <Icon 
          className="w-full h-full" 
          style={{ color: item.isCenter ? ICON_COLOR_LIGHT : ICON_COLOR }}
        />
      </motion.div>
      
      {/* Tooltip */}
      <AnimatePresence>
        {isHovered && !item.isCenter && (
          <motion.div
            initial={{ opacity: 0, y: 8, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 4, x: "-50%" }}
            className="absolute -top-9 left-1/2 px-2 py-1 rounded-md text-[10px] whitespace-nowrap z-50 backdrop-blur-md"
            style={{
              background: 'rgba(20,20,30,0.9)',
              color: '#a0a0b0',
              border: '1px solid rgba(60,60,80,0.3)',
            }}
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
const DesktopDock = ({ isVisible }) => {
  const mouseX = useMotionValue(Infinity);
  const [isCenterHovered, setIsCenterHovered] = useState(false);

  return (
    <motion.div 
      className="hidden md:flex flex-col items-center"
      initial={{ y: -100, opacity: 0 }}
      animate={{ 
        y: isVisible ? 0 : -100, 
        opacity: isVisible ? 1 : 0 
      }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
    >
      {/* Hat Logo - 3x bigger with bounce, on top of center ball */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.7 }}
        animate={{ 
          opacity: isCenterHovered ? 1 : 0,
          y: isCenterHovered ? 0 : 40,
          scale: isCenterHovered ? 1 : 0.7,
        }}
        transition={{ 
          type: "spring", 
          stiffness: 350, 
          damping: 18,
          mass: 0.6,
        }}
        className="pointer-events-none z-20"
        style={{ marginBottom: -38 }}
      >
        <img 
          src={HAT_LOGO_URL} 
          alt="Jestfly"
          className="h-[180px] w-auto object-contain"
        />
      </motion.div>

      {/* Dock Bar - glass effect with gradient glow border */}
      <div className="relative">
        {/* Outer glow */}
        <div 
          className="absolute -inset-[2px] rounded-[18px] opacity-50"
          style={{
            background: `linear-gradient(135deg, ${GLOW_PRIMARY}, transparent 40%, ${GLOW_SECONDARY}, transparent 70%, ${GLOW_ACCENT})`,
            filter: 'blur(4px)',
          }}
        />
        {/* Gradient border */}
        <div 
          className="absolute -inset-[1px] rounded-[17px]"
          style={{
            background: `linear-gradient(135deg, ${GLOW_PRIMARY}, rgba(59,130,246,0.3), ${GLOW_ACCENT})`,
            opacity: 0.6,
          }}
        />
        <motion.div
          onMouseMove={(e) => mouseX.set(e.pageX)}
          onMouseLeave={() => mouseX.set(Infinity)}
          className="relative flex items-end gap-3 px-4 py-3 rounded-2xl backdrop-blur-xl"
          style={{
            background: DOCK_BG,
            boxShadow: `
              inset 0 1px 1px rgba(255,255,255,0.08),
              inset 0 -1px 2px rgba(0,0,0,0.3),
              0 0 30px rgba(139,92,246,0.12),
              0 8px 32px rgba(0,0,0,0.5)
            `,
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

      {/* Text Logo JESTFLY - 2x bigger with bounce from below */}
      <motion.div
        initial={{ opacity: 0, y: -15, scale: 0.8 }}
        animate={{ 
          opacity: isCenterHovered ? 1 : 0,
          y: isCenterHovered ? 0 : -15,
          scale: isCenterHovered ? 1 : 0.8,
        }}
        transition={{ 
          type: "spring", 
          stiffness: 350, 
          damping: 18,
          mass: 0.6,
          delay: 0.03,
        }}
        className="mt-2 pointer-events-none"
      >
        <img 
          src={TEXT_LOGO_URL} 
          alt="JESTFLY"
          className="h-12 w-auto object-contain"
        />
      </motion.div>
    </motion.div>
  );
};

// Mobile Dock
const MobileDock = ({ isVisible }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleLogin = () => {
    base44.auth.redirectToLogin();
  };

  return (
    <motion.div 
      className="md:hidden relative flex flex-col items-center"
      initial={{ y: -100, opacity: 0 }}
      animate={{ 
        y: isVisible ? 0 : -100, 
        opacity: isVisible ? 1 : 0 
      }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
    >
      {/* Center button with hat */}
      <div className="relative">
        {/* Glow border */}
        <div 
          className="absolute -inset-[1px] rounded-full opacity-60"
          style={{
            background: `linear-gradient(135deg, ${GLOW_PRIMARY}, ${GLOW_SECONDARY}, ${GLOW_ACCENT})`,
            filter: 'blur(2px)',
          }}
        />
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative flex h-12 w-12 items-center justify-center rounded-full backdrop-blur-sm"
          style={{
            background: `radial-gradient(ellipse 100% 60% at 50% 25%, rgba(139,92,246,0.08) 0%, rgba(25,25,35,0.95) 70%)`,
            boxShadow: `
              inset 0 1px 1px rgba(255,255,255,0.08),
              inset 0 -1px 2px rgba(0,0,0,0.3),
              0 0 20px rgba(139,92,246,0.15),
              0 4px 16px rgba(0,0,0,0.4)
            `,
          }}
        >
          <img
            src={HAT_LOGO_URL}
            alt="Menu"
            className="h-10 w-10 object-contain"
          />
        </button>
      </div>

      {/* Mobile Menu - items expand upward */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            layoutId="nav"
            className="absolute inset-x-0 bottom-full mb-2 flex flex-col gap-2 items-center"
          >
            {navItems.filter(item => !item.isCenter).map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10, transition: { delay: idx * 0.05 } }}
                  transition={{ delay: (navItems.length - 1 - idx) * 0.05 }}
                >
                  {item.isLogin ? (
                    <div className="relative">
                      <div 
                        className="absolute -inset-[1px] rounded-full opacity-50"
                        style={{
                          background: `linear-gradient(135deg, ${GLOW_PRIMARY}, ${GLOW_SECONDARY})`,
                          filter: 'blur(2px)',
                        }}
                      />
                      <button
                        onClick={() => { handleLogin(); setIsOpen(false); }}
                        className="relative flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm"
                        style={{
                          background: `radial-gradient(ellipse 100% 60% at 50% 25%, rgba(139,92,246,0.05) 0%, rgba(25,25,35,0.95) 70%)`,
                          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08), 0 0 15px rgba(139,92,246,0.12), 0 2px 8px rgba(0,0,0,0.3)',
                        }}
                      >
                        <Icon className="h-4 w-4" style={{ color: ICON_COLOR }} />
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <div 
                        className="absolute -inset-[1px] rounded-full opacity-50"
                        style={{
                          background: `linear-gradient(135deg, ${GLOW_PRIMARY}, ${GLOW_SECONDARY})`,
                          filter: 'blur(2px)',
                        }}
                      />
                      <Link
                        to={createPageUrl(item.href)}
                        onClick={() => setIsOpen(false)}
                        className="relative flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm"
                        style={{
                          background: `radial-gradient(ellipse 100% 60% at 50% 25%, rgba(139,92,246,0.05) 0%, rgba(25,25,35,0.95) 70%)`,
                          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08), 0 0 15px rgba(139,92,246,0.12), 0 2px 8px rgba(0,0,0,0.3)',
                        }}
                      >
                        <Icon className="h-4 w-4" style={{ color: ICON_COLOR }} />
                      </Link>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Back to top button - subtle
const BackToTopButton = ({ show }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.5, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          whileHover={{ opacity: 1 }}
          onClick={scrollToTop}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-8 h-8 rounded-full flex items-center justify-center transition-opacity"
          style={{
            backgroundColor: DOCK_BG,
            border: `1px solid ${ITEM_BG}`,
          }}
          whileTap={{ scale: 0.95 }}
        >
          <ChevronUp className="w-4 h-4" style={{ color: ICON_COLOR }} />
        </motion.button>
      )}
    </AnimatePresence>
  );
};

const SiteHeader = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY < 50) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current + 5) {
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY.current - 5) {
        setIsVisible(true);
      }
      
      setShowBackToTop(currentScrollY > 400);
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50">
        <DesktopDock isVisible={isVisible} />
        <MobileDock isVisible={isVisible} />
      </div>
      <BackToTopButton show={showBackToTop} />
    </>
  );
};

export default SiteHeader;