/**
 * SeasonalEventService - Eventos sazonais e temporários
 */

import { base44 } from "@/api/base44Client";
import { gamificationEngine } from './GamificationEngine';
import { NotificationService } from '@/components/notifications/NotificationService';

class SeasonalEventServiceClass {
  // ============== EVENT MANAGEMENT ==============

  async createEvent(data) {
    const event = await base44.entities.SeasonalEvent.create({
      name: data.name,
      description: data.description,
      event_type: data.event_type || 'seasonal',
      image_url: data.image_url,
      banner_url: data.banner_url,
      starts_at: data.starts_at,
      ends_at: data.ends_at,
      status: 'upcoming',
      rewards: data.rewards || { xp_multiplier: 1, jc_multiplier: 1 },
      challenges: data.challenges || [],
      participants_count: 0,
      theme_config: data.theme_config || {},
    });

    return { success: true, event };
  }

  async updateEvent(eventId, data) {
    await base44.entities.SeasonalEvent.update(eventId, data);
    return { success: true };
  }

  async getActiveEvents() {
    const now = new Date().toISOString();
    const events = await base44.entities.SeasonalEvent.filter({ status: 'active' });
    
    // Also check by date
    const upcomingStarted = await base44.entities.SeasonalEvent.filter({ status: 'upcoming' });
    for (const event of upcomingStarted) {
      if (event.starts_at && new Date(event.starts_at) <= new Date()) {
        await base44.entities.SeasonalEvent.update(event.id, { status: 'active' });
        events.push({ ...event, status: 'active' });
      }
    }

    return events;
  }

  async getUpcomingEvents() {
    return base44.entities.SeasonalEvent.filter({ status: 'upcoming' }, 'starts_at', 10);
  }

  async getEventDetails(eventId) {
    const events = await base44.entities.SeasonalEvent.filter({ id: eventId });
    const event = events[0];

    if (!event) return null;

    // Get associated challenges
    let challenges = [];
    if (event.challenges && event.challenges.length > 0) {
      for (const challengeId of event.challenges) {
        const c = await base44.entities.Challenge.filter({ id: challengeId });
        if (c[0]) challenges.push(c[0]);
      }
    }

    return { ...event, challengeDetails: challenges };
  }

  // ============== PARTICIPATION ==============

  async participateInEvent(userId, eventId) {
    const events = await base44.entities.SeasonalEvent.filter({ id: eventId });
    const event = events[0];

    if (!event || event.status !== 'active') {
      return { success: false, error: 'Evento não está ativo' };
    }

    // Update participant count
    await base44.entities.SeasonalEvent.update(eventId, {
      participants_count: (event.participants_count || 0) + 1,
    });

    // Apply XP multiplier if exists
    if (event.rewards?.xp_multiplier > 1) {
      await gamificationEngine.activateMultiplier(userId, event.rewards.xp_multiplier, event.ends_at);
    }

    return { success: true };
  }

  // ============== MULTIPLIERS ==============

  async getActiveMultipliers() {
    const activeEvents = await this.getActiveEvents();
    
    let xpMultiplier = 1;
    let jcMultiplier = 1;

    for (const event of activeEvents) {
      if (event.rewards?.xp_multiplier > xpMultiplier) {
        xpMultiplier = event.rewards.xp_multiplier;
      }
      if (event.rewards?.jc_multiplier > jcMultiplier) {
        jcMultiplier = event.rewards.jc_multiplier;
      }
    }

    return { xpMultiplier, jcMultiplier };
  }

  // ============== STATUS UPDATES ==============

  async updateEventStatuses() {
    const now = new Date();

    // Start upcoming events
    const upcoming = await base44.entities.SeasonalEvent.filter({ status: 'upcoming' });
    for (const event of upcoming) {
      if (event.starts_at && new Date(event.starts_at) <= now) {
        await base44.entities.SeasonalEvent.update(event.id, { status: 'active' });
        
        // Notify all users about event start
        // (In production, this would be batched or done via a separate job)
        console.log(`Event "${event.name}" started`);
      }
    }

    // End active events
    const active = await base44.entities.SeasonalEvent.filter({ status: 'active' });
    for (const event of active) {
      if (event.ends_at && new Date(event.ends_at) <= now) {
        await base44.entities.SeasonalEvent.update(event.id, { status: 'ended' });
        
        // Distribute rewards
        await this._distributeEventRewards(event);
        
        console.log(`Event "${event.name}" ended`);
      }
    }

    return { success: true };
  }

  async _distributeEventRewards(event) {
    // Get event leaderboard if exists
    if (event.leaderboard_id) {
      // Distribute rewards to top participants
      // This would be more complex in production
    }

    // Award exclusive badges/NFTs to participants
    if (event.rewards?.exclusive_badge_id) {
      // Award to all participants
      // Again, this would be batched in production
    }
  }
}

export const seasonalEventService = new SeasonalEventServiceClass();
export default seasonalEventService;