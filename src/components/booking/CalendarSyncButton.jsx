import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Calendar, Check, Loader2, ExternalLink, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function CalendarSyncButton({ 
  booking, 
  onSync,
  variant = "outline",
  size = "sm",
  className 
}) {
  const [syncing, setSyncing] = useState(false);
  const [synced, setSynced] = useState(booking?.calendar_synced || false);

  const handleSync = async () => {
    if (!booking || synced) return;

    setSyncing(true);

    try {
      // Preparar dados do evento
      const startDateTime = new Date(`${booking.date}T${booking.start_time}`);
      const endDateTime = new Date(`${booking.date}T${booking.end_time}`);

      const response = await base44.functions.invoke('googleCalendarSync', {
        booking_id: booking.id,
        title: `🎵 ${booking.title || 'Booking Jestfly'}`,
        description: `Booking com ${booking.fan_name || 'Fan'}\n\n${booking.description || ''}`,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        attendee_email: booking.fan_email
      });

      if (response.data?.success) {
        setSynced(true);
        toast.success('Evento adicionado ao Google Calendar!', {
          description: response.data.meeting_link ? 'Link do Google Meet criado' : undefined,
          action: response.data.html_link ? {
            label: 'Ver evento',
            onClick: () => window.open(response.data.html_link, '_blank')
          } : undefined
        });
        onSync?.(response.data);
      } else {
        throw new Error(response.data?.error || 'Erro ao sincronizar');
      }

    } catch (error) {
      console.error('Erro ao sincronizar com calendário:', error);
      
      if (error.message?.includes('not connected')) {
        toast.error('Google Calendar não conectado', {
          description: 'Conecte sua conta nas configurações'
        });
      } else {
        toast.error('Erro ao sincronizar', {
          description: error.message
        });
      }
    } finally {
      setSyncing(false);
    }
  };

  if (synced) {
    return (
      <Button
        variant="ghost"
        size={size}
        disabled
        className={cn("text-emerald-400 gap-2", className)}
      >
        <Check className="w-4 h-4" />
        Sincronizado
      </Button>
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleSync}
      disabled={syncing}
      className={cn("gap-2", className)}
    >
      {syncing ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Calendar className="w-4 h-4" />
      )}
      {syncing ? 'Sincronizando...' : 'Adicionar ao Calendário'}
    </Button>
  );
}