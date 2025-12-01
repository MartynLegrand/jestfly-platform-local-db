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

// Dark theme colors matching reference
const DOCK_BG = "#0d0d0d";
const ITEM_BG = "#1a1a1a";
const ITEM_BG_HOVER = "#252525";
const ICON_COLOR = "#808080";
const ICON_COLOR_LIGHT = "#b0b0b0";

// Icons matching the reference exactly
const HomeIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
  </svg>
);

const TerminalIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
  </svg>
);

const GridIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <rect x="4" y="4" width="6" height="6" rx="1"/>
    <rect x="14" y="4" width="6" height="6" rx="1"/>
    <rect x="4" y="14" width="6" height="6" rx="1"/>
    <rect x="14" y="14" width="6" height="6" rx="1"/>
  </svg>
);

const SpadeIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 2C12 2 4 10 4 14c0 2.5 2 4.5 4.5 4.5 1.5 0 2.8-.7 3.5-1.8v3.3h-2v2h4v-2h-2v-3.3c.7 1.1 2 1.8 3.5 1.8 2.5 0 4.5-2 4.5-4.5C20 10 12 2 12 2z"/>
  </svg>
);

const LinkIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
    <path d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
  </svg>
);

const XIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
    <path d="M6 18L18 6M6 6l12 12"/>
  </svg>
);

const UserIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
  </svg>
);

// Navigation items - 7 items, center has hat on hover
const navItems = [
  { id: 'home', icon: HomeIcon, href: 'Landing', label: 'Home' },
  { id: 'terminal', icon: TerminalIcon, href: 'PublicStore', label: 'Products' },
  { id: 'grid', icon: GridIcon, href: 'PublicCommunity', label: 'Components' },
  { id: 'center', icon: SpadeIcon, href: null, label: 'Jestfly', isCenter: true },
  { id: 'link', icon: LinkIcon, href: 'PublicAirdrop', label: 'Changelog' },
  { id: 'x', icon: XIcon, href: 'PublicBookings', label: 'Twitter' },
  { id: 'user', icon: UserIcon, href: null, label: 'Login', isLogin: true },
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
  const baseSize = item.isCenter ? 56 : 44;
  const maxSize = item.isCenter ? 80 : 72;
  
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
      className="relative flex items-center justify-center rounded-full cursor-pointer transition-colors"
      initial={false}
    >
      {/* Background circle with subtle gradient/reflection */}
      <div 
        className="absolute inset-0 rounded-full"
        style={{
          background: item.isCenter 
            ? `radial-gradient(ellipse at 30% 20%, ${ITEM_BG_HOVER} 0%, ${ITEM_BG} 50%, #121212 100%)`
            : `radial-gradient(ellipse at 30% 20%, ${ITEM_BG_HOVER} 0%, ${ITEM_BG} 70%)`,
          boxShadow: item.isCenter 
            ? 'inset 0 2px 4px rgba(255,255,255,0.05), inset 0 -2px 4px rgba(0,0,0,0.3)'
            : 'inset 0 1px 2px rgba(255,255,255,0.03), inset 0 -1px 2px rgba(0,0,0,0.2)',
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
      
      {/* Tooltip - only when not center and not on hover state showing hat */}
      <AnimatePresence>
        {isHovered && !item.isCenter && (
          <motion.div
            initial={{ opacity: 0, y: 8, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 4, x: "-50%" }}
            className="absolute -top-8 left-1/2 px-2 py-1 rounded text-[10px] whitespace-nowrap z-50"
            style={{
              backgroundColor: ITEM_BG,
              color: ICON_COLOR,
              border: `1px solid ${ITEM_BG_HOVER}`,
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
      {/* Hat Logo - appears on center hover, connected to center ball */}
      <AnimatePresence>
        {isCenterHovered && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="pointer-events-none z-20 mb-[-24px]"
          >
            <img 
              src={HAT_LOGO_URL} 
              alt="Jestfly"
              className="h-[100px] w-auto object-contain"
              style={{
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock Bar */}
      <motion.div
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="flex items-end gap-3 px-4 py-3 rounded-2xl"
        style={{
          backgroundColor: DOCK_BG,
          boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.02)',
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

      {/* Text Logo - appears on center hover, below dock */}
      <AnimatePresence>
        {isCenterHovered && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 25, delay: 0.02 }}
            className="pointer-events-none z-20 mt-3"
          >
            <img 
              src={TEXT_LOGO_URL} 
              alt="JESTFLY"
              className="h-6 w-auto object-contain"
              style={{
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Static small logo when not hovering center */}
      <AnimatePresence>
        {!isCenterHovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-2"
          >
            <span 
              className="text-[10px] font-medium tracking-wider"
              style={{ color: ICON_COLOR }}
            >
              JESTFLY
            </span>
          </motion.div>
        )}
      </AnimatePresence>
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
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-12 w-12 items-center justify-center rounded-full"
        style={{
          background: `radial-gradient(ellipse at 30% 20%, ${ITEM_BG_HOVER} 0%, ${ITEM_BG} 70%)`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
        }}
      >
        <img
          src={HAT_LOGO_URL}
          alt="Menu"
          className="h-10 w-10 object-contain"
        />
      </button>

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
                    <button
                      onClick={() => { handleLogin(); setIsOpen(false); }}
                      className="flex h-10 w-10 items-center justify-center rounded-full"
                      style={{
                        background: `radial-gradient(ellipse at 30% 20%, ${ITEM_BG_HOVER} 0%, ${ITEM_BG} 70%)`,
                      }}
                    >
                      <Icon className="h-4 w-4" style={{ color: ICON_COLOR }} />
                    </button>
                  ) : (
                    <Link
                      to={createPageUrl(item.href)}
                      onClick={() => setIsOpen(false)}
                      className="flex h-10 w-10 items-center justify-center rounded-full"
                      style={{
                        background: `radial-gradient(ellipse at 30% 20%, ${ITEM_BG_HOVER} 0%, ${ITEM_BG} 70%)`,
                      }}
                    >
                      <Icon className="h-4 w-4" style={{ color: ICON_COLOR }} />
                    </Link>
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