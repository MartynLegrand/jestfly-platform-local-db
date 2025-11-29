import { base44 } from '@/api/base44Client';
import { format, addDays, parseISO, isBefore, isAfter, addMinutes } from 'date-fns';

class BookingService {
  // ============== SLOTS MANAGEMENT ==============

  // Gerar slots disponíveis para um artista
  async generateSlots(artistId, config) {
    const {
      startDate,
      endDate,
      workingHours = { start: '09:00', end: '18:00' },
      slotDuration = 60,
      breakDuration = 15,
      workingDays = [1, 2, 3, 4, 5], // Seg-Sex
      slotType = 'consultation',
      price = 100,
    } = config;

    const slots = [];
    let currentDate = parseISO(startDate);
    const end = parseISO(endDate);

    while (isBefore(currentDate, end) || format(currentDate, 'yyyy-MM-dd') === endDate) {
      const dayOfWeek = currentDate.getDay();

      if (workingDays.includes(dayOfWeek)) {
        // Gerar slots para o dia
        const [startHour, startMin] = workingHours.start.split(':').map(Number);
        const [endHour, endMin] = workingHours.end.split(':').map(Number);

        let slotStart = new Date(currentDate);
        slotStart.setHours(startHour, startMin, 0, 0);

        const dayEnd = new Date(currentDate);
        dayEnd.setHours(endHour, endMin, 0, 0);

        while (isBefore(slotStart, dayEnd)) {
          const slotEnd = addMinutes(slotStart, slotDuration);

          if (isBefore(slotEnd, dayEnd) || slotEnd.getTime() === dayEnd.getTime()) {
            slots.push({
              artist_id: artistId,
              date: format(currentDate, 'yyyy-MM-dd'),
              start_time: format(slotStart, 'HH:mm'),
              end_time: format(slotEnd, 'HH:mm'),
              duration_minutes: slotDuration,
              slot_type: slotType,
              status: 'available',
              price,
            });
          }

          slotStart = addMinutes(slotEnd, breakDuration);
        }
      }

      currentDate = addDays(currentDate, 1);
    }

    // Criar slots em batch
    if (slots.length > 0) {
      await base44.entities.BookingSlot.bulkCreate(slots);
    }

    return slots;
  }

  // Buscar slots disponíveis de um artista
  async getAvailableSlots(artistId, startDate, endDate) {
    const slots = await base44.entities.BookingSlot.filter({
      artist_id: artistId,
      status: 'available',
    });

    return slots.filter(slot => {
      const slotDate = slot.date;
      return slotDate >= startDate && slotDate <= endDate;
    }).sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.start_time.localeCompare(b.start_time);
    });
  }

  // Bloquear slot
  async blockSlot(slotId, notes = '') {
    await base44.entities.BookingSlot.update(slotId, {
      status: 'blocked',
      notes,
    });
  }

  // Desbloquear slot
  async unblockSlot(slotId) {
    await base44.entities.BookingSlot.update(slotId, {
      status: 'available',
      notes: '',
    });
  }

  // ============== BOOKING MANAGEMENT ==============

  // Criar reserva
  async createBooking(data) {
    const user = await base44.auth.me();

    // Validar slot
    const slot = await base44.entities.BookingSlot.get(data.slot_id);
    if (!slot || slot.status !== 'available') {
      throw new Error('Slot não disponível');
    }

    // Buscar perfil do artista
    const artistProfiles = await base44.entities.Profile.filter({ created_by: slot.artist_id });
    const artistProfile = artistProfiles[0];

    // Criar booking
    const booking = await base44.entities.Booking.create({
      title: data.title || `Reserva com ${artistProfile?.display_name || 'Artista'}`,
      description: data.description,
      artist_id: slot.artist_id,
      artist_name: artistProfile?.display_name,
      requester_id: user.email,
      requester_name: user.full_name,
      requester_email: user.email,
      booking_type: slot.slot_type,
      date: slot.date,
      time_slot: `${slot.start_time} - ${slot.end_time}`,
      duration_minutes: slot.duration_minutes,
      status: 'pending',
      price: slot.price,
      notes: data.notes,
    });

    // Atualizar slot
    await base44.entities.BookingSlot.update(data.slot_id, {
      status: 'booked',
      booking_id: booking.id,
    });

    // Notificar artista
    await base44.entities.Notification.create({
      user_id: slot.artist_id,
      type: 'booking',
      title: 'Nova Reserva!',
      message: `${user.full_name} quer agendar: ${booking.title}`,
      action_url: '/artist/bookings',
      reference_id: booking.id,
    });

    return booking;
  }

  // Aceitar reserva
  async acceptBooking(bookingId, meetingLink = null, syncCalendar = true) {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Reserva não encontrada');

    await base44.entities.Booking.update(bookingId, {
      status: 'accepted',
      meeting_link: meetingLink,
    });

    // Create booking reminders
    try {
      const { bookingReminderService } = await import('@/components/booking/BookingReminderService');
      await bookingReminderService.createReminders(booking, [24, 1]);
    } catch (e) {
      console.warn('Could not create reminders:', e);
    }

    // Debitar JestCoin do requester
    if (booking.price > 0) {
      const profiles = await base44.entities.Profile.filter({ created_by: booking.requester_id });
      const profile = profiles[0];

      if (profile) {
        if ((profile.jestcoin_balance || 0) < booking.price) {
          throw new Error('Saldo insuficiente');
        }

        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: profile.jestcoin_balance - booking.price,
        });

        // Creditar artista
        const artistProfiles = await base44.entities.Profile.filter({ created_by: booking.artist_id });
        if (artistProfiles[0]) {
          await base44.entities.Profile.update(artistProfiles[0].id, {
            jestcoin_balance: (artistProfiles[0].jestcoin_balance || 0) + booking.price,
          });
        }

        // Registrar transações
        await base44.entities.Transaction.create({
          user_id: booking.requester_id,
          amount: booking.price,
          type: 'spend',
          source: 'booking',
          description: `Reserva: ${booking.title}`,
          reference_id: bookingId,
        });

        await base44.entities.Transaction.create({
          user_id: booking.artist_id,
          amount: booking.price,
          type: 'earn',
          source: 'booking',
          description: `Reserva recebida: ${booking.title}`,
          reference_id: bookingId,
        });
      }
    }

    // Notificar requester
    await base44.entities.Notification.create({
      user_id: booking.requester_id,
      type: 'booking',
      title: 'Reserva Aceita!',
      message: `Sua reserva com ${booking.artist_name} foi confirmada`,
      action_url: '/fan/bookings',
      reference_id: bookingId,
    });

    return { success: true };
  }

  // Rejeitar reserva
  async rejectBooking(bookingId, reason = '') {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Reserva não encontrada');

    await base44.entities.Booking.update(bookingId, {
      status: 'rejected',
      notes: reason,
    });

    // Liberar slot
    const slots = await base44.entities.BookingSlot.filter({ booking_id: bookingId });
    for (const slot of slots) {
      await base44.entities.BookingSlot.update(slot.id, {
        status: 'available',
        booking_id: null,
      });
    }

    // Notificar requester
    await base44.entities.Notification.create({
      user_id: booking.requester_id,
      type: 'booking',
      title: 'Reserva Recusada',
      message: reason || `Sua reserva com ${booking.artist_name} foi recusada`,
      action_url: '/fan/bookings',
      reference_id: bookingId,
    });

    return { success: true };
  }

  // Cancelar reserva
  async cancelBooking(bookingId, byUser = true) {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Reserva não encontrada');

    await base44.entities.Booking.update(bookingId, {
      status: 'cancelled',
    });

    // Cancel reminders
    try {
      const { bookingReminderService } = await import('@/components/booking/BookingReminderService');
      await bookingReminderService.cancelReminders(bookingId);
    } catch (e) {
      console.warn('Could not cancel reminders:', e);
    }

    // Liberar slot
    const slots = await base44.entities.BookingSlot.filter({ booking_id: bookingId });
    for (const slot of slots) {
      await base44.entities.BookingSlot.update(slot.id, {
        status: 'available',
        booking_id: null,
      });
    }

    // Reembolsar se já tinha pago
    if (booking.status === 'accepted' && booking.price > 0) {
      const profiles = await base44.entities.Profile.filter({ created_by: booking.requester_id });
      if (profiles[0]) {
        await base44.entities.Profile.update(profiles[0].id, {
          jestcoin_balance: (profiles[0].jestcoin_balance || 0) + booking.price,
        });

        await base44.entities.Transaction.create({
          user_id: booking.requester_id,
          amount: booking.price,
          type: 'earn',
          source: 'refund',
          description: `Reembolso: ${booking.title}`,
          reference_id: bookingId,
        });
      }
    }

    // Notificar outra parte
    const notifyUser = byUser ? booking.artist_id : booking.requester_id;
    await base44.entities.Notification.create({
      user_id: notifyUser,
      type: 'booking',
      title: 'Reserva Cancelada',
      message: `A reserva "${booking.title}" foi cancelada`,
      reference_id: bookingId,
    });

    return { success: true };
  }

  // Marcar como concluído
  async completeBooking(bookingId) {
    await base44.entities.Booking.update(bookingId, {
      status: 'completed',
    });

    // Atualizar slot
    const slots = await base44.entities.BookingSlot.filter({ booking_id: bookingId });
    for (const slot of slots) {
      await base44.entities.BookingSlot.update(slot.id, {
        status: 'past',
      });
    }

    return { success: true };
  }

  // ============== QUERIES ==============

  // Buscar reservas do artista
  async getArtistBookings(artistId, status = null) {
    const filter = { artist_id: artistId };
    if (status) filter.status = status;
    return base44.entities.Booking.filter(filter, '-date');
  }

  // Buscar reservas do usuário
  async getUserBookings(userId, status = null) {
    const filter = { requester_id: userId };
    if (status) filter.status = status;
    return base44.entities.Booking.filter(filter, '-date');
  }

  // Stats do artista
  async getArtistBookingStats(artistId) {
    const bookings = await base44.entities.Booking.filter({ artist_id: artistId });

    return {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      accepted: bookings.filter(b => b.status === 'accepted').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      totalEarned: bookings
        .filter(b => b.status === 'completed' || b.status === 'accepted')
        .reduce((sum, b) => sum + (b.price || 0), 0),
    };
  }
}

export const bookingService = new BookingService();
export default bookingService;