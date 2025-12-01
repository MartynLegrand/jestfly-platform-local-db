import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * bookingReminderCron - Envia lembretes de bookings
 * 
 * Deve ser chamado periodicamente (ex: a cada hora)
 * Verifica bookings próximos e envia notificações/emails
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const now = new Date();
    const results = [];

    // Buscar lembretes pendentes
    const pendingReminders = await base44.asServiceRole.entities.BookingReminder.filter({
      sent: false,
    });

    // Filtrar os que já passaram da hora de envio
    const dueReminders = pendingReminders.filter(r => {
      if (!r.scheduled_at) return false;
      return new Date(r.scheduled_at) <= now;
    });

    for (const reminder of dueReminders) {
      try {
        // Buscar booking
        const booking = await base44.asServiceRole.entities.Booking.get(reminder.booking_id);
        
        if (!booking || booking.status === 'cancelled') {
          // Booking cancelado, remover lembrete
          await base44.asServiceRole.entities.BookingReminder.delete(reminder.id);
          continue;
        }

        // Buscar usuário
        const profiles = await base44.asServiceRole.entities.Profile.filter({
          created_by: reminder.user_id,
        });
        const profile = profiles[0];

        // Enviar notificação in-app
        await base44.asServiceRole.entities.Notification.create({
          user_id: reminder.user_id,
          type: 'booking',
          title: `⏰ Lembrete: Booking em ${reminder.hours_before}h`,
          message: `Seu booking "${booking.title}" acontecerá em breve!`,
          icon: 'Calendar',
          color: 'blue',
          action_url: '/bookings',
          entity_type: 'Booking',
          entity_id: booking.id,
          priority: 'high',
        });

        // Enviar email (se configurado)
        if (reminder.reminder_type === 'email' && profile?.email) {
          try {
            const bookingDate = new Date(booking.booking_date || booking.date);
            const formattedDate = bookingDate.toLocaleDateString('pt-BR', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            await base44.asServiceRole.integrations.Core.SendEmail({
              to: profile.email || reminder.user_id,
              subject: `⏰ Lembrete: ${booking.title}`,
              body: `
                <h2>Olá ${profile?.display_name || 'JestFlyer'}!</h2>
                <p>Este é um lembrete do seu booking:</p>
                <div style="background: #1a1a2e; padding: 20px; border-radius: 12px; margin: 20px 0;">
                  <h3 style="color: #4F46E5; margin: 0;">${booking.title}</h3>
                  <p style="color: #8A8A95; margin: 10px 0 0 0;">
                    📅 ${formattedDate}<br/>
                    ⏱️ Duração: ${booking.duration_minutes || 30} minutos<br/>
                    ${booking.meeting_url ? `🔗 <a href="${booking.meeting_url}" style="color: #4F46E5;">Link da reunião</a>` : ''}
                  </p>
                </div>
                <p>Não se atrase! 😊</p>
                <p style="color: #6B6B75; font-size: 12px;">— Equipe Jestfly</p>
              `,
            });
          } catch (emailError) {
            console.error('Email error:', emailError);
          }
        }

        // Marcar como enviado
        await base44.asServiceRole.entities.BookingReminder.update(reminder.id, {
          sent: true,
          sent_at: now.toISOString(),
        });

        results.push({
          reminderId: reminder.id,
          bookingId: booking.id,
          userId: reminder.user_id,
          status: 'sent',
        });

      } catch (error) {
        console.error(`Error processing reminder ${reminder.id}:`, error);

        await base44.asServiceRole.entities.BookingReminder.update(reminder.id, {
          error_message: error.message,
        });

        results.push({
          reminderId: reminder.id,
          status: 'error',
          error: error.message,
        });
      }
    }

    return Response.json({
      success: true,
      timestamp: now.toISOString(),
      remindersPending: pendingReminders.length,
      remindersSent: dueReminders.length,
      results,
    });

  } catch (error) {
    console.error('Booking reminder cron error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});