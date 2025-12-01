import React, { useState, useEffect, useRef } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { 
  Home, Store, Users, Gift, ChevronUp, X
} from "lucide-react";

// Asset URLs
const HAT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/08c42110a_CARTOLAEFEITOS.png";
const TEXT_LOGO_URL = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692564fe3766723caac2c812/0018d42ed_NOMEEFEITO1.png";

// Spade icon component
const SpadeIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 2C12 2 4 10 4 14c0 2.5 2 4.5 4.5 4.5 1.5 0 2.8-.7 3.5-1.8v3.3h-2v2h4v-2h-2v-3.3c.7 1.1 2 1.8 3.5 1.8 2.5 0 4.5-2 4.5-4.5C20 10 12 2 12 2z"/>
  </svg>
);

// Calendar icon
const CalendarIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
    <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"/>
  </svg>
);

// User icon
const UserIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
  </svg>
);

// Grid/Menu icon
const GridIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <rect x="3" y="3" width="7" height="7" rx="1"/>
    <rect x="14" y="3" width="7" height="7" rx="1"/>
    <rect x="3" y="14" width="7" height="7" rx="1"/>
    <rect x="14" y="14" width="7" height="7" rx="1"/>
  </svg>
);

// Share icon
const ShareIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
    <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/>
  </svg>
);

