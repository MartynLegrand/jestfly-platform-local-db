/**
 * SeasonalEventService - Eventos sazonais temáticos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";
import { NotificationService } from "@/components/services/NotificationService";

class SeasonalEventServiceClass {
  // ============== EVENT CRUD ==============

  async createEvent(data) {
    const {
      name,
      description,
      theme, // 'halloween', 'christmas', 'summer', 'anniversary', 'custom'
      startDate,
      endDate,
      rewards,
      activities,
      specialOffers,
      themeBanner,
      themeColors,
    } = data;

    const event = await base44.entities.SeasonalEvent.create({
      name,
      description,
      theme: theme || 'custom',
      start_date: startDate,
      end_date: endDate,
      status: 'scheduled',
      rewards: rewards || {},
      activities: activities || [],
      special_offers: specialOffers || [],
      participants_count: 0,
      completions_count: 0,
      theme_banner: themeBanner,
      theme_colors: themeColors || {
        primary: '#4F46E5',
        secondary: '#8B5CF6',
        accent: '#EC4899',
      },
    });

    return event;
  }

  async updateEvent(eventId, data) {
    return base44.entities.SeasonalEvent.update(eventId, data);
  }

  async startEvent(eventId) {
    await base44.entities.SeasonalEvent.update(eventId, {
      status: 'active',
      start_date: new Date().toISOString(),
    });

    // Notificar todos os usuários
    const event = await base44.entities.SeasonalEvent.get(eventId);
    await this.broadcastEventStart(event);

    return { success: true };
  }

  async endEvent(eventId) {
    const event = await base44.entities.SeasonalEvent.get(eventId);
    if (!event) throw new Error('Evento não encontrado');

    await base44.entities.SeasonalEvent.update(eventId, {
      status: 'ended',
      end_date: new Date().toISOString(),
    });

    // Distribuir recompensas finais
    await this.distributeFinalRewards(eventId);

    return { success: true };
  }

  // ============== PARTICIPATION ==============

  async participateInActivity(userId, eventId, activityId) {
    const event = await base44.entities.SeasonalEvent.get(eventId);
    if (!event) throw new Error('Evento não encontrado');
    if (event.status !== 'active') throw new Error('Evento não está ativo');

    const activity = (event.activities || []).find(a => a.id === activityId);
    if (!activity) throw new Error('Atividade não encontrada');

    // Registrar participação
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Criar ou atualizar progresso do usuário no evento
    const progressKey = `event_${eventId}_progress`;
    const userProgress = profile?.event_progress || {};
    
    if (!userProgress[eventId]) {
      userProgress[eventId] = {
        activities_completed: [],
        points_earned: 0,
        rewards_claimed: [],
      };

      // Incrementar participants_count
      await base44.entities.SeasonalEvent.update(eventId, {
        participants_count: (event.participants_count || 0) + 1,
      });
    }

    if (!userProgress[eventId].activities_completed.includes(activityId)) {
      userProgress[eventId].activities_completed.push(activityId);
      userProgress[eventId].points_earned += activity.points || 10;

      // Award rewards da atividade
      if (activity.rewards) {
        if (activity.rewards.xp) {
          await gamificationEngine.awardXP(userId, activity.rewards.xp, 'seasonal_event', activity.name);
        }
        if (activity.rewards.jestcoin) {
          await walletService.addBalance(userId, activity.rewards.jestcoin, 'seasonal_event', activity.name);
        }
      }

      // Salvar progresso
      if (profile) {
        await base44.entities.Profile.update(profile.id, {
          event_progress: userProgress,
        });
      }

      // Notificar
      await NotificationService.create(userId, {
        type: 'event',
        title: '🎉 Atividade Completada!',
        message: `Você completou "${activity.name}" no evento "${event.name}"`,
        icon: 'Star',
        priority: 'normal',
      });
    }

    return { success: true, points: userProgress[eventId].points_earned };
  }

  async claimEventReward(userId, eventId, rewardId) {
    const event = await base44.entities.SeasonalEvent.get(eventId);
    if (!event) throw new Error('Evento não encontrado');

    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];
    const userProgress = profile?.event_progress?.[eventId];

    if (!userProgress) {
      throw new Error('Você não participou deste evento');
    }

    if (userProgress.rewards_claimed?.includes(rewardId)) {
      throw new Error('Recompensa já resgatada');
    }

    const reward = (event.rewards || []).find(r => r.id === rewardId);
    if (!reward) throw new Error('Recompensa não encontrada');

    // Verificar requisitos
    if (reward.required_points && userProgress.points_earned < reward.required_points) {
      throw new Error(`Você precisa de ${reward.required_points} pontos`);
    }

    // Dar recompensa
    if (reward.jestcoin) {
      await walletService.addBalance(userId, reward.jestcoin, 'seasonal_event', `Evento: ${event.name}`);
    }
    if (reward.xp) {
      await gamificationEngine.awardXP(userId, reward.xp, 'seasonal_event', event.name);
    }
    if (reward.badge_id) {
      await base44.entities.UserBadge.create({
        user_id: userId,
        badge_id: reward.badge_id,
        earned_source: 'seasonal_event',
        earned_context: event.name,
      });
    }

    // Marcar como claimed
    userProgress.rewards_claimed = userProgress.rewards_claimed || [];
    userProgress.rewards_claimed.push(rewardId);

    await base44.entities.Profile.update(profile.id, {
      event_progress: { ...profile.event_progress, [eventId]: userProgress },
    });

    return { success: true, reward };
  }

  // ============== HELPERS ==============

  async broadcastEventStart(event) {
    // Buscar todos os usuários ativos (últimos 1000)
    const profiles = await base44.entities.Profile.list('-updated_date', 1000);

    for (const profile of profiles.slice(0, 100)) { // Limitar broadcasts
      await NotificationService.create(profile.created_by, {
        type: 'event',
        title: `🎊 ${event.name} Começou!`,
        message: event.description,
        icon: 'PartyPopper',
        priority: 'high',
      });
    }
  }

  async distributeFinalRewards(eventId) {
    const event = await base44.entities.SeasonalEvent.get(eventId);
    const profiles = await base44.entities.Profile.list();

    for (const profile of profiles) {
      const progress = profile.event_progress?.[eventId];
      if (!progress) continue;

      // Dar recompensa de participação
      const participationReward = Math.floor((progress.points_earned || 0) * 0.5);
      if (participationReward > 0) {
        await walletService.addBalance(
          profile.created_by,
          participationReward,
          'seasonal_event',
          `Evento finalizado: ${event.name}`
        );
      }
    }

    // Atualizar evento
    await base44.entities.SeasonalEvent.update(eventId, {
      completions_count: profiles.filter(p => p.event_progress?.[eventId]).length,
    });

    return { success: true };
  }

  async getActiveEvent() {
    const events = await base44.entities.SeasonalEvent.filter({
      status: 'active',
    });

    // Validar se ainda está dentro do período
    const now = new Date();
    for (const event of events) {
      if (event.end_date && new Date(event.end_date) < now) {
        await this.endEvent(event.id);
      }
    }

    return events.filter(e => {
      if (e.end_date && new Date(e.end_date) < now) return false;
      return true;
    })[0] || null;
  }

  async getUserEventProgress(userId, eventId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    return profiles[0]?.event_progress?.[eventId] || null;
  }
}

export const seasonalEventService = new SeasonalEventServiceClass();
export default seasonalEventService;