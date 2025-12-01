import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import NFTVisualAsset from './NFTVisualAsset';

export default function ConfigurableBanner({ id, config = {}, globalStyles = {} }) {
  const {
    type = 'gradient',
    image_url,
    nft_id,
    video_url,
    gradient_from = 'purple-500/20',
    gradient_to = 'blue-500/10',
    height = '400px',
    overlay_text,
    overlay_cta,
    overlay_cta_link,
    animation = 'none',
    animation_speed = 1,
    border_radius = 'xl',
    full_width = false
  } = config;

  const handleCta = () => {
    if (overlay_cta_link?.startsWith('http')) {
      window.location.href = overlay_cta_link;
    } else if (overlay_cta_link) {
      window.location.href = createPageUrl(overlay_cta_link);
    }
  };

  const animationProps = getAnimationProps(animation, animation_speed);

  const bannerContent = (
    <motion.div
      className={cn(
        "relative overflow-hidden",
        !full_width && "mx-4 md:mx-auto max-w-6xl",
        `rounded-${border_radius}`
      )}
      style={{ height }}
      {...animationProps}
    >
      {/* Background */}
      {type === 'image' && image_url && (
        <img 
          src={image_url} 
          alt="" 
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {type === 'video' && video_url && (
        <video 
          src={video_url}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {type === 'nft' && nft_id && (
        <div className="absolute inset-0">
          <NFTVisualAsset 
            nftId={nft_id}
            showEffects
            aspectRatio="auto"
            showDetails={false}
            className="w-full h-full"
          />
        </div>
      )}

      {type === 'gradient' && (
        <div 
          className={cn(
            "absolute inset-0 bg-gradient-to-br",
            `from-${gradient_from}`,
            `to-${gradient_to}`
          )}
        />
      )}

      {/* Overlay */}
      {(overlay_text || overlay_cta) && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <div className="text-center px-6">
            {overlay_text && (
              <h3 className="text-2xl md:text-4xl font-bold text-white mb-4">
                {overlay_text}
              </h3>
            )}
            {overlay_cta && (
              <JButton onClick={handleCta} glow>
                {overlay_cta}
              </JButton>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );

  return (
    <section id={id} className="py-8">
      {bannerContent}
    </section>
  );
}

function getAnimationProps(animation, speed) {
  switch (animation) {
    case 'parallax':
      return {
        initial: { scale: 1.1 },
        whileInView: { scale: 1 },
        viewport: { once: false },
        transition: { duration: 0.8 }
      };
    case 'float':
      return {
        animate: { y: [-5, 5, -5] },
        transition: { duration: 3 / speed, repeat: Infinity, ease: "easeInOut" }
      };
    case 'pulse':
      return {
        animate: { opacity: [0.9, 1, 0.9] },
        transition: { duration: 2 / speed, repeat: Infinity, ease: "easeInOut" }
      };
    default:
      return {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true }
      };
  }
}