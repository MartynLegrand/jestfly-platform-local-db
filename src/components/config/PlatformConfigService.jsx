/**
 * PlatformConfigService - Gerencia configurações da plataforma
 * Controla módulos, Web3, bookings, referrals, etc.
 */

import { base44 } from "@/api/base44Client";

const DEFAULT_CONFIG = {
  config_key: 'main',
  platform_name: 'Jestfly',
  tagline: 'Your Artist Platform',
  accent_color: '#4F46E5',
  theme_mode: 'dark',
  modules: {
    store: true,
    community: true,
    bookings: true,
    airdrop: true,
    planner: true,
    live_stream: false,
    demo_submission: true,
    press_kit: true,
    nft_marketplace: true,
    referral: true,
    gamification: true,
  },
  web3_config: {
    enabled: false,
    metamask_enabled: false,
    walletconnect_enabled: false,
    supported_networks: ['ethereum', 'polygon'],
    smart_contracts_enabled: false,
    ipfs_enabled: false,
    on_chain_nfts: false,
  },
  booking_config: {
    google_calendar_sync: true,
    auto_generate_meet_link: true,
    payment_required: true,
    cancellation_hours: 24,
    reminder_hours_before: [24, 1],
  },
  referral_config: {
    enabled: true,
    multi_tier_enabled: false,
    tier_levels: 1,
    base_reward_jc: 50,
    base_reward_xp: 100,
    referred_bonus_jc: 25,
  },
};

class PlatformConfigServiceClass {
  constructor() {
    this.cachedConfig = null;
    this.lastFetch = null;
    this.cacheTimeout = 60000; // 1 minute cache
  }

  // Get platform config (with caching)
  async getConfig() {
    const now = Date.now();
    if (this.cachedConfig && this.lastFetch && (now - this.lastFetch < this.cacheTimeout)) {
      return this.cachedConfig;
    }

    try {
      const configs = await base44.entities.PlatformConfig.filter({ config_key: 'main' });
      
      if (configs.length === 0) {
        // Create default config
        const newConfig = await base44.entities.PlatformConfig.create(DEFAULT_CONFIG);
        this.cachedConfig = { ...DEFAULT_CONFIG, ...newConfig };
      } else {
        this.cachedConfig = { ...DEFAULT_CONFIG, ...configs[0] };
      }
      
      this.lastFetch = now;
      return this.cachedConfig;
    } catch (error) {
      console.error('Error fetching config:', error);
      return DEFAULT_CONFIG;
    }
  }

  // Update config
  async updateConfig(updates) {
    try {
      const configs = await base44.entities.PlatformConfig.filter({ config_key: 'main' });
      
      if (configs.length > 0) {
        await base44.entities.PlatformConfig.update(configs[0].id, updates);
      } else {
        await base44.entities.PlatformConfig.create({ ...DEFAULT_CONFIG, ...updates });
      }
      
      // Invalidate cache
      this.cachedConfig = null;
      this.lastFetch = null;
      
      return { success: true };
    } catch (error) {
      console.error('Error updating config:', error);
      throw error;
    }
  }

  // ============== MODULE CHECKS ==============

  async isModuleEnabled(moduleName) {
    const config = await this.getConfig();
    return config.modules?.[moduleName] ?? false;
  }

  async toggleModule(moduleName, enabled) {
    const config = await this.getConfig();
    const modules = { ...config.modules, [moduleName]: enabled };
    return this.updateConfig({ modules });
  }

  // ============== WEB3 CONFIG ==============

  async isWeb3Enabled() {
    const config = await this.getConfig();
    return config.web3_config?.enabled ?? false;
  }

  async getWeb3Config() {
    const config = await this.getConfig();
    return config.web3_config || DEFAULT_CONFIG.web3_config;
  }

  async updateWeb3Config(web3Config) {
    return this.updateConfig({ web3_config: web3Config });
  }

  // ============== BOOKING CONFIG ==============

  async getBookingConfig() {
    const config = await this.getConfig();
    return config.booking_config || DEFAULT_CONFIG.booking_config;
  }

  async updateBookingConfig(bookingConfig) {
    return this.updateConfig({ booking_config: bookingConfig });
  }

  // ============== REFERRAL CONFIG ==============

  async getReferralConfig() {
    const config = await this.getConfig();
    return config.referral_config || DEFAULT_CONFIG.referral_config;
  }

  async updateReferralConfig(referralConfig) {
    return this.updateConfig({ referral_config: referralConfig });
  }

  async isReferralEnabled() {
    const config = await this.getConfig();
    return config.referral_config?.enabled ?? true;
  }

  // ============== HELPERS ==============

  invalidateCache() {
    this.cachedConfig = null;
    this.lastFetch = null;
  }

  getDefaultConfig() {
    return { ...DEFAULT_CONFIG };
  }
}

export const platformConfigService = new PlatformConfigServiceClass();
export default platformConfigService;