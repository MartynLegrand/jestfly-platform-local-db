import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Booking Reminder Cron - Envia lembretes de bookings
 * Roda a cada hora para processar lembretes pendentes
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date().toISOString();
    const reminders = await base44.asServiceRole.entities.BookingReminder.filter({
      sent: false,
    });

    const toSend = reminders.filter(r => r.scheduled_at <= now);

    let sent = 0;
    let skipped = 0;

    for (const reminder of toSend) {
      const booking = await base44.asServiceRole.entities.Booking.get(reminder.booking_id);
      
      if (!booking || booking.status === 'cancelled') {
        await base44.asServiceRole.entities.BookingReminder.update(reminder.id, { sent: true });
        skipped++;
        continue;
      }

      const timeLabel = reminder.reminder_type === '24h' ? '24 horas' : '1 hora';
      
      await base44.asServiceRole.entities.Notification.create({
        user_id: reminder.user_id,
        type: 'booking',
        title: '⏰ Lembrete de Booking',
        message: `Seu booking "${booking.title}" começa em ${timeLabel}`,
        icon: 'Clock',
        color: 'amber',
        priority: 'high',
        action_url: reminder.user_id === booking.artist_id ? '/ArtistBookings' : '/FanBookings',
      });

      await base44.asServiceRole.entities.BookingReminder.update(reminder.id, {
        sent: true,
        sent_at: new Date().toISOString(),
      });

      sent++;
    }

    return Response.json({
      success: true,
      remindersSent: sent,
      remindersSkipped: skipped,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Booking reminder cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});