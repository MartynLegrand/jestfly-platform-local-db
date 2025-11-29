/**
 * BookingReminderService - Gerencia lembretes de bookings
 * Envia notificações antes dos eventos
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

class BookingReminderServiceClass {
  // Criar lembretes para um booking
  async createReminders(booking, hoursBeforeList = [24, 1]) {
    const bookingDate = new Date(`${booking.date}T${booking.start_time || '00:00'}`);
    const reminders = [];

    for (const hoursBefore of hoursBeforeList) {
      const scheduledAt = new Date(bookingDate.getTime() - hoursBefore * 60 * 60 * 1000);

      // Skip if scheduled time is in the past
      if (scheduledAt < new Date()) continue;

      // Create reminder for the fan (requester)
      if (booking.fan_id || booking.requester_id) {
        const fanReminder = await base44.entities.BookingReminder.create({
          booking_id: booking.id,
          user_id: booking.fan_id || booking.requester_id,
          reminder_type: 'email',
          hours_before: hoursBefore,
          scheduled_at: scheduledAt.toISOString(),
          sent: false,
        });
        reminders.push(fanReminder);
      }

      // Create reminder for the artist
      if (booking.artist_id) {
        const artistReminder = await base44.entities.BookingReminder.create({
          booking_id: booking.id,
          user_id: booking.artist_id,
          reminder_type: 'email',
          hours_before: hoursBefore,
          scheduled_at: scheduledAt.toISOString(),
          sent: false,
        });
        reminders.push(artistReminder);
      }
    }

    return reminders;
  }

  // Processar lembretes pendentes (chamar periodicamente)
  async processPendingReminders() {
    const now = new Date();
    const pendingReminders = await base44.entities.BookingReminder.filter({
      sent: false,
    });

    const toSend = pendingReminders.filter(r => 
      new Date(r.scheduled_at) <= now
    );

    const results = [];

    for (const reminder of toSend) {
      try {
        await this.sendReminder(reminder);
        results.push({ id: reminder.id, success: true });
      } catch (error) {
        await base44.entities.BookingReminder.update(reminder.id, {
          error_message: error.message,
        });
        results.push({ id: reminder.id, success: false, error: error.message });
      }
    }

    return results;
  }

  // Enviar lembrete individual
  async sendReminder(reminder) {
    // Get booking details
    const bookings = await base44.entities.Booking.filter({ id: reminder.booking_id });
    const booking = bookings[0];

    if (!booking) {
      throw new Error('Booking não encontrado');
    }

    // Skip if booking was cancelled
    if (booking.status === 'cancelled' || booking.status === 'rejected') {
      await base44.entities.BookingReminder.update(reminder.id, {
        sent: true,
        sent_at: new Date().toISOString(),
      });
      return { skipped: true, reason: 'Booking cancelado' };
    }

    const isArtist = reminder.user_id === booking.artist_id;
    const otherPartyName = isArtist ? booking.fan_name || booking.requester_name : booking.artist_name;

    // Create in-app notification
    await NotificationService.create(reminder.user_id, {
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

    // Send email
    if (reminder.reminder_type === 'email') {
      const userProfiles = await base44.entities.Profile.filter({ created_by: reminder.user_id });
      const profile = userProfiles[0];
      const userEmail = reminder.user_id;

      await base44.integrations.Core.SendEmail({
        to: userEmail,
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
    await base44.entities.BookingReminder.update(reminder.id, {
      sent: true,
      sent_at: new Date().toISOString(),
    });

    return { success: true };
  }

  // Cancelar lembretes de um booking
  async cancelReminders(bookingId) {
    const reminders = await base44.entities.BookingReminder.filter({
      booking_id: bookingId,
      sent: false,
    });

    for (const reminder of reminders) {
      await base44.entities.BookingReminder.delete(reminder.id);
    }

    return { deleted: reminders.length };
  }

  // Obter lembretes de um booking
  async getBookingReminders(bookingId) {
    return base44.entities.BookingReminder.filter(
      { booking_id: bookingId },
      'scheduled_at'
    );
  }
}

export const bookingReminderService = new BookingReminderServiceClass();
export default bookingReminderService;