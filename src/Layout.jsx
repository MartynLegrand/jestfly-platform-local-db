import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import AppSidebar from "@/components/layout/AppSidebar";
import AppTopbar from "@/components/layout/AppTopbar";
import SiteHeader from "@/components/layout/SiteHeader";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import { RadioProvider } from "@/components/radio/RadioContext";
import GlobalRadioPlayer from "@/components/radio/GlobalRadioPlayer";
import { DesignTokensProvider } from "@/components/design/DesignTokensProvider";
import { LocaleProvider } from "@/components/i18n/LocaleContext";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";

// Public pages that use the marketing header (no app shell)
const publicPages = [
  "Landing", "About", "PressKit",
  "PublicStore", "PublicCommunity", "PublicBookings", "PublicAirdrop", "PublicPressKit", "PublicLabs",
  "PublicLive", "FAQ", "Terms", "Privacy", "Contact"
];

// Page title mapping
const pageTitles = {
  FanDashboard: "Dashboard",
  FanCommunity: "Comunidade",
  FanStore: "Loja",
  FanAirdrop: "Airdrops",
  FanProfile: "Perfil",
  UserProfile: "Meu Perfil",
  PublicProfile: "Perfil",
  NFTMarketplace: "NFT Marketplace",
  NFTStaking: "NFT Staking",
  Leaderboard: "Ranking",
  ArtistDashboard: "Dashboard",
  ArtistFanbase: "Fanbase",
  ArtistCommunity: "Comunidade",
  ArtistStore: "Loja",
  ArtistAirdrop: "Airdrops",
  ArtistPlanner: "Planner",
  ArtistBookings: "Bookings",
  ArtistNFT: "NFT Manager",

  ArtistSettings: "Configurações",
  AdminDashboard: "Admin Dashboard",
  AdminUsers: "Usuários",
  AdminAnalytics: "Analytics",
  AdminMedia: "Biblioteca de Mídia",
  AdminDesignSystem: "Design System",
  AdminModules: "Módulos",
  AdminNavigation: "Navegação",
  AdminTheme: "Tema & Marca",
  AdminChallenges: "Gamificação",
  AdminChangelog: "Changelog & Roadmap",
  AdminBrain: "JestBrain AI",
  AdminLive: "Live Streaming",
  AdminRadio: "Jestfly Radio",
  AdminIntegrations: "Integrações",
  AdminAudit: "Audit Logs",
  AdminPermissions: "Permissões",
  AdminPlanner: "Planner Global",
};

// Determine persona from page name or user profile
const getPersonaFromPage = (pageName) => {
  if (pageName?.startsWith("Fan")) return "fan";
  if (pageName?.startsWith("Artist")) return "artist";
  if (pageName?.startsWith("Admin")) return "admin";
  if (pageName?.startsWith("Staff")) return "staff";
  if (pageName?.startsWith("Sys")) return "admin";
  return null; // Let profile decide
};

// Map profile persona_type to sidebar persona
const mapPersonaType = (personaType) => {
  if (personaType === "sysadmin" || personaType === "operator") return "admin";
  if (personaType === "staff") return "staff";
  if (personaType === "artist") return "artist";
  return "fan";
};

export default function Layout({ children, currentPageName }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminViewMode, setAdminViewMode] = useState("admin"); // admin, artist, fan

  const isPublicPage = publicPages.includes(currentPageName);
  const pageTitle = pageTitles[currentPageName] || "";

  // Buscar perfil do usuário para verificar se é artista oficial
  const { data: userProfile } = useQuery({
    queryKey: ['layout-user-profile'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user) return null;
      const profiles = await base44.entities.Profile.filter({ created_by: user.email });
      return profiles[0] || null;
    },
    enabled: !isPublicPage,
    staleTime: 60000, // Cache por 1 minuto
  });

  // Verificar se é artista oficial
  const isOfficialArtist = userProfile?.persona_type === 'artist' && userProfile?.is_official_artist === true;

  // Determine persona: sysadmin/operator can switch view modes
  const profilePersona = userProfile ? mapPersonaType(userProfile.persona_type) : "fan";
  const pagePersona = getPersonaFromPage(currentPageName);

  // Sysadmin/operator can simulate different views
  const isSysAdmin = userProfile?.persona_type === 'sysadmin' || userProfile?.persona_type === 'operator';

  // If admin is simulating a view, use that; otherwise use normal logic
  const persona = isSysAdmin 
    ? (adminViewMode === "admin" ? "admin" : adminViewMode) 
    : (pagePersona || profilePersona);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentPageName]);

  // Public pages layout
  if (isPublicPage) {
    return (
      <LocaleProvider>
      <DesignTokensProvider>
      <RadioProvider>
        <div className="min-h-screen bg-background text-textPrimary">
          <style>{`
            :root {
              --background: #030306;
              --backgroundAlt: #050509;
              --surface: #0a0a10;
              --surfaceAlt: #0f0f16;
              --borderSubtle: rgba(255,255,255,0.04);
              --primary: #4F46E5;
              --primarySoft: rgba(79,70,229,0.14);
              --textPrimary: #F5F5F7;
              --textSecondary: #8A8A95;
              --accentSuccess: #22c55e;
              --accentWarning: #eab308;
              --accentDanger: #ef4444;
            }
            body {
              background-color: var(--background);
              background-image: 
                radial-gradient(ellipse 120% 80% at 50% 0%, rgba(79,70,229,0.12) 0%, transparent 50%),
                radial-gradient(ellipse 100% 60% at 0% 50%, rgba(99,102,241,0.08) 0%, transparent 40%),
                radial-gradient(ellipse 80% 60% at 100% 80%, rgba(124,58,237,0.08) 0%, transparent 50%);
              color: var(--textPrimary);
              font-family: 'Inter', system-ui, sans-serif;
            }
            html, body, * {
              scrollbar-width: thin;
              scrollbar-color: rgba(255,255,255,0.1) transparent;
            }
            ::-webkit-scrollbar {
              width: 6px;
              height: 6px;
            }
            ::-webkit-scrollbar-track {
              background: transparent;
            }
            ::-webkit-scrollbar-thumb {
              background: rgba(255,255,255,0.1);
              border-radius: 3px;
            }
            ::-webkit-scrollbar-thumb:hover {
              background: rgba(255,255,255,0.15);
            }
            .bg-background { background-color: var(--background); }
            .bg-backgroundAlt { background-color: var(--backgroundAlt); }
            .bg-surface { background-color: var(--surface); }
            .bg-surfaceAlt { background-color: var(--surfaceAlt); }
            .bg-primary { background-color: var(--primary); }
            .bg-primarySoft { background-color: var(--primarySoft); }
            .border-borderSubtle { border-color: var(--borderSubtle); }
            .text-textPrimary { color: var(--textPrimary); }
            .text-textSecondary { color: var(--textSecondary); }
            .text-primary { color: var(--primary); }
            .hover\\:bg-surface:hover { background-color: var(--surface); }
            .hover\\:border-primary\\/20:hover { border-color: rgba(79,70,229,0.2); }
            .focus\\:border-primary:focus { border-color: var(--primary); }
            .focus\\:ring-primary\\/30:focus { --tw-ring-color: rgba(79,70,229,0.3); }
            `}</style>
            <SiteHeader />
          <main>{children}</main>
          <GlobalRadioPlayer />
        </div>
      </RadioProvider>
      </DesignTokensProvider>
      </LocaleProvider>
    );
  }

  // App shell layout
  return (
    <LocaleProvider>
    <DesignTokensProvider>
    <RadioProvider>
      <div className="min-h-screen bg-background text-textPrimary">
        <style>{`
          :root {
            --background: #030306;
            --backgroundAlt: #050509;
            --surface: #0a0a10;
            --surfaceAlt: #0f0f16;
            --borderSubtle: rgba(255,255,255,0.04);
            --primary: #4F46E5;
            --primarySoft: rgba(79,70,229,0.14);
            --textPrimary: #F5F5F7;
            --textSecondary: #8A8A95;
            --accentSuccess: #22c55e;
            --accentWarning: #eab308;
            --accentDanger: #ef4444;
          }
          body {
            background-color: var(--background);
            background-image: 
              radial-gradient(ellipse 120% 80% at 50% 0%, rgba(79,70,229,0.12) 0%, transparent 50%),
              radial-gradient(ellipse 100% 60% at 0% 50%, rgba(99,102,241,0.08) 0%, transparent 40%),
              radial-gradient(ellipse 80% 60% at 100% 80%, rgba(124,58,237,0.08) 0%, transparent 50%);
            color: var(--textPrimary);
            font-family: 'Inter', system-ui, sans-serif;
          }
          html, body, * {
            scrollbar-width: thin;
            scrollbar-color: rgba(255,255,255,0.1) transparent;
          }
          ::-webkit-scrollbar {
            width: 6px;
            height: 6px;
          }
          ::-webkit-scrollbar-track {
            background: transparent;
          }
          ::-webkit-scrollbar-thumb {
            background: rgba(255,255,255,0.1);
            border-radius: 3px;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: rgba(255,255,255,0.15);
          }
          .bg-background { background-color: var(--background); }
          .bg-backgroundAlt { background-color: var(--backgroundAlt); }
          .bg-surface { background-color: var(--surface); }
          .bg-surfaceAlt { background-color: var(--surfaceAlt); }
          .bg-primary { background-color: var(--primary); }
          .bg-primarySoft { background-color: var(--primarySoft); }
          .border-borderSubtle { border-color: var(--borderSubtle); }
          .text-textPrimary { color: var(--textPrimary); }
          .text-textSecondary { color: var(--textSecondary); }
          .text-primary { color: var(--primary); }
          .hover\\:bg-surface:hover { background-color: var(--surface); }
          .hover\\:border-primary\\/20:hover { border-color: rgba(79,70,229,0.2); }
          .focus\\:border-primary:focus { border-color: var(--primary); }
          .focus\\:ring-primary\\/30:focus { --tw-ring-color: rgba(79,70,229,0.3); }
        `}</style>

        {/* Sidebar - Hidden on mobile, expands on hover and PUSHES content */}
        <div className="hidden lg:block">
          <AppSidebar 
            persona={persona}
            isOfficialArtist={isOfficialArtist}
            collapsed={!sidebarHovered}
            onHoverChange={setSidebarHovered}
          />
        </div>

        {/* Mobile Sidebar Overlay */}
        {mobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Mobile Sidebar - Always expanded when open */}
        <div className={cn(
          "fixed inset-y-0 left-0 z-40 lg:hidden transform transition-transform duration-300",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <AppSidebar 
            persona={persona}
            isOfficialArtist={isOfficialArtist}
            collapsed={false}
          />
        </div>

        {/* Mobile Content */}
        <div className="lg:hidden min-h-screen pb-24">
          <AppTopbar 
              title={pageTitle}
              onMenuClick={() => setMobileMenuOpen(true)}
              showMenuButton={true}
              isAdmin={isSysAdmin}
              viewMode={adminViewMode}
              onViewModeChange={setAdminViewMode}
            >
              <LanguageSwitcher variant="compact" />
            </AppTopbar>
          <main className="min-h-[calc(100vh-4rem)] w-full">
            {children}
          </main>
        </div>

        {/* Desktop Content - Sidebar pushes content */}
        <div 
          className="hidden lg:block min-h-screen pb-24 transition-all duration-300"
          style={{ marginLeft: sidebarHovered ? 240 : 72 }}
        >
          <AppTopbar 
            title={pageTitle}
            onMenuClick={() => setMobileMenuOpen(true)}
            showMenuButton={false}
            isAdmin={isSysAdmin}
            viewMode={adminViewMode}
            onViewModeChange={setAdminViewMode}
          >
            <LanguageSwitcher variant="compact" />
          </AppTopbar>
          <main className="min-h-[calc(100vh-4rem)] w-full">
            {children}
          </main>
        </div>

        {/* Global Radio Player */}
        <GlobalRadioPlayer />

        {/* PWA Install Prompt */}
        <InstallPrompt />
      </div>
    </RadioProvider>
    </DesignTokensProvider>
    </LocaleProvider>
  );
}