import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * bookingReminderCron - Processa lembretes de bookings pendentes
 * 
 * Deve ser chamado periodicamente (ex: a cada 15 minutos via cron externo)
 * Envia emails e notificações para bookings próximos
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Auth check - only allow service role or admin
    let user;
    try {
      user = await base44.auth.me();
      if (user?.role !== 'admin') {
        return Response.json({ error: 'Admin only' }, { status: 403 });
      }
    } catch (e) {
      // Use service role if no user authenticated
    }

    const now = new Date();

    // Get pending reminders
    const pendingReminders = await base44.asServiceRole.entities.BookingReminder.filter({
      sent: false,
    });

    const toSend = pendingReminders.filter(r => 
      new Date(r.scheduled_at) <= now
    );

    const results = [];

    for (const reminder of toSend) {
      try {
        // Get booking
        const bookings = await base44.asServiceRole.entities.Booking.filter({ 
          id: reminder.booking_id 
        });
        const booking = bookings[0];

        if (!booking) {
          results.push({ reminderId: reminder.id, skipped: true, reason: 'Booking not found' });
          continue;
        }

        // Skip if cancelled
        if (booking.status === 'cancelled' || booking.status === 'rejected') {
          await base44.asServiceRole.entities.BookingReminder.update(reminder.id, {
            sent: true,
            sent_at: now.toISOString(),
          });
          results.push({ reminderId: reminder.id, skipped: true, reason: 'Booking cancelled' });
          continue;
        }

        const isArtist = reminder.user_id === booking.artist_id;
        const otherPartyName = isArtist 
          ? booking.fan_name || booking.requester_name 
          : booking.artist_name;

        // Create in-app notification
        await base44.asServiceRole.entities.Notification.create({
          user_id: reminder.user_id,
          type: 'booking',
          title: `⏰ Lembrete: ${booking.title}`,
          message: reminder.hours_before >= 24
            ? `Você tem um booking com ${otherPartyName} amanhã às ${booking.start_time}`
            : `Seu booking com ${otherPartyName} começa em ${reminder.hours_before} hora(s)`,
          icon: 'Calendar',
          color: 'blue',
          action_url: isArtist ? '/artist/bookings' : '/fan/bookings',
          entity_type: 'Booking',
          entity_id: booking.id,
          priority: reminder.hours_before <= 1 ? 'high' : 'normal',
        });

        // Send email if type is email
        if (reminder.reminder_type === 'email') {
          const profiles = await base44.asServiceRole.entities.Profile.filter({ 
            created_by: reminder.user_id 
          });
          const profile = profiles[0];

          await base44.asServiceRole.integrations.Core.SendEmail({
            to: reminder.user_id,
            subject: `Lembrete: ${booking.title} - ${booking.date}`,
            body: `
Olá ${profile?.display_name || 'usuário'},

Este é um lembrete do seu booking agendado:

📅 ${booking.title}
🗓️ Data: ${booking.date}
⏰ Horário: ${booking.start_time} - ${booking.end_time}
👤 Com: ${otherPartyName}

${booking.meeting_link ? `🔗 Link da reunião: ${booking.meeting_link}` : ''}

${booking.notes ? `📝 Notas: ${booking.notes}` : ''}

Até lá!
Equipe Jestfly
            `.trim()
          });
        }

        // Mark as sent
        await base44.asServiceRole.entities.BookingReminder.update(reminder.id, {
          sent: true,
          sent_at: now.toISOString(),
        });

        results.push({ 
          reminderId: reminder.id, 
          bookingId: booking.id,
          success: true 
        });

      } catch (error) {
        await base44.asServiceRole.entities.BookingReminder.update(reminder.id, {
          error_message: error.message,
        });

        results.push({ 
          reminderId: reminder.id, 
          success: false, 
          error: error.message 
        });
      }
    }

    return Response.json({
      success: true,
      processed: results.length,
      sent: results.filter(r => r.success).length,
      skipped: results.filter(r => r.skipped).length,
      failed: results.filter(r => !r.success && !r.skipped).length,
      results,
    });

  } catch (error) {
    console.error('Booking reminder cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});