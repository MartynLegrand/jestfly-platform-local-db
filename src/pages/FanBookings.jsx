import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Calendar, Clock, Video, X, CheckCircle, XCircle,
  AlertCircle, ExternalLink, Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { bookingService } from "@/components/services/BookingService";

const STATUS_CONFIG = {
  pending: { label: 'Pendente', color: 'warning', icon: Clock },
  accepted: { label: 'Confirmado', color: 'success', icon: CheckCircle },
  rejected: { label: 'Recusado', color: 'danger', icon: XCircle },
  completed: { label: 'Concluído', color: 'info', icon: CheckCircle },
  cancelled: { label: 'Cancelado', color: 'secondary', icon: X },
};

export default function FanBookings() {
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['fan-bookings', user?.email],
    queryFn: () => bookingService.getBookingsForFan(user.email),
    enabled: !!user?.email,
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId) => bookingService.cancelBooking(bookingId, user.email, 'Cancelado pelo fã'),
    onSuccess: () => {
      queryClient.invalidateQueries(['fan-bookings']);
      queryClient.invalidateQueries(['wallet']);
      toast.success('Booking cancelado e reembolso processado');
    },
    onError: (err) => toast.error(err.message),
  });

  const upcomingBookings = bookings.filter(b => 
    b.status === 'accepted' && new Date(b.date) >= new Date()
  );

  const pastBookings = bookings.filter(b => 
    b.status === 'completed' || (b.status === 'accepted' && new Date(b.date) < new Date())
  );

  const pendingBookings = bookings.filter(b => b.status === 'pending');
  const cancelledBookings = bookings.filter(b => ['cancelled', 'rejected'].includes(b.status));

  return (
    <PageShell
      title="Meus Bookings"
      subtitle="Agende e gerencie seus encontros com artistas"
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Calendar}
          title="Seus Agendamentos"
          subtitle={`${bookings.length} bookings no total`}
          gradient="from-blue-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />

        <Tabs defaultValue="upcoming">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="upcoming">
              <Calendar className="w-4 h-4 mr-2" />
              Próximos ({upcomingBookings.length})
            </TabsTrigger>
            <TabsTrigger value="pending">
              <Clock className="w-4 h-4 mr-2" />
              Pendentes ({pendingBookings.length})
            </TabsTrigger>
            <TabsTrigger value="past">
              <CheckCircle className="w-4 h-4 mr-2" />
              Anteriores ({pastBookings.length})
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              <XCircle className="w-4 h-4 mr-2" />
              Cancelados ({cancelledBookings.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4">
            {upcomingBookings.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum booking próximo</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {upcomingBookings.map(booking => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onCancel={() => cancelMutation.mutate(booking.id)}
                    showCancel
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pending" className="mt-4">
            {pendingBookings.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Clock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum booking pendente</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {pendingBookings.map(booking => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onCancel={() => cancelMutation.mutate(booking.id)}
                    showCancel
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4">
            {pastBookings.length === 0 ? (
              <GlassCard className="text-center py-12">
                <CheckCircle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum booking anterior</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {pastBookings.map(booking => (
                  <BookingCard key={booking.id} booking={booking} isPast />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="cancelled" className="mt-4">
            {cancelledBookings.length === 0 ? (
              <GlassCard className="text-center py-12">
                <XCircle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum booking cancelado</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {cancelledBookings.map(booking => (
                  <BookingCard key={booking.id} booking={booking} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function BookingCard({ booking, onCancel, showCancel, isPast }) {
  const statusConfig = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
  const Icon = statusConfig.icon;

  return (
    <GlassCard hover>
      <div className="flex items-start gap-4">
        <JAvatar
          src={booking.artist_avatar}
          fallback={booking.artist_name}
          size="lg"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h4 className="font-semibold text-textPrimary">{booking.title}</h4>
              <p className="text-sm text-textSecondary">com {booking.artist_name}</p>
            </div>
            <JBadge variant={statusConfig.color} className="shrink-0">
              <Icon className="w-3 h-3 mr-1" />
              {statusConfig.label}
            </JBadge>
          </div>

          <div className="flex flex-wrap gap-3 text-sm text-textSecondary mb-3">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {moment(booking.date).format('DD/MM/YYYY')}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {booking.start_time} - {booking.end_time}
            </span>
            {booking.price > 0 && (
              <span className="text-amber-400 font-medium">
                {booking.price} JC
              </span>
            )}
          </div>

          {booking.description && (
            <p className="text-sm text-textSecondary mb-3">{booking.description}</p>
          )}

          {booking.meeting_link && booking.status === 'accepted' && (
            <a
              href={booking.meeting_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline mb-2"
            >
              <Video className="w-4 h-4" />
              Link da reunião
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          {showCancel && !isPast && (
            <div className="flex gap-2 mt-3">
              <JButton
                variant="danger"
                size="sm"
                onClick={onCancel}
              >
                <X className="w-4 h-4 mr-1" />
                Cancelar Booking
              </JButton>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
}