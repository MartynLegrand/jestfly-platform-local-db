import React from 'react';
import { ExternalLink, Play, Music, Youtube } from "lucide-react";
import { cn } from "@/lib/utils";

const PLATFORM_CONFIG = {
  youtube: {
    icon: Youtube,
    color: 'text-red-500',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    name: 'YouTube'
  },
  spotify: {
    icon: Music,
    color: 'text-green-500',
    bg: 'bg-green-500/10',
    border: 'border-green-500/20',
    name: 'Spotify'
  },
  instagram: {
    icon: null,
    color: 'text-pink-500',
    bg: 'bg-pink-500/10',
    border: 'border-pink-500/20',
    name: 'Instagram'
  },
  tiktok: {
    icon: null,
    color: 'text-white',
    bg: 'bg-white/10',
    border: 'border-white/20',
    name: 'TikTok'
  },
  twitter: {
    icon: null,
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
    border: 'border-blue-400/20',
    name: 'X/Twitter'
  },
  soundcloud: {
    icon: Music,
    color: 'text-orange-500',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/20',
    name: 'SoundCloud'
  },
  news: {
    icon: ExternalLink,
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
    border: 'border-blue-400/20',
    name: 'Notícia'
  }
};

// Extrair ID do YouTube da URL
const getYoutubeId = (url) => {
  const match = url?.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
};

export default function ExternalLinkPreview({ 
  url, 
  platform, 
  thumbnail, 
  title, 
  compact = false,
  playable = true 
}) {
  const config = PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.news;
  const Icon = config.icon;
  const youtubeId = platform === 'youtube' ? getYoutubeId(url) : null;
  
  // Se for YouTube e temos o ID, mostrar embed
  if (platform === 'youtube' && youtubeId && playable) {
    return (
      <div className="rounded-xl overflow-hidden bg-black">
        <div className="aspect-video">
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {title && (
          <div className="p-3 bg-surface/50">
            <div className="flex items-center gap-2">
              <Youtube className="h-4 w-4 text-red-500" />
              <span className="text-sm text-textPrimary font-medium line-clamp-1">{title}</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Preview com thumbnail
  if (thumbnail) {
    return (
      <a 
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "block rounded-xl overflow-hidden border transition-all hover:scale-[1.01]",
          config.border
        )}
      >
        <div className="relative">
          <img 
            src={thumbnail} 
            alt={title || ''} 
            className={cn(
              "w-full object-cover",
              compact ? "h-32" : "h-48"
            )}
          />
          {playable && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity">
              <div className={cn("w-12 h-12 rounded-full flex items-center justify-center", config.bg)}>
                <Play className={cn("h-5 w-5 ml-0.5", config.color)} fill="currentColor" />
              </div>
            </div>
          )}
          <div className={cn(
            "absolute top-2 left-2 px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1",
            config.bg, config.color
          )}>
            {Icon && <Icon className="h-3 w-3" />}
            {config.name}
          </div>
        </div>
        {title && (
          <div className="p-3 bg-surface/80">
            <p className="text-sm text-textPrimary font-medium line-clamp-2">{title}</p>
          </div>
        )}
      </a>
    );
  }

  // Link simples
  return (
    <a 
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg border transition-all hover:bg-surface/50",
        config.border
      )}
    >
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", config.bg)}>
        {Icon ? <Icon className={cn("h-5 w-5", config.color)} /> : <ExternalLink className={cn("h-5 w-5", config.color)} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-textPrimary truncate">{title || url}</p>
        <p className="text-xs text-textSecondary">{config.name}</p>
      </div>
      <ExternalLink className="h-4 w-4 text-textSecondary" />
    </a>
  );
}