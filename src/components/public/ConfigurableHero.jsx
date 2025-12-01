import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import NFTVisualAsset from './NFTVisualAsset';
import { Users, Music, Sparkles, Gift, Zap, Shield, Globe, Star } from "lucide-react";

const ICON_MAP = {
  Users, Music, Sparkles, Gift, Zap, Shield, Globe, Star
};

export default function ConfigurableHero({ id, config = {}, globalStyles = {} }) {
  const {
    badge_text,
    headline,
    headline_highlight,
    subtitle,
    cta_text,
    cta_link,
    cta_secondary_text,
    cta_secondary_link,
    background_type = 'gradient',
    background_url,
    background_nft_id,
    overlay_opacity = 0.6,
    gradient_from = 'purple-500/20',
    gradient_to = 'blue-500/10',
    text_alignment = 'center',
    show_stats = false,
    stats = []
  } = config;

  // Fetch NFT if using NFT background
  const { data: nft } = useQuery({
    queryKey: ['nft-hero', background_nft_id],
    queryFn: () => base44.entities.JestToken.filter({ id: background_nft_id }),
    enabled: !!background_nft_id && background_type === 'nft',
    select: data => data?.[0]
  });

  const handleCta = () => {
    if (cta_link?.startsWith('http')) {
      window.location.href = cta_link;
    } else if (cta_link) {
      window.location.href = createPageUrl(cta_link);
    } else {
      base44.auth.redirectToLogin();
    }
  };

  const handleSecondaryCta = () => {
    if (cta_secondary_link?.startsWith('http')) {
      window.location.href = cta_secondary_link;
    } else if (cta_secondary_link) {
      window.location.href = createPageUrl(cta_secondary_link);
    }
  };

  const textAlignClass = {
    left: 'text-left items-start',
    center: 'text-center items-center',
    right: 'text-right items-end'
  }[text_alignment];

  return (
    <section id={id} className="relative min-h-[80vh] flex items-center justify-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        {background_type === 'image' && background_url && (
          <img 
            src={background_url} 
            alt="" 
            className="w-full h-full object-cover"
          />
        )}
        
        {background_type === 'video' && background_url && (
          <video 
            src={background_url} 
            autoPlay 
            loop 
            muted 
            playsInline
            className="w-full h-full object-cover"
          />
        )}

        {background_type === 'nft' && nft && (
          <div className="w-full h-full flex items-center justify-center">
            <NFTVisualAsset 
              nftId={background_nft_id} 
              className="w-full h-full object-cover"
              showEffects
            />
          </div>
        )}

        {background_type === 'gradient' && (
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-blue-500/10" />
        )}

        {/* Overlay */}
        <div 
          className="absolute inset-0 bg-black"
          style={{ opacity: overlay_opacity }}
        />

        {/* Decorative elements */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px]" />
      </div>

      {/* Content */}
      <div className={cn("relative z-10 max-w-4xl mx-auto px-6 py-24 flex flex-col", textAlignClass)}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {badge_text && (
            <JBadge className="mb-6">{badge_text}</JBadge>
          )}

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            {headline}
            {headline_highlight && (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                {' '}{headline_highlight}
              </span>
            )}
          </h1>

          {subtitle && (
            <p className="text-lg md:text-xl text-gray-300 mb-8 max-w-2xl">
              {subtitle}
            </p>
          )}

          {/* CTAs */}
          <div className={cn("flex flex-wrap gap-4", text_alignment === 'center' && 'justify-center')}>
            {cta_text && (
              <JButton onClick={handleCta} glow size="lg">
                {cta_text}
              </JButton>
            )}
            {cta_secondary_text && (
              <JButton onClick={handleSecondaryCta} variant="secondary" size="lg">
                {cta_secondary_text}
              </JButton>
            )}
          </div>

          {/* Stats */}
          {show_stats && stats.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className={cn("flex flex-wrap gap-8 mt-12", text_alignment === 'center' && 'justify-center')}
            >
              {stats.map((stat, idx) => {
                const IconComponent = ICON_MAP[stat.icon] || Sparkles;
                return (
                  <div key={idx} className="flex items-center gap-2 text-gray-400">
                    <IconComponent className="h-5 w-5" />
                    <span>{stat.label}</span>
                    {stat.value && <span className="font-bold text-white">{stat.value}</span>}
                  </div>
                );
              })}
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}