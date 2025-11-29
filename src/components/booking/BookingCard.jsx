import React from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, Clock, User, Video, Check, X, 
  MessageSquare, ExternalLink, MoreVertical, Coins
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';
import CalendarSyncButton from '@/components/booking/CalendarSyncButton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const STATUS_CONFIG = {
  pending: {
    label: 'Pendente',
    color: 'bg-amber-500/20 text-amber-400',
    icon: Clock,
  },
  accepted: {
    label: 'Confirmado',
    color: 'bg-green-500/20 text-green-400',
    icon: Check,
  },
  rejected: {
    label: 'Recusado',
    color: 'bg-red-500/20 text-red-400',
    icon: X,
  },
  completed: {
    label: 'Concluído',
    color: 'bg-blue-500/20 text-blue-400',
    icon: Check,
  },
  cancelled: {
    label: 'Cancelado',
    color: 'bg-gray-500/20 text-gray-400',
    icon: X,
  },
};

const TYPE_LABELS = {
  consultation: 'Consultoria',
  performance: 'Performance',
  collaboration: 'Colaboração',
  interview: 'Entrevista',
  custom: 'Outro',
};

export default function BookingCard({
  booking,
  isArtistView = false,
  onAccept,
  onReject,
  onCancel,
  onComplete,
  onMessage,
  compact = false,
}) {
  const status = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
  const StatusIcon = status.icon;

  const showActions = isArtistView
    ? booking.status === 'pending' || booking.status === 'accepted'
    : booking.status === 'pending' || booking.status === 'accepted';

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all">
        <JAvatar
          src={isArtistView ? null : booking.artist_avatar}
          fallback={isArtistView ? booking.requester_name : booking.artist_name}
          size="sm"
        />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-white text-sm truncate">{booking.title}</p>
          <p className="text-xs text-gray-500">
            {format(parseISO(booking.date), "dd/MM")} • {booking.time_slot}
          </p>
        </div>
        <JBadge className={status.color} size="sm">
          {status.label}
        </JBadge>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="group"
    >
      <GlassCard hover glow glowColor="purple">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <JAvatar
              src={isArtistView ? null : booking.artist_avatar}
              fallback={isArtistView ? booking.requester_name : booking.artist_name}
              size="default"
            />
            <div>
              <h4 className="font-semibold text-white">{booking.title}</h4>
              <p className="text-sm text-gray-400">
                {isArtistView ? booking.requester_name : booking.artist_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <JBadge className={status.color}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {status.label}
            </JBadge>

            {showActions && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                    <MoreVertical className="h-4 w-4 text-gray-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {isArtistView && booking.status === 'pending' && (
                    <>
                      <DropdownMenuItem onClick={() => onAccept?.(booking)}>
                        <Check className="h-4 w-4 mr-2 text-green-400" />
                        Aceitar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onReject?.(booking)}>
                        <X className="h-4 w-4 mr-2 text-red-400" />
                        Recusar
                      </DropdownMenuItem>
                    </>
                  )}
                  {booking.status === 'accepted' && (
                    <>
                      {isArtistView && (
                        <DropdownMenuItem onClick={() => onComplete?.(booking)}>
                          <Check className="h-4 w-4 mr-2 text-blue-400" />
                          Marcar como Concluído
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => onCancel?.(booking)}>
                        <X className="h-4 w-4 mr-2 text-red-400" />
                        Cancelar
                      </DropdownMenuItem>
                    </>
                  )}
                  {!isArtistView && booking.status === 'pending' && (
                    <DropdownMenuItem onClick={() => onCancel?.(booking)}>
                      <X className="h-4 w-4 mr-2 text-red-400" />
                      Cancelar Pedido
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-3 mb-4">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-400">
              <Calendar className="h-4 w-4" />
              {format(parseISO(booking.date), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <Clock className="h-4 w-4" />
              {booking.time_slot}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <JBadge variant="secondary">
              {TYPE_LABELS[booking.booking_type] || booking.booking_type}
            </JBadge>
            <span className="text-sm text-gray-500">
              {booking.duration_minutes} min
            </span>
            {booking.price > 0 && (
              <span className="flex items-center gap-1 text-sm text-amber-400">
                <Coins className="h-3.5 w-3.5" />
                {booking.price} JC
              </span>
            )}
          </div>

          {booking.description && (
            <p className="text-sm text-gray-400 line-clamp-2">
              {booking.description}
            </p>
          )}

          {booking.notes && (
            <div className="p-3 rounded-lg bg-white/5 text-sm text-gray-400">
              <span className="text-gray-500">Notas:</span> {booking.notes}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 flex-wrap">
          {booking.status === 'accepted' && booking.meeting_link && (
            <a 
              href={booking.meeting_link} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex-1"
            >
              <JButton className="w-full gap-2">
                <Video className="h-4 w-4" />
                Entrar na Reunião
                <ExternalLink className="h-3 w-3" />
              </JButton>
            </a>
          )}

          {/* Google Calendar Sync Button */}
          {isArtistView && booking.status === 'accepted' && !booking.calendar_synced && (
            <CalendarSyncButton booking={booking} />
          )}

          {isArtistView && booking.status === 'pending' && (
            <>
              <JButton className="flex-1 gap-2" onClick={() => onAccept?.(booking)}>
                <Check className="h-4 w-4" />
                Aceitar
              </JButton>
              <JButton variant="danger" className="gap-2" onClick={() => onReject?.(booking)}>
                <X className="h-4 w-4" />
                Recusar
              </JButton>
            </>
          )}

          {!isArtistView && (
            <JButton variant="secondary" className="gap-2" onClick={() => onMessage?.(booking)}>
              <MessageSquare className="h-4 w-4" />
              Mensagem
            </JButton>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}