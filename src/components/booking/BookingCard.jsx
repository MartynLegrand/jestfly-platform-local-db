import React from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, Clock, User, Video, Check, X, 
  MessageCircle, ExternalLink, MoreVertical
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import GlassCard from '@/components/ui/GlassCard';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const STATUS_CONFIG = {
  pending: { 
    label: 'Pendente', 
    color: 'text-amber-400', 
    bg: 'bg-amber-500/20',
    border: 'border-amber-500/30' 
  },
  accepted: { 
    label: 'Confirmado', 
    color: 'text-emerald-400', 
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-500/30' 
  },
  rejected: { 
    label: 'Recusado', 
    color: 'text-red-400', 
    bg: 'bg-red-500/20',
    border: 'border-red-500/30' 
  },
  completed: { 
    label: 'Concluído', 
    color: 'text-blue-400', 
    bg: 'bg-blue-500/20',
    border: 'border-blue-500/30' 
  },
  cancelled: { 
    label: 'Cancelado', 
    color: 'text-gray-400', 
    bg: 'bg-gray-500/20',
    border: 'border-gray-500/30' 
  },
};

export default function BookingCard({
  booking,
  viewAs = 'requester', // 'requester' | 'artist'
  onAccept,
  onReject,
  onCancel,
  onComplete,
  onMessage,
}) {
  const statusConfig = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
  const isArtist = viewAs === 'artist';
  const isPending = booking.status === 'pending';
  const isAccepted = booking.status === 'accepted';
  const bookingDate = booking.date ? new Date(booking.date) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
    >
      <GlassCard 
        hover 
        className={cn("relative", statusConfig.border)}
      >
        {/* Status Badge */}
        <div className="absolute top-4 right-4">
          <JBadge 
            variant="outline" 
            className={cn(statusConfig.bg, statusConfig.color, "border-0")}
          >
            {statusConfig.label}
          </JBadge>
        </div>

        {/* Header */}
        <div className="flex items-start gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
            <User className="h-6 w-6 text-purple-400" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-white truncate pr-20">
              {booking.title}
            </h4>
            <p className="text-sm text-gray-400">
              {isArtist ? booking.requester_name : booking.artist_name}
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2 mb-4">
          {bookingDate && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-gray-300">
                {format(bookingDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
              </span>
            </div>
          )}
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-gray-500" />
            <span className="text-gray-300">
              {booking.time_slot} ({booking.duration_minutes}min)
            </span>
          </div>
          {booking.price > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">Valor:</span>
              <span className="text-purple-400 font-medium">{booking.price} JC</span>
            </div>
          )}
        </div>

        {/* Description */}
        {booking.description && (
          <p className="text-sm text-gray-500 mb-4 line-clamp-2">
            {booking.description}
          </p>
        )}

        {/* Meeting Link */}
        {booking.meeting_link && isAccepted && (
          <a
            href={booking.meeting_link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 transition-colors mb-4"
          >
            <Video className="h-4 w-4 text-blue-400" />
            <span className="text-sm text-blue-400">Entrar na reunião</span>
            <ExternalLink className="h-3 w-3 text-blue-400 ml-auto" />
          </a>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-4 border-t border-white/5">
          {/* Artist Actions */}
          {isArtist && isPending && (
            <>
              <JButton
                size="sm"
                onClick={() => onAccept?.(booking.id)}
                className="flex-1"
              >
                <Check className="h-4 w-4 mr-1" />
                Aceitar
              </JButton>
              <JButton
                size="sm"
                variant="ghost"
                onClick={() => onReject?.(booking.id)}
                className="text-red-400"
              >
                <X className="h-4 w-4 mr-1" />
                Recusar
              </JButton>
            </>
          )}

          {isArtist && isAccepted && (
            <JButton
              size="sm"
              onClick={() => onComplete?.(booking.id)}
              className="flex-1"
            >
              <Check className="h-4 w-4 mr-1" />
              Marcar como Concluído
            </JButton>
          )}

          {/* Common Actions */}
          {(isPending || isAccepted) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <JButton variant="ghost" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </JButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onMessage?.(booking)}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Enviar Mensagem
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onCancel?.(booking.id)}
                  className="text-red-400"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancelar Reserva
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* View details for past bookings */}
          {!isPending && !isAccepted && (
            <span className="text-xs text-gray-500">
              {booking.status === 'completed' && 'Sessão concluída'}
              {booking.status === 'cancelled' && 'Reserva cancelada'}
              {booking.status === 'rejected' && 'Reserva recusada'}
            </span>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}