// Navigation items - center item is special (spade with hat/logo)
const navItems = [
  { id: 'home', icon: Home, href: 'Landing', label: 'Home' },
  { id: 'share', icon: ShareIcon, href: 'PublicCommunity', label: 'Share' },
  { id: 'grid', icon: GridIcon, href: 'PublicStore', label: 'Products' },
  { id: 'center', icon: SpadeIcon, href: null, label: 'Jestfly', isCenter: true },
  { id: 'airdrop', icon: Gift, href: 'PublicAirdrop', label: 'Airdrops' },
  { id: 'bookings', icon: CalendarIcon, href: 'PublicBookings', label: 'Bookings' },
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

  // Center item grows more on hover
  const baseSize = item.isCenter ? 52 : 48;
  const maxSize = item.isCenter ? 80 : 72;
  
  const widthSync = useTransform(distance, [-150, 0, 150], [baseSize, maxSize, baseSize]);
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
        "relative flex items-center justify-center rounded-full cursor-pointer transition-all duration-200",
        item.isCenter 
          ? "bg-[#1a1a28]" 
          : "bg-[#1a1a28]/90 hover:bg-[#252535]"
      )}
    >
      {/* Center item: spade normally, empty circle on hover (hat appears above) */}
      {item.isCenter ? (
        <AnimatePresence mode="wait">
          {isCenterHovered ? (
            <motion.div
              key="empty"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="w-full h-full rounded-full bg-[#12121a] flex items-center justify-center"
            />
          ) : (
            <motion.div
              key="spade"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
            >
              <SpadeIcon className="w-[50%] h-[50%] text-gray-300" />
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        <Icon className="w-[42%] h-[42%] text-gray-400" />
      )}
      
      {/* Tooltip for non-center items */}
      <AnimatePresence>
        {isHovered && !item.isCenter && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-[#1a1a28] border border-[#2a2a3a] rounded text-[10px] text-gray-400 whitespace-nowrap z-50"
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
            initial={{ opacity: 0, y: 20, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.7 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="pointer-events-none mb-[-18px] z-20"
          >
            <img 
              src={HAT_LOGO_URL} 
              alt="Jestfly"
              className="h-[72px] w-auto object-contain drop-shadow-[0_0_25px_rgba(99,102,241,0.5)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock Bar */}
      <motion.div
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="relative flex items-end gap-2 px-3 py-2.5 rounded-2xl bg-[#0c0c14]/95 backdrop-blur-xl border border-[#1a1a28]"
        style={{
          boxShadow: '0 8px 40px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.03)',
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
            initial={{ opacity: 0, y: -10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 25, delay: 0.02 }}
            className="pointer-events-none mt-[-6px] z-20"
          >
            <img 
              src={TEXT_LOGO_URL} 
              alt="JESTFLY"
              className="h-5 w-auto object-contain drop-shadow-[0_0_15px_rgba(99,102,241,0.4)]"
            />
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
      className="md:hidden flex flex-col items-center"
      initial={{ y: -100, opacity: 0 }}
      animate={{ 
        y: isVisible ? 0 : -100, 
        opacity: isVisible ? 1 : 0 
      }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
    >
      {/* Center button with hat */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-14 h-14 rounded-full bg-[#0c0c14]/95 backdrop-blur-xl border border-[#1a1a28] flex items-center justify-center overflow-hidden"
        style={{
          boxShadow: '0 8px 32px rgba(0,0,0,0.7)',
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
              <X className="w-5 h-5 text-gray-400" />
            </motion.div>
          ) : (
            <motion.img
              key="hat"
              src={HAT_LOGO_URL}
              alt="Menu"
              className="w-11 h-11 object-contain drop-shadow-[0_0_10px_rgba(99,102,241,0.4)]"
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
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Menu Panel */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-24 left-4 right-4 z-50 bg-[#0c0c14]/98 backdrop-blur-xl rounded-2xl border border-[#1a1a28] p-5 overflow-hidden"
              style={{
                boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
              }}
            >
              {/* Logo at top */}
              <div className="flex flex-col items-center mb-6">
                <img 
                  src={HAT_LOGO_URL} 
                  alt="Jestfly"
                  className="h-16 object-contain drop-shadow-[0_0_20px_rgba(99,102,241,0.4)] mb-2"
                />
                <img 
                  src={TEXT_LOGO_URL} 
                  alt="JESTFLY"
                  className="h-6 object-contain drop-shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                />
              </div>

              {/* Nav Items Grid */}
              <div className="grid grid-cols-3 gap-3">
                {navItems.filter(item => !item.isCenter).map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04 }}
                    >
                      {item.isLogin ? (
                        <button
                          onClick={() => { handleLogin(); setIsOpen(false); }}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#14141e] hover:bg-[#1a1a28] transition-colors w-full"
                        >
                          <div className="w-11 h-11 rounded-full bg-[#1a1a28] flex items-center justify-center">
                            <Icon className="w-5 h-5 text-gray-400" />
                          </div>
                          <span className="text-[10px] text-gray-500">{item.label}</span>
                        </button>
                      ) : (
                        <Link
                          to={createPageUrl(item.href)}
                          onClick={() => setIsOpen(false)}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#14141e] hover:bg-[#1a1a28] transition-colors"
                        >
                          <div className="w-11 h-11 rounded-full bg-[#1a1a28] flex items-center justify-center">
                            <Icon className="w-5 h-5 text-gray-400" />
                          </div>
                          <span className="text-[10px] text-gray-500">{item.label}</span>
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
    </motion.div>
  );
};

// Back to top button - subtle centered
const BackToTopButton = ({ show }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 0.6, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.8 }}
          whileHover={{ opacity: 1, scale: 1.1 }}
          onClick={scrollToTop}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-9 h-9 rounded-full bg-[#0c0c14]/60 backdrop-blur-md border border-[#1a1a28]/50 flex items-center justify-center transition-colors"
          style={{
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          }}
          whileTap={{ scale: 0.9 }}
        >
          <ChevronUp className="w-4 h-4 text-gray-500" />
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
      
      // Show/hide header based on scroll direction
      if (currentScrollY < 50) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current + 5) {
        // Scrolling down (with threshold)
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY.current - 5) {
        // Scrolling up (with threshold)
        setIsVisible(true);
      }
      
      // Show back to top button when scrolled down
      setShowBackToTop(currentScrollY > 400);
      
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <div className="fixed top-8 left-1/2 -translate-x-1/2 z-50">
        <DesktopDock isVisible={isVisible} />
        <MobileDock isVisible={isVisible} />
      </div>
      <BackToTopButton show={showBackToTop} />
    </>
  );
};

export default SiteHeader;