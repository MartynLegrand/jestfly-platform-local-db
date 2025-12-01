/**
 * ModuleRegistry - Registro central de módulos controláveis via Architecture Canvas
 * 
 * Este é o coração do sistema de controle real.
 * Cada módulo registrado pode ser habilitado/desabilitado via ArchitectureNode
 */

// Mapeamento de slugs de nodes para configurações de módulos reais
export const MODULE_REGISTRY = {
  // === CORE PLATFORM ===
  'jestfly-platform': {
    type: 'product',
    entryFile: 'Layout.js',
    critical: true,
    description: 'Entry point da plataforma',
    canDisable: false // Não pode ser desligado
  },

  // === AUTHENTICATION & IDENTITY ===
  'auth-identity': {
    type: 'domain',
    services: ['base44.auth'],
    entities: ['User', 'Profile', 'SessionConfig'],
    critical: true,
    canDisable: false
  },
  'user-management': {
    type: 'module',
    pages: ['AdminUsers'],
    entities: ['User', 'Profile'],
    canDisable: true
  },
  'profile-system': {
    type: 'module',
    pages: ['UserProfile', 'PublicProfile', 'FanProfile'],
    components: ['components/ui/JAvatar', 'components/ui/UserSeal'],
    entities: ['Profile'],
    canDisable: true
  },

  // === ECONOMY & TOKENS ===
  'economy-tokens': {
    type: 'domain',
    services: ['TransactionService', 'WalletService'],
    entities: ['Transaction', 'Wallet'],
    critical: true,
    canDisable: false
  },
  'wallet-system': {
    type: 'module',
    pages: ['Wallet'],
    components: ['components/wallet/WalletCard', 'components/wallet/TransactionList'],
    canDisable: true
  },

  // === NFT SYSTEM ===
  'nft-system': {
    type: 'domain',
    pages: ['NFTMarketplace', 'NFTStaking', 'NFTCollection', 'NftGallery'],
    entities: ['JestToken', 'NFTCollection', 'NFTListing', 'NFTOffer', 'NFTStake'],
    canDisable: true,
    featureFlag: 'nft_marketplace'
  },
  'nft-card-lab': {
    type: 'module',
    pages: ['NftCardLab'],
    components: ['components/nft-lab/*'],
    canDisable: true
  },
  'nft-marketplace': {
    type: 'module',
    pages: ['NFTMarketplace'],
    services: ['MarketplaceService'],
    canDisable: true
  },
  'nft-staking': {
    type: 'module',
    pages: ['NFTStaking'],
    services: ['StakingService'],
    canDisable: true,
    featureFlag: 'staking_enabled'
  },

  // === GAMIFICATION ===
  'gamification': {
    type: 'domain',
    services: ['XPService', 'GamificationEngine', 'SealService'],
    entities: ['Badge', 'Challenge', 'UserLevel', 'DailyMission', 'Leaderboard'],
    canDisable: true,
    featureFlag: 'gamification'
  },
  'leaderboard': {
    type: 'module',
    pages: ['Leaderboard'],
    services: ['LeaderboardService'],
    canDisable: true
  },
  'achievements': {
    type: 'module',
    pages: ['Achievements', 'AdminAchievements'],
    services: ['AchievementService'],
    canDisable: true
  },
  'seal-system': {
    type: 'module',
    pages: ['SealProgress'],
    services: ['SealService'],
    canDisable: true
  },
  'daily-missions': {
    type: 'module',
    components: ['components/gamification/DailyMissions', 'components/gamification/DailyMissionsCard'],
    services: ['DailyMissionService'],
    canDisable: true
  },

  // === COMMUNITY & SOCIAL ===
  'community-social': {
    type: 'domain',
    pages: ['FanCommunity', 'ArtistCommunity', 'PublicCommunity'],
    entities: ['CommunityPost', 'PostComment', 'PostLike', 'UserFollow'],
    canDisable: true,
    featureFlag: 'community'
  },
  'messaging': {
    type: 'module',
    pages: ['Messages'],
    services: ['MessagingService'],
    entities: ['Conversation', 'Message'],
    canDisable: true
  },
  'social-follow': {
    type: 'module',
    services: ['FollowService'],
    components: ['components/social/FollowButton', 'components/social/FollowersModal'],
    canDisable: true
  },

  // === PLANNER SYSTEM ===
  'planner-system': {
    type: 'domain',
    pages: ['ArtistPlanner', 'AdminPlanner'],
    entities: ['PlannerFlow', 'PlannerNote', 'FlowExecution'],
    canDisable: true,
    featureFlag: 'planner'
  },
  'flow-canvas': {
    type: 'module',
    components: ['components/planner/PlannerCanvas', 'components/planner/FlowCanvas'],
    canDisable: true
  },
  'flow-execution': {
    type: 'module',
    services: ['FlowExecutionEngine'],
    canDisable: true
  },
  'planner-notes': {
    type: 'module',
    components: ['components/planner/ObsidianNotes', 'components/planner/NoteEditor'],
    entities: ['PlannerNote'],
    canDisable: true
  },
  'whatsapp-bot': {
    type: 'module',
    components: ['components/planner/WhatsAppBotConfig'],
    entities: ['PlannerBotConfig'],
    canDisable: true
  },

  // === STORE & PRODUCTS ===
  'store-products': {
    type: 'domain',
    pages: ['FanStore', 'ArtistStore', 'PublicStore'],
    entities: ['StoreItem', 'Order', 'CartItem'],
    canDisable: true,
    featureFlag: 'store'
  },

  // === BOOKINGS ===
  'bookings-system': {
    type: 'domain',
    pages: ['ArtistBookings', 'FanBookings', 'PublicBookings'],
    entities: ['Booking', 'BookingSlot', 'BookingReminder'],
    services: ['BookingService'],
    canDisable: true,
    featureFlag: 'bookings'
  },

  // === AIRDROP CAMPAIGNS ===
  'airdrop-campaigns': {
    type: 'domain',
    pages: ['FanAirdrop', 'ArtistAirdrop', 'PublicAirdrop'],
    entities: ['AirdropCampaign'],
    canDisable: true,
    featureFlag: 'airdrop'
  },

  // === MEDIA & RADIO ===
  'media-radio': {
    type: 'domain',
    pages: ['AdminRadio', 'FanRadio'],
    components: ['components/radio/GlobalRadioPlayer', 'components/radio/RadioContext'],
    entities: ['RadioTrack'],
    canDisable: true,
    featureFlag: 'radio'
  },
  'live-streaming': {
    type: 'module',
    pages: ['AdminLive', 'FanLive', 'PublicLive'],
    entities: ['LiveStream'],
    services: ['LiveService'],
    canDisable: true,
    featureFlag: 'live_streaming'
  },

  // === REFERRAL ===
  'referral-system': {
    type: 'module',
    pages: ['Referral'],
    services: ['ReferralService'],
    entities: ['Referral'],
    canDisable: true,
    featureFlag: 'referral'
  },

  // === ADMIN DASHBOARD ===
  'admin-dashboard': {
    type: 'domain',
    pages: ['AdminDashboard'],
    canDisable: false
  },
  'admin-users': {
    type: 'module',
    pages: ['AdminUsers'],
    canDisable: true
  },
  'admin-analytics': {
    type: 'module',
    pages: ['AdminAnalytics'],
    canDisable: true
  },
  'admin-media': {
    type: 'module',
    pages: ['AdminMedia'],
    canDisable: true
  },
  'admin-integrations': {
    type: 'module',
    pages: ['AdminIntegrations'],
    canDisable: true
  },
  'admin-permissions': {
    type: 'module',
    pages: ['AdminPermissions'],
    canDisable: true
  },
  'admin-audit': {
    type: 'module',
    pages: ['AdminAudit'],
    entities: ['AuditLog'],
    canDisable: true
  },
  'admin-brain': {
    type: 'module',
    pages: ['AdminBrain'],
    entities: ['PlatformBrain'],
    canDisable: true
  },

  // === ROADMAP & ARCHITECTURE (META) ===
  'roadmap-architecture': {
    type: 'domain',
    pages: ['AdminRoadmap'],
    entities: ['JestRoadmap', 'JestStage', 'JestTask', 'ArchitectureNode', 'ArchitectureEdge'],
    canDisable: false // Este módulo controla a si mesmo
  }
};

// Helper para verificar se um módulo está no registro
export function isModuleRegistered(slug) {
  return !!MODULE_REGISTRY[slug];
}

// Helper para obter config de um módulo
export function getModuleConfig(slug) {
  return MODULE_REGISTRY[slug] || null;
}

// Helper para obter todas as páginas de um módulo
export function getModulePages(slug) {
  const config = MODULE_REGISTRY[slug];
  return config?.pages || [];
}

// Helper para obter todas as entidades de um módulo
export function getModuleEntities(slug) {
  const config = MODULE_REGISTRY[slug];
  return config?.entities || [];
}

// Helper para verificar se pode desabilitar
export function canDisableModule(slug) {
  const config = MODULE_REGISTRY[slug];
  return config?.canDisable !== false;
}

export default MODULE_REGISTRY;