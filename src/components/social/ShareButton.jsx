import React, { useState } from 'react';
import { 
  Share2, Link2, Check, X, Download,
  Twitter, MessageCircle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import JButton from "@/components/ui/JButton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Social platform configs
const PLATFORMS = {
  twitter: {
    name: 'Twitter / X',
    icon: Twitter,
    color: 'hover:bg-black hover:text-white',
    share: (url, text) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
  },
  whatsapp: {
    name: 'WhatsApp',
    icon: MessageCircle,
    color: 'hover:bg-green-600 hover:text-white',
    share: (url, text) => `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`
  },
  telegram: {
    name: 'Telegram',
    icon: () => (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
      </svg>
    ),
    color: 'hover:bg-blue-500 hover:text-white',
    share: (url, text) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
  },
  facebook: {
    name: 'Facebook',
    icon: () => (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
    color: 'hover:bg-blue-600 hover:text-white',
    share: (url, text) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`
  },
  linkedin: {
    name: 'LinkedIn',
    icon: () => (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
      </svg>
    ),
    color: 'hover:bg-blue-700 hover:text-white',
    share: (url, text) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
  },
};

export default function ShareButton({ 
  title = "Confira isso na Jestfly!",
  description = "",
  url,
  image,
  type = "post", // post, nft, achievement, profile
  variant = "icon", // icon, button, inline
  className
}) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);

  const shareUrl = url || window.location.href;
  const shareText = description ? `${title} - ${description}` : title;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('Link copiado!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Erro ao copiar link');
    }
  };

  const handleShare = (platform) => {
    const config = PLATFORMS[platform];
    if (config) {
      const shareLink = config.share(shareUrl, shareText);
      window.open(shareLink, '_blank', 'width=600,height=400');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          toast.error('Erro ao compartilhar');
        }
      }
    }
  };

  const TriggerButton = () => {
    if (variant === 'button') {
      return (
        <JButton variant="secondary" size="sm" className={className}>
          <Share2 className="h-4 w-4 mr-2" />
          Compartilhar
        </JButton>
      );
    }
    
    if (variant === 'inline') {
      return (
        <button className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-textSecondary",
          "hover:text-primary hover:bg-primary/5 transition-all",
          className
        )}>
          <Share2 className="h-4 w-4" />
          <span className="text-sm font-medium">Compartilhar</span>
        </button>
      );
    }

    return (
      <button className={cn(
        "p-2 rounded-lg text-textSecondary hover:text-primary hover:bg-primary/10 transition-colors",
        className
      )}>
        <Share2 className="h-4 w-4" />
      </button>
    );
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <div>
            <TriggerButton />
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-surface border-borderSubtle w-52">
          {/* Native share (mobile) */}
          {navigator.share && (
            <>
              <DropdownMenuItem 
                onClick={handleNativeShare}
                className="text-textSecondary hover:text-textPrimary cursor-pointer"
              >
                <Share2 className="h-4 w-4 mr-3" />
                Compartilhar...
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-borderSubtle" />
            </>
          )}

          {/* Social platforms */}
          {Object.entries(PLATFORMS).map(([key, platform]) => {
            const Icon = platform.icon;
            return (
              <DropdownMenuItem 
                key={key}
                onClick={() => handleShare(key)}
                className={cn(
                  "text-textSecondary cursor-pointer transition-colors",
                  platform.color
                )}
              >
                <Icon className="h-4 w-4 mr-3" />
                {platform.name}
              </DropdownMenuItem>
            );
          })}

          <DropdownMenuSeparator className="bg-borderSubtle" />

          {/* Copy link */}
          <DropdownMenuItem 
            onClick={handleCopyLink}
            className="text-textSecondary hover:text-textPrimary cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 mr-3 text-emerald-400" />
                <span className="text-emerald-400">Copiado!</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4 mr-3" />
                Copiar Link
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

// Quick share for specific platforms
export function QuickShareButtons({ url, title, description, className }) {
  const shareUrl = url || window.location.href;
  const shareText = description ? `${title} - ${description}` : title;

  const handleShare = (platform) => {
    const config = PLATFORMS[platform];
    if (config) {
      const shareLink = config.share(shareUrl, shareText);
      window.open(shareLink, '_blank', 'width=600,height=400');
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {['twitter', 'whatsapp', 'telegram'].map(platform => {
        const config = PLATFORMS[platform];
        const Icon = config.icon;
        return (
          <button
            key={platform}
            onClick={() => handleShare(platform)}
            className={cn(
              "p-2 rounded-lg bg-surface border border-borderSubtle transition-all",
              config.color
            )}
            title={config.name}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}