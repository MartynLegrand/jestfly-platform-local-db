/**
 * RadioScheduleService - Programação da rádio
 */

import { base44 } from "@/api/base44Client";

class RadioScheduleServiceClass {
  // Criar slot de programação
  async createScheduleSlot(data) {
    const { day_of_week, start_time, end_time, title, dj_id, playlist_id, is_recurring } = data;

    // Verificar conflitos
    const existingSlots = await base44.entities.RadioTrack.filter({
      track_type: 'schedule_slot',
      day_of_week,
    });

    const conflicting = existingSlots.find(slot => {
      const slotStart = this.timeToMinutes(slot.start_time);
      const slotEnd = this.timeToMinutes(slot.end_time);
      const newStart = this.timeToMinutes(start_time);
      const newEnd = this.timeToMinutes(end_time);

      return (newStart < slotEnd && newEnd > slotStart);
    });

    if (conflicting) {
      return { success: false, error: 'Conflito de horário' };
    }

    // Get DJ profile
    let djName = 'Auto DJ';
    if (dj_id) {
      const profiles = await base44.entities.Profile.filter({ created_by: dj_id });
      djName = profiles[0]?.display_name || 'DJ';
    }

    const slot = await base44.entities.RadioTrack.create({
      track_type: 'schedule_slot',
      title,
      artist: djName,
      day_of_week,
      start_time,
      end_time,
      dj_id,
      playlist_id,
      is_recurring: is_recurring !== false,
      is_active: true,
    });

    return { success: true, slot };
  }

  // Atualizar slot
  async updateScheduleSlot(slotId, data) {
    await base44.entities.RadioTrack.update(slotId, data);
    return { success: true };
  }

  // Deletar slot
  async deleteScheduleSlot(slotId) {
    await base44.entities.RadioTrack.delete(slotId);
    return { success: true };
  }

  // Obter programação da semana
  async getWeeklySchedule() {
    const slots = await base44.entities.RadioTrack.filter({
      track_type: 'schedule_slot',
      is_active: true,
    });

    // Organizar por dia
    const schedule = {
      0: [], // Domingo
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [], // Sábado
    };

    slots.forEach(slot => {
      if (schedule[slot.day_of_week]) {
        schedule[slot.day_of_week].push(slot);
      }
    });

    // Ordenar por horário
    Object.keys(schedule).forEach(day => {
      schedule[day].sort((a, b) => 
        this.timeToMinutes(a.start_time) - this.timeToMinutes(b.start_time)
      );
    });

    return schedule;
  }

  // Obter programação de hoje
  async getTodaySchedule() {
    const today = new Date().getDay();
    const schedule = await this.getWeeklySchedule();
    return schedule[today] || [];
  }

  // Obter slot atual
  async getCurrentSlot() {
    const today = new Date().getDay();
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const todaySlots = await this.getTodaySchedule();

    return todaySlots.find(slot => {
      const startMinutes = this.timeToMinutes(slot.start_time);
      const endMinutes = this.timeToMinutes(slot.end_time);
      return currentMinutes >= startMinutes && currentMinutes < endMinutes;
    }) || null;
  }

  // Obter próximo slot
  async getNextSlot() {
    const today = new Date().getDay();
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const schedule = await this.getWeeklySchedule();
    const todaySlots = schedule[today] || [];

    // Procurar próximo slot hoje
    const nextToday = todaySlots.find(slot => 
      this.timeToMinutes(slot.start_time) > currentMinutes
    );

    if (nextToday) {
      return { ...nextToday, is_today: true };
    }

    // Procurar nos próximos dias
    for (let i = 1; i <= 7; i++) {
      const nextDay = (today + i) % 7;
      const daySlots = schedule[nextDay] || [];
      if (daySlots.length > 0) {
        return { ...daySlots[0], is_today: false, day: nextDay };
      }
    }

    return null;
  }

  // Helpers
  timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  getDayName(dayNumber) {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return days[dayNumber] || '';
  }
}

export const radioScheduleService = new RadioScheduleServiceClass();
export default radioScheduleService;