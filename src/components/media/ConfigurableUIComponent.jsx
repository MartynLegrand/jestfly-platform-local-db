import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import StatCard from "@/components/ui/StatCard";
import NFTMediaRenderer from "./NFTMediaRenderer";
import { MediaLibraryService, mediaLibraryQueryKeys } from "./MediaLibraryService";
import { cn } from "@/lib/utils";

// Componente configurável que renderiza baseado na configuração do banco
// Usado para criar seções editáveis no admin

export default function ConfigurableUIComponent({ config, className }) {
  if (!config || !config.visibility?.is_active) return null;

  const {
    component_type,
    title,
    subtitle,
    media_source,
    media_url,
    media_file_id,
    nft_token_id,
    card_design_id,
    nft_display_config = {},
    style_config = {},
    action_config = {},
  } = config;

  // Buscar mídia do banco se necessário usando o serviço centralizado
  const { data: mediaFile } = useQuery({
    queryKey: mediaLibraryQueryKeys.file(media_file_id),
    queryFn: () => MediaLibraryService.getMediaFileById(media_file_id),
    enabled: media_source === 'media_library' && !!media_file_id,
    staleTime: 60000,
  });

  // Buscar NFT se necessário usando o serviço centralizado
  const { data: nftToken } = useQuery({
    queryKey: mediaLibraryQueryKeys.nft(nft_token_id),
    queryFn: () => MediaLibraryService.getNFTById(nft_token_id),
    enabled: (media_source === 'nft_card' || component_type === 'nft_display') && !!nft_token_id,
    staleTime: 60000,
  });

  // Determinar URL da mídia
  const getMediaUrl = () => {
    if (media_source === 'url') return media_url;
    if (media_source === 'media_library' && mediaFile) return mediaFile.url;
    if (media_source === 'nft_card' && nftToken) return nftToken.image_url;
    return null;
  };

  // Renderizar ação/botão
  const renderAction = () => {
    if (!action_config?.action_type || action_config.action_type === 'none') return null;

    const ActionButton = (
      <JButton 
        glow={style_config?.glow}
        variant={style_config?.variant || 'default'}
      >
        {action_config.action_label || 'Ver mais'}
        <ArrowRight className="ml-2 h-4 w-4" />
      </JButton>
    );

    if (action_config.action_type === 'link') {
      return <Link to={createPageUrl(action_config.action_url)}>{ActionButton}</Link>;
    }
    if (action_config.action_type === 'external') {
      return <a href={action_config.action_url} target="_blank" rel="noopener noreferrer">{ActionButton}</a>;
    }
    return ActionButton;
  };

  // BANNER
  if (component_type === 'banner') {
    // Se tem NFT, usar NFTMediaRenderer em modo banner
    if (media_source === 'nft_card' && nftToken) {
      return (
        <NFTMediaRenderer
          nft={nftToken}
          variant="banner"
          size="banner"
          showEffects={nft_display_config?.show_effects !== false}
          interactive={nft_display_config?.interactive !== false}
          showPrice={nft_display_config?.show_price}
          className={cn(style_config?.custom_class, className)}
        />
      );
    }

    // Banner padrão
    return (
      <GlassBanner
        title={title}
        subtitle={subtitle}
        gradient={style_config?.gradient || "from-primary/20 via-purple-500/10 to-transparent"}
        action={renderAction()}
        className={cn(style_config?.custom_class, className)}
      >
        {getMediaUrl() && (
          <img 
            src={getMediaUrl()} 
            alt={title} 
            className="absolute right-0 top-0 h-full w-1/3 object-cover opacity-30"
          />
        )}
      </GlassBanner>
    );
  }

  // HERO
  if (component_type === 'hero') {
    return (
      <div className={cn(
        "relative min-h-[400px] rounded-2xl overflow-hidden",
        style_config?.custom_class,
        className
      )}>
        {/* Background */}
        {getMediaUrl() && (
          <img 
            src={getMediaUrl()} 
            alt={title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        
        {/* Conteúdo */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-[400px] text-center p-8">
          {title && (
            <h1 className="text-3xl md:text-5xl font-bold text-textPrimary mb-4">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="text-lg text-textSecondary max-w-2xl mb-8">
              {subtitle}
            </p>
          )}
          {renderAction()}
        </div>
      </div>
    );
  }

  // NFT DISPLAY
  if (component_type === 'nft_display') {
    return (
      <div className={cn("flex flex-col items-center", style_config?.custom_class, className)}>
        {title && <h3 className="text-lg font-semibold text-textPrimary mb-4">{title}</h3>}
        <NFTMediaRenderer
          nft={nftToken}
          nftId={nft_token_id}
          mediaFileId={media_file_id}
          size={nft_display_config?.size || 'lg'}
          interactive={nft_display_config?.interactive !== false}
          showEffects={nft_display_config?.show_effects !== false}
          showPrice={nft_display_config?.show_price}
          showCertificate={nft_display_config?.show_certificate}
        />
        {subtitle && <p className="text-sm text-textSecondary mt-3">{subtitle}</p>}
      </div>
    );
  }

  // CARD
  if (component_type === 'card') {
    return (
      <GlassCard
        glow={style_config?.glow}
        glowColor={style_config?.glow_color}
        padding={style_config?.padding || 'default'}
        className={cn(style_config?.custom_class, className)}
      >
        {getMediaUrl() && (
          <div className="aspect-video rounded-lg overflow-hidden mb-4">
            <img src={getMediaUrl()} alt={title} className="w-full h-full object-cover" />
          </div>
        )}
        {title && <h3 className="text-lg font-semibold text-textPrimary">{title}</h3>}
        {subtitle && <p className="text-sm text-textSecondary mt-1">{subtitle}</p>}
        {action_config?.action_type && action_config.action_type !== 'none' && (
          <div className="mt-4">{renderAction()}</div>
        )}
      </GlassCard>
    );
  }

  // STAT CARD
  if (component_type === 'stat_card') {
    return (
      <StatCard
        title={title}
        value={subtitle}
        className={cn(style_config?.custom_class, className)}
      />
    );
  }

  // CTA
  if (component_type === 'cta') {
    return (
      <div className={cn(
        "text-center p-8 rounded-2xl border border-borderSubtle bg-surface/50",
        style_config?.custom_class,
        className
      )}>
        {getMediaUrl() && (
          <img src={getMediaUrl()} alt="" className="w-16 h-16 mx-auto mb-4 rounded-xl" />
        )}
        {title && (
          <h2 className="text-2xl font-bold text-textPrimary mb-3">{title}</h2>
        )}
        {subtitle && (
          <p className="text-textSecondary mb-6">{subtitle}</p>
        )}
        {renderAction()}
      </div>
    );
  }

  // BADGE
  if (component_type === 'badge') {
    return (
      <JBadge 
        variant={style_config?.variant || 'default'}
        className={cn(style_config?.custom_class, className)}
      >
        {title}
      </JBadge>
    );
  }

  // BUTTON
  if (component_type === 'button') {
    return renderAction();
  }

  // Fallback
  return null;
}

// Hook para buscar configurações de uma página/seção
export function usePageUIConfig(pageName, sectionName = null) {
  return useQuery({
    queryKey: ['ui-config', pageName, sectionName],
    queryFn: async () => {
      const filter = { page_name: pageName };
      if (sectionName) filter.section_name = sectionName;
      
      const configs = await base44.entities.UIComponentConfig.filter(
        filter,
        'order',
        100
      );
      
      return configs.filter(c => c.visibility?.is_active !== false);
    },
  });
}

// Componente que renderiza uma seção inteira
export function ConfigurableSection({ pageName, sectionName, className, children }) {
  const { data: configs = [], isLoading } = usePageUIConfig(pageName, sectionName);

  if (isLoading) return null;
  
  // Se não tem configs, renderiza children como fallback
  if (configs.length === 0) return children || null;

  return (
    <div className={className}>
      {configs.map((config) => (
        <ConfigurableUIComponent key={config.id} config={config} />
      ))}
    </div>
  );
}