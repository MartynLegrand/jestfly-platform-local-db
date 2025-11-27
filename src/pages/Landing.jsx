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

const Landing = () => {
  const { t } = useLocale();
  
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="home" />
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Video Background Placeholder */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1920&q=80')] bg-cover bg-center opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        </div>
        
        <BackgroundRippleEffect color="rgba(79, 70, 229, 0.08)" count={4} />
        
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center pt-20">
          <SlideUp delay={0.1}>
            <JBadge variant="outline" className="mb-6">
              <Sparkles className="h-3 w-3 mr-1" />
              {t('landing.badge')}
            </JBadge>
          </SlideUp>
          
          <SlideUp delay={0.2}>
            <h1 className="text-3xl sm:text-5xl md:text-7xl font-bold text-textPrimary tracking-tight mb-6">
              {t('landing.headline')}
              <span className="block bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent">
                {t('landing.headlineHighlight')}
              </span>
            </h1>
          </SlideUp>
          
          <SlideUp delay={0.3}>
            <p className="text-lg md:text-xl text-textSecondary max-w-2xl mx-auto mb-10">
              {t('landing.subtitle')}
            </p>
          </SlideUp>
          
          <SlideUp delay={0.4}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <JButton size="lg" glow onClick={() => window.location.href = createPageUrl("FanDashboard")}>
                {t('landing.cta')}
                <ArrowRight className="ml-2 h-5 w-5" />
              </JButton>
              <JButton size="lg" variant="outline">
                <Play className="mr-2 h-5 w-5" />
                {t('landing.watchDemo')}
              </JButton>
            </div>
          </SlideUp>
          
          <SlideUp delay={0.5}>
            <div className="flex items-center justify-center gap-8 mt-12 text-textSecondary">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="text-sm">10K+ JestFlyers</span>
              </div>
              <div className="flex items-center gap-2">
                <Music className="h-4 w-4" />
                <span className="text-sm">500+ JestCreators</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <span className="text-sm">50K+ JestTokens</span>
              </div>
            </div>
          </SlideUp>
        </div>
      </section>

      {/* What is Jestfly Section */}
      <section className="py-24 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <SlideUp>
              <JBadge className="mb-4">How It Works</JBadge>
              <h2 className="text-3xl md:text-4xl font-bold text-textPrimary mb-4">
                A New Era of Fan Engagement
              </h2>
              <p className="text-textSecondary max-w-2xl mx-auto">
                Jestfly bridges the gap between artists and their community, 
                creating meaningful interactions and rewards for everyone.
              </p>
            </SlideUp>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-center">
            <SlideUp delay={0.1}>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                    <Zap className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-textPrimary mb-1">
                      JestCoins Economy
                    </h3>
                    <p className="text-textSecondary text-sm">
                      Earn and spend JestCoins across the platform. Support artists, 
                      unlock exclusive content, and participate in airdrops.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                    <Shield className="h-6 w-6 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-textPrimary mb-1">
                      JestTokens (NFTs)
                    </h3>
                    <p className="text-textSecondary text-sm">
                      Collect unique digital assets from your favorite artists. 
                      Each token unlocks special perks and experiences.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                    <Globe className="h-6 w-6 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-textPrimary mb-1">
                      Global Community
                    </h3>
                    <p className="text-textSecondary text-sm">
                      Connect with fans and artists worldwide. Share moments, 
                      discover new music, and be part of something bigger.
                    </p>
                  </div>
                </div>
              </div>
            </SlideUp>
            
            <SlideUp delay={0.2}>
              <FloatLoop distance={8}>
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 rounded-3xl blur-3xl" />
                  <img 
                    src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&q=80" 
                    alt="Artist performing"
                    className="relative rounded-3xl border border-borderSubtle shadow-card"
                  />
                </div>
              </FloatLoop>
            </SlideUp>
          </div>
        </div>
      </section>

      {/* Persona Cards Section */}
      <section className="py-24 bg-backgroundAlt relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <SlideUp>
              <h2 className="text-3xl md:text-4xl font-bold text-textPrimary mb-4">
                Built for Everyone
              </h2>
              <p className="text-textSecondary max-w-2xl mx-auto">
                Whether you're an artist looking to grow or a fan seeking connection, 
                Jestfly has the tools you need.
              </p>
            </SlideUp>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <SlideUp delay={0.1}>
              <JCard variant="elevated" className="h-full">
                <JCardHeader>
                  <div className="w-14 h-14 bg-primary/20 rounded-2xl flex items-center justify-center mb-4">
                    <Music className="h-7 w-7 text-primary" />
                  </div>
                  <JCardTitle className="text-xl">JestCreators</JCardTitle>
                  <JCardDescription>For artists and creators</JCardDescription>
                </JCardHeader>
                <ul className="space-y-3 text-sm text-textSecondary">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-primary" />
                    Manage your fanbase
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-primary" />
                    Create and sell NFTs
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-primary" />
                    Run airdrop campaigns
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-primary" />
                    Accept bookings
                  </li>
                </ul>
                <div className="mt-6">
                  <Link to={createPageUrl("ArtistDashboard")}>
                    <JButton variant="outline" className="w-full">
                      Start Creating
                    </JButton>
                  </Link>
                </div>
              </JCard>
            </SlideUp>

            <SlideUp delay={0.2}>
              <JCard variant="elevated" glow className="h-full border-primary/30">
                <JCardHeader>
                  <JBadge variant="default" size="sm" className="mb-2">Most Popular</JBadge>
                  <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center mb-4">
                    <Users className="h-7 w-7 text-emerald-400" />
                  </div>
                  <JCardTitle className="text-xl">JestFlyers</JCardTitle>
                  <JCardDescription>For fans and supporters</JCardDescription>
                </JCardHeader>
                <ul className="space-y-3 text-sm text-textSecondary">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-emerald-400" />
                    Support favorite artists
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-emerald-400" />
                    Earn JestCoins
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-emerald-400" />
                    Collect JestTokens
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-emerald-400" />
                    Join exclusive events
                  </li>
                </ul>
                <div className="mt-6">
                  <Link to={createPageUrl("FanDashboard")}>
                    <JButton glow className="w-full">
                      Join Community
                    </JButton>
                  </Link>
                </div>
              </JCard>
            </SlideUp>

            <SlideUp delay={0.3}>
              <JCard variant="elevated" className="h-full">
                <JCardHeader>
                  <div className="w-14 h-14 bg-amber-500/20 rounded-2xl flex items-center justify-center mb-4">
                    <Shield className="h-7 w-7 text-amber-400" />
                  </div>
                  <JCardTitle className="text-xl">JestCrew</JCardTitle>
                  <JCardDescription>For teams and managers</JCardDescription>
                </JCardHeader>
                <ul className="space-y-3 text-sm text-textSecondary">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-amber-400" />
                    Manage multiple artists
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-amber-400" />
                    Analytics dashboard
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-amber-400" />
                    Team collaboration
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-amber-400" />
                    Revenue tracking
                  </li>
                </ul>
                <div className="mt-6">
                  <JButton variant="outline" className="w-full">
                    Contact Sales
                  </JButton>
                </div>
              </JCard>
            </SlideUp>
          </div>
        </div>
      </section>

      {/* NFT Highlight Section */}
      <DottedGlowBackground className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <SlideUp>
              <JBadge variant="info" className="mb-4">
                <Sparkles className="h-3 w-3 mr-1" />
                JestTokens
              </JBadge>
              <h2 className="text-3xl md:text-4xl font-bold text-textPrimary mb-4">
                Collect Unique Digital Art
              </h2>
              <p className="text-textSecondary mb-6">
                JestTokens are more than collectibles—they're keys to exclusive experiences. 
                Own a piece of your favorite artist's journey and unlock special perks.
              </p>
              <div className="flex gap-4">
                <Link to={createPageUrl("FanStore")}>
                  <JButton glow>
                    Browse Collection
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </JButton>
                </Link>
              </div>
            </SlideUp>
            
            <SlideUp delay={0.2}>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { name: "Cosmic Dreams", artist: "Luna Star", price: "250", img: "photo-1618005182384-a83a8bd57fbe" },
                  { name: "Neon Nights", artist: "DJ Blaze", price: "180", img: "photo-1634017839464-5c339bbe3c35" },
                  { name: "Sound Wave", artist: "Echo", price: "320", img: "photo-1633218388467-539651dcf81a" },
                  { name: "Digital Soul", artist: "Aria", price: "420", img: "photo-1614680376573-df3480f0c6ff" },
                ].map((nft, idx) => (
                  <motion.div
                    key={nft.name}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className="bg-surface border border-borderSubtle rounded-xl overflow-hidden"
                  >
                    <img 
                      src={`https://images.unsplash.com/${nft.img}?w=400&q=80`}
                      alt={nft.name}
                      className="w-full aspect-square object-cover"
                    />
                    <div className="p-3">
                      <p className="font-medium text-textPrimary text-sm">{nft.name}</p>
                      <p className="text-xs text-textSecondary">{nft.artist}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-primary font-medium">{nft.price} JC</span>
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                          <span className="text-xs text-textSecondary">Rare</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </SlideUp>
          </div>
        </div>
      </DottedGlowBackground>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <BackgroundRippleEffect color="rgba(79, 70, 229, 0.06)" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <SlideUp>
            <h2 className="text-3xl md:text-5xl font-bold text-textPrimary mb-6">
              Ready to Join the Movement?
            </h2>
            <p className="text-lg text-textSecondary mb-10 max-w-2xl mx-auto">
              Join thousands of artists and fans already connecting on Jestfly. 
              Your journey starts here.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <JButton size="lg" glow onClick={() => window.location.href = createPageUrl("Home")}>
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </JButton>
              <Link to={createPageUrl("About")}>
                <JButton size="lg" variant="ghost">
                  Learn More
                </JButton>
              </Link>
            </div>
          </SlideUp>
        </div>
      </section>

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