/**
 * CalendarSyncButton - Botão para sincronizar booking com Google Calendar
 * Integrado com o backend function googleCalendarSync
 */

import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Calendar, Check, Loader2, ExternalLink, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import JButton from '@/components/ui/JButton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function CalendarSyncButton({ booking, onSynced }) {
  const [showSuccess, setShowSuccess] = useState(false);
  const [meetLink, setMeetLink] = useState(null);

  const syncMutation = useMutation({
    mutationFn: async () => {
      if (!booking) throw new Error('Booking não encontrado');

      // Parse date and time to ISO format
      const startDateTime = new Date(`${booking.date}T${booking.start_time || '09:00'}:00`);
      const endDateTime = new Date(`${booking.date}T${booking.end_time || '10:00'}:00`);

      // Call the backend function
      const response = await base44.functions.invoke('googleCalendarSync', {
        booking_id: booking.id,
        title: booking.title,
        description: `${booking.description || ''}\n\nBooking: ${booking.booking_type}\nCom: ${booking.fan_name || booking.artist_name}`,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        attendee_email: booking.fan_email || booking.requester_email,
      });

      return response.data;
    },
    onSuccess: (data) => {
      if (data.meeting_link) {
        setMeetLink(data.meeting_link);
      }
      setShowSuccess(true);
      toast.success('Evento sincronizado com Google Calendar!');
      onSynced?.();
    },
    onError: (error) => {
      const errorMessage = error?.response?.data?.message || error.message;
      
      if (errorMessage?.includes('not connected')) {
        toast.error('Google Calendar não conectado. Conecte nas configurações.');
      } else {
        toast.error('Erro ao sincronizar: ' + errorMessage);
      }
    },
  });

  const handleSync = () => {
    syncMutation.mutate();
  };

  // If already synced
  if (booking?.calendar_synced) {
    return (
      <div className="flex items-center gap-2">
        <JButton variant="success" size="sm" disabled className="gap-2">
          <Check className="h-4 w-4" />
          Sincronizado
        </JButton>
        {booking.meeting_link && (
          <JButton 
            variant="secondary" 
            size="sm" 
            className="gap-2"
            onClick={() => window.open(booking.meeting_link, '_blank')}
          >
            <ExternalLink className="h-4 w-4" />
            Meet
          </JButton>
        )}
      </div>
    );
  }

  return (
    <>
      <JButton
        variant="secondary"
        size="sm"
        onClick={handleSync}
        disabled={syncMutation.isPending}
        className="gap-2"
      >
        {syncMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Calendar className="h-4 w-4" />
        )}
        Sincronizar Calendário
      </JButton>

      {/* Success Modal */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-textPrimary">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Check className="h-5 w-5 text-emerald-400" />
              </div>
              Evento Criado!
            </DialogTitle>
            <DialogDescription className="text-textSecondary">
              O booking foi adicionado ao seu Google Calendar
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="p-4 rounded-xl bg-surface border border-borderSubtle">
              <h4 className="font-medium text-textPrimary mb-2">{booking?.title}</h4>
              <p className="text-sm text-textSecondary">
                {booking?.date} às {booking?.start_time}
              </p>
            </div>

            {meetLink && (
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <p className="text-sm text-blue-400 mb-2 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Link do Google Meet criado:
                </p>
                <a 
                  href={meetLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-blue-300 hover:underline break-all"
                >
                  {meetLink}
                </a>
              </div>
            )}

            <JButton 
              className="w-full" 
              onClick={() => setShowSuccess(false)}
            >
              Fechar
            </JButton>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}