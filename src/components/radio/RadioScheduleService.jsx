/**
 * RadioScheduleService - Programação da rádio
 * Horários, rotação, programas
 */

import { base44 } from "@/api/base44Client";

// Configuração de horários
const SCHEDULE_SLOTS = {
  morning: { start: 6, end: 12, label: 'Manhã', icon: 'Sun' },
  afternoon: { start: 12, end: 18, label: 'Tarde', icon: 'CloudSun' },
  evening: { start: 18, end: 22, label: 'Noite', icon: 'Moon' },
  night: { start: 22, end: 6, label: 'Madrugada', icon: 'Stars' },
};

class RadioScheduleServiceClass {
  // Criar slot de programação
  async createScheduleSlot(data) {
    const user = await base44.auth.me();
    
    // Verificar conflitos
    const existing = await base44.entities.RadioTrack.filter({
      is_scheduled: true,
      schedule_day: data.day,
    });

    const hasConflict = existing.some(track => {
      const existingStart = parseInt(track.schedule_start_hour);
      const existingEnd = parseInt(track.schedule_end_hour);
      const newStart = parseInt(data.startHour);
      const newEnd = parseInt(data.endHour);

      // Verificar sobreposição
      return (newStart < existingEnd && newEnd > existingStart);
    });

    if (hasConflict) {
      throw new Error('Horário conflita com programação existente');
    }

    // Criar track com schedule
    const track = await base44.entities.RadioTrack.create({
      ...data.track,
      is_scheduled: true,
      schedule_day: data.day,
      schedule_start_hour: data.startHour,
      schedule_end_hour: data.endHour,
      schedule_priority: data.priority || 5,
      added_by: user.email,
    });

    return track;
  }

  // Obter programação do dia
  async getDaySchedule(day = null) {
    if (!day) {
      // Dia atual (0 = domingo, 1 = segunda, etc)
      day = new Date().getDay();
    }

    const scheduled = await base44.entities.RadioTrack.filter({
      is_scheduled: true,
      schedule_day: day,
      is_active: true,
    });

    // Ordenar por horário
    return scheduled.sort((a, b) => 
      parseInt(a.schedule_start_hour) - parseInt(b.schedule_start_hour)
    );
  }

  // Obter programação da semana
  async getWeekSchedule() {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const schedule = {};

    for (let i = 0; i < 7; i++) {
      schedule[i] = {
        day: days[i],
        slots: await this.getDaySchedule(i),
      };
    }

    return schedule;
  }

  // Obter track atual baseado no horário
  async getCurrentScheduledTrack() {
    const now = new Date();
    const day = now.getDay();
    const hour = now.getHours();

    const daySchedule = await this.getDaySchedule(day);

    // Encontrar track do horário atual
    const currentTrack = daySchedule.find(track => {
      const start = parseInt(track.schedule_start_hour);
      const end = parseInt(track.schedule_end_hour);
      return hour >= start && hour < end;
    });

    if (currentTrack) {
      return {
        type: 'scheduled',
        track: currentTrack,
        slot: this.getSlotInfo(hour),
      };
    }

    // Se não há programação, retornar null (usar rotação normal)
    return null;
  }

  // Obter info do slot atual
  getSlotInfo(hour) {
    for (const [key, slot] of Object.entries(SCHEDULE_SLOTS)) {
      if (slot.start <= hour && hour < slot.end) {
        return { key, ...slot };
      }
      // Caso especial para madrugada (22-6)
      if (key === 'night' && (hour >= 22 || hour < 6)) {
        return { key, ...slot };
      }
    }
    return SCHEDULE_SLOTS.morning;
  }

  // Criar programa (conjunto de tracks)
  async createProgram(data) {
    const { name, description, tracks, schedule, hostId } = data;

    // Buscar profile do host
    const profiles = await base44.entities.Profile.filter({ created_by: hostId });
    const hostName = profiles[0]?.display_name || hostId.split('@')[0];

    // Criar entrada de programa (usando RadioTrack com metadados especiais)
    const program = await base44.entities.RadioTrack.create({
      title: name,
      artist: hostName,
      album: 'Programa de Rádio',
      is_active: true,
      is_featured: true,
      is_program: true,
      program_data: {
        description,
        host_id: hostId,
        host_name: hostName,
        host_avatar: profiles[0]?.avatar_url,
        track_ids: tracks,
        schedule,
      },
    });

    return program;
  }

  // Obter programas
  async getPrograms() {
    const tracks = await base44.entities.RadioTrack.filter({ is_program: true });
    return tracks.map(t => ({
      id: t.id,
      name: t.title,
      host: t.artist,
      ...t.program_data,
    }));
  }

  // Atualizar rotação de track
  async updateRotation(trackId, weight) {
    await base44.entities.RadioTrack.update(trackId, {
      rotation_weight: Math.max(0.1, Math.min(10, weight)),
    });
    return { success: true };
  }

  // Definir track como destaque
  async setFeatured(trackId, featured = true) {
    await base44.entities.RadioTrack.update(trackId, {
      is_featured: featured,
    });
    return { success: true };
  }

  // Obter próximas tracks programadas
  async getUpcoming(count = 5) {
    const now = new Date();
    const day = now.getDay();
    const hour = now.getHours();

    const upcoming = [];
    let currentDay = day;
    let currentHour = hour;
    let daysChecked = 0;

    while (upcoming.length < count && daysChecked < 7) {
      const daySchedule = await this.getDaySchedule(currentDay);
      
      for (const track of daySchedule) {
        const startHour = parseInt(track.schedule_start_hour);
        
        // Pular tracks que já passaram
        if (currentDay === day && startHour <= currentHour) continue;
        
        upcoming.push({
          ...track,
          scheduledFor: this.getNextOccurrence(currentDay, startHour),
        });

        if (upcoming.length >= count) break;
      }

      currentDay = (currentDay + 1) % 7;
      currentHour = 0;
      daysChecked++;
    }

    return upcoming;
  }

  // Calcular próxima ocorrência de um horário
  getNextOccurrence(day, hour) {
    const now = new Date();
    const result = new Date(now);
    
    // Calcular dias até o próximo dia especificado
    let daysUntil = day - now.getDay();
    if (daysUntil < 0 || (daysUntil === 0 && hour <= now.getHours())) {
      daysUntil += 7;
    }

    result.setDate(result.getDate() + daysUntil);
    result.setHours(hour, 0, 0, 0);

    return result.toISOString();
  }

  // Obter stats de programação
  async getScheduleStats() {
    const allScheduled = await base44.entities.RadioTrack.filter({
      is_scheduled: true,
      is_active: true,
    });

    const byDay = [0, 0, 0, 0, 0, 0, 0];
    const bySlot = { morning: 0, afternoon: 0, evening: 0, night: 0 };

    allScheduled.forEach(track => {
      byDay[track.schedule_day]++;
      const hour = parseInt(track.schedule_start_hour);
      const slot = Object.entries(SCHEDULE_SLOTS).find(([, s]) => 
        hour >= s.start && hour < s.end
      );
      if (slot) bySlot[slot[0]]++;
    });

    return {
      totalScheduled: allScheduled.length,
      byDay,
      bySlot,
      coverage: Math.round((allScheduled.length / (7 * 24)) * 100), // % de horas cobertas
    };
  }
}

export const radioScheduleService = new RadioScheduleServiceClass();
export default radioScheduleService;