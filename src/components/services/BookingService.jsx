/**
 * BookingService - Serviço completo de agendamentos
 * CRUD + Slots + Google Calendar + Lembretes + Pagamentos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/services/NotificationService";
import { ActivityService } from "@/components/activity/ActivityService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class BookingServiceClass {
  // ============== BOOKING CRUD ==============

  async createBooking(data) {
    const {
      artistId,
      artistName,
      artistEmail,
      fanId,
      fanName,
      fanEmail,
      title,
      description,
      bookingType,
      date,
      startTime,
      endTime,
      durationMinutes = 60,
      price = 0,
      notes,
    } = data;

    // Validar dados obrigatórios
    if (!artistId || !fanId || !title || !date || !startTime) {
      throw new Error('Dados obrigatórios faltando');
    }

    // Verificar disponibilidade
    const isAvailable = await this.checkAvailability(artistId, date, startTime, endTime);
    if (!isAvailable) {
      throw new Error('Horário não disponível');
    }

    // Se tem preço, verificar saldo do fan
    if (price > 0) {
      const fanWallet = await walletService.getOrCreateWallet(fanId);
      if ((fanWallet.jestcoin_balance || 0) < price) {
        throw new Error('Saldo insuficiente para este booking');
      }
    }

    // Buscar perfis
    const [artistProfiles, fanProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: artistId }),
      base44.entities.Profile.filter({ created_by: fanId }),
    ]);
    const artistProfile = artistProfiles[0];
    const fanProfile = fanProfiles[0];

    // Criar booking
    const booking = await base44.entities.Booking.create({
      title,
      description,
      artist_id: artistId,
      artist_name: artistName || artistProfile?.display_name || artistId.split('@')[0],
      artist_email: artistEmail || artistId,
      fan_id: fanId,
      fan_name: fanName || fanProfile?.display_name || fanId.split('@')[0],
      fan_email: fanEmail || fanId,
      booking_type: bookingType || 'consultation',
      date,
      start_time: startTime,
      end_time: endTime || this.calculateEndTime(startTime, durationMinutes),
      duration_minutes: durationMinutes,
      status: 'pending',
      price,
      notes,
      payment_status: price > 0 ? 'pending' : 'paid',
      calendar_synced: false,
      reminder_sent: false,
    });

    // Notificar artista
    await NotificationService.create(artistId, {
      type: 'booking',
      title: '📅 Nova Solicitação de Booking',
      message: `${fanProfile?.display_name || fanId} solicitou um ${bookingType || 'agendamento'}`,
      icon: 'Calendar',
      priority: 'high',
      actionUrl: '/ArtistBookings',
    });

    // Log activity
    await ActivityService.log(fanId, 'booking_request', {
      userProfile: fanProfile,
      targetType: 'booking',
      targetId: booking.id,
      targetUserId: artistId,
      targetUserName: artistProfile?.display_name,
      metadata: { bookingType, date, price },
    });

    return booking;
  }

  async updateBooking(bookingId, userId, data) {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Booking não encontrado');

    // Verificar permissão (artista ou fan)
    if (booking.artist_id !== userId && booking.fan_id !== userId) {
      throw new Error('Sem permissão para editar este booking');
    }

    // Não permitir edição de bookings já completados ou cancelados
    if (['completed', 'cancelled'].includes(booking.status)) {
      throw new Error('Não é possível editar este booking');
    }

    const updated = await base44.entities.Booking.update(bookingId, data);
    return updated;
  }

  async getBooking(bookingId) {
    return base44.entities.Booking.get(bookingId);
  }

  async getBookingsForArtist(artistId, options = {}) {
    const { status, startDate, endDate, limit = 100 } = options;
    
    let query = { artist_id: artistId };
    if (status) query.status = status;

    let bookings = await base44.entities.Booking.filter(query, '-date', limit);

    // Filtrar por data se especificado
    if (startDate) {
      bookings = bookings.filter(b => new Date(b.date) >= new Date(startDate));
    }
    if (endDate) {
      bookings = bookings.filter(b => new Date(b.date) <= new Date(endDate));
    }

    return bookings;
  }

  async getBookingsForFan(fanId, options = {}) {
    const { status, limit = 100 } = options;
    
    let query = { fan_id: fanId };
    if (status) query.status = status;

    return base44.entities.Booking.filter(query, '-date', limit);
  }

  // ============== STATUS MANAGEMENT ==============

  async acceptBooking(bookingId, artistId) {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Booking não encontrado');
    if (booking.artist_id !== artistId) throw new Error('Sem permissão');
    if (booking.status !== 'pending') throw new Error('Booking não está pendente');

    // Se tem preço, processar pagamento
    if (booking.price > 0 && booking.payment_status === 'pending') {
      await this.processPayment(booking);
    }

    // Atualizar status
    await base44.entities.Booking.update(bookingId, {
      status: 'accepted',
    });

    // Sincronizar com Google Calendar
    await this.syncWithGoogleCalendar(booking);

    // Criar lembretes
    await this.createReminders(booking);

    // Notificar fan
    const artistProfiles = await base44.entities.Profile.filter({ created_by: artistId });
    await NotificationService.create(booking.fan_id, {
      type: 'booking',
      title: '✅ Booking Aceito!',
      message: `${artistProfiles[0]?.display_name || artistId} aceitou seu booking`,
      icon: 'CheckCircle',
      priority: 'high',
      actionUrl: '/FanBookings',
    });

    // Award XP
    await gamificationEngine.awardXP(booking.fan_id, 25, 'booking_accepted', 'Booking aceito');
    await gamificationEngine.trackAction(booking.fan_id, 'booking');

    return { success: true };
  }

  async rejectBooking(bookingId, artistId, reason = '') {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Booking não encontrado');
    if (booking.artist_id !== artistId) throw new Error('Sem permissão');
    if (booking.status !== 'pending') throw new Error('Booking não está pendente');

    await base44.entities.Booking.update(bookingId, {
      status: 'rejected',
      notes: reason ? `${booking.notes || ''}\nMotivo da rejeição: ${reason}` : booking.notes,
    });

    // Notificar fan
    const artistProfiles = await base44.entities.Profile.filter({ created_by: artistId });
    await NotificationService.create(booking.fan_id, {
      type: 'booking',
      title: '❌ Booking Recusado',
      message: `${artistProfiles[0]?.display_name || artistId} não pode atender sua solicitação`,
      icon: 'XCircle',
      priority: 'normal',
    });

    return { success: true };
  }

  async completeBooking(bookingId, artistId) {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Booking não encontrado');
    if (booking.artist_id !== artistId) throw new Error('Sem permissão');
    if (booking.status !== 'accepted') throw new Error('Booking não está aceito');

    await base44.entities.Booking.update(bookingId, {
      status: 'completed',
    });

    // Award XP para ambos
    await gamificationEngine.awardXP(booking.fan_id, 50, 'booking_complete', 'Booking completado');
    await gamificationEngine.awardXP(artistId, 30, 'booking_complete', 'Booking realizado');

    // Notificar fan para avaliar
    await NotificationService.create(booking.fan_id, {
      type: 'booking',
      title: '🎉 Booking Concluído!',
      message: `Seu booking com ${booking.artist_name} foi concluído. Avalie sua experiência!`,
      icon: 'Star',
      priority: 'normal',
    });

    return { success: true };
  }

  async cancelBooking(bookingId, userId, reason = '') {
    const booking = await base44.entities.Booking.get(bookingId);
    if (!booking) throw new Error('Booking não encontrado');

    // Verificar permissão
    if (booking.artist_id !== userId && booking.fan_id !== userId) {
      throw new Error('Sem permissão para cancelar');
    }

    // Não permitir cancelamento de bookings já completados
    if (booking.status === 'completed') {
      throw new Error('Não é possível cancelar um booking já completado');
    }

    // Se já foi pago, processar reembolso
    if (booking.payment_status === 'paid' && booking.price > 0) {
      await this.processRefund(booking);
    }

    await base44.entities.Booking.update(bookingId, {
      status: 'cancelled',
      payment_status: booking.price > 0 ? 'refunded' : booking.payment_status,
      notes: reason ? `${booking.notes || ''}\nMotivo do cancelamento: ${reason}` : booking.notes,
    });

    // Notificar a outra parte
    const otherPartyId = userId === booking.artist_id ? booking.fan_id : booking.artist_id;
    const cancellerName = userId === booking.artist_id ? booking.artist_name : booking.fan_name;

    await NotificationService.create(otherPartyId, {
      type: 'booking',
      title: '⚠️ Booking Cancelado',
      message: `${cancellerName} cancelou o booking "${booking.title}"`,
      icon: 'AlertCircle',
      priority: 'high',
    });

    return { success: true };
  }

  // ============== PAYMENT ==============

  async processPayment(booking) {
    // Deduzir do fan
    await walletService.deductBalance(
      booking.fan_id,
      booking.price,
      'booking_payment',
      `Booking: ${booking.title}`
    );

    // Creditar ao artista (menos taxa de 10%)
    const artistAmount = Math.floor(booking.price * 0.9);
    await walletService.addBalance(
      booking.artist_id,
      artistAmount,
      'booking_payment',
      `Booking: ${booking.title}`
    );

    // Atualizar booking
    await base44.entities.Booking.update(booking.id, {
      payment_status: 'paid',
      transaction_id: `BK-${Date.now()}`,
    });

    return { success: true, artistAmount };
  }

  async processRefund(booking) {
    // Reembolsar o fan
    await walletService.addBalance(
      booking.fan_id,
      booking.price,
      'booking_refund',
      `Reembolso: ${booking.title}`
    );

    // Deduzir do artista (o que ele recebeu)
    const artistAmount = Math.floor(booking.price * 0.9);
    try {
      await walletService.deductBalance(
        booking.artist_id,
        artistAmount,
        'booking_refund',
        `Reembolso: ${booking.title}`
      );
    } catch (e) {
      // Se artista não tem saldo suficiente, registrar como pendência
      console.warn('Artista sem saldo para reembolso completo:', e);
    }

    return { success: true };
  }

  // ============== AVAILABILITY & SLOTS ==============

  async checkAvailability(artistId, date, startTime, endTime) {
    // Buscar bookings do artista nesta data
    const bookings = await base44.entities.Booking.filter({
      artist_id: artistId,
      date: date,
    });

    // Filtrar apenas bookings ativos
    const activeBookings = bookings.filter(b => 
      ['pending', 'accepted'].includes(b.status)
    );

    // Verificar sobreposição de horários
    for (const booking of activeBookings) {
      if (this.timesOverlap(startTime, endTime, booking.start_time, booking.end_time)) {
        return false;
      }
    }

    // Verificar slots de disponibilidade do artista
    const slots = await this.getArtistSlots(artistId, date);
    if (slots.length > 0) {
      // Se há slots definidos, verificar se o horário está dentro de algum
      const isWithinSlot = slots.some(slot => 
        slot.is_available && 
        this.timeWithinRange(startTime, slot.start_time, slot.end_time) &&
        this.timeWithinRange(endTime, slot.start_time, slot.end_time)
      );
      return isWithinSlot;
    }

    // Se não há slots definidos, assumir disponível
    return true;
  }

  async getArtistSlots(artistId, date) {
    const dayOfWeek = new Date(date).getDay();
    
    // Buscar slots do artista
    const slots = await base44.entities.BookingSlot.filter({
      artist_id: artistId,
    });

    // Filtrar por dia da semana ou data específica
    return slots.filter(slot => {
      if (slot.specific_date === date) return true;
      if (slot.day_of_week === dayOfWeek && !slot.specific_date) return true;
      return false;
    });
  }

  async setArtistSlot(artistId, slotData) {
    const {
      dayOfWeek,
      specificDate,
      startTime,
      endTime,
      isAvailable = true,
      bookingTypes = [],
      price,
    } = slotData;

    // Buscar slot existente
    let query = { artist_id: artistId };
    if (specificDate) {
      query.specific_date = specificDate;
    } else if (dayOfWeek !== undefined) {
      query.day_of_week = dayOfWeek;
    }

    const existing = await base44.entities.BookingSlot.filter(query);
    const existingSlot = existing.find(s => 
      s.start_time === startTime && s.end_time === endTime
    );

    if (existingSlot) {
      // Atualizar slot existente
      return base44.entities.BookingSlot.update(existingSlot.id, {
        is_available: isAvailable,
        booking_types: bookingTypes,
        price,
      });
    } else {
      // Criar novo slot
      return base44.entities.BookingSlot.create({
        artist_id: artistId,
        day_of_week: dayOfWeek,
        specific_date: specificDate,
        start_time: startTime,
        end_time: endTime,
        is_available: isAvailable,
        booking_types: bookingTypes,
        price,
      });
    }
  }

  async deleteArtistSlot(slotId, artistId) {
    const slot = await base44.entities.BookingSlot.get(slotId);
    if (!slot) throw new Error('Slot não encontrado');
    if (slot.artist_id !== artistId) throw new Error('Sem permissão');

    await base44.entities.BookingSlot.delete(slotId);
    return { success: true };
  }

  async getAvailableSlotsForDate(artistId, date) {
    const slots = await this.getArtistSlots(artistId, date);
    const bookings = await base44.entities.Booking.filter({
      artist_id: artistId,
      date: date,
    });

    const activeBookings = bookings.filter(b => 
      ['pending', 'accepted'].includes(b.status)
    );

    // Filtrar slots disponíveis que não conflitam com bookings
    return slots.filter(slot => {
      if (!slot.is_available) return false;
      
      const hasConflict = activeBookings.some(booking =>
        this.timesOverlap(slot.start_time, slot.end_time, booking.start_time, booking.end_time)
      );
      
      return !hasConflict;
    });
  }

  // ============== GOOGLE CALENDAR INTEGRATION ==============

  async syncWithGoogleCalendar(booking) {
    try {
      // Construir datetime ISO
      const startDateTime = this.buildDateTime(booking.date, booking.start_time);
      const endDateTime = this.buildDateTime(booking.date, booking.end_time);

      // Chamar função de backend
      const response = await base44.functions.invoke('googleCalendarSync', {
        booking_id: booking.id,
        title: `Jestfly Booking: ${booking.title}`,
        description: `${booking.booking_type} com ${booking.fan_name}\n\n${booking.notes || ''}`,
        start_time: startDateTime,
        end_time: endDateTime,
        attendee_email: booking.fan_email,
      });

      if (response.data?.success) {
        await base44.entities.Booking.update(booking.id, {
          calendar_event_id: response.data.event_id,
          meeting_link: response.data.meeting_link,
          calendar_synced: true,
        });
        return { success: true, meetingLink: response.data.meeting_link };
      }

      return { success: false, error: response.data?.error };
    } catch (error) {
      console.error('Erro ao sincronizar com Google Calendar:', error);
      return { success: false, error: error.message };
    }
  }

  // ============== REMINDERS ==============

  async createReminders(booking) {
    const bookingDate = new Date(`${booking.date}T${booking.start_time}`);
    
    // Lembrete 24h antes
    const reminder24h = new Date(bookingDate.getTime() - 24 * 60 * 60 * 1000);
    if (reminder24h > new Date()) {
      await base44.entities.BookingReminder.create({
        booking_id: booking.id,
        user_id: booking.fan_id,
        reminder_type: '24h',
        scheduled_at: reminder24h.toISOString(),
        sent: false,
      });
      await base44.entities.BookingReminder.create({
        booking_id: booking.id,
        user_id: booking.artist_id,
        reminder_type: '24h',
        scheduled_at: reminder24h.toISOString(),
        sent: false,
      });
    }

    // Lembrete 1h antes
    const reminder1h = new Date(bookingDate.getTime() - 60 * 60 * 1000);
    if (reminder1h > new Date()) {
      await base44.entities.BookingReminder.create({
        booking_id: booking.id,
        user_id: booking.fan_id,
        reminder_type: '1h',
        scheduled_at: reminder1h.toISOString(),
        sent: false,
      });
      await base44.entities.BookingReminder.create({
        booking_id: booking.id,
        user_id: booking.artist_id,
        reminder_type: '1h',
        scheduled_at: reminder1h.toISOString(),
        sent: false,
      });
    }

    return { success: true };
  }

  async processReminders() {
    // Buscar lembretes pendentes que já devem ser enviados
    const now = new Date().toISOString();
    const reminders = await base44.entities.BookingReminder.filter({
      sent: false,
    });

    const toSend = reminders.filter(r => r.scheduled_at <= now);

    for (const reminder of toSend) {
      const booking = await base44.entities.Booking.get(reminder.booking_id);
      if (!booking || booking.status === 'cancelled') {
        // Booking cancelado, marcar lembrete como enviado (skip)
        await base44.entities.BookingReminder.update(reminder.id, { sent: true });
        continue;
      }

      const timeLabel = reminder.reminder_type === '24h' ? '24 horas' : '1 hora';
      
      await NotificationService.create(reminder.user_id, {
        type: 'booking',
        title: `⏰ Lembrete de Booking`,
        message: `Seu booking "${booking.title}" começa em ${timeLabel}`,
        icon: 'Clock',
        priority: 'high',
        actionUrl: reminder.user_id === booking.artist_id ? '/ArtistBookings' : '/FanBookings',
      });

      await base44.entities.BookingReminder.update(reminder.id, {
        sent: true,
        sent_at: new Date().toISOString(),
      });
    }

    return { processed: toSend.length };
  }

  // ============== BOOKING TYPES ==============

  async getArtistBookingTypes(artistId) {
    // Buscar configurações do artista
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const profile = profiles[0];

    // Retornar tipos padrão ou customizados
    const defaultTypes = [
      { value: 'consultation', label: 'Consultoria', duration: 60, price: 100 },
      { value: 'performance', label: 'Performance', duration: 120, price: 500 },
      { value: 'collaboration', label: 'Colaboração', duration: 90, price: 250 },
      { value: 'interview', label: 'Entrevista', duration: 45, price: 50 },
      { value: 'custom', label: 'Personalizado', duration: 60, price: 0 },
    ];

    return profile?.booking_types || defaultTypes;
  }

  async setArtistBookingTypes(artistId, types) {
    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        booking_types: types,
      });
    }
    return { success: true };
  }

  // ============== STATS ==============

  async getArtistBookingStats(artistId) {
    const bookings = await base44.entities.Booking.filter({ artist_id: artistId });

    const stats = {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      accepted: bookings.filter(b => b.status === 'accepted').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      cancelled: bookings.filter(b => b.status === 'cancelled').length,
      rejected: bookings.filter(b => b.status === 'rejected').length,
      totalEarned: bookings
        .filter(b => b.status === 'completed' && b.payment_status === 'paid')
        .reduce((sum, b) => sum + Math.floor((b.price || 0) * 0.9), 0),
      avgRating: 0, // TODO: implementar ratings
      completionRate: 0,
    };

    const totalDecided = stats.completed + stats.cancelled + stats.rejected;
    stats.completionRate = totalDecided > 0 
      ? Math.round((stats.completed / totalDecided) * 100) 
      : 0;

    return stats;
  }

  async getFanBookingStats(fanId) {
    const bookings = await base44.entities.Booking.filter({ fan_id: fanId });

    return {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      upcoming: bookings.filter(b => 
        b.status === 'accepted' && new Date(b.date) >= new Date()
      ).length,
      completed: bookings.filter(b => b.status === 'completed').length,
      totalSpent: bookings
        .filter(b => b.payment_status === 'paid')
        .reduce((sum, b) => sum + (b.price || 0), 0),
    };
  }

  // ============== HELPERS ==============

  calculateEndTime(startTime, durationMinutes) {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMinutes = totalMinutes % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
  }

  timesOverlap(start1, end1, start2, end2) {
    const toMinutes = (time) => {
      const [h, m] = time.split(':').map(Number);
      return h * 60 + m;
    };
    const s1 = toMinutes(start1);
    const e1 = toMinutes(end1);
    const s2 = toMinutes(start2);
    const e2 = toMinutes(end2);

    return s1 < e2 && e1 > s2;
  }

  timeWithinRange(time, rangeStart, rangeEnd) {
    const toMinutes = (t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const t = toMinutes(time);
    const s = toMinutes(rangeStart);
    const e = toMinutes(rangeEnd);

    return t >= s && t <= e;
  }

  buildDateTime(date, time) {
    return `${date}T${time}:00-03:00`; // America/Sao_Paulo
  }
}

export const bookingService = new BookingServiceClass();
export default bookingService;