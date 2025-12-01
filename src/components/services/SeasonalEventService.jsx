/**
 * SeasonalEventService - Eventos sazonais e temáticos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { walletService } from "@/components/wallet/WalletService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class SeasonalEventServiceClass {
  
  async createEvent(data) {
    const {
      name,
      description,
      theme,
      startDate,
      endDate,
      rewards,
      challenges,
      specialOffers,
      bannerImage,
    } = data;

    const event = await base44.entities.SeasonalEvent.create({
      name,
      description,
      theme: theme || 'custom',
      starts_at: startDate || new Date().toISOString(),
      ends_at: endDate,
      rewards: rewards || {},
      challenges: challenges || [],
      special_offers: specialOffers || [],
      banner_image: bannerImage,
      participants_count: 0,
      completions_count: 0,
      status: 'active',
    });

    const profiles = await base44.entities.Profile.list();
    const userIds = profiles.map(p => p.created_by);

    for (const userId of userIds.slice(0, 100)) {
      await NotificationService.create(userId, {
        type: 'event',
        title: `🎉 Novo Evento: ${name}`,
        message: description?.substring(0, 100) || 'Participe e ganhe recompensas!',
        icon: 'Sparkles',
        priority: 'high',
      });
    }

    return event;
  }

  async joinEvent(eventId, userId) {
    const event = await base44.entities.SeasonalEvent.get(eventId);
    
    if (!event) throw new Error('Evento não encontrado');
    if (event.status !== 'active') throw new Error('Evento não está ativo');
    
    if (new Date(event.ends_at) < new Date()) {
      await base44.entities.SeasonalEvent.update(eventId, { status: 'ended' });
      throw new Error('Evento já encerrou');
    }

    const participants = event.participants || [];
    if (participants.includes(userId)) {
      throw new Error('Você já participa deste evento');
    }

    participants.push(userId);

    await base44.entities.SeasonalEvent.update(eventId, {
      participants,
      participants_count: participants.length,
    });

    if (event.rewards?.join_bonus) {
      await walletService.addBalance(
        userId,
        event.rewards.join_bonus,
        'seasonal_event',
        `Bônus de entrada: ${event.name}`
      );
    }

    return { success: true };
  }

  async completeEvent(eventId, userId) {
    const event = await base44.entities.SeasonalEvent.get(eventId);
    
    if (!event) throw new Error('Evento não encontrado');

    const participants = event.participants || [];
    if (!participants.includes(userId)) {
      throw new Error('Você não participa deste evento');
    }

    const completions = event.completions || [];
    if (completions.includes(userId)) {
      throw new Error('Você já completou este evento');
    }

    completions.push(userId);

    await base44.entities.SeasonalEvent.update(eventId, {
      completions,
      completions_count: completions.length,
    });

    await this.giveCompletionRewards(userId, event);

    await NotificationService.create(userId, {
      type: 'event',
      title: '🏆 Evento Completado!',
      message: `Parabéns! Você completou "${event.name}"`,
      icon: 'Trophy',
      priority: 'high',
    });

    return { success: true };
  }

  async giveCompletionRewards(userId, event) {
    const rewards = event.rewards?.completion || {};

    if (rewards.jestcoin) {
      await walletService.addBalance(
        userId,
        rewards.jestcoin,
        'seasonal_event',
        `Evento completado: ${event.name}`
      );
    }

    if (rewards.xp) {
      await gamificationEngine.awardXP(
        userId,
        rewards.xp,
        'event',
        event.name
      );
    }

    if (rewards.badge_id) {
      const badges = await base44.entities.Badge.filter({ id: rewards.badge_id });
      if (badges[0]) {
        await base44.entities.UserBadge.create({
          user_id: userId,
          badge_id: rewards.badge_id,
          badge_name: badges[0].name,
          badge_icon: badges[0].icon,
          badge_rarity: badges[0].rarity,
        });
      }
    }

    if (rewards.nft_template_id) {
      // Mint special event NFT
    }
  }

  async getActiveEvents() {
    const events = await base44.entities.SeasonalEvent.filter({ status: 'active' });
    const now = new Date();

    return events.filter(e => 
      new Date(e.starts_at) <= now && new Date(e.ends_at) >= now
    );
  }

  async getUserEventProgress(userId) {
    const activeEvents = await this.getActiveEvents();
    
    const progress = await Promise.all(activeEvents.map(async event => {
      const participants = event.participants || [];
      const completions = event.completions || [];

      return {
        event,
        isParticipating: participants.includes(userId),
        isCompleted: completions.includes(userId),
      };
    }));

    return progress;
  }

  async closeExpiredEvents() {
    const now = new Date().toISOString();
    
    const events = await base44.entities.SeasonalEvent.filter({
      status: 'active',
    });

    const expired = events.filter(e => e.ends_at < now);

    for (const event of expired) {
      await base44.entities.SeasonalEvent.update(event.id, {
        status: 'ended',
      });
    }

    return { closed: expired.length };
  }
}

export const seasonalEventService = new SeasonalEventServiceClass();
export default seasonalEventService;