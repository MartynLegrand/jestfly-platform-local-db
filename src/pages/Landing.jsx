import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Sparkles, Play, ArrowRight, Users, Music, Gift, 
  Zap, Shield, Globe, Star, ChevronRight, Store, Calendar, FileText
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import DottedGlowBackground from "@/components/ui/DottedGlowBackground";
import BackgroundRippleEffect from "@/components/ui/BackgroundRippleEffect";
import { SlideUp, FloatLoop } from "@/components/ui/FadeIn";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import { useLocale } from "@/components/i18n/LocaleContext";

// New 3D Components
import HeroParallax3D from "@/components/landing/HeroParallax3D";
import NFTShowcase3D from "@/components/landing/NFTShowcase3D";
import FeatureCards3D from "@/components/landing/FeatureCards3D";
import PersonaSelector from "@/components/landing/PersonaSelector";
import CTASection from "@/components/landing/CTASection";
import ParallaxScene3D from "@/components/landing/ParallaxScene3D";
import StatsCounter from "@/components/landing/StatsCounter";

const Landing = () => {
  const { t } = useLocale();
  
  // Persona data
  const personas = [
    {
      id: 'artist',
      title: 'JestCreators',
      subtitle: 'For artists and creators',
      icon: Music,
      color: '#8B5CF6',
      features: ['Manage your fanbase', 'Create and sell NFTs', 'Run airdrop campaigns', 'Accept bookings'],
      ctaText: 'Start Creating',
      onAction: () => window.location.href = createPageUrl("ArtistDashboard"),
    },
    {
      id: 'fan',
      title: 'JestFlyers',
      subtitle: 'For fans and supporters',
      icon: Users,
      color: '#10B981',
      isPopular: true,
      features: ['Support favorite artists', 'Earn JestCoins', 'Collect JestTokens', 'Join exclusive events'],
      ctaText: 'Join Community',
      onAction: () => window.location.href = createPageUrl("FanDashboard"),
    },
    {
      id: 'crew',
      title: 'JestCrew',
      subtitle: 'For teams and managers',
      icon: Shield,
      color: '#F59E0B',
      features: ['Manage multiple artists', 'Analytics dashboard', 'Team collaboration', 'Revenue tracking'],
      ctaText: 'Contact Sales',
      onAction: () => {},
    },
  ];

  // Feature data
  const features = [
    {
      title: 'JestCoins Economy',
      description: 'Earn and spend JestCoins across the platform. Support artists, unlock exclusive content, and participate in airdrops.',
      icon: Zap,
      color: '#8B5CF6',
      items: ['Daily rewards', 'Artist support', 'Exclusive access'],
    },
    {
      title: 'JestTokens (NFTs)',
      description: 'Collect unique digital assets from your favorite artists. Each token unlocks special perks and experiences.',
      icon: Shield,
      color: '#10B981',
      items: ['Unique collectibles', 'Holder benefits', 'Trading enabled'],
    },
    {
      title: 'Global Community',
      description: 'Connect with fans and artists worldwide. Share moments, discover new music, and be part of something bigger.',
      icon: Globe,
      color: '#F59E0B',
      items: ['Social feed', 'Live events', 'Fan rankings'],
    },
  ];

  return (
    <div className="min-h-screen bg-[#030306]">
      <PublicHeader currentPage="home" />
      
      {/* Hero Section - 3D Parallax */}
      <HeroParallax3D
        badge={t('landing.badge')}
        headline={t('landing.headline')}
        headlineHighlight={t('landing.headlineHighlight')}
        subtitle={t('landing.subtitle')}
        ctaText={t('landing.cta')}
        ctaSecondary={t('landing.watchDemo')}
        onCta={() => window.location.href = createPageUrl("FanDashboard")}
        backgroundImage="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1920&q=80"
        stats={[
          { icon: Users, label: '10K+ JestFlyers' },
          { icon: Music, label: '500+ JestCreators' },
          { icon: Sparkles, label: '50K+ JestTokens' },
        ]}
      />

      {/* Features Section - 3D Cards */}
      <FeatureCards3D
        badge="How It Works"
        title="A New Era of Fan Engagement"
        subtitle="Jestfly bridges the gap between artists and their community, creating meaningful interactions and rewards for everyone."
        features={features}
      />

      {/* Persona Selector */}
      <PersonaSelector
        title="Built for Everyone"
        subtitle="Whether you're an artist looking to grow or a fan seeking connection, Jestfly has the tools you need."
        personas={personas}
      />

      {/* NFT Showcase - 3D */}
      <NFTShowcase3D
        title="Collect Unique Digital Art"
        subtitle="JestTokens are more than collectibles—they're keys to exclusive experiences. Own a piece of your favorite artist's journey."
        onCta={() => window.location.href = createPageUrl("FanStore")}
      />

      {/* Stats Section */}
      <section className="relative py-20 overflow-hidden">
        <ParallaxScene3D className="opacity-50" />
        <div className="relative z-10 max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <SlideUp>
              <JBadge className="mb-4">Números que Importam</JBadge>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                Comunidade em Crescimento
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Junte-se a milhares de artistas e fãs construindo o futuro do entretenimento
              </p>
            </SlideUp>
          </div>
          <StatsCounter 
            stats={[
              { icon: Users, label: 'JestFlyers', value: 12500, suffix: '+', color: 'purple', iconColor: '#8B5CF6', change: 15 },
              { icon: Music, label: 'JestCreators', value: 850, suffix: '+', color: 'green', iconColor: '#10B981', change: 8 },
              { icon: Sparkles, label: 'JestTokens', value: 45000, suffix: '+', color: 'blue', iconColor: '#3B82F6', change: 22 },
              { icon: Gift, label: 'JC Distribuídos', value: 2500000, prefix: '', suffix: '', color: 'amber', iconColor: '#F59E0B', change: 35 },
            ]}
          />
        </div>
      </section>

      {/* CTA Section - Gradient */}
      <CTASection
        title="Ready to Join the Movement?"
        subtitle="Join thousands of artists and fans already connecting on Jestfly. Your journey starts here."
        ctaText="Get Started Free"
        ctaSecondaryText="Learn More"
        onCta={() => window.location.href = createPageUrl("Home")}
        onSecondary={() => window.location.href = createPageUrl("About")}
        variant="gradient"
      />

      {/* Quick Links Section */}
      <section className="py-16 bg-backgroundAlt">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <SlideUp>
              <h2 className="text-2xl font-bold text-textPrimary mb-2">Explore Jestfly</h2>
              <p className="text-textSecondary">Discover everything we have to offer</p>
            </SlideUp>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { icon: Store, label: 'Store', path: 'PublicStore', desc: 'NFTs & Merch' },
              { icon: Users, label: 'Community', path: 'PublicCommunity', desc: 'Join the conversation' },
              { icon: Gift, label: 'Airdrops', path: 'PublicAirdrop', desc: 'Free rewards' },
              { icon: Calendar, label: 'Bookings', path: 'PublicBookings', desc: 'Book Jestfly' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <SlideUp key={item.label} delay={idx * 0.1}>
                  <Link to={createPageUrl(item.path)}>
                    <motion.div
                      whileHover={{ y: -4 }}
                      className="bg-surface border border-borderSubtle rounded-xl p-4 sm:p-6 text-center hover:border-primary/30 transition-all"
                    >
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/20 rounded-xl flex items-center justify-center mx-auto mb-2 sm:mb-3">
                        <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                      </div>
                      <h3 className="font-semibold text-textPrimary text-sm sm:text-base">{item.label}</h3>
                      <p className="text-xs text-textSecondary mt-1 hidden sm:block">{item.desc}</p>
                    </motion.div>
                  </Link>
                </SlideUp>
              );
            })}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default Landing;