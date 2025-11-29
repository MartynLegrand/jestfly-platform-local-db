/**
 * LiveStreamCard - Card de preview de live
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Radio, Eye, Clock, Calendar, Lock, Ticket, Play } from 'lucide-react';
import { createPageUrl } from "@/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function LiveStreamCard({
  stream,
  variant = 'default', // default, compact, featured
  onClick,
  className = '',
}) {
  const isLive = stream.status === 'live';
  const isScheduled = stream.status === 'scheduled';
  const isEnded = stream.status === 'ended';
  const hasAccess = stream.visibility === 'public' && !stream.ticket_price;

  const scheduledDate = stream.scheduled_start ? new Date(stream.scheduled_start) : null;
  const isUpcoming = scheduledDate && isAfter(scheduledDate, new Date());

  // Visibility labels
  const visibilityConfig = {
    public: { label: 'Público', icon: null },
    followers: { label: 'Seguidores', icon: Lock },
    nft_holders: { label: 'NFT Holders', icon: Lock },
    ticket: { label: `${stream.ticket_price} JC`, icon: Ticket },
  };

  const visibility = visibilityConfig[stream.visibility] || visibilityConfig.public;
  const VisibilityIcon = visibility.icon;

  if (variant === 'compact') {
    return (
      <motion.div
        whileHover={{ scale: 1.02 }}
        className={cn("cursor-pointer", className)}
        onClick={onClick}
      >
        <GlassCard padding="sm" hover glow={isLive} glowColor="pink">
          <div className="flex gap-3">
            {/* Thumbnail */}
            <div className="relative w-24 h-16 rounded-lg overflow-hidden shrink-0">
              {stream.thumbnail_url ? (
                <img 
                  src={stream.thumbnail_url} 
                  alt={stream.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-surface flex items-center justify-center">
                  <Radio className="h-6 w-6 text-gray-600" />
                </div>
              )}
              
              {isLive && (
                <div className="absolute top-1 left-1">
                  <JBadge variant="danger" size="sm" className="animate-pulse">
                    LIVE
                  </JBadge>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-sm truncate">{stream.title}</h4>
              <p className="text-xs text-gray-400 truncate">{stream.artist_name}</p>
              
              <div className="flex items-center gap-2 mt-1">
                {isLive && (
                  <span className="flex items-center gap-1 text-xs text-red-400">
                    <Eye className="h-3 w-3" />
                    {stream.viewer_count || 0}
                  </span>
                )}
                
                {isScheduled && scheduledDate && (
                  <span className="text-xs text-gray-500">
                    {format(scheduledDate, "dd/MM HH:mm")}
                  </span>
                )}
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    );
  }

  if (variant === 'featured') {
    return (
      <motion.div
        whileHover={{ scale: 1.01 }}
        className={cn("cursor-pointer", className)}
        onClick={onClick}
      >
        <GlassCard padding="none" hover glow={isLive} glowColor="pink" className="overflow-hidden">
          {/* Large thumbnail */}
          <div className="relative aspect-video">
            {stream.thumbnail_url ? (
              <img 
                src={stream.thumbnail_url} 
                alt={stream.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-purple-900/50 to-pink-900/50 flex items-center justify-center">
                <Radio className="h-16 w-16 text-gray-600" />
              </div>
            )}
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            
            {/* Live badge */}
            {isLive && (
              <div className="absolute top-4 left-4">
                <JBadge variant="danger" className="animate-pulse">
                  <Radio className="h-3 w-3 mr-1" />
                  AO VIVO
                </JBadge>
              </div>
            )}

            {/* Viewers */}
            {isLive && (
              <div className="absolute top-4 right-4">
                <JBadge variant="secondary">
                  <Eye className="h-3 w-3 mr-1" />
                  {stream.viewer_count?.toLocaleString() || 0}
                </JBadge>
              </div>
            )}

            {/* Play button */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                <Play className="h-8 w-8 text-white ml-1" />
              </div>
            </div>

            {/* Content */}
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="flex items-end justify-between">
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">{stream.title}</h3>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={stream.artist_avatar} />
                      <AvatarFallback>{stream.artist_name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-gray-300">{stream.artist_name}</span>
                  </div>
                </div>

                {VisibilityIcon && (
                  <JBadge variant="warning">
                    <VisibilityIcon className="h-3 w-3 mr-1" />
                    {visibility.label}
                  </JBadge>
                )}
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    );
  }

  // Default variant
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={cn("cursor-pointer", className)}
      onClick={onClick}
    >
      <GlassCard padding="none" hover glow={isLive} glowColor="pink" className="overflow-hidden">
        {/* Thumbnail */}
        <div className="relative aspect-video">
          {stream.thumbnail_url ? (
            <img 
              src={stream.thumbnail_url} 
              alt={stream.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-surface flex items-center justify-center">
              <Radio className="h-10 w-10 text-gray-600" />
            </div>
          )}
          
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          
          {/* Status badge */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            {isLive && (
              <JBadge variant="danger" className="animate-pulse">
                <Radio className="h-3 w-3 mr-1" />
                LIVE
              </JBadge>
            )}
            
            {isScheduled && (
              <JBadge variant="secondary">
                <Calendar className="h-3 w-3 mr-1" />
                Agendada
              </JBadge>
            )}
            
            {isEnded && (
              <JBadge variant="secondary">
                Encerrada
              </JBadge>
            )}
          </div>

          {/* Viewers / Duration */}
          <div className="absolute top-3 right-3">
            {isLive && (
              <JBadge variant="secondary">
                <Eye className="h-3 w-3 mr-1" />
                {stream.viewer_count || 0}
              </JBadge>
            )}
            
            {isEnded && stream.duration_minutes > 0 && (
              <JBadge variant="secondary">
                <Clock className="h-3 w-3 mr-1" />
                {stream.duration_minutes}min
              </JBadge>
            )}
          </div>

          {/* Access badge */}
          {VisibilityIcon && (
            <div className="absolute bottom-3 right-3">
              <JBadge variant="warning">
                <VisibilityIcon className="h-3 w-3 mr-1" />
                {visibility.label}
              </JBadge>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-white truncate mb-1">{stream.title}</h3>
          
          <div className="flex items-center gap-2 mb-3">
            <Avatar className="h-5 w-5">
              <AvatarImage src={stream.artist_avatar} />
              <AvatarFallback className="text-xs">{stream.artist_name?.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="text-sm text-gray-400 truncate">{stream.artist_name}</span>
          </div>

          {/* Schedule info */}
          {isScheduled && scheduledDate && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar className="h-3 w-3" />
              {format(scheduledDate, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })}
              {isUpcoming && (
                <span className="text-primary ml-1">
                  ({formatDistanceToNow(scheduledDate, { locale: ptBR, addSuffix: true })})
                </span>
              )}
            </div>
          )}

          {/* Stats for ended */}
          {isEnded && (
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {stream.total_views || 0} views
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                Pico: {stream.peak_viewers || 0}
              </span>
            </div>
          )}

          {/* Category */}
          {stream.category && (
            <JBadge variant="outline" size="sm" className="mt-2">
              {stream.category}
            </JBadge>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}