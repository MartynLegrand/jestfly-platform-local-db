import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import NFTVisualAsset from './NFTVisualAsset';
import { ArrowRight, Sparkles, Gift, Zap, Star, Music, Users, Shield, Globe, Heart, Trophy, Rocket } from "lucide-react";

const ICON_MAP = {
  Sparkles, Gift, Zap, Star, Music, Users, Shield, Globe, Heart, Trophy, Rocket, ArrowRight
};

export default function ConfigurableCTA({ id, config = {}, globalStyles = {} }) {
  const {
    title,
    subtitle,
    primary_text,
    primary_link,
    secondary_text,
    secondary_link,
    variant = 'gradient',
    background_nft_id,
    icon = 'Sparkles',
    show_icon = true
  } = config;

  const handlePrimary = () => {
    if (!primary_link) {
      base44.auth.redirectToLogin();
      return;
    }
    if (primary_link.startsWith('http')) {
      window.location.href = primary_link;
    } else {
      window.location.href = createPageUrl(primary_link);
    }
  };

  const handleSecondary = () => {
    if (secondary_link?.startsWith('http')) {
      window.location.href = secondary_link;
    } else if (secondary_link) {
      window.location.href = createPageUrl(secondary_link);
    }
  };

  const IconComponent = ICON_MAP[icon] || Sparkles;

  const variantClasses = {
    gradient: 'bg-gradient-to-br from-purple-500/20 via-pink-500/10 to-transparent',
    glass: 'bg-white/5 backdrop-blur-xl',
    solid: 'bg-purple-900/50',
    outline: 'bg-transparent border-2 border-purple-500/30'
  }[variant];

  return (
    <section id={id} className="py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <GlassCard className={cn("p-8 md:p-12 text-center relative overflow-hidden", variantClasses)}>
            {/* NFT Background */}
            {background_nft_id && (
              <div className="absolute inset-0 opacity-20">
                <NFTVisualAsset 
                  nftId={background_nft_id}
                  showDetails={false}
                  showRarity={false}
                  aspectRatio="auto"
                  className="w-full h-full"
                />
              </div>
            )}

            <div className="relative z-10">
              {show_icon && (
                <IconComponent className="h-12 w-12 text-purple-400 mx-auto mb-4" />
              )}
              
              {title && (
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                  {title}
                </h2>
              )}
              
              {subtitle && (
                <p className="text-gray-400 mb-8 max-w-lg mx-auto">
                  {subtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4">
                {primary_text && (
                  <JButton onClick={handlePrimary} glow size="lg">
                    {primary_text}
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </JButton>
                )}
                {secondary_text && (
                  <JButton onClick={handleSecondary} variant="secondary" size="lg">
                    {secondary_text}
                  </JButton>
                )}
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </section>
  );
}