import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Users, Clock, Lock, Ticket, Calendar } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';

import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';
import JButton from '@/components/ui/JButton';

const CATEGORY_LABELS = {
  performance: 'Performance',
  talk: 'Talk Show',
  tutorial: 'Tutorial',
  qa: 'Q&A',
  listening_party: 'Listening Party',
  behind_scenes: 'Bastidores',
  premiere: 'Première',
  other: 'Outro',
};

const CATEGORY_COLORS = {
  performance: 'bg-purple-500/20 text-purple-400',
  talk: 'bg-blue-500/20 text-blue-400',
  tutorial: 'bg-green-500/20 text-green-400',
  qa: 'bg-amber-500/20 text-amber-400',
  listening_party: 'bg-pink-500/20 text-pink-400',
  behind_scenes: 'bg-orange-500/20 text-orange-400',
  premiere: 'bg-red-500/20 text-red-400',
  other: 'bg-gray-500/20 text-gray-400',
};

export default function LiveStreamCard({ stream, onWatch, compact = false }) {
  const isLive = stream.status === 'live';
  const isScheduled = stream.status === 'scheduled';
  const hasTicket = stream.ticket_price > 0;
  const hasNFTGate = stream.nft_gate?.enabled;

  if (compact) {
    return (
      <Link to={createPageUrl(`FanLive?stream=${stream.id}`)}>
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all">
          <div className="relative">
            <img
              src={stream.thumbnail_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${stream.id}`}
              alt={stream.title}
              className="w-16 h-12 rounded-lg object-cover"
            />
            {isLive && (
              <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-red-500 text-white text-[10px] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-white text-sm truncate">{stream.title}</p>
            <p className="text-xs text-gray-500">{stream.artist_name}</p>
          </div>
          {isLive && (
            <div className="flex items-center gap-1 text-red-400 text-sm">
              <Users className="h-3 w-3" />
              {stream.viewer_count || 0}
            </div>
          )}
        </div>
      </Link>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <GlassCard padding="none" className="overflow-hidden">
        {/* Thumbnail */}
        <Link to={createPageUrl(`FanLive?stream=${stream.id}`)}>
          <div className="relative aspect-video overflow-hidden">
            <img
              src={stream.thumbnail_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${stream.id}`}
              alt={stream.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            {/* Live indicator */}
            {isLive && (
              <div className="absolute top-3 left-3 px-2 py-1 rounded-full bg-red-500 text-white text-xs font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                AO VIVO
              </div>
            )}

            {/* Scheduled indicator */}
            {isScheduled && (
              <div className="absolute top-3 left-3 px-2 py-1 rounded-full bg-blue-500/80 text-white text-xs font-medium flex items-center gap-1.5">
                <Calendar className="h-3 w-3" />
                {format(new Date(stream.scheduled_start), "dd/MM HH:mm")}
              </div>
            )}

            {/* Category */}
            <div className="absolute top-3 right-3">
              <JBadge className={CATEGORY_COLORS[stream.category]}>
                {CATEGORY_LABELS[stream.category]}
              </JBadge>
            </div>

            {/* Access restrictions */}
            <div className="absolute bottom-3 left-3 flex gap-2">
              {hasNFTGate && (
                <div className="px-2 py-1 rounded-full bg-purple-500/80 text-white text-xs flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  NFT
                </div>
              )}
              {hasTicket && (
                <div className="px-2 py-1 rounded-full bg-amber-500/80 text-white text-xs flex items-center gap-1">
                  <Ticket className="h-3 w-3" />
                  {stream.ticket_price} JC
                </div>
              )}
            </div>

            {/* Viewer count */}
            {isLive && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 text-white text-sm">
                <Users className="h-3 w-3 text-red-400" />
                {stream.viewer_count || 0}
              </div>
            )}

            {/* Play button overlay */}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Play className="h-8 w-8 text-white fill-white" />
              </div>
            </div>
          </div>
        </Link>

        {/* Info */}
        <div className="p-4 space-y-3">
          <div>
            <Link 
              to={createPageUrl(`FanLive?stream=${stream.id}`)}
              className="font-semibold text-white hover:text-purple-400 transition-colors line-clamp-1"
            >
              {stream.title}
            </Link>
            {stream.description && (
              <p className="text-xs text-gray-500 line-clamp-2 mt-1">{stream.description}</p>
            )}
          </div>

          {/* Artist */}
          <div className="flex items-center gap-2">
            <JAvatar 
              src={stream.artist_avatar} 
              fallback={stream.artist_name} 
              size="sm" 
            />
            <span className="text-sm text-gray-400">{stream.artist_name}</span>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            {isLive ? (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Começou {formatDistanceToNow(new Date(stream.actual_start || stream.created_date), { locale: ptBR })}
              </span>
            ) : isScheduled ? (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDistanceToNow(new Date(stream.scheduled_start), { addSuffix: true, locale: ptBR })}
              </span>
            ) : (
              <span>{stream.total_views || 0} views</span>
            )}
            
            {stream.duration_minutes > 0 && (
              <span>{stream.duration_minutes} min</span>
            )}
          </div>

          {/* Action */}
          <JButton 
            className="w-full gap-2" 
            onClick={() => onWatch?.(stream)}
            glow={isLive}
          >
            <Play className="h-4 w-4" />
            {isLive ? 'Assistir Agora' : isScheduled ? 'Lembrar' : 'Ver Gravação'}
          </JButton>
        </div>
      </GlassCard>
    </motion.div>
  );
}