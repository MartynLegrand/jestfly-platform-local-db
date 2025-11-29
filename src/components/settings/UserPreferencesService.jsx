/**
 * UserPreferencesService - Configurações do usuário
 * Notificações, privacidade, aparência
 */

import { base44 } from "@/api/base44Client";

class UserPreferencesServiceClass {
  // Get or create user preferences
  async getPreferences(userId) {
    const prefs = await base44.entities.UserPreferences.filter({ user_id: userId });
    
    if (prefs[0]) {
      return prefs[0];
    }

    // Create default preferences
    const defaultPrefs = await base44.entities.UserPreferences.create({
      user_id: userId,
      notifications: {
        email_marketing: true,
        email_updates: true,
        email_transactions: true,
        push_enabled: true,
        push_mentions: true,
        push_follows: true,
        push_messages: true,
        push_sales: true,
        push_live: true,
      },
      privacy: {
        profile_visibility: 'public',
        show_online_status: true,
        show_activity: true,
        allow_messages_from: 'everyone',
        show_nft_collection: true,
        show_wallet_balance: false,
      },
      appearance: {
        theme: 'dark',
        compact_mode: false,
        animations_enabled: true,
      },
      language: 'pt-BR',
      timezone: 'America/Sao_Paulo',
    });

    return defaultPrefs;
  }

  // Update notification preferences
  async updateNotifications(userId, settings) {
    const prefs = await this.getPreferences(userId);
    
    await base44.entities.UserPreferences.update(prefs.id, {
      notifications: { ...prefs.notifications, ...settings },
    });

    return { success: true };
  }

  // Update privacy settings
  async updatePrivacy(userId, settings) {
    const prefs = await this.getPreferences(userId);
    
    await base44.entities.UserPreferences.update(prefs.id, {
      privacy: { ...prefs.privacy, ...settings },
    });

    return { success: true };
  }

  // Update appearance
  async updateAppearance(userId, settings) {
    const prefs = await this.getPreferences(userId);
    
    await base44.entities.UserPreferences.update(prefs.id, {
      appearance: { ...prefs.appearance, ...settings },
    });

    return { success: true };
  }

  // Update language/timezone
  async updateLocale(userId, language, timezone) {
    const prefs = await this.getPreferences(userId);
    
    const updates = {};
    if (language) updates.language = language;
    if (timezone) updates.timezone = timezone;
    
    await base44.entities.UserPreferences.update(prefs.id, updates);

    return { success: true };
  }

  // Check if user allows messages
  async canSendMessage(senderId, recipientId) {
    const prefs = await this.getPreferences(recipientId);
    const setting = prefs.privacy?.allow_messages_from || 'everyone';

    if (setting === 'everyone') return true;
    if (setting === 'nobody') return false;

    if (setting === 'followers') {
      // Check if sender follows recipient
      const follows = await base44.entities.UserFollow.filter({
        follower_id: senderId,
        following_id: recipientId,
      });
      return follows.length > 0;
    }

    return true;
  }

  // Check profile visibility
  async canViewProfile(viewerId, profileOwnerId) {
    if (viewerId === profileOwnerId) return true;

    const prefs = await this.getPreferences(profileOwnerId);
    const visibility = prefs.privacy?.profile_visibility || 'public';

    if (visibility === 'public') return true;
    if (visibility === 'private') return false;

    if (visibility === 'followers') {
      const follows = await base44.entities.UserFollow.filter({
        follower_id: viewerId,
        following_id: profileOwnerId,
      });
      return follows.length > 0;
    }

    return true;
  }

  // Check if should send notification
  async shouldNotify(userId, notificationType) {
    const prefs = await this.getPreferences(userId);
    const notifications = prefs.notifications || {};

    const typeMap = {
      follow: notifications.push_follows,
      mention: notifications.push_mentions,
      message: notifications.push_messages,
      nft_sale: notifications.push_sales,
      live: notifications.push_live,
    };

    return notifications.push_enabled !== false && typeMap[notificationType] !== false;
  }

  // Check if should send email
  async shouldEmail(userId, emailType) {
    const prefs = await this.getPreferences(userId);
    const notifications = prefs.notifications || {};

    const typeMap = {
      marketing: notifications.email_marketing,
      updates: notifications.email_updates,
      transactions: notifications.email_transactions,
    };

    return typeMap[emailType] !== false;
  }
}

export const userPreferencesService = new UserPreferencesServiceClass();
export default userPreferencesService